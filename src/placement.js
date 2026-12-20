import { planEdit } from './edit-commands.js'
import { players } from './players.js'
import { createReel, imageKeys, readPositions } from './reel'
import './placement.css'

const titles = {
  upa: 'Upamecano',
  kane: 'Kane',
  diaz: 'Díaz',
  bischof: 'Bischof',
  ...Object.fromEntries(Object.entries(players).map(([k, v]) => [k, v[1]])),
  prague: 'Bayern gegen Slavia',
  cup: 'Frankfurter Jubel',
  turn: 'BVB gegen Bayer',
  ryerson: 'Ryerson',
  nusa: 'Nusa',
  baumgartner: 'Baumgartner',
  nkunku: 'Nkunku',
  captain: 'Kapitän',
  opener: 'Führung',
  chance: 'Konter',
  corner: 'Ecke',
  header: 'Kopfball',
  loss: 'Dortmund',
  referee: 'Schiedsrichter',
  card: 'Platzverweis',
  attack: 'Angriff',
  goal: 'Jubel',
  defence: 'Abwehr',
  miss: 'Torchance',
  end: 'Abpfiff',
}
const clamp = (v, min, max) => Math.max(min, Math.min(max, v))
const seconds = (t) => t.toFixed(1).replace('.', ',') + ' s'

