import { archiveTake } from './library'
import { rearCamera } from './rear-camera.js'
import {
  createElement,
  X,
  Video,
  VideoOff,
  PencilLine,
  MessageSquareText,
  Images,
  SlidersHorizontal,
  Pause,
  Play,
  RotateCcw,
  Share,
  Download,
  Check,
  ChevronDown,
} from 'lucide'
import './prompter.css'
import { placement } from './placement'
import { voiceEngine } from './voice.js'
import { createReel } from './reel.js'

const clock = (seconds) =>
  [Math.floor(seconds / 60), Math.floor(seconds % 60)]
    .map((n) => String(n).padStart(2, '0'))
    .join(':')

function button(icon, label, action, withText = false) {
  const b = document.createElement('button')
  b.type = 'button'
  b.setAttribute('aria-label', label)
  b.title = label
  b.append(
    createElement(icon, { 'aria-hidden': 'true', width: 21, height: 21 }),
  )
  if (withText) b.append(label)
  b.addEventListener('click', action)
  return b
}

function cameraError(e) {
  if (!window.isSecureContext) return 'Kamera und Mikrofon benötigen HTTPS.'
  if (e.name === 'NotAllowedError')
    return 'Kamera und Mikrofon in den Website-Einstellungen erlauben.'
  if (e.name === 'OverconstrainedError') return 'Keine Rückkamera verfügbar.'
  if (e.name === 'NotFoundError')
    return 'Keine Kamera oder kein Mikrofon gefunden.'
  if (e.name === 'NotReadableError')
    return 'Kamera oder Mikrofon ist gerade belegt.'
  return 'Kamera und Mikrofon sind gerade nicht verfügbar.'
}

function newRecorder(stream) {
  for (const mimeType of [
    'video/mp4;codecs=avc1.42E028,mp4a.40.2',
    'video/mp4',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ]) {
    if (!MediaRecorder.isTypeSupported?.(mimeType)) continue
    try {
      return new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 8000000,
        audioBitsPerSecond: 160000,
      })
    } catch {
      /* Try the next supported container. */
    }
  }
  return new MediaRecorder(stream)
}

