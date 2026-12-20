import './ingest.css'
import {
  createElement,
  X,
  Mic,
  MonitorUp,
  Video,
  FileUp,
  Download,
  ChevronRight,
  Square,
  AudioLines,
  LockKeyhole,
  Check,
  ArrowLeft,
} from 'lucide'

const RATE = 16000
const pad = (n) => String(n).padStart(2, '0')
function clock(seconds) {
  const t = Math.max(0, Math.floor(seconds))
  return [Math.floor(t / 3600), Math.floor(t / 60) % 60, t % 60]
    .map(pad)
    .join(':')
}

function parseText(raw, name) {
  const lines = raw
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .split('\n')
  const rows = []
  const clean = (s) =>
    s
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/\s+/g, ' ')
      .trim()
  const add = (h, m, s, content) => {
    const text = clean(content)
    if (text)
      rows.push({
        time: clock(Number(h || 0) * 3600 + Number(m) * 60 + Number(s)),
        text,
      })
  }
  if (/\.(srt|vtt)$/i.test(name) || /^WEBVTT/.test(lines[0])) {
    for (let i = 0; i < lines.length; i++) {
      const match = lines[i].match(
        /^\s*(?:(\d+):)?(\d{2}):(\d{2})(?:[.,]\d+)?\s*-->/,
      )
      if (!match) continue
      const body = []
      while (
        i + 1 < lines.length &&
        lines[i + 1].trim() &&
        !lines[i + 1].includes('-->')
      )
        body.push(lines[++i])
      add(match[1], match[2], match[3], body.join(' '))
    }
  } else {
    let time = '00:00:00'
    for (let line of lines) {
      const match = line
        .trim()
        .match(/^\[?(?:(\d+):)?(\d{1,2}):(\d{2})(?:[.,]\d+)?\]?\s*(.*)$/)
      if (match) {
        time = clock(
          Number(match[1] || 0) * 3600 +
            Number(match[2]) * 60 +
            Number(match[3]),
        )
        line = match[4]
      }
      if (line.trim()) rows.push({ time, text: line.trim() })
    }
  }
  return rows
}

class IngestError extends Error {}

// Pull one bounded window at a time. Backpressure from inference keeps the
// decoder from reading the whole match while Whisper works on one phrase.
async function* windows(buffers, origin) {
  let pcm = new Float32Array(RATE * 26)
  let length = 0,
    start = 0
  for await (const { buffer, timestamp } of buffers) {
    const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) =>
      buffer.getChannelData(i),
    )
    const ratio = buffer.sampleRate / RATE
    const base = Math.round((timestamp - origin) * RATE)
    const end = Math.round((timestamp - origin + buffer.duration) * RATE)
    if (base > start + length + RATE / 2) {
      if (length) yield { start: start / RATE, samples: pcm.slice(0, length) }
      length = 0
      start = base
    }
    if (base > start + length) {
      const target = Math.min(pcm.length, base - start)
      pcm.fill(0, length, target)
      length = target
    }
    while (start + length < end) {
      if (length === pcm.length) {
        // Prefer a quiet 80 ms gap to cutting through a word.
        let cut = length,
          min = Infinity
        for (let pos = length - 1280; pos >= 22 * RATE; pos -= 1280) {
          let energy = 0
          for (let j = pos; j < pos + 1280; j += 4) energy += pcm[j] ** 2
          if (energy < min) {
            min = energy
            cut = pos + 640
          }
        }
        yield { start: start / RATE, samples: pcm.slice(0, cut) }
        pcm.copyWithin(0, cut)
        length -= cut
        start += cut
      }
      const offset = start + length - base
      const from = Math.min(
        buffer.length - 1,
        Math.max(0, Math.floor(offset * ratio)),
      )
      const to = Math.min(
        buffer.length,
        Math.max(from + 1, Math.floor((offset + 1) * ratio)),
      )
      let sum = 0
      for (let c = 0; c < channels.length; c++) {
        for (let j = from; j < to; j++) sum += channels[c][j]
      }
      pcm[length++] = sum / (channels.length * (to - from))
    }
  }
  if (length) yield { start: start / RATE, samples: pcm.slice(0, length) }
}

