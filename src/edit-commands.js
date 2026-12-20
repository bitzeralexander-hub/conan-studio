import { standard } from './motion.js'
const clamp = (n, min, max) => Math.max(min, Math.min(max, n))
const number = (n) => Number(n.replace(',', '.'))
const norm = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replaceAll('ß', 'ss')
const time = (n) => String(Number(n.toFixed(2))).replace('.', ',') + ' s'
const example =
  'Zum Beispiel „10 % größer“, „0,3 s später“ oder „alle Bilder weicher“.'

// Interpret only supported edits. Never execute user-entered code or send footage away.
export function planEdit(input, pictures, selected, titles, duration, isFace) {
  const s = norm(input.trim()).replace(/\bken[- ]burns\b/g, 'zoom')
  const all = /\b(alle|alles|samtliche|uberall|gesamt|gesamte)\b/.test(s)
  const named = pictures.filter((e) =>
    [e.key, norm(titles[e.key])].some((name) =>
      (' ' + s.replace(/[^a-z0-9]+/g, ' ') + ' ').includes(' ' + name + ' '),
    ),
  )
  const targets = all ? pictures : named.length ? named : [selected]
  const changes = [],
    messages = []
  const fade = /blend|fade|ubergang|weicher|softer|sanfter/.test(s)
  const zoom = /zoom|dynamisch|bewegung/.test(s)
  const pct = s.match(/(\d+(?:[.,]\d+)?)\s*(?:%|prozent)/)?.[1]
  const shift = s.match(
    /(\d+(?:[.,]\d+)?)\s*(?:sekunden?|sek\.?|s)?\s*(fruher|spater|langer|kurzer)\b/,
  )
  const resize = /grosser|kleiner|vergrosser|verkleiner/.test(s)
  const vertical = /hoher|oben|tiefer|unten/.test(s)
  const horizontal = /links|rechts|mittig|zentrier/.test(s)
  const hidden =
    /entfernen|entferne |verstecken|ausblenden komplett|komplett ausblenden|ganz weg/.test(
      s,
    )
  const show = /wieder zeigen|wieder anzeigen|einblenden wieder/.test(s)
  if (
    !s ||
    !(
      fade ||
      zoom ||
      shift ||
      resize ||
      vertical ||
      horizontal ||
      hidden ||
      show
    )
  )
    throw Error(example)
  if (
    !all &&
    !named.length &&
    Object.entries(titles).some(([k, title]) =>
      [k, norm(title)].some((n) => (' ' + s + ' ').includes(' ' + n + ' ')),
    )
  )
    throw Error('Dieses Motiv kommt in diesem Take nicht vor.')
  if (horizontal && targets.some((e) => !isFace(e.key)))
    throw Error(
      'Breite Fotos lassen sich nur nach oben oder unten verschieben.',
    )
  if (shift && all)
    throw Error('Wähle für eine Zeitänderung ein einzelnes Bild.')
  if (fade) {
    const values = [
      ...s
        .replace(shift?.[0] || '', '')
        .replace(/\d+(?:[.,]\d+)?\s*(%|prozent)/g, '')
        .matchAll(/\d+(?:[.,]\d+)?/g),
    ].map((m) => number(m[0]))
    if (values.some((n) => n < 0.1 || n > 0.5) || values.length > 2)
      throw Error('Bitte Blenden zwischen 0,1 und 0,5 Sekunden angeben.')
    const onlyIn = /einblend|fade in/.test(s) && !/ausblend|fade out/.test(s)
    const onlyOut =
      /ausblend|fade out/.test(s) && !/einblend|ein[- ]+und|fade in/.test(s)
    const a = values[0] ?? 0.3,
      b = values[1] ?? values[0] ?? 0.4
    if (!onlyOut) {
      changes.push((e) => (e.fadeIn = a))
      messages.push('Ein ' + time(a))
    }
    if (!onlyIn) {
      changes.push((e) => (e.fadeOut = b))
      messages.push('Aus ' + time(b))
    }
  }
  if (zoom) {
    const z = /ohne|kein|zoom aus|deaktivier/.test(s)
      ? 0
      : pct && !resize
        ? clamp(number(pct) / 100, 0, 0.2)
        : /weniger|sanft|dezent|ruhiger/.test(s)
          ? 0.03
          : /starker|mehr|dynamisch/.test(s)
            ? 0.1
            : standard.zoom
    changes.push((e) => (e.zoom = z))
    messages.push(z ? 'Zoom ' + Math.round(z * 1000) / 10 + ' %' : 'Zoom aus')
  }
  if (resize) {
    const delta =
      (pct ? number(pct) : 10) * (/kleiner|verkleiner/.test(s) ? -1 : 1)
    if (
      delta < 0 &&
      targets.some((e) => !isFace(e.key) && (e.offset.size ?? 1) <= 1)
    )
      throw Error(
        'Das Foto füllt bereits die ganze Breite. Verkleinern würde Ränder erzeugen.',
      )
    changes.push(
      (e) =>
        (e.offset.size = clamp(
          (e.offset.size ?? 1) * (1 + delta / 100),
          isFace(e.key) ? 0.6 : 1,
          1.45,
        )),
    )
    messages.push(delta > 0 ? 'Größer' : 'Kleiner')
  }
  if (horizontal || vertical) {
    const px = Number(s.match(/(\d+)\s*(?:px|pixel)/)?.[1] || 85)
    changes.push((e) => {
      if (vertical)
        e.offset.y = clamp(
          (e.offset.y || 0) + (/tiefer|unten/.test(s) ? px : -px),
          -850,
          0,
        )
      if (horizontal)
        e.offset.x = /mittig|zentrier/.test(s)
          ? 0
          : clamp((e.offset.x || 0) + (/links/.test(s) ? -px : px), -340, 340)
    })
    messages.push('Position geändert')
  }
  if (shift) {
    const n = number(shift[1]),
      way = shift[2]
    changes.push((e) => {
      if (way === 'langer' || way === 'kurzer')
        e.length = clamp(
          e.length + (way === 'langer' ? n : -n),
          0.1,
          duration - e.start,
        )
      else
        e.start = clamp(
          e.start + (way === 'spater' ? n : -n),
          0,
          duration - e.length,
        )
      e.order = Math.max(...pictures.map((p) => p.order || 0)) + 1
    })
    messages.push(
      time(n) +
        ' ' +
        {
          fruher: 'früher',
          spater: 'später',
          kurzer: 'kürzer',
          langer: 'länger',
        }[way],
    )
  }
  if (hidden || show) {
    changes.push((e) => (e.hidden = hidden))
    messages.push(hidden ? 'Entfernt' : 'Sichtbar')
  }
  const next = targets.map((e) => {
    const copy = structuredClone(e)
    changes.forEach((change) => change(copy))
    return copy
  })
  if (JSON.stringify(targets) === JSON.stringify(next))
    throw Error(
      'Keine Änderung möglich. Prüfe die Position oder die Zeitgrenze.',
    )
  return {
    targets,
    next,
    summary: [
      targets.length > 1 ? targets.length + ' Bilder' : titles[targets[0].key],
      ...messages,
    ].join(' · '),
  }
}
