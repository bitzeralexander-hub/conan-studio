// A room is one take session. Only encrypted SDP is exchanged through the rendezvous.
const enc = new TextEncoder()
const dec = new TextDecoder()
const bytes = (n) => crypto.getRandomValues(new Uint8Array(n))
const pack = (buf) =>
  btoa(String.fromCharCode(...new Uint8Array(buf)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '')
const unpack = (s) =>
  Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) =>
    c.charCodeAt(0),
  )
export const token = () => pack(bytes(32))
export const local = location.port === '8743'
const brokers = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
]
async function transport(room, role, receive, signal, broker) {
  if (local) {
    const sock = new WebSocket(
      'wss://' + location.host + '/pair/' + room + '/' + role,
    )
    signal.addEventListener('abort', () => sock.close(), { once: true })
    sock.onmessage = (e) => receive(e.data)
    await new Promise((ok, fail) => {
      sock.onopen = ok
      sock.onerror = fail
    })
    return (text) => sock.send(text)
  }
  const { default: mqtt } = await import('mqtt')
  signal.throwIfAborted()
  const client = mqtt.connect(brokers[broker], {
    connectTimeout: 9000,
    reconnectPeriod: 0,
    clean: true,
    keepalive: 25,
  })
  const topic = 'cf-camera/v1/' + room + '/'
  signal.addEventListener('abort', () => client.end(true), { once: true })
  client.on('message', (_, data) => receive(data.toString()))
  await new Promise((resolve, reject) => {
    client.on('error', reject)
    client.on('close', () => reject(Error('Verbindung geschlossen')))
    client.once('connect', () =>
      client.subscribe(topic + role, { qos: 1 }, (err) =>
        err ? reject(err) : resolve(),
      ),
    )
  })
  return (text) =>
    client.publish(topic + (role === 'phone' ? 'desk' : 'phone'), text, {
      qos: 1,
      retain: false,
    })
}
export async function connect({
  secret,
  role,
  broker = 0,
  stream,
  ready,
  paired,
  failed,
  status,
}) {
  const controller = new AbortController()
  const signal = controller.signal
  const pc = new RTCPeerConnection({
    iceServers: [],
    bundlePolicy: 'max-bundle',
  })
  const incoming = new MediaStream()
  let channel,
    send,
    closed = false,
    accepted = false,
    online = false,
    disconnectTimer,
    timer
  function close() {
    if (closed) return
    closed = true
    clearTimeout(timer)
    clearTimeout(disconnectTimer)
    controller.abort()
    channel?.close()
    pc.close()
    incoming.getTracks().forEach((t) => t.stop())
  }
  function fail(message) {
    if (!closed) {
      close()
      failed(message)
    }
  }
  function deadline(ms, msg) {
    clearTimeout(timer)
    timer = setTimeout(() => fail(msg), ms)
  }
  function state(s) {
    if (channel?.readyState === 'open') channel.send(s)
  }
  function linked() {
    if (online || closed || channel?.readyState !== 'open') return
    if (
      role === 'desk' &&
      (!incoming.getVideoTracks().length || !incoming.getAudioTracks().length)
    )
      return
    online = true
    clearTimeout(timer)
    controller.abort()
    paired(incoming)
  }
  function bind(c) {
    channel = c
    c.onopen = linked
    linked()
    c.onclose = () => fail('Verbindung beendet. Bitte neu koppeln.')
    c.onmessage = (e) => status?.(e.data)
  }
  pc.onconnectionstatechange = () => {
    clearTimeout(disconnectTimer)
    if (pc.connectionState === 'failed')
      fail('Keine Direktverbindung. WLAN und VPN prüfen.')
    if (pc.connectionState === 'disconnected')
      disconnectTimer = setTimeout(
        () => fail('WLAN-Verbindung unterbrochen.'),
        4500,
      )
  }
  pc.ontrack = ({ track }) => {
    incoming.addTrack(track)
    track.onended = () => fail('Kamera getrennt.')
    linked()
  }
  pc.ondatachannel = (e) => bind(e.channel)
  async function describe(description) {
    await pc.setLocalDescription(description)
    if (pc.iceGatheringState !== 'complete')
      await new Promise((resolve) => {
        const timer = setTimeout(resolve, 3000)
        pc.onicegatheringstatechange = () => {
          if (pc.iceGatheringState === 'complete') {
            clearTimeout(timer)
            resolve()
          }
        }
      })
    if (closed) return
    const iv = bytes(12)
    const desc = pc.localDescription.toJSON()
    // Some WLANs block multicast DNS. Include the known Mac LAN address
    // alongside the browser candidate in the encrypted answer when supplied.
    const host = local
      ? location.hostname
      : new URLSearchParams(location.hash.slice(1)).get('lan')
    if (
      role === 'desk' &&
      host &&
      /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host) &&
      /^\d{1,3}(\.\d{1,3}){3}$/.test(host) &&
      host.split('.').every((n) => Number(n) < 256)
    ) {
      desc.sdp = desc.sdp.replace(
        /^a=candidate:\S+ 1 udp \d+ [\w.-]+\.local \d+ typ host[^\r\n]*/gim,
        (line) =>
          line + '\r\n' + line.replace(/ [\w.-]+\.local /, ' ' + host + ' '),
      )
    }
    const body = enc.encode(JSON.stringify(desc))
    const cipher = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: enc.encode(role) },
      key,
      body,
    )
    if (!closed && !online) send(pack(iv) + '.' + pack(cipher))
  }
  let key
  async function receive(text) {
    if (
      closed ||
      online ||
      accepted ||
      typeof text !== 'string' ||
      text.length > 64000
    )
      return
    let offer
    try {
      const [iv, body] = text.split('.')
      const clear = await crypto.subtle.decrypt(
        {
          name: 'AES-GCM',
          iv: unpack(iv),
          additionalData: enc.encode(role === 'phone' ? 'desk' : 'phone'),
        },
        key,
        unpack(body),
      )
      offer = JSON.parse(dec.decode(clear))
    } catch {
      return
    }
    if (
      closed ||
      accepted ||
      offer.type !== (role === 'phone' ? 'answer' : 'offer')
    )
      return
    accepted = true
    deadline(
      22000,
      'Keine Direktverbindung. Beide Geräte im selben WLAN? Gastnetz und VPN prüfen.',
    )
    try {
      await pc.setRemoteDescription(offer)
      if (role === 'desk') await describe(await pc.createAnswer())
    } catch {
      fail('Kopplung fehlgeschlagen. Bitte erneut versuchen.')
    }
  }
  const session = { close, state }
  ready(session)
  try {
    const raw = unpack(secret)
    key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, [
      'encrypt',
      'decrypt',
    ])
    const room = pack(await crypto.subtle.digest('SHA-256', raw))
    signal.throwIfAborted()
    deadline(14000, 'Kopplungsdienst nicht erreichbar. Erneut versuchen.')
    send = await transport(room, role, receive, signal, broker)
    signal.throwIfAborted()
    if (role === 'phone') {
      deadline(25000, 'Keine Antwort. Bitte am Mac einen neuen QR-Code öffnen.')
      bind(pc.createDataChannel('studio'))
      for (const track of stream.getTracks()) {
        const sender = pc.addTrack(track, stream)
        if (track.kind === 'video') {
          const params = sender.getParameters()
          if (params.encodings?.length) {
            params.encodings[0].maxBitrate = 10000000
            await sender.setParameters(params).catch(() => {})
          }
        }
      }
      await describe(await pc.createOffer())
    } else {
      deadline(300000, 'Der QR-Code ist abgelaufen. Bitte neu erstellen.')
      status('ready')
    }
  } catch {
    fail('Kopplungsdienst nicht erreichbar. Erneut versuchen.')
  }
  return session
}