async function audioSource(job, file) {
  const { Input, ALL_FORMATS, BlobSource, AudioBufferSink } =
    await import('mediabunny')
  job.signal.throwIfAborted()
  const input = new Input({
    formats: ALL_FORMATS,
    source: new BlobSource(file),
  })
  job.input = input
  const track = await input.getPrimaryAudioTrack()
  if (!track)
    throw new IngestError('Diese Datei enthält keine lesbare Tonspur.')
  const origin = await track.getFirstTimestamp()
  const end =
    (await track.getDurationFromMetadata()) ?? (await track.computeDuration())
  const duration = end - origin
  if (await track.canDecode()) {
    return { duration, buffers: new AudioBufferSink(track).buffers(), origin }
  }
  // Old Safari can sometimes decode short voice memos via Web Audio only.
  if (file.size < 24 * 1024 ** 2 && duration > 0 && duration <= 180) {
    const context = new OfflineAudioContext(1, 1, RATE)
    const buffer = await context.decodeAudioData(await file.arrayBuffer())
    return {
      duration: buffer.duration,
      buffers: [{ buffer, timestamp: 0 }],
      origin: 0,
    }
  }
  throw new IngestError(
    'Dieser Browser kann die Tonspur nicht abschnittsweise lesen. Versuche Chrome am Computer oder importiere Untertitel.',
  )
}

function askWorker(job, data, onProgress) {
  return new Promise((resolve, reject) => {
    const worker = job.worker
    const abort = () => reject(job.signal.reason)
    job.signal.addEventListener('abort', abort, { once: true })
    function finish(error, value) {
      job.signal.removeEventListener('abort', abort)
      worker.onmessage = worker.onerror = null
      if (error) reject(error)
      else resolve(value)
    }
    worker.onerror = (e) => finish(new Error(e.message))
    worker.onmessage = ({ data: reply }) => {
      if (reply.type === 'loading') onProgress(reply.mb)
      else if (reply.type === 'error') finish(new Error(reply.message))
      else finish(null, reply.segments)
    }
    worker.postMessage(data, data.samples ? [data.samples.buffer] : [])
  })
}

