import './wifi.css'
import { connect, token, local } from './link'
import QRCode from 'qrcode'

export function desk(el, onClose, onStream) {
  const panel = document.createElement('section')
  panel.className = 'wifi-desk'
  panel.innerHTML = `<div class="wifi-card">
 <div class="wifi-top"><img src="./icon.svg" width="36" alt=""> CONAN STUDIO<button aria-label="Schließen">×</button></div>
 <div class="wifi-grid"><div><small>WLAN · KAMERA</small><h1>iPhone verbinden</h1>
 <ol><li>Mac und iPhone mit demselben WLAN verbinden.</li><li>Code mit der iPhone-Kamera scannen und in Safari öffnen.</li><li>Rückkamera und Mikrofon freigeben. iPhone hochkant aufstellen.</li></ol>
 <p>Bild und Ton laufen direkt zum Mac. ${local ? 'Die Kopplung bleibt im lokalen Netz.' : 'Nur die verschlüsselten Verbindungsdaten gehen über einen öffentlichen Dienst.'}</p></div>
 <div class="wifi-code"><canvas hidden></canvas><strong role="status">Code wird erstellt …</strong><button class="wifi-retry">Neuer Code</button></div>
 </div></div>`
  el.append(panel)
  let session,
    disposed = false,
    broker = 0,
    version = 0,
    connection
  const label = panel.querySelector('strong'),
    canvas = panel.querySelector('canvas')
  const retry = panel.querySelector('.wifi-retry')
  panel.querySelector('button').onclick = onClose
  function start() {
    const id = ++version
    session?.close()
    const secret = token()
    label.textContent = 'Code wird erstellt …'
    canvas.hidden = true
    retry.disabled = true
    connect({
      role: 'desk',
      secret,
      broker,
      ready: (s) => (session = s),
      status: async (msg) => {
        if (msg !== 'ready' || disposed || version !== id) return
        const url = new URL(location.href)
        url.search = ''
        url.hash = 'camera=' + secret + '.' + broker
        await QRCode.toCanvas(canvas, url.href, {
          width: 320,
          margin: 4,
          errorCorrectionLevel: 'M',
        })
        if (disposed || version !== id) return
        canvas.hidden = false
        label.textContent = 'Bereit zum Scannen · 5 Min.'
        retry.disabled = false
      },
      paired: (media) => {
        if (disposed || version !== id) return
        panel.hidden = true
        connection = {
          media,
          state: session.state,
          lost: null,
          disconnect: () => session.close(),
        }
        onStream(connection)
      },
      failed: (message) => {
        if (disposed || version !== id) return
        if (connection) {
          connection.lost?.(message)
          return
        }
        canvas.hidden = true
        label.textContent = message
        retry.disabled = false
        broker = 1 - broker
      },
    })
  }
  retry.onclick = start
  start()
  return () => {
    disposed = true
    session?.close()
    panel.remove()
  }
}

export function phone(el, code) {
  const [secret, b] = code.split('.')
  el.innerHTML = `<section class="wifi-phone">
 <video autoplay muted playsinline></video>
 <div class="wifi-top"><img width="34" src="./icon.svg" alt="">IPHONE · KAMERA<span>WLAN</span></div>
 <div class="wifi-bottom"><strong role="status">Rückkamera verbinden</strong>
 <p>iPhone hochkant halten. Die Aufnahme startest du am Mac.</p>
 <button>Kamera und Mikrofon freigeben</button></div></section>`
  const video = el.querySelector('video'),
    label = el.querySelector('strong'),
    note = el.querySelector('p'),
    action = el.querySelector('button')
  const indicator = el.querySelector('.wifi-top span')
  let stream,
    session,
    lock,
    version = 0
  function stop(text) {
    version++
    session?.close()
    session = null
    stream?.getTracks().forEach((t) => t.stop())
    stream = null
    video.srcObject = null
    lock?.release().catch(() => {})
    lock = null
    label.textContent = text
    note.textContent = 'Am Mac einen neuen QR-Code erstellen und scannen.'
    action.hidden = true
    indicator.textContent = 'Offline'
    indicator.classList.remove('red')
  }
  action.onclick = async () => {
    if (stream) {
      stop('Verbindung beendet')
      return
    }
    const id = ++version
    action.disabled = true
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { exact: 'environment' },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
          frameRate: { ideal: 30, max: 30 },
        },
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      })
      if (id !== version) {
        media.getTracks().forEach((t) => t.stop())
        return
      }
      stream = media
      for (const track of media.getTracks())
        track.onended = () => stop('Kamera unterbrochen')
      video.srcObject = media
      await video.play()
      if (id !== version) return
      navigator.wakeLock
        ?.request('screen')
        .then((l) => {
          if (id === version) lock = l
          else l.release()
        })
        .catch(() => {})
      action.disabled = false
      action.textContent = 'Verbindung trennen'
      action.classList.add('wifi-off')
      label.textContent = 'Mac wird verbunden …'
      connect({
        role: 'phone',
        secret,
        broker: Number(b),
        stream,
        ready: (s) => (session = s),
        paired: () => {
          label.textContent = 'Am Mac verbunden'
          note.textContent = 'Safari offen lassen. Aufnahme am Mac starten.'
        },
        failed: stop,
        status: (s) => {
          const states = {
            idle: 'Bereit',
            countdown: 'Gleich geht’s los',
            running: 'Aufnahme läuft',
            paused: 'Pause',
            saving: 'Wird gesichert',
            review: 'Take am Mac prüfen',
            request: 'Verbindung steht',
          }
          if (!states[s]) return
          label.textContent = states[s]
          indicator.textContent = s === 'running' ? '● REC' : 'WLAN'
          indicator.classList.toggle('red', s === 'running')
          note.textContent =
            'Rückkamera und Mikrofon aktiv. Safari offen lassen.'
        },
      })
    } catch (e) {
      if (id !== version) return
      stream?.getTracks().forEach((t) => t.stop())
      stream = null
      label.textContent =
        e.name === 'NotAllowedError'
          ? 'Kamera und Mikrofon in Safari erlauben'
          : 'Keine Rückkamera verfügbar'
      note.textContent =
        'Öffne den Code auf dem iPhone in Safari und prüfe die Freigabe.'
      action.disabled = false
      action.textContent = 'Erneut versuchen'
    }
  }
  window.addEventListener('pagehide', () => stop('Verbindung beendet'), {
    once: true,
  })
}
