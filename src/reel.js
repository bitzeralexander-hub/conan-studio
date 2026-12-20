// The same 9:16 canvas is used for preview and recording. All reader UI stays in the DOM.
const faces = {
  upa: 658554,
  kane: 194165,
  diaz: 860914,
  bischof: 1286183,
  anton: 664970,
  ryerson: 659272,
  nusa: 1248482,
  baumgartner: 747718,
  nkunku: 704523,
}
const plans = {
  fcb: [
    [/^(dayot|upamecano|upa)$/, 'upa'],
    [/^(harry|kane)$/, 'kane'],
    [/^(innenverteidiger|bayernkapitän)$/, 'upa'],
    [/^(guckt|premiere|kapitän)$/, 'captain'],
    [/^d[ií]az$/, 'diaz'],
    [/^dreizehn$|^führung$/, 'opener'],
    [/^werder$/, 'chance'],
    [/^bischofs?$/, 'bischof'],
    [/^ecke$/, 'corner'],
    [/^(pfosten|kopfball|köpft)$/, 'header'],
    [/^(bundesligaspiel|zweihundertfünfzigsten)$/, 'captain'],
    [/^ehrlich$/, 'upa'],
  ],
  bvb: [
    [/^bvb$/, 'loss'],
    [/^antons?$/, 'anton'],
    [/^ryersons?$/, 'ryerson'],
    [/^doppelcrashout$/, 'referee'],
    [/^platzverweise$/, 'card'],
    [/^handspiel$/, 'card'],
    [/^nusa$/, 'nusa'],
    [/^baumgartners?$/, 'baumgartner'],
    [/^doppelpass$/, 'attack'],
    [/^nkunku$/, 'nkunku'],
    [/^haut$|^jubel$/, 'goal'],
    [/^dortmunder$/, 'defence'],
    [/^(neunzig|90)$/, 'stats'],
    [/^drei$/, 'miss'],
    [/^einbrüche$/, 'end'],
    [/^topspielgen$/, 'loss'],
    [/^überwintert$/, 'clear'],
  ],
}
export function cuesFor(id, text) {
  const words = text
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((s) => s.replace(/[^\p{L}\d]/gu, ''))
  const cues = []
  function cue(i, key) {
    const prev = cues.at(-1)
    if (prev?.key === key && i - prev.i < 8) return
    if (
      prev &&
      i - prev.i < 3 &&
      key !== 'out' &&
      faces[prev.key] &&
      !faces[key]
    )
      i = prev.i + 3
    if (prev && prev.i >= i) cues.pop()
    cues.push({ i, key })
  }
  words.forEach((word, i) => {
    if (word === 'mein' && words[i + 1] === 'name') {
      cue(i, 'out')
      return
    }
    if (cues.at(-1)?.key === 'out') return
    const key = plans[id].find(([re]) => re.test(word))?.[1]
    if (!key) return
    if (key === 'miss' && words[i + 1] !== 'metern') return

    if (key === 'defence' && words[i - 1] !== 'viele') return
    if (key === 'header' && word === 'pfosten' && words[i + 1] === 'upa') return
    if (id === 'fcb' && word === 'upa' && words[i + 1] === 'steigt') {
      cue(i, 'header')
      return
    }
    if (key === 'loss' && i > 2 && word === 'bvb') return
    cue(i, key)
  })
  if (cues[0]?.i <= 2 && cues[0].key !== 'out') cues[0].i = 0
  return cues
}
export function createReel(canvas, video, match, getState) {
  const ctx = canvas.getContext('2d', { alpha: false })
  const id = match.id,
    teams = id === 'fcb' ? ['fcb', 'svw'] : ['rbl', 'bvb']
  const assets = new Map()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  let cues = [],
    stopped = false,
    frame = 0,
    last = -100,
    track,
    dirty = true
  function load(key, path) {
    const img = new Image()
    assets.set(key, img)
    img.onload = () => {
      dirty = true
    }
    img.src = './' + path
    return img.decode().catch(() => {
      failed = true
    })
  }
  let failed = false
  const ready = Promise.all([
    ...teams.map((t) => load(t, t + '.png')),
    load('bg', id === 'fcb' ? 'munich.jpg' : 'leipzig.jpg'),
    ...[...new Set(plans[id].map((x) => x[1]))]
      .filter((k) => !['stats', 'clear'].includes(k))
      .map((k) =>
        load(
          k,
          'reel/' +
            (faces[k]
              ? faces[k] + '.png'
              : k + (id === 'fcb' ? '.jpg?v=2' : '.jpg')),
        ),
      ),
  ])
  const img = (k) => (assets.get(k)?.naturalWidth ? assets.get(k) : null)
  function cover(a, y, h) {
    const w = a.videoWidth || a.naturalWidth,
      v = a.videoHeight || a.naturalHeight
    const scale = Math.max(1080 / w, h / v),
      sw = 1080 / scale,
      sh = h / scale
    ctx.drawImage(a, (w - sw) / 2, (v - sh) / 2, sw, sh, 0, y, 1080, h)
  }
  function box(x, y, w, h, r) {
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, r)
    ctx.fill()
  }
  function label(t, x, y, size) {
    ctx.fillStyle = '#101115'
    ctx.font = '800 ' + size + 'px "Inter Variable", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(t, x, y)
  }
  function score() {
    const dim = ctx.createLinearGradient(0, 0, 0, 365)
    dim.addColorStop(0, '#0009')
    dim.addColorStop(1, '#0000')
    ctx.fillStyle = dim
    ctx.fillRect(0, 0, 1080, 365)
    teams.forEach((k, i) => {
      const a = img(k)
      if (!a) return
      const size = k === 'rbl' ? 328 : 238
      const scale = size / Math.max(a.width, a.height),
        w = a.width * scale,
        h = a.height * scale
      ctx.drawImage(a, (i ? 844 : 236) - w / 2, 191 - h / 2, w, h)
    })
    box(439, 121, 202, 140, 20)
    label(match.score, 540, 196, 91)
  }
  let mention = null
  function draw() {
    const { cursor, stage, following } = getState()
    const preview = stage === 'idle' || stage === 'request'
    ctx.fillStyle = '#0d1014'
    ctx.fillRect(0, 0, 1080, 1920)
    if (video.srcObject && video.readyState >= 2 && video.videoWidth)
      cover(video, 0, 1920)
    else if (img('bg')) {
      cover(img('bg'), 0, 1920)
      ctx.fillStyle = '#0d10148c'
      ctx.fillRect(0, 0, 1080, 1920)
    }
    const speech = following && !preview
    const position = speech ? cursor - 1 : cursor
    const cue = cues.findLast((x) => x.i <= position)
    const elapsed = mention ? performance.now() - mention.start : Infinity
    const showFace =
      speech &&
      mention &&
      elapsed < 3450 &&
      cue?.key !== 'out' &&
      (elapsed < 850 || !cue || cue.i < mention.cursor || faces[cue.key])
    const key = showFace
      ? mention.key
      : speech && faces[cue?.key]
        ? null
        : cue?.key
    canvas.dataset.cue = key || 'clear'
    if (key === 'out') return
    score()
    if (!showFace && (!cue || position - cue.i > 12)) return
    const a = img(key)
    if (key === 'stats') {
      box(145, 1330, 790, 158, 12)
      label('8', 212, 1394, 72)
      label('Schüsse aufs Tor', 540, 1394, 47)
      label('0', 868, 1394, 72)
      ctx.fillStyle = '#22bc45'
      ctx.fillRect(176, 1445, 345, 14)
      ctx.fillStyle = '#e3e5e9'
      ctx.fillRect(556, 1445, 345, 14)
    } else if (a && faces[key]) {
      const t =
        preview || reduced
          ? 1
          : Math.min(1, showFace ? elapsed / 155 : (cursor - cue.i) / 0.85)
      const rise = 1 - (1 - t) ** 3
      const size = 650
      ctx.drawImage(a, (1080 - size) / 2, 1920 - size * rise, size, size)
    } else if (a) {
      const h = (1080 * a.height) / a.width
      ctx.drawImage(a, 0, 1920 - h, 1080, h)
    }
  }
  function loop(now) {
    if (stopped) return
    frame = requestAnimationFrame(loop)
    const state = getState().stage
    if (
      state === 'review' ||
      state === 'saving' ||
      (state === 'paused' && !dirty)
    )
      return
    if (!dirty && now - last < 32) return
    if (!dirty && !video.srcObject && state !== 'running') return
    last = now
    dirty = false
    draw()
  }
  frame = requestAnimationFrame(loop)
  return {
    ready,
    get failed() {
      return failed
    },
    mention(key, cursor) {
      if (mention?.key === key && performance.now() - mention.start < 2800)
        return
      mention = { key, cursor, start: performance.now() }
      dirty = true
    },
    clearVoice() {
      mention = null
      dirty = true
    },
    setText(text) {
      cues = cuesFor(id, text)
      dirty = true
    },
    refresh() {
      dirty = true
    },
    capture(stream) {
      draw()
      const output = canvas.captureStream(30)
      track = output.getVideoTracks()[0]
      if (!track) throw Error('Keine Videospur')
      for (const a of stream.getAudioTracks()) output.addTrack(a)
      return output
    },
    release() {
      track?.stop()
      track = null
      dirty = true
    },
    destroy() {
      stopped = true
      cancelAnimationFrame(frame)
      track?.stop()
      assets.clear()
    },
  }
}