export function mountIngest(el, { onClose, onImport, matchTitle }) {
  const ios =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const canRecord = !!(
    window.MediaRecorder && navigator.mediaDevices?.getUserMedia
  )
  const canShare =
    !ios && canRecord && !!navigator.mediaDevices?.getDisplayMedia
  const root = document.createElement('div')
  root.className = 'ci-ingest'
  root.innerHTML = `
    <section class="ci-sheet" role="dialog" aria-modal="true" aria-label="Ton und Text importieren">
      <header><span class="ci-context"></span><button type="button" class="ci-close" aria-label="Schließen"></button></header>
      <h2>Spiel importieren</h2>
      <div class="ci-home">
        <input type="file" hidden accept="audio/*,video/*,.srt,.vtt,.txt,.mp3,.m4a,.mp4,.mov,.webm,.mkv,.wav,.ogg">
        <button type="button" class="ci-drop"><span class="ci-file"></span><strong>Datei auswählen</strong><span>Video, Audio oder Transkript</span><small>MP4 · MOV · MP3 · M4A · WAV · SRT · VTT · TXT</small></button>
        <div class="ci-label">AUFNEHMEN</div>
        <button type="button" class="ci-select ci-mic"><span class="ci-icon"></span><span><strong>Mikrofon</strong><small>Kommentar direkt einsprechen</small></span></button>
        <button type="button" class="ci-select ci-screen"><span class="ci-icon"></span><span><strong>Tab- oder Systemton</strong><small>Beim Teilen auch Audio aktivieren</small></span></button>
        <button type="button" class="ci-select ci-video"><span class="ci-icon"></span><span><strong>Spiel mit Bild und Ton</strong><small>Tab-Video aufnehmen · ca. 1 GB pro 90 Min.</small></span></button>
        <p class="ci-device"></p>
        <div class="ci-privacy"><span></span><p>Die Datei bleibt auf deinem Gerät. Whisper lädt beim ersten Mal das Sprachmodell für die deutsche Transkription und verarbeitet den Ton abschnittsweise. Für Textdateien ist kein Modell nötig.</p></div>
      </div>
      <div class="ci-task" hidden>
        <div class="ci-orb"></div>
        <h3 aria-live="polite"></h3>
        <p class="ci-name"></p>
        <progress max="1"></progress>
        <div class="ci-time"></div>
        <p class="ci-tip"></p>
        <blockquote hidden></blockquote>
        <a class="ci-save" hidden>Aufnahme sichern</a>
        <button type="button" class="ci-action"></button>
        <button type="button" class="ci-back"></button>
      </div>
      <p class="ci-error" role="alert" hidden></p>
    </section>`
  el.append(root)
  const $ = (sel) => root.querySelector(sel)
  const icon = (node) =>
    createElement(node, { 'aria-hidden': 'true', 'stroke-width': 1.8 })
  const home = $('.ci-home'),
    task = $('.ci-task'),
    fileInput = $('input')
  const action = $('.ci-action'),
    back = $('.ci-back'),
    progress = $('progress'),
    save = $('.ci-save')
  const previous = document.activeElement
  let disposed = false,
    current = null,
    recordingURL = '',
    timer
  $('.ci-context').textContent = matchTitle || 'Conan Studio'
  $('.ci-close').append(icon(X))
  $('.ci-file').append(icon(FileUp))
  $('.ci-mic .ci-icon').append(icon(Mic))
  $('.ci-screen .ci-icon').append(icon(MonitorUp))
  $('.ci-video .ci-icon').append(icon(Video))
  $('.ci-privacy span').append(icon(LockKeyhole))
  save.prepend(icon(Download))
  for (const row of root.querySelectorAll('.ci-select'))
    row.append(icon(ChevronRight))
  $('.ci-mic').disabled = !canRecord
  $('.ci-screen').hidden = $('.ci-video').hidden = !canShare
  $('.ci-device').textContent = ios
    ? 'Am iPhone kannst du Dateien und Untertitel importieren und mit Freigabe das Mikrofon nutzen. Systemton ist nicht verfügbar. Safari geöffnet und das Display aktiv lassen. Für ganze Spiele empfehlen wir einen Computer.'
    : canShare
      ? 'Chrome oder Edge am Computer verwenden. Lange Videos brauchen viel Speicher und können bei knappem Platz abbrechen. Nur freigegebene, ungeschützte Inhalte aufnehmen.'
      : 'Für Tab- oder Systemton Chrome oder Edge am Computer verwenden.'
  if (!canRecord)
    $('.ci-mic small').textContent = 'Benötigt HTTPS und Aufnahmeunterstützung'
  const error = (message) => {
    $('.ci-error').textContent = message || ''
    $('.ci-error').hidden = !message
  }
  function stop(job) {
    if (!job) return
    if (current === job) current = null
    job.controller.abort()
    job.worker?.terminate()
    job.input?.dispose()
    clearInterval(timer)
    if (job.recorder?.state === 'recording') job.recorder.stop()
    job.stream?.getTracks().forEach((track) => track.stop())
  }
  function reset() {
    stop(current)
    if (recordingURL) URL.revokeObjectURL(recordingURL)
    recordingURL = ''
    action.onclick = back.onclick = null
    save.hidden = true
    save.removeAttribute('href')
    home.hidden = false
    task.hidden = true
    error()
    fileInput.value = ''
    $('.ci-drop').focus({ preventScroll: true })
  }
  function begin() {
    stop(current)
    const controller = new AbortController()
    current = { controller, signal: controller.signal, rows: [] }
    error()
    home.hidden = true
    task.hidden = false
    action.hidden = true
    action.disabled = false
    back.replaceChildren('Abbrechen')
    back.onclick = reset
    back.disabled = false
    $('blockquote').hidden = true
    $('.ci-time').textContent = ''
    task.classList.remove('ci-live')
    status('Datei wird gelesen', '', '')
    back.focus({ preventScroll: true })
    return current
  }
  function status(title, name, tip, graphic = AudioLines) {
    $('h3').textContent = title
    $('.ci-name').textContent = name
    $('.ci-tip').textContent = tip
    $('.ci-orb').replaceChildren(icon(graphic))
    progress.hidden = true
  }
  function button(label, fn, graphic) {
    action.replaceChildren(icon(graphic), label)
    action.hidden = false
    action.onclick = fn
  }
  function ready(job, label, partial = false) {
    const rows = job.rows
    stop(job)
    status(
      partial ? 'Teiltranskript' : 'Transkript bereit',
      label,
      rows.length +
        (rows.length === 1 ? ' Abschnitt' : ' Abschnitte') +
        ' · Namen und Spielminuten bitte prüfen.',
      Check,
    )
    $('.ci-time').textContent = ''
    $('blockquote').hidden = false
    $('blockquote').textContent = rows
      .slice(0, 3)
      .map((r) => r.text)
      .join(' ')
      .slice(0, 260)
    button(
      'Transkript übernehmen',
      async () => {
        action.disabled = true
        try {
          await onImport(rows, partial ? label + ' (Ausschnitt)' : label)
        } catch {
          error('Speichern fehlgeschlagen. Prüfe den freien Gerätespeicher.')
          action.disabled = false
        }
      },
      Check,
    )
    back.replaceChildren(
      icon(ArrowLeft),
      recordingURL ? 'Aufnahme verwerfen' : 'Zurück',
    )
    back.onclick = reset
  }

  async function transcribe(file, label) {
    const job = begin()
    const cancel = () => {
      if (!recordingURL) return reset()
      stop(job)
      status(
        'Aufnahme verfügbar',
        label,
        'Sichere die Aufnahme, bevor du zurückgehst.',
      )
      $('.ci-time').textContent = ''
      button('Erneut versuchen', () => transcribe(file, label), AudioLines)
      back.textContent = 'Aufnahme verwerfen'
      back.onclick = reset
    }
    back.onclick = cancel
    let failure =
      'Die Datei konnte nicht gelesen werden. Prüfe Format und Tonspur.'
    try {
      if (/\.(srt|vtt|txt)$/i.test(label)) {
        if (file.size > 12 * 1024 ** 2)
          throw new IngestError(
            'Die Textdatei ist zu groß. Bitte in Teile unter 12 MB aufteilen.',
          )
        job.rows = parseText(await file.text(), label)
      } else {
        const { duration, buffers, origin } = await audioSource(job, file)
        job.signal.throwIfAborted()
        failure =
          'Whisper konnte nicht starten. Prüfe die Internetverbindung für den Modelldownload oder versuche es am Computer.'
        status(
          'Whisper wird geladen',
          label,
          'Der erste Start benötigt eine Internetverbindung. Der Ton bleibt auf diesem Gerät.',
        )
        progress.hidden = false
        progress.removeAttribute('value')
        job.worker = new Worker(new URL('./worker.js', import.meta.url), {
          type: 'module',
        })
        await askWorker(job, { type: 'init', compact: ios }, (mb) => {
          $('.ci-time').textContent = mb + ' MB geladen'
        })
        job.signal.throwIfAborted()
        failure =
          'Die Tonspur konnte nicht vollständig verarbeitet werden. Versuche eine andere Datei oder einen Computer.'
        status(
          'Spiel wird transkribiert',
          label,
          'Lass das Fenster geöffnet. Bei ganzen Spielen kann die Verarbeitung länger dauern.',
        )
        progress.hidden = false
        const update = (t) => {
          if (duration > 0 && isFinite(duration))
            progress.value = Math.min(t / duration, 1)
          $('.ci-time').textContent =
            clock(t) +
            (duration > 0 && isFinite(duration) ? ' / ' + clock(duration) : '')
        }
        update(0)
        back.onclick = () =>
          job.rows.length ? ready(job, label, true) : cancel()
        for await (const { start, samples } of windows(buffers, origin)) {
          job.signal.throwIfAborted()
          const seconds = samples.length / RATE
          if (samples.some((x) => Math.abs(x) > 0.001)) {
            const segments = await askWorker(job, { type: 'audio', samples })
            job.signal.throwIfAborted()
            for (const { offset, text } of segments) {
              if (text)
                job.rows.push({
                  time: clock(start + Math.min(seconds, offset)),
                  text,
                })
            }
            if (job.rows.length) {
              $('blockquote').hidden = false
              $('blockquote').textContent = job.rows.at(-1).text
              back.textContent = 'Stoppen und bisherigen Text behalten'
            }
          }
          update(start + seconds)
        }
      }
      if (!job.rows.length)
        throw new IngestError(
          'Kein Text erkannt. Prüfe die Tonspur oder die Zeitmarken der Untertitel.',
        )
      if (current === job) ready(job, label)
    } catch (e) {
      if (current !== job) return
      if (job.rows.length) ready(job, label, true)
      else cancel()
      error(e instanceof IngestError ? e.message : failure)
    }
  }

  async function record(screen, video = false) {
    const job = begin()
    const label = video
      ? 'Spiel mit Bild und Ton'
      : screen
        ? 'Tab- oder Systemton'
        : 'Mikrofon'
    status(
      'Freigabe anfordern',
      label,
      video
        ? 'Wähle den Spiel-Tab und aktiviere die Audiofreigabe. Bild und Ton werden aufgezeichnet.'
        : screen
          ? 'Wähle die Quelle und aktiviere die Audiofreigabe. Nur der Ton wird gespeichert.'
          : 'Erlaube den Mikrofonzugriff im Browser.',
    )
    try {
      const stream = screen
        ? await navigator.mediaDevices.getDisplayMedia({
            video: video
              ? {
                  width: { ideal: 1280 },
                  height: { ideal: 720 },
                  frameRate: { ideal: 25 },
                }
              : true,
            audio: true,
          })
        : await navigator.mediaDevices.getUserMedia({
            audio: true,
            video: false,
          })
      if (current !== job) {
        stream.getTracks().forEach((t) => t.stop())
        return
      }
      job.stream = stream
      const tracks = stream.getAudioTracks()
      if (!tracks.length)
        throw new IngestError(
          'Kein Ton freigegeben. Wähle einen Browser-Tab und aktiviere die Audiofreigabe.',
        )
      if (video && !stream.getVideoTracks().length)
        throw new IngestError(
          'Kein Bild freigegeben. Bitte wähle den Spiel-Tab.',
        )
      const formats = video
        ? ['video/webm;codecs=vp8,opus', 'video/mp4', 'video/webm']
        : ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus']
      const mimeType = formats.find((t) => MediaRecorder.isTypeSupported(t))
      const recorder = new MediaRecorder(
        video ? stream : new MediaStream(tracks),
        {
          ...(mimeType && { mimeType }),
          audioBitsPerSecond: 64000,
          ...(video && { videoBitsPerSecond: 1500000 }),
        },
      )
      job.recorder = recorder
      const chunks = []
      const finish = () => {
        if (recorder.state === 'recording') recorder.stop()
      }
      stream
        .getTracks()
        .forEach((t) => t.addEventListener('ended', finish, { once: true }))
      let bytes = 0
      recorder.ondataavailable = ({ data }) => {
        if (data.size && current === job) {
          chunks.push(data)
          bytes += data.size
        }
      }
      recorder.onerror = () => {
        if (current === job) {
          reset()
          error('Aufnahme unterbrochen. Prüfe den Zugriff auf die Tonquelle.')
        }
      }
      recorder.onstop = () => {
        if (current !== job) return
        stop(job)
        if (!chunks.length) {
          reset()
          error('Kein Ton aufgezeichnet. Bitte erneut versuchen.')
          return
        }
        const type = chunks[0].type || recorder.mimeType
        const extension = type.includes('mp4')
          ? video
            ? 'mp4'
            : 'm4a'
          : type.includes('ogg')
            ? 'ogg'
            : 'webm'
        const name = label + '-' + Date.now() + '.' + extension
        const file = new Blob(chunks, { type })
        chunks.length = 0
        recordingURL = URL.createObjectURL(file)
        save.href = recordingURL
        save.download = name
        save.hidden = false
        task.classList.remove('ci-live')
        status(
          'Aufnahme bereit',
          label,
          'Die Aufnahme ist temporär. Sichere sie vor dem Schließen. Whisper liest nur die Tonspur.',
        )
        button('Jetzt transkribieren', () => transcribe(file, name), AudioLines)
        back.textContent = 'Verwerfen'
      }
      recorder.start(5000)
      task.classList.add('ci-live')
      status(
        'Aufnahme läuft',
        label,
        video
          ? 'Bild und Ton werden aufgezeichnet. Fenster geöffnet lassen und Speicherplatz beachten.'
          : 'Lass den Browser während der Aufnahme geöffnet.',
        video ? Video : Mic,
      )
      const start = Date.now()
      const tick = () => {
        $('.ci-time').textContent =
          clock((Date.now() - start) / 1000) +
          (video ? ' · ' + (bytes / 1e6).toFixed(1) + ' MB' : '')
      }
      tick()
      timer = setInterval(tick, 500)
      button('Aufnahme stoppen', finish, Square)
      back.textContent = 'Aufnahme verwerfen'
    } catch (e) {
      if (current !== job) return
      reset()
      error(
        e instanceof IngestError
          ? e.message
          : 'Aufnahme nicht gestartet. Prüfe die Freigabe und die verfügbare Tonquelle.',
      )
    }
  }

  function cleanup() {
    if (disposed) return
    disposed = true
    stop(current)
    if (recordingURL) URL.revokeObjectURL(recordingURL)
    root.remove()
    previous?.focus?.({ preventScroll: true })
  }
  function close() {
    if (
      (current?.recorder || recordingURL) &&
      !window.confirm(
        'Aufnahme schließen? Ungesicherte Aufnahmen gehen verloren.',
      )
    )
      return
    cleanup()
    onClose()
  }
  $('.ci-close').onclick = close
  $('.ci-drop').onclick = () => fileInput.click()
  $('.ci-drop').ondragover = (e) => e.preventDefault()
  $('.ci-drop').ondrop = (e) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file) transcribe(file, file.name)
  }
  fileInput.onchange = () => {
    const file = fileInput.files[0]
    if (file) transcribe(file, file.name)
  }
  $('.ci-mic').onclick = () => record(false)
  $('.ci-screen').onclick = () => record(true)
  $('.ci-video').onclick = () => record(true, true)
  root.onkeydown = (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation()
      close()
    }
    if (e.key === 'Tab') {
      const focusable = [
        ...root.querySelectorAll('button:not(:disabled),a[href]'),
      ].filter((n) => n.getClientRects().length)
      const edge = e.shiftKey ? focusable[0] : focusable.at(-1)
      if (document.activeElement === edge) {
        e.preventDefault()
        ;(e.shiftKey ? focusable.at(-1) : focusable[0]).focus()
      }
    }
  }
  $('.ci-close').focus({ preventScroll: true })
  return cleanup
}