export function mountPrompter(
  el,
  { text = '', match, onClose, onSave, remote } = {},
) {
  const root = document.createElement('div')
  root.className = 'csp'
  root.setAttribute('role', 'dialog')
  root.setAttribute('aria-label', 'Teleprompter')
  root.setAttribute('aria-modal', 'true')
  root.innerHTML = `
    <video class="csp-live" muted playsinline autoplay disablepictureinpicture></video>
    <div class="csp-stage">
      <div class="csp-toolbar">
        <div class="csp-left"></div>
        <div class="csp-info"><button class="csp-follow" type="button" aria-label="Sprachsteuerung"></button><span class="csp-state"></span><span class="csp-time"></span></div>
        <div class="csp-right"></div>
      </div>
      <div class="csp-window"><div class="csp-script"></div></div>
      <div class="csp-frame"><canvas width="1080" height="1920" aria-label="Vorschau mit Spielszenen"></canvas></div>
      <div class="csp-count" role="status" hidden></div>
      <div class="csp-foot">
        <div class="csp-panel" hidden>
          <label>Tempo <output class="csp-wpm"></output><input type="range" min="70" max="260" step="5" value="155"></label>
          <label>Schrift <output class="csp-size"></output><input type="range" min="18" max="54" step="1" value="26"></label>
        </div>
        <div class="csp-message" role="status" hidden></div>
        <div class="csp-buttons"><div class="csp-aux"></div><button type="button" class="csp-start"><span></span></button><div class="csp-adjust"></div></div>
        <div class="csp-hint"></div>
      </div>
    </div>
    <div class="csp-editor" hidden>
      <div class="csp-editbar"><strong>Skript bearbeiten</strong></div>
      <textarea aria-label="Skript" placeholder="Deinen Text hier einfügen …" spellcheck="true"></textarea>
      <div class="csp-editinfo" role="status"></div>
    </div>
    <div class="csp-review" hidden>
      <div class="csp-reviewbar"><strong>Dein Take</strong></div>
      <video playsinline controls preload="metadata"></video>
      <div class="csp-file" role="status"></div>
      <div class="csp-actions"></div>
    </div>`
  el.append(root)
  const $ = (s) => root.querySelector(s)
  const live = $('.csp-live'),
    player = $('.csp-review video'),
    script = $('.csp-script')
  const [speed, size] = root.querySelectorAll('input')
  const editor = $('.csp-editor'),
    input = $('textarea'),
    start = $('.csp-start')
  const message = $('.csp-message'),
    panel = $('.csp-panel'),
    count = $('.csp-count')
  const originalFocus = document.activeElement
  const oldOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  let stage = 'idle',
    disposed = false,
    request = 0,
    stream,
    recorder,
    file,
    url,
    saved = false
  let words = [],
    cursor = 0,
    painted = -1,
    elapsed = 0,
    last = 0,
    raf = 0,
    countdown = 0
  let info = '',
    interrupted = '',
    wakeLock,
    lockPending = false

  const canvas = $('canvas')
  let voiceMode = true,
    voiceStatus = 'cold'
  const follow = $('.csp-follow')
  const following = () => !!stream && voiceMode && voiceStatus === 'ready'
  const engine = voiceEngine((status) => {
    voiceStatus = status
    if (status === 'failed') {
      voiceMode = false
      info = 'Spracherkennung nicht verfügbar. Das Lesetempo übernimmt.'
    }
    if (!disposed) render()
  })
  const reel = createReel(canvas, live, match, () => ({
    cursor,
    stage,
    following: following(),
    time: elapsed / 1000,
  }))
  follow.onclick = () => {
    if (!stream || voiceStatus === 'failed') return
    voiceMode = !voiceMode
    if (voiceMode) {
      engine.load()
      if (active() && following()) listen()
    } else engine.stop()
    reel.clearVoice()
    render()
  }
  function listen() {
    engine.start(
      stream,
      match.id,
      text,
      () => ({ cursor, stage }),
      (result) => {
        if (!following()) return
        cursor = result.cursor
        if (result.face) reel.mention(result.face, cursor)
        paint()
      },
    )
  }
  const compositing = typeof canvas.captureStream === 'function'
  let loaded = false
  reel.ready.then(() => {
    if (!disposed) {
      loaded = true
      render()
    }
  })
  const active = () => stage === 'running' || stage === 'paused'
  const estimate = (n = words.length) => Math.round((n * 60) / +speed.value)
  function showMessage(s) {
    message.textContent = s
    message.hidden = !s
  }

  function paint(force = false) {
    const n = Math.min(words.length, Math.floor(cursor))
    if (force || n !== painted) {
      if (n < painted) words.forEach((w) => w.classList.remove('read', 'now'))
      if (words[painted]) words[painted].classList.remove('now')
      for (let i = n < painted ? 0 : Math.max(0, painted); i < n; i++)
        words[i].classList.add('read')
      words[n]?.classList.add('now')
      const current = words[n] || words.at(-1)
      const width = script.parentElement.clientWidth
      const center = current ? current.offsetLeft + current.offsetWidth / 2 : 0
      const anchor = Math.min(
        width * 0.5,
        Math.max(width * 0.38, (current?.offsetWidth || 0) / 2 + 12),
      )
      script.style.transform =
        'translate3d(' + Math.round(anchor - center) + 'px,0,0)'
      painted = n
    }
    const timer =
      active() || stage === 'saving' ? clock(elapsed / 1000) : clock(estimate())
    if ($('.csp-time').textContent !== timer) $('.csp-time').textContent = timer
  }

  function setText(value) {
    reel.setText(value)
    text = value
    script.replaceChildren()
    words = (value.match(/\S+/gu) || []).map((token) => {
      const w = document.createElement('span')
      w.textContent = token
      script.append(w, ' ')
      return w
    })
    reset()
  }

  function reset() {
    reel.clearVoice()
    cursor = elapsed = 0
    painted = words.length
    paint(true)
  }

  function settings() {
    $('.csp-wpm').textContent = following()
      ? 'Folgt der Stimme'
      : speed.value + ' Wörter/min'
    $('.csp-size').textContent = size.value + ' px'
    root.style.setProperty('--csp-font', size.value + 'px')
    paint(true)
  }

  function tick(now) {
    if (stage !== 'running' || disposed) return
    const dt = Math.max(0, now - last)
    elapsed += dt
    if (!following())
      cursor = Math.min(words.length, cursor + (dt * +speed.value) / 60000)
    last = now
    paint()
    if (!recorder && cursor >= words.length) return stop()
    raf = requestAnimationFrame(tick)
  }

  async function keepAwake() {
    if (lockPending || wakeLock || !navigator.wakeLock) return
    lockPending = true
    try {
      const lock = await navigator.wakeLock.request('screen')
      if (disposed || !active()) await lock.release()
      else {
        wakeLock = lock
        lock.addEventListener('release', () => {
          if (wakeLock === lock) wakeLock = undefined
        })
      }
    } catch {
      /* Low-power mode can deny a screen lock. */
    } finally {
      lockPending = false
    }
  }

  function stopClock() {
    cancelAnimationFrame(raf)
    clearTimeout(countdown)
    wakeLock?.release().catch(() => {})
    wakeLock = undefined
  }

  function render() {
    remote?.state(stage)
    reel.refresh()
    root.dataset.stage = stage
    root.classList.toggle('has-camera', !!stream)
    const busy = stage === 'saving' || stage === 'request'
    const counting = stage === 'countdown'
    const idle = stage === 'idle' || stage === 'request'
    const ready = !!stream && !!window.MediaRecorder
    $('.csp-stage').hidden = stage === 'review' || !editor.hidden
    $('.csp-review').hidden = stage !== 'review'
    count.hidden = !counting
    edit.hidden = !idle
    close.disabled = stage === 'saving'
    close.title = recorder ? 'Aufnahme beenden' : 'Schließen'
    close.setAttribute('aria-label', close.title)
    $('.csp-state').textContent =
      {
        saving: 'Speichern',
        countdown: 'Bereit',
        request: 'Kamera',
        running: recorder ? 'REC' : 'Probe',
        paused: 'Pause',
      }[stage] || (ready ? 'Video' : 'Probe')
    const label = counting
      ? 'Abbrechen'
      : active()
        ? 'Stopp'
        : busy
          ? 'Bitte warten'
          : ready
            ? 'Aufnehmen'
            : 'Probe starten'
    const waiting = voiceMode && ready && voiceStatus !== 'ready'
    follow.disabled =
      !ready || counting || stage === 'saving' || voiceStatus === 'failed'
    follow.textContent = waiting ? 'Lädt …' : following() ? 'Stimme' : 'Tempo'
    follow.setAttribute('aria-pressed', String(following()))
    speed.disabled = following()
    $('.csp-wpm').textContent = following()
      ? 'Folgt der Stimme'
      : speed.value + ' Wörter/min'
    start.disabled = busy || !words.length || !loaded || (waiting && !active())
    if (remote && !stream) start.disabled = true
    start.setAttribute('aria-label', label)
    $('.csp-hint').textContent = !words.length
      ? 'Skript hinzufügen'
      : (remote ? 'iPhone · ' : '') + label
    $('.csp-aux').replaceChildren(
      active()
        ? stage === 'paused'
          ? resume
          : pause
        : stream
          ? cameraOff
          : cameraOn,
    )
    for (const b of [cameraOn, cameraOff]) b.disabled = busy || counting
    adjust.disabled = counting || stage === 'saving'
    if (counting || stage === 'saving') panel.hidden = true
    adjust.setAttribute('aria-expanded', String(!panel.hidden))
    if (!loaded) $('.csp-hint').textContent = 'Spielbilder laden …'
    const hint =
      !compositing && ready
        ? 'Nur Vorschau mit Bildern. Aufnahme ohne Einblendungen.'
        : reel.failed
          ? 'Einige Bilder fehlen. Bitte bei Bedarf neu laden.'
          : ''
    showMessage(
      idle
        ? info ||
            hint ||
            (waiting
              ? 'Sprachmodell lädt · 44 MB. Für festes Tempo oben auf „Lädt …“ tippen.'
              : '')
        : '',
    )
    paint(true)
  }

  function releaseCamera() {
    engine.stop()
    reel.release()
    request++
    stream?.getTracks().forEach((t) => {
      t.onended = null
      t.stop()
    })
    stream = undefined
    live.srcObject = null
  }

  async function getCamera() {
    if (disposed || active() || stage === 'saving') return
    releaseCamera()
    const ticket = request
    stage = 'request'
    info = remote
      ? 'iPhone wird verbunden …'
      : 'Rückkamera und Mikrofon erlauben oder ohne Kamera proben.'
    render()
    if (
      (!remote && !navigator.mediaDevices?.getUserMedia) ||
      !window.MediaRecorder
    ) {
      stage = 'idle'
      info = !window.isSecureContext
        ? cameraError({})
        : 'Videoaufnahme wird hier nicht unterstützt. Du kannst ohne Kamera proben.'
      return render()
    }
    try {
      const portrait = window.innerHeight > window.innerWidth
      if (remote && !remote.media.active) throw Error('offline')
      const captured = remote
        ? remote.media.clone()
        : await rearCamera({ portrait })
      if (disposed || request !== ticket) {
        captured.getTracks().forEach((t) => t.stop())
        return
      }
      stream = captured
      if (voiceMode) engine.load()
      for (const t of stream.getTracks())
        t.onended = () => {
          if (disposed || stream !== captured) return
          interrupted = 'Kamera oder Mikrofon wurde getrennt.'
          if (active() || stage === 'countdown') stop()
          releaseCamera()
          info = interrupted
          render()
        }
      // Camera feeds the portrait canvas. The reading text stays outside the recording.
      live.muted = true
      live.srcObject = captured
      await live.play()
      if (disposed || request !== ticket) return
      info = ''
    } catch (e) {
      if (disposed || request !== ticket) return
      releaseCamera()
      info = remote
        ? 'iPhone getrennt. Prompter schließen und neu verbinden.'
        : cameraError(e) + ' Probe ohne Kamera möglich.'
    }
    stage = 'idle'
    render()
  }

  function rehearse() {
    releaseCamera()
    stage = 'idle'
    info = ''
    render()
  }

  let rawRecorder, raw, events, closePlacement
  function present(chunks, type, edited = false) {
    clearFile()
    const ext = type.includes('webm') ? 'webm' : 'mp4'
    file = new File(chunks, 'Conan-' + Date.now() + '.' + ext, { type })
    url = URL.createObjectURL(file)
    saved = false
    player.src = url
    download.href = url
    download.download = file.name
    try {
      share.hidden =
        !navigator.share || !navigator.canShare?.({ files: [file] })
    } catch {
      share.hidden = true
    }
    $('.csp-file').textContent =
      interrupted ||
      ext.toUpperCase() +
        ' · ' +
        (file.size / 1e6).toFixed(1).replace('.', ',') +
        ' MB'
    const recording = file
    const base = $('.csp-file').textContent
    $('.csp-file').textContent = base + ' · Speichere …'
    archiveTake(
      recording,
      match.label + (edited ? ' · Schnitt' : ' · Aufnahme'),
    )
      .then((message) => {
        if (file !== recording) return
        saved = true
        $('.csp-file').textContent = base + ' · ' + message
      })
      .catch(() => {
        if (file === recording)
          $('.csp-file').textContent =
            base + ' · Speichern fehlgeschlagen. Bitte herunterladen.'
      })
  }
  function stopRaw() {
    if (rawRecorder && rawRecorder.state !== 'inactive') rawRecorder.stop()
  }
  function beginRaw() {
    raw = events = null
    byText.hidden = reposition.hidden = true
    reel.timeline.length = 0
    if (!compositing || !window.VideoEncoder || !window.VideoDecoder) return
    try {
      const source = newRecorder(stream)
      const parts = []
      source.ondataavailable = (e) => {
        if (e.data.size) parts.push(e.data)
      }
      source.onerror = () => {
        if (rawRecorder === source) rawRecorder = null
      }
      source.onstop = () => {
        if (disposed || rawRecorder !== source || !parts.length) return
        rawRecorder = null
        raw = new Blob(parts, { type: parts[0].type || source.mimeType })
        events = structuredClone(reel.timeline)
        byText.hidden = reposition.hidden = !events.some((e) => reel.img(e.key))
      }
      source.start()
      rawRecorder = source
    } catch {
      rawRecorder = null
    }
  }
  function begin() {
    if (stage !== 'countdown' || disposed) return
    interrupted = ''
    if (stream) {
      const chunks = []
      try {
        const take = newRecorder(compositing ? reel.capture(stream) : stream)
        recorder = take
        take.ondataavailable = (e) => {
          if (e.data.size) chunks.push(e.data)
        }
        take.onerror = () => {
          interrupted = 'Aufnahme unterbrochen. Bitte prüfe den Take.'
        }
        take.onstop = () => {
          if (disposed || recorder !== take) return
          stopClock()
          recorder = undefined
          stopRaw()
          releaseCamera()
          if (!chunks.length) {
            stage = 'idle'
            info = 'Kein Video aufgezeichnet. Bitte Kamera erneut starten.'
            reset()
            return render()
          }
          const type = (chunks[0].type || take.mimeType || 'video/mp4').split(
            ';',
          )[0]
          present(chunks, type)
          stage = 'review'
          render()
        }
        take.start()
        beginRaw()
      } catch {
        recorder = undefined
        rehearse()
        info =
          'Aufnahme konnte nicht starten. Versuche es erneut oder probe ohne Kamera.'
        return render()
      }
    }
    stage = 'running'
    last = performance.now()
    render()
    keepAwake()
    raf = requestAnimationFrame(tick)
  }

  function startCountdown() {
    if (following()) listen()
    reset()
    stage = 'countdown'
    let n = 3
    function step() {
      if (stage !== 'countdown' || disposed) return
      if (!n) return begin()
      count.textContent = String(n--)
      countdown = setTimeout(step, 1000)
    }
    step()
    render()
  }

  function togglePause() {
    if (!active()) return
    try {
      if (stage === 'running') {
        recorder?.pause()
        if (rawRecorder?.state === 'recording') rawRecorder.pause()
        stage = 'paused'
        cancelAnimationFrame(raf)
      } else {
        recorder?.resume()
        if (rawRecorder?.state === 'paused') rawRecorder.resume()
        stage = 'running'
        last = performance.now()
        keepAwake()
        raf = requestAnimationFrame(tick)
      }
      render()
    } catch {
      showMessage('Pause nicht verfügbar. Bitte Aufnahme stoppen.')
    }
  }

  function stop() {
    engine.stop()
    stopClock()
    if (recorder) {
      stage = 'saving'
      stopRaw()
      if (recorder.state !== 'inactive') recorder.stop()
    } else {
      stage = 'idle'
      reset()
    }
    render()
  }

  function clearFile() {
    player.pause()
    player.removeAttribute('src')
    player.load()
    if (url) URL.revokeObjectURL(url)
    url = file = undefined
    download.removeAttribute('href')
  }

  function discard() {
    return (
      !file ||
      saved ||
      confirm('Der Take wurde noch nicht gespeichert. Trotzdem verwerfen?')
    )
  }

  function quit() {
    if (recorder) return stop()
    if (!discard()) return
    cleanup()
    onClose?.()
  }

  const close = button(X, 'Schließen', quit)
  const edit = button(PencilLine, 'Skript bearbeiten', () => {
    input.value = text
    editor.hidden = false
    updateEditor()
    render()
    input.focus()
  })
  const cameraOff = button(VideoOff, 'Ohne Kamera proben', rehearse)
  const cameraOn = button(Video, 'Kamera aktivieren', getCamera)
  const pause = button(Pause, 'Pausieren', togglePause)
  const resume = button(Play, 'Fortsetzen', togglePause)
  script.addEventListener('click', (e) => {
    if (!active()) return
    const index = words.indexOf(e.target)
    if (index >= 0) {
      reel.clearVoice()
      cursor = index
      paint(true)
      reel.refresh()
    }
  })
  const adjust = button(SlidersHorizontal, 'Tempo und Schriftgröße', () => {
    panel.hidden = !panel.hidden
    adjust.setAttribute('aria-expanded', String(!panel.hidden))
  })
  const skip = button(VideoOff, 'Ohne Kamera proben', rehearse, true)
  $('.csp-left').append(close)
  $('.csp-right').append(edit)
  $('.csp-adjust').append(adjust)
  $('.csp-message').after(skip)
  skip.className = 'csp-skip'
  start.addEventListener('click', () => {
    if (stage === 'idle' && words.length) startCountdown()
    else if (active() || stage === 'countdown') stop()
  })
  speed.addEventListener('input', settings)
  size.addEventListener('input', settings)

  function updateEditor() {
    const n = input.value.match(/\S+/gu)?.length || 0
    save.disabled = !n
    $('.csp-editinfo').textContent = n + ' Wörter · ca. ' + clock(estimate(n))
  }
  input.addEventListener('input', updateEditor)
  const cancel = button(ChevronDown, 'Abbrechen', () => {
    editor.hidden = true
    render()
    edit.focus()
  })
  const save = button(
    Check,
    'Sichern',
    async () => {
      const next = input.value.trim()
      if (!next) return
      save.disabled = cancel.disabled = input.disabled = true
      try {
        await onSave?.(next)
        if (disposed) return
        editor.hidden = true
        setText(next)
        render()
        edit.focus()
      } catch {
        $('.csp-editinfo').textContent =
          'Text konnte nicht gespeichert werden. Bitte erneut versuchen.'
      } finally {
        save.disabled = cancel.disabled = input.disabled = false
      }
    },
    true,
  )
  $('.csp-editbar').prepend(cancel)
  $('.csp-editbar').append(save)
  function editTake(commandMode) {
    player.pause()
    closePlacement = placement({
      match,
      text,
      raw,
      timeline: events,
      commandMode,
      duration: Math.max(0.05, elapsed / 1000),
      onClose: () => {
        closePlacement = null
      },
      onApply: (blob, next) => {
        events = next
        present([blob], blob.type, true)
      },
    })
  }
  const reposition = button(
    Images,
    'Bilder bearbeiten',
    () => editTake(false),
    true,
  )
  const byText = button(
    MessageSquareText,
    'Per Text bearbeiten',
    () => editTake(true),
    true,
  )
  byText.className = 'csp-by-text'
  byText.hidden = reposition.hidden = true
  $('.csp-file').before(byText)
  $('.csp-reviewbar').append(reposition, button(X, 'Schließen', quit))
  const download = document.createElement('a')
  download.append(
    createElement(Download, { 'aria-hidden': 'true', width: 20, height: 20 }),
    'Download',
  )
  download.addEventListener('click', () => {
    saved = true
  })
  const share = button(
    Share,
    'Teilen',
    async () => {
      try {
        await navigator.share({ files: [file] })
        saved = true
      } catch (e) {
        if (e.name !== 'AbortError')
          $('.csp-file').textContent =
            'Teilen fehlgeschlagen. Nutze den Download.'
      }
    },
    true,
  )
  const retake = button(
    RotateCcw,
    'Erneut',
    () => {
      if (!discard()) return
      rawRecorder = raw = events = null
      clearFile()
      reset()
      getCamera()
    },
    true,
  )
  $('.csp-actions').append(retake, download, share)

  function background(event) {
    if (!document.hidden && event.type !== 'pagehide') return
    if (active() || stage === 'countdown') {
      interrupted = 'Aufnahme beim Verlassen der App beendet.'
      stop()
    }
    if (!remote && (stage === 'request' || stage === 'idle')) rehearse()
  }
  const relayout = () => paint(true)
  document.addEventListener('visibilitychange', background)
  window.addEventListener('resize', relayout)
  window.addEventListener('pagehide', background)
  const observer = new ResizeObserver(relayout)
  observer.observe(script)
  observer.observe(script.parentElement)

  function cleanup() {
    if (disposed) return
    disposed = true
    if (remote) remote.lost = null
    closePlacement?.()
    stopRaw()
    rawRecorder = raw = events = null
    engine.destroy()
    reel.destroy()
    observer.disconnect()
    window.removeEventListener('resize', relayout)
    window.removeEventListener('pagehide', background)
    document.removeEventListener('visibilitychange', background)
    stopClock()
    if (recorder && recorder.state !== 'inactive') recorder.stop()
    releaseCamera()
    clearFile()
    root.remove()
    document.body.style.overflow = oldOverflow
    originalFocus?.focus?.({ preventScroll: true })
  }

  if (remote) {
    root.classList.add('csp-remote')
    remote.lost = (message) => {
      if (disposed) return
      interrupted = message
      if (active() || stage === 'countdown') stop()
      releaseCamera()
      if (stage !== 'review' && stage !== 'saving') stage = 'idle'
      info = message + ' Prompter schließen und neu verbinden.'
      render()
    }
  }
  settings()
  setText(text || '')
  root.tabIndex = -1
  root.focus({ preventScroll: true })
  getCamera()
  return cleanup
}
