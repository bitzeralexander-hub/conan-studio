import { aliases } from './players.js'
import { original } from './original.js'
// German partial hypotheses are revised while speaking. Align their suffix to
// nearby script words and treat names as independent, reversible picture cues.
const names = {
  ...aliases,
  fcb: {
    upa: 'dayot upamecano upa opa',
    kane: 'harry kane kain käme keene ken',
    diaz: 'díaz diaz dias',
    bischof: 'bischof bischofs bischoff',
  },
  bvb: {
    anton: 'anton antons',
    ryerson: 'ryerson ryersons riese riesen reise reisen',
    nusa: 'nusa musa',
    baumgartner: 'baumgartner',
    nkunku: 'nkunku ku kuh kongo',
  },
}
const extras = {
  fcb: 'da jetzt mega kann er kein könig kenne key null vier bundesligaspiel tore',
  bvb: 'bevor bei ab wir in kunde kunden kuhn kung kuh und tabelle meister chance top spiel gen',
}
const tokens = (s) =>
  s
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .map((w) => w.replace(/[^\p{L}\d]/gu, ''))
const variants = {
  90: 'neunzig',
  1: 'eins',
  2: 'zwei',
  3: 'drei',
  4: 'vier',
  bundesligatore: 'bundesligaspiel',
  meisterchance: 'meister',
}
export function alignment(id, text) {
  const words = tokens(text)
  const lookup = new Map()
  for (const [key, forms] of Object.entries(names[id]))
    for (const form of forms.split(' ')) lookup.set(form, key)
  const norm = (w) => lookup.get(w) || variants[w] || w
  const script = words.map(norm)
  const grammar = JSON.stringify([
    ...new Set(
      [
        ...words,
        ...tokens(original[id].map((x) => x[1]).join(' ')),
        ...Object.values(names[id]).join(' ').split(' '),
        ...(extras[id] || '').split(' '),
        ...Object.values(variants),
        '[unk]',
      ].filter(Boolean),
    ),
  ])
  let previous = []
  return {
    grammar,
    update(phrase, cursor, final = false) {
      const heard = tokens(phrase).filter(Boolean)
      let from = 0
      while (from < heard.length && heard[from] === previous[from]) from++
      previous = final ? [] : heard
      let face = null
      for (let j = from; j < heard.length; j++) {
        const word = heard[j]
        const key = lookup.get(word)
        const near = script
          .slice(Math.max(0, cursor - 2), cursor + 8)
          .includes(key)
        const literal = names[id][key]
          ?.split(' ')
          .slice(0, key === 'upa' ? 3 : 2)
          .includes(word)
        if (
          key &&
          (near ||
            literal ||
            ['opa', 'dias', 'musa', 'bischoff'].includes(word) ||
            (['ku', 'kuh'].includes(word) && heard[j - 1] === 'mit'))
        )
          face = key
        const w =
          word === 'bevor' && script[cursor] === 'bvb' ? 'bvb' : norm(word)
        let best = -Infinity,
          at = -1
        for (let i = cursor; i < Math.min(script.length, cursor + 24); i++) {
          if (script[i] !== w) continue
          const distance = i - cursor
          let score = (key ? 8 : w.length >= 6 ? 4 : 2) - distance * 0.72
          if (distance > 1 && !key && w.length < 6) score -= 1.5
          for (let back = 1; back <= Math.min(i, j, 4); back++) {
            if (norm(heard[j - back]) === script[i - back]) score += 4 / back
          }
          if (score > best) {
            best = score
            at = i
          }
        }
        if (best >= 1) cursor = at + 1
      }
      return { cursor, face }
    },
  }
}

export function voiceEngine(onStatus) {
  let model,
    ctx,
    input,
    node,
    rec,
    timer,
    disposed = false,
    loading = false
  function load() {
    if (model || loading || disposed) return
    loading = true
    onStatus('loading')
    const fail = () => {
      clearTimeout(timer)
      if (!disposed) {
        stop()
        onStatus('failed')
      }
    }
    timer = setTimeout(fail, 60000)
    import('vosk-browser')
      .then(({ Model }) => {
        if (disposed) return
        model = new Model(new URL('./de-015.tar.gz', document.baseURI).href, -1)
        model.on('load', (event) => {
          clearTimeout(timer)
          if (!disposed) onStatus(event.result ? 'ready' : 'failed')
        })
        model.on('error', fail)
      })
      .catch(fail)
  }
  function stop() {
    if (node) {
      node.onaudioprocess = null
      node.disconnect()
      node = null
    }
    input?.disconnect()
    input = null
    rec?.remove()
    rec = null
    ctx?.close().catch(() => {})
    ctx = null
  }
  function start(stream, id, text, getState, onResult) {
    stop()
    try {
      const align = alignment(id, text)
      ctx = new AudioContext()
      const current = ctx
      const r = (rec = new model.KaldiRecognizer(ctx.sampleRate, align.grammar))
      const fail = () => {
        if (current === ctx) {
          stop()
          onStatus('failed')
        }
      }
      ctx.resume().catch(fail)
      input = ctx.createMediaStreamSource(stream)
      // A zero-filled output keeps the processing graph alive without playing back the microphone.
      node = ctx.createScriptProcessor(2048, 1, 1)
      node.onaudioprocess = (e) => {
        if (getState().stage !== 'running' || rec !== r) return
        try {
          r.acceptWaveform(e.inputBuffer)
        } catch {
          fail()
        }
      }
      input.connect(node)
      node.connect(ctx.destination)
      for (const event of ['partialresult', 'result'])
        r.on(event, ({ result }) => {
          const state = getState()
          if (state.stage !== 'running' || rec !== r) return
          const value = result?.partial ?? result?.text ?? ''
          onResult(
            align.update(value, Math.floor(state.cursor), event === 'result'),
          )
        })
      r.on('error', fail)
    } catch {
      stop()
      onStatus('failed')
    }
  }
  return {
    load,
    start,
    stop,
    destroy() {
      disposed = true
      clearTimeout(timer)
      stop()
      model?.terminate()
    },
  }
}