export function placement({
  match,
  text,
  raw,
  timeline,
  commandMode = false,
  duration,
  onClose,
  onApply,
}) {
  const dialog = document.createElement('dialog')
  dialog.className = 'placement'
  dialog.innerHTML = `<section class="pl-shell">
 <header><button aria-label="Abbrechen">×</button><strong>${commandMode ? 'Schnitt per Text' : 'Bilder platzieren'}</strong><button class="pl-save">${raw ? 'Übernehmen' : 'Sichern'}</button></header>
 <main><div class="pl-frame"><canvas width="1080" height="1920"></canvas><div class="pl-target" tabindex="0" role="button" aria-label="Bild verschieben"><span>✥</span><button class="pl-size" aria-label="Bildgröße ändern" type="button">↗</button></div></div></main>
 <div class="pl-tools"><div class="pl-caption"><strong></strong><button>Zurücksetzen</button></div>
 <div class="pl-strip"><button aria-label="Vorheriges Bild">‹</button><div class="pl-list"></div><button aria-label="Nächstes Bild">›</button></div>
 <div class="pl-time" hidden><div class="pl-track"><div class="pl-clip" tabindex="0" role="slider" aria-label="Einblendung verschieben"></div></div></div>
 <form class="pl-prompt" hidden>
 <div class="pl-presets"><button type="button">Alle weicher</button><button type="button">Mehr Zoom</button><button type="button">Etwas höher</button><button type="button">0,2 s später</button></div>
 <div class="pl-entry"><input type="text" autocomplete="off" maxlength="220" aria-label="Änderungswunsch" placeholder="z. B. Alle Bilder 0,3 s ausblenden"><button type="submit">Testen</button></div>
 <div class="pl-feedback" role="status"></div>
 <div class="pl-controls"><button type="button" class="pl-play">Vorschau</button><button type="button" class="pl-undo" disabled>Rückgängig</button></div>
 </form>
 <div class="pl-status" role="status">Bilder werden geladen …</div></div></section>`
  document.body.append(dialog)
  dialog.showModal()
  const $ = (s) => dialog.querySelector(s),
    canvas = $('canvas'),
    frame = $('.pl-frame'),
    target = $('.pl-target'),
    handle = $('.pl-size'),
    list = $('.pl-list'),
    status = $('.pl-status'),
    save = $('.pl-save'),
    reset = $('.pl-caption button'),
    clip = $('.pl-clip'),
    track = $('.pl-track')
  const video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  video.preload = 'auto'
  const clean = raw ? URL.createObjectURL(raw) : null
  if (clean) video.src = clean
  const reel = createReel(canvas, video, match)
  const positions = readPositions(match.id)
  const events = raw
    ? structuredClone(timeline)
    : imageKeys(match.id, text).map((key) => ({ key }))
  events.forEach((e, i) => {
    e.offset ??= { ...positions[e.key] }
    if (raw)
      e.length ??= Math.max(0, (events[i + 1]?.start ?? duration) - e.start)
  })
  const pictures = events.filter((e) => titles[e.key] && (!raw || e.length > 0))
  let selected,
    box,
    closed = false,
    busy = false,
    conversion,
    order = Math.max(0, ...events.map((e) => e.order || 0))
  const prompt = $('.pl-prompt'),
    field = prompt.querySelector('input'),
    feedback = $('.pl-feedback'),
    undo = $('.pl-undo'),
    play = $('.pl-play')
  const history = []
  let playing = false,
    raf = 0
  prompt.hidden = !commandMode
  dialog.classList.toggle('by-text', commandMode)
  function stopPreview() {
    playing = false
    cancelAnimationFrame(raf)
    video.pause()
    play.textContent = 'Vorschau'
    target.hidden = !!selected?.hidden
  }
  async function preview() {
    if (!selected || busy || closed) return
    if (playing) {
      stopPreview()
      draw()
      return
    }
    const end = Math.min(duration, selected.start + selected.length + 0.55)
    video.currentTime = Math.max(0, selected.start - 0.18)
    playing = true
    target.hidden = true
    play.textContent = 'Pause'
    function step() {
      if (!playing || closed || busy) return
      reel.renderAt(events, video.currentTime)
      if (video.ended || video.currentTime >= end) {
        stopPreview()
        seek()
        return
      }
      raf = requestAnimationFrame(step)
    }
    try {
      await video.play()
      step()
    } catch {
      stopPreview()
      draw()
    }
  }
  play.onclick = preview
  for (const chip of prompt.querySelectorAll('.pl-presets button'))
    chip.onclick = () => {
      field.value = chip.textContent
      field.focus()
    }
  function refreshList() {
    pictures.forEach((e, i) => {
      list.children[i].dataset.time = e.hidden ? 'Aus' : seconds(e.start)
    })
  }
  prompt.onsubmit = (e) => {
    e.preventDefault()
    if (!selected || busy) return
    try {
      const plan = planEdit(
        field.value,
        pictures,
        selected,
        titles,
        duration,
        reel.isFace,
      )
      stopPreview()
      history.push({
        targets: plan.targets,
        old: structuredClone(plan.targets),
        focus: selected,
      })
      undo.disabled = false
      plan.targets.forEach((item, i) => Object.assign(item, plan.next[i]))
      choose(plan.targets.includes(selected) ? selected : plan.targets[0])
      refreshList()
      feedback.textContent = plan.summary
      field.value = ''
      field.blur()
      preview()
    } catch (error) {
      feedback.textContent = error.message
    }
  }
  undo.onclick = () => {
    stopPreview()
    const previous = history.pop()
    if (!previous) return
    previous.targets.forEach((item, i) => {
      for (const key of Object.keys(item)) delete item[key]
      Object.assign(item, previous.old[i])
    })
    undo.disabled = !history.length
    choose(previous.focus)
    refreshList()
    feedback.textContent = 'Änderung zurückgenommen'
  }
  save.disabled = true
  function close() {
    if (closed) return
    closed = true
    stopPreview()
    conversion?.cancel().catch(() => {})
    video.removeAttribute('src')
    video.load()
    if (clean) URL.revokeObjectURL(clean)
    reel.destroy()
    dialog.close()
    dialog.remove()
    onClose()
  }
  dialog.oncancel = (e) => {
    e.preventDefault()
    close()
  }
  $('header button').onclick = close
  function draw() {
    if (!selected || closed || busy || playing) return
    target.hidden = !!selected.hidden
    box = reel.compose(selected.key, selected.offset)
    if (selected.hidden) reel.compose('clear')
    if (!box) return
    Object.assign(target.style, {
      left: box.x / 10.8 + '%',
      top: box.y / 19.2 + '%',
      width: box.w / 10.8 + '%',
      height: box.h / 19.2 + '%',
    })
    $('.pl-caption strong').textContent =
      titles[selected.key] + (raw ? ' · ' + seconds(selected.start) : '')
    const percent = Math.round((selected.offset.size ?? 1) * 100) + '%'
    handle.title = 'Größe ändern · ' + percent
    handle.setAttribute('aria-label', 'Bildgröße ändern · ' + percent)
    handle.dataset.size = percent
    status.textContent = raw
      ? 'Bild oder Zeitbalken ziehen · ↗ Größe ändern'
      : box.w === 1080
        ? 'Foto vertikal ziehen · ↗ Ausschnitt zoomen'
        : 'Bild ziehen · ↗ Größe ändern'
    if (raw) {
      const button = list.children[pictures.indexOf(selected)]
      button.dataset.time = selected.hidden ? 'Aus' : seconds(selected.start)
      button.title = titles[selected.key] + ' · ' + button.dataset.time
      button.setAttribute('aria-label', button.title)
      clip.style.left = (100 * selected.start) / duration + '%'
      clip.style.width = (100 * selected.length) / duration + '%'
      clip.setAttribute('aria-valuenow', selected.start.toFixed(2))
      clip.setAttribute('aria-valuemax', String(duration - selected.length))
    }
  }
  function seek() {
    if (raw && video.readyState >= 1)
      video.currentTime = selected.start + Math.min(0.35, selected.length / 2)
    draw()
  }
  video.onloadedmetadata = () => {
    if (selected) seek()
  }
  video.onseeked = video.onloadeddata = draw
  const back = $('.pl-strip > button:first-child'),
    next = $('.pl-strip > button:last-child')
  back.onclick = () => choose(pictures[pictures.indexOf(selected) - 1])
  next.onclick = () => choose(pictures[pictures.indexOf(selected) + 1])
  function choose(e) {
    if (!e) return
    stopPreview()
    back.disabled = e === pictures[0]
    next.disabled = e === pictures.at(-1)
    selected = e
    for (const [i, b] of [...list.children].entries())
      b.setAttribute('aria-pressed', String(pictures[i] === e))
    list.children[pictures.indexOf(e)].scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
    })
    seek()
  }
  reel.ready.then(() => {
    if (closed) return
    if (reel.failed || !pictures.length) {
      status.textContent = 'Keine Bilder verfügbar.'
      return
    }
    for (const e of pictures) {
      const b = document.createElement('button')
      if (raw) b.dataset.time = seconds(e.start)
      b.title = titles[e.key] + (raw ? ' · ' + seconds(e.start) : '')
      b.setAttribute('aria-label', b.title)
      const thumb = reel.img(e.key).cloneNode()
      thumb.alt = ''
      thumb.draggable = false
      b.append(thumb)
      b.onclick = () => choose(e)
      list.append(b)
    }
    $('.pl-time').hidden = !raw
    status.hidden = commandMode
    if (commandMode)
      feedback.textContent = 'Bild ziehen · ↗ Größe ändern · oder Text eingeben'
    save.disabled = false
    choose(pictures[0])
  })
  function move(x, y) {
    if (!box) return
    const limit = (1080 - box.w) / 2
    const dx = clamp(Math.round(x), -limit, limit)
    selected.offset = {
      ...selected.offset,
      x: box.w === 1080 ? 0 : Math.abs(dx) < 9 ? 0 : dx,
      y: clamp(Math.round(y), 350 + box.h - 1920, 0),
    }
    draw()
  }
  function shift(start) {
    selected.start = clamp(start, 0, duration - selected.length)
    selected.order = ++order
    seek()
    if (
      pictures.some(
        (e) =>
          e !== selected &&
          selected.start < e.start + e.length &&
          e.start < selected.start + selected.length,
      )
    )
      status.textContent = 'Bei Überschneidungen liegt dieses Bild vorne.'
  }
  function rememberSelection() {
    if (commandMode) {
      history.push({
        targets: [selected],
        old: [structuredClone(selected)],
        focus: selected,
      })
      undo.disabled = false
    }
  }
  function resize(value) {
    const size = clamp(value, reel.isFace(selected.key) ? 0.6 : 1, 1.45)
    const w = reel.isFace(selected.key) ? size * 650 : 1080
    const h = w === 1080 ? 768 : w
    const offset = selected.offset
    offset.size = size
    offset.x = clamp(offset.x || 0, (w - 1080) / 2, (1080 - w) / 2)
    offset.y = clamp(offset.y || 0, h + 350 - 1920, 0)
    draw()
  }
  function draggable(el, temporal) {
    let drag
    el.onpointerdown = (e) => {
      if (!selected || busy || !e.isPrimary || e.button !== 0) return
      if (playing) stopPreview()
      el.setPointerCapture(e.pointerId)
      drag = {
        x: e.clientX,
        y: e.clientY,
        resizing: e.target === handle,
        size: selected.offset.size ?? 1,
        start: selected.start,
        dx: selected.offset.x || 0,
        dy: selected.offset.y || 0,
      }
    }
    el.onpointermove = (e) => {
      if (!drag || !el.hasPointerCapture(e.pointerId)) return
      const x = e.clientX - drag.x,
        y = e.clientY - drag.y
      if (!drag.moved && (x || y)) {
        rememberSelection()
        drag.moved = true
      }
      if (drag.resizing) {
        resize(drag.size + ((x - y) * 1080) / (frame.clientWidth * 800))
      } else if (temporal)
        shift(drag.start + (x / track.clientWidth) * duration)
      else
        move(
          drag.dx + (x * 1080) / frame.clientWidth,
          drag.dy + (y * 1920) / frame.clientHeight,
        )
    }
    el.onlostpointercapture = () => (drag = null)
    el.onkeydown = (e) => {
      if (!selected || busy || !e.key.startsWith('Arrow')) return
      if (playing) stopPreview()
      rememberSelection()
      e.preventDefault()
      const dx = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft'),
        dy = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp')
      if (e.target === handle)
        resize((selected.offset.size ?? 1) + (dx - dy) * 0.05)
      else if (temporal) shift(selected.start + dx * 0.1)
      else
        move(
          (selected.offset.x || 0) + dx * 12,
          (selected.offset.y || 0) + dy * 12,
        )
    }
  }
  draggable(target, false)
  draggable(clip, true)
  reset.onclick = () => {
    if (!selected) return
    stopPreview()
    rememberSelection()
    selected.offset = {}
    for (const k of ['zoom', 'fadeIn', 'fadeOut', 'hidden']) delete selected[k]
    if (commandMode) feedback.textContent = 'Auswahl zurückgesetzt'
    if (raw) {
      const original = timeline[events.indexOf(selected)]
      selected.start = original.start
      selected.order = original.order || 0
    }
    seek()
  }
  save.onclick = async () => {
    if (!selected || busy) return
    if (!raw) {
      for (const e of pictures) positions[e.key] = e.offset
      try {
        localStorage.setItem(
          'conan-layout-' + match.id,
          JSON.stringify(positions),
        )
        close()
      } catch {
        status.textContent = 'Speichern nicht möglich. Browserspeicher prüfen.'
      }
      return
    }
    if (commandMode && field.value.trim()) {
      prompt.requestSubmit()
      return
    }
    stopPreview()
    busy = true
    prompt.hidden = true
    status.hidden = false
    save.disabled = true
    $('.pl-tools').inert = true
    target.hidden = true
    status.textContent = 'Video wird vorbereitet …'
    let input
    try {
      const {
        Input,
        BlobSource,
        ALL_FORMATS,
        Output,
        Mp4OutputFormat,
        BufferTarget,
        Conversion,
      } = await import('mediabunny')
      if (closed) return
      input = new Input({ source: new BlobSource(raw), formats: ALL_FORMATS })
      const output = new Output({
        format: new Mp4OutputFormat(),
        target: new BufferTarget(),
      })
      conversion = await Conversion.init({
        input,
        output,
        video: {
          codec: 'avc',
          bitrate: 8000000,
          processedWidth: 1080,
          processedHeight: 1920,
          process(sample) {
            reel.renderAt(events, sample.timestamp, sample)
            return canvas
          },
        },
      })
      if (
        closed ||
        !conversion.isValid ||
        conversion.discardedTracks.length ||
        conversion.utilizedTracks.length < 2
      )
        throw Error('Spuren fehlen')
      conversion.onProgress = (p) =>
        (status.textContent =
          'Video wird erstellt · ' + Math.round(p * 100) + ' %')
      await conversion.execute()
      if (closed) return
      conversion = null
      onApply(new Blob([output.target.buffer], { type: 'video/mp4' }), events)
      close()
    } catch (err) {
      if (closed) return
      console.warn('Videoexport', err)
      busy = false
      save.disabled = false
      $('.pl-tools').inert = false
      prompt.hidden = !commandMode
      target.hidden = false
      draw()
      status.textContent =
        'Export fehlgeschlagen. Dein bisheriger Take bleibt erhalten.'
    } finally {
      input?.dispose()
    }
  }
  return close
}
