import { library } from './library'
import '@fontsource-variable/inter/index.css'
import '@fontsource/barlow-condensed/latin-700.css'
import './styles.css'
import { placement } from './placement'
import { topics } from './filters'
let topic = 'Alle'
import {
  createElement,
  NotebookPen,
  ArrowUpRight,
  Video,
  Copy,
  Download,
  Check,
  Plus,
  ChevronRight,
  ChevronDown,
  Search,
  Newspaper,
  MessageCircle,
  Clock3,
  ArrowRight,
  Info,
  Upload,
  Goal,
  ScrollText,
  RotateCcw,
  FileText,
  X,
  Trash2,
  AudioLines,
  LayoutGrid,
  Images,
  Mic,
  ArrowLeft,
} from 'lucide'
import { matches } from './matches'
import { original } from './original'
import { mountPrompter } from './prompter'
import { mountIngest } from './ingest'

const desktop = !(
  /iPhone|iPad|Android|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
)
const cameraLabel = desktop ? ' iPhone verbinden' : ' Mit Mac verbinden'
const app = document.querySelector('#app'),
  overlay = document.querySelector('#overlay')
const icon = (i, size = 20) =>
  createElement(i, {
    width: size,
    height: size,
    'aria-hidden': true,
    'stroke-width': 1.9,
  }).outerHTML
const esc = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const btn = (a, t, c = '', label = '') =>
  `<button data-a="${a}" class="${c}" ${label ? `aria-label="${label}"` : ''}>${t}</button>`
const ext = (url, t) =>
  `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(t)} ${icon(ArrowUpRight, 17)}</a>`
const key = () => 'cf2-' + m.id
let m = matches[0],
  view = 'games',
  tab = 'events',
  data,
  source = 'original',
  cleanup,
  toastTimer,
  query = '',
  page = 0
function notice(t) {
  const el = document.querySelector('#toast')
  el.textContent = t
  el.classList.add('visible')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => el.classList.remove('visible'), 2700)
}
function read() {
  data = { script: m.script, imports: [] }
  try {
    Object.assign(data, JSON.parse(localStorage.getItem(key()) || '{}'))
  } catch {
    notice('Lokaler Speicher ist nicht verfügbar.')
  }
  source = data.imports[0]?.id || 'original'
  query = ''
  topic = 'Alle'
  page = 0
}
function save() {
  try {
    localStorage.setItem(key(), JSON.stringify(data))
    return true
  } catch {
    notice('Speicher voll. Bitte den Text als Datei sichern.')
    return false
  }
}
const short = () => m.teams.map((t) => t.toUpperCase())
const title = () => short().join(' vs. ')
const duration = () =>
  Math.round(((data.script.trim().match(/\S+/g) || []).length * 60) / 155)
function header() {
  return `<header><div class="brand"><img src="./icon.svg" width="36" alt="">CONAN <span>STUDIO</span></div>
 <div class="tools">${btn('ingest', icon(Upload, 18) + ' Import', 'import')}${btn('help', icon(Info), 'round', 'Über das Studio')}</div></header>
 <details class="games-picker"><summary aria-label="Spiel wechseln, ${m.label}">${crests(m)}<span><small>Spiel wechseln</small>${m.label}</span>${icon(ChevronDown)}</summary>
 <div class="games-options">${[...matches]
   .sort((a, b) =>
     b.date
       .split('.')
       .reverse()
       .join('')
       .localeCompare(a.date.split('.').reverse().join('')),
   )
   .map(
     (x) =>
       `<button data-a="${x.id}" aria-current="${x === m}">${crests(x)}<span>${x.label}<small>${x.date.slice(0, 5)} · ${x.competition}</small></span><b>${x.score}</b></button>`,
   )
   .join('')}</div></details>`
}
function crests(x) {
  return `<span class="crests">${x.teams.map((k) => `<img alt="" src="./${k}.png">`).join('')}</span>`
}
function dismissMenu(e) {
  const menu = app.querySelector('.games-picker[open]')
  if (!menu) return
  if (e.key === 'Escape') {
    menu.open = false
    menu.querySelector('summary').focus()
  } else if (!menu.contains(e.target)) menu.open = false
}
document.addEventListener('pointerdown', dismissMenu)
document.addEventListener('focusin', dismissMenu)
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') dismissMenu(e)
})
function nav() {
  return `<nav>${[
    ['games', 'Spiele', LayoutGrid],
    ['transcript', 'Transkript', AudioLines],
    ['script', 'Skript', NotebookPen],
    ['camera', desktop ? 'Prompter' : 'Kamera', Video],
  ]
    .map(([a, t, i]) => btn(a, icon(i, 23) + t, a === view ? 'active' : ''))
    .join('')}</nav>`
}
function hero() {
  const team = (i, n) =>
    `<div class="team"><img src="./${short()[i].toLowerCase()}.png" alt="">${n}</div>`
  return `<div class="hero ${m.id}" style="--photo:url('${new URL(m.bg, document.baseURI).href}')"><div class="cap">${m.competition.toUpperCase()} <span>/</span> ${m.round.toUpperCase()}</div>
 <div class="score">${team(0, m.home)}<div class="result">${m.score}<small>ENDE</small></div>${team(1, m.away)}</div>
 <div class="venue">${m.date} &nbsp;·&nbsp; ${m.stadium}</div></div>`
}
function studio() {
  return `<div class="overview"><div>${hero()}<section class="story">
 <div class="label">${icon(ScrollText, 17)} ${m.excerpt ? 'SKRIPTENTWURF' : 'DEIN REEL'} <span>ca. ${duration()} Sek.</span></div>
 <h1>${m.headline}</h1><p>${m.summary}</p>
 ${m.clip ? `<div class="reference-links"><a class="reel-link" target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/shorts/${m.clip}">${icon(Video, 17)} YouTube ${icon(ArrowUpRight, 16)}</a><a class="reel-link" target="_blank" rel="noopener noreferrer" href="https://www.instagram.com/conan.furlong/reel/${m.instagram}/">Instagram ${icon(ArrowUpRight, 16)}</a></div>` : ''}
 <div class="row">${btn('camera', icon(Video) + cameraLabel, 'primary')}${btn('script', icon(NotebookPen) + ' Skript', 'secondary')}</div></section>
 ${btn('library', icon(Video, 24) + '<span>Meine Videos<small>Aufnahmen, Schnitte und Import</small></span>' + icon(ChevronRight), 'audio')}
 ${btn('placement', icon(Images, 24) + '<span>Bilder platzieren<small>Bilder verschieben und skalieren</small></span>' + icon(ChevronRight), 'audio')}
 ${btn(data.imports.length ? 'transcript' : 'ingest', icon(AudioLines, 24) + `<span>${data.imports.length ? 'Spieltranskript öffnen' : 'Kommentarton aufnehmen'}<small>${data.imports.length ? esc(data.imports[0].label) : 'Oder Spiel als Datei importieren'}</small></span>` + icon(ChevronRight), 'audio')}</div>
 <section class="research"><div class="tabs">${[
   ['events', 'Szenen', Goal],
   ['comments', 'Stimmen', MessageCircle],
   ['sources', 'Berichte', Newspaper],
 ]
   .map(([a, t, i]) => btn(a, icon(i, 16) + t, tab === a ? 'active' : ''))
   .join('')}</div>
 <div id="feed">${feed()}</div></section></div>`
}
function add(label, a) {
  return btn(a, icon(Plus, 19), 'round add', label + ' ins Skript übernehmen')
}
function feed() {
  if (tab === 'sources')
    return m.sources
      .map((x) => `<div class="link">${ext(x.url, x.title)}</div>`)
      .join('')
  if (tab === 'comments')
    return m.comments
      .map(
        (x, i) =>
          `<article><div><p>${esc(x.text)}</p>${ext(x.url, x.source)}</div>${add('Stimme', 'comment-' + i)}</article>`,
      )
      .join('')
  return m.events
    .map(
      (x, i) =>
        `<article><time>${x.time}</time><div><b>${x.title}</b><p>${x.text}</p></div>${add('Szene', 'event-' + i)}</article>`,
    )
    .join('')
}
function rows() {
  return (
    data.imports.find((x) => x.id === source)?.rows ||
    original[m.id].map(([n, text]) => ({
      time: '00:' + String(n).padStart(2, '0'),
      text,
    }))
  )
}
function list() {
  const lines = rows()
    .map((x, i) => ({ ...x, i }))
    .filter(
      (x) =>
        topics[topic].test(x.text) &&
        x.text.toLocaleLowerCase('de').includes(query.toLocaleLowerCase('de')),
    )
  const size = 60
  return (
    `<div class="count">${lines.length} Abschnitte ${lines.length > size ? '· Seite ' + (page + 1) + ' von ' + Math.ceil(lines.length / size) : ''}</div>` +
    lines
      .slice(page * size, (page + 1) * size)
      .map(
        (x) =>
          `<article><time>${esc(x.time)}</time><div><p>${esc(x.text)}</p>${source === 'original' ? '' : btn('fix-' + x.i, icon(NotebookPen, 15) + ' Korrigieren', 'correct')}</div>${add('Passage', 'line-' + x.i)}</article>`,
      )
      .join('') +
    `<div class="row">${page ? btn('prev', 'Zurück', 'secondary') : ''}${(page + 1) * size < lines.length ? btn('next', 'Weiter', 'secondary') : ''}</div>`
  )
}
function transcript() {
  return `<section class="panel"><div class="heading"><h1>Transkript</h1>${btn('download', icon(Download), 'round', 'Transkript herunterladen')}</div>
 <select aria-label="Transkript auswählen" id="source">${[...data.imports, { id: 'original', label: m.excerpt ? 'Conans Reel · Ausschnitt' : 'Conans Moderation · ' + (m.id === 'fcb' ? '26' : '65') + ' Sek.' }].map((x) => `<option value="${esc(x.id)}" ${x.id === source ? 'selected' : ''}>${esc(x.label)}</option>`).join('')}</select>
 <p class="hint">${source === 'original' ? (m.excerpt ? 'Ausschnitt aus Conans Instagram-Reel (' + m.excerpt + ' in der Bildschirmaufnahme). Zeiten ab Ausschnittbeginn. Der Skriptentwurf ist separat verfasst.' : 'Conans eigener Reel-Text, sprachlich bereinigt. Für das vollständige Spiel brauchst du den Kommentarton.') : 'Lokaler Import. Prüfe Spielernamen und Zeiten vor der Aufnahme.'}</p>
 <div class="row">${btn('ingest', icon(Mic) + ' Spiel aufnehmen oder laden', 'secondary')}${source === 'original' ? '' : btn('delete', icon(Trash2), 'round', 'Import löschen')}</div>
 <label class="find">${icon(Search)}<input type="search" value="${esc(query)}" placeholder="Spieler oder Szene suchen" aria-label="Transkript durchsuchen"></label>
 <div class="filter">${Object.keys(topics)
   .map((x) => btn(x, x, x === topic ? 'active' : ''))
   .join('')}</div><div id="lines">${list()}</div></section>`
}
function editor() {
  return `<section class="panel"><div class="heading"><h1>Dein Skript</h1>${btn('reset', icon(RotateCcw), 'round', 'Skript zurücksetzen')}${btn('copy', icon(Copy), 'round', 'Skript kopieren')}</div>
 <div class="label">${icon(Clock3, 16)} <strong id="duration">CA. ${duration()} SEK.</strong><span id="saved">Auf diesem Gerät</span></div>
 <textarea aria-label="Skript bearbeiten" id="draft" spellcheck="true" placeholder="Dein Einstieg …">${esc(data.script)}</textarea>
 <div class="row">${btn('camera', icon(Video) + cameraLabel, 'primary')}${btn('export', icon(Download), 'round', 'Skript sichern')}</div>
 <p class="hint">Über das Plus bei Szenen, Stimmen und im Transkript fügst du Text vor deiner Abschlussfrage ein.</p>
 ${btn('transcript', 'Zum Transkript ' + icon(ArrowRight, 17), 'textbtn')}</section>`
}
function render(top = true) {
  app.innerHTML =
    header() +
    (view === 'games'
      ? studio()
      : view === 'transcript'
        ? transcript()
        : editor()) +
    nav()
  if (top) scrollTo(0, 0)
}
function close() {
  const clean = cleanup
  cleanup = null
  clean?.()
  overlay.replaceChildren()
  overlay.hidden = true
  app.inert = false
  document.body.classList.remove('lock')
}
function open(mode) {
  document.querySelector('#toast').classList.remove('visible')
  if (mode === 'camera' && desktop && !data.script.trim()) {
    view = 'script'
    render()
    notice('Schreib zuerst deinen Text.')
    return
  }
  overlay.hidden = false
  app.inert = true
  document.body.classList.add('lock')
  if (mode === 'camera') {
    const startPrompter = (remote) =>
      mountPrompter(overlay, {
        remote,
        match: m,
        text: data.script,
        onClose: close,
        onSave: (t) => {
          data.script = t
          save()
          render(false)
        },
      })
    if (desktop) {
      let canceled = false,
        stopDesk,
        stopPrompter
      cleanup = () => {
        canceled = true
        stopPrompter?.()
        stopDesk?.()
      }
      overlay.innerHTML =
        '<section class="panel help"><p>WLAN-Verbindung wird vorbereitet …</p></section>'
      import('./wifi.js')
        .then(({ desk }) => {
          if (canceled) return
          overlay.replaceChildren()
          stopDesk = desk(overlay, close, (remote) => {
            stopPrompter = startPrompter(remote)
          })
        })
        .catch(() => {
          if (!canceled) {
            close()
            notice('WLAN-Modul konnte nicht geladen werden.')
          }
        })
    } else {
      overlay.innerHTML = `<section class="panel help phone-pair" role="dialog" aria-label="Mit Mac verbinden">
        <div class="heading"><h1>Mit Mac verbinden</h1>${btn('close', icon(X), 'round', 'Schließen')}</div>
        <p>Der Teleprompter läuft auf dem Mac. Dein iPhone liefert Bild und Ton.</p>
        <ol><li>Am Mac das Spiel wählen und auf <b>iPhone verbinden</b> klicken.</li><li>Im selben WLAN mit der iPhone-Kamera den QR-Code am Mac scannen.</li><li>In Safari Rückkamera und Mikrofon erlauben. Die Aufnahme am Mac starten.</li></ol>
        <details><summary>Ohne Mac aufnehmen</summary>${btn('solo', 'Nur auf diesem Gerät starten', 'secondary')}</details>
      </section>`
      overlay.querySelector('[data-a=close]').onclick = close
      overlay.querySelector('[data-a=solo]').onclick = () => {
        if (!data.script.trim()) {
          close()
          view = 'script'
          render()
          notice('Schreib zuerst deinen Text.')
          return
        }
        overlay.replaceChildren()
        cleanup = startPrompter()
      }
    }
  }
  if (mode === 'ingest')
    cleanup = mountIngest(overlay, {
      matchTitle: title(),
      onClose: close,
      onImport: (lines, label) => {
        if (!lines.length) return notice('Keine Sprache erkannt.')
        source = crypto.randomUUID()
        data.imports.unshift({
          id: source,
          label: label || 'Spielaufnahme',
          rows: lines,
        })
        save()
        query = ''
        topic = 'Alle'
        page = 0
        view = 'transcript'
        close()
        render()
      },
    })
  if (mode === 'help') {
    overlay.innerHTML = `<section class="panel help"><div class="heading"><h1>Conan Studio</h1>${btn('close', icon(X), 'round', 'Schließen')}</div>
 <p>Wähle ein Spiel. Übernimm Szenen mit + ins Skript oder lade den Kommentarton unter Import. Für eine ganze Partie empfiehlt sich ein Computer. Für die WLAN-Aufnahme wählst du Spiel und Skript am Mac.</p>
 <p>Am Mac „iPhone verbinden“ wählen. Im selben WLAN den Code mit dem iPhone scannen und in Safari Rückkamera und Mikrofon erlauben. Safari offen lassen und die Aufnahme am Mac starten. Nach dem Stopp die Datei am Mac sichern.</p>
 <p>In Safari über Teilen und „Zum Home-Bildschirm“ installieren. Für den Einzelmodus wähle „Mit Mac verbinden“ und dann „Ohne Mac aufnehmen“. Im Modus „Stimme“ erkennt das Studio Spielernamen und folgt deinem gesprochenen Text. Die Erkennung läuft lokal und reagiert leicht verzögert. Tippe auf „Stimme“, um auf festes Tempo zu wechseln. Tippe während der Aufnahme auf ein sichtbares Wort, um dort weiterzumachen. Nur das Hochformatbild und der Mikrofonton werden gespeichert.</p>
 <p>Skripte und importierte Texte bleiben im jeweiligen Browser. Sichere Aufnahmen und Exporte über „Dateien“. Es gibt keine automatische Synchronisierung.</p>
 <h2>Bildnachweise</h2><p>Archivbilder der Stadien, im Layout beschnitten und abgedunkelt.</p>
 ${ext('https://commons.wikimedia.org/wiki/File:Allianz_Arena_during_a_match_between_Bayern_Munich_and_1860_Munich.jpg', 'München · Tobias Kage')} ${ext('https://creativecommons.org/licenses/by-sa/3.0/', 'CC BY-SA 3.0')}
 ${ext('https://commons.wikimedia.org/wiki/File:Red_Bull_Arena_Inside3.JPG', 'Leipzig · Jacktd')} ${ext('https://creativecommons.org/licenses/by-sa/3.0/de/', 'CC BY-SA 3.0 DE')}
 <p>Spielerporträts von FotMob. Standbilder aus Conans Leipzig-Reel und dem Bayern-Schnitt mit Bildern von Getty Images und imago über den FC Bayern sowie der Sportschau. Nutzungsrechte vor Veröffentlichung prüfen.</p>
 <p>Weitere Spielbilder stammen aus den verlinkten Berichten der Sportschau (Getty Images), von Eintracht Frankfurt und Borussia Dortmund. Die Originalvideos findest du unter Berichte.</p>
 <p>Vereinswappen von Wikimedia Commons und FotMob. Alle Marken gehören ihren jeweiligen Inhabern.</p></section>`
    overlay.querySelector('button').onclick = close
  }
}
function download(t, name) {
  const link = document.createElement('a')
  link.download = title() + ' ' + name + '.txt'
  link.href = URL.createObjectURL(
    new Blob([t], { type: 'text/plain;charset=utf-8' }),
  )
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}
app.addEventListener('input', (e) => {
  if (e.target.id === 'draft') {
    data.script = e.target.value
    document.querySelector('#duration').textContent =
      'CA. ' + duration() + ' SEK.'
    document.querySelector('#saved').textContent = save()
      ? 'Lokal gespeichert'
      : 'Nicht gespeichert'
  }
  if (e.target.type === 'search') {
    query = e.target.value
    page = 0
    document.querySelector('#lines').innerHTML = list()
  }
})
app.addEventListener('change', (e) => {
  if (e.target.id === 'source') {
    source = e.target.value
    query = ''
    topic = 'Alle'
    page = 0
    render()
  }
})
app.addEventListener('click', async (e) => {
  const b = e.target.closest('button')
  if (!b) return
  const a = b.dataset.a
  if (!a) return
  if (Object.hasOwn(topics, a)) {
    topic = a
    page = 0
    for (const x of b.parentNode.children) x.classList.toggle('active', x === b)
    document.querySelector('#lines').innerHTML = list()
    return
  }
  const game = matches.find((x) => x.id === a)
  if (game) {
    m = game
    const url = new URL(location.href)
    url.searchParams.delete('take')
    url.searchParams.set('game', a)
    history.replaceState(null, '', url)
    read()
    render()
    app.querySelector('.games-picker summary').focus({ preventScroll: true })
    return
  }
  if (['games', 'script', 'transcript'].includes(a)) {
    view = a
    render()
    return
  }
  if (['events', 'sources', 'comments'].includes(a)) {
    tab = a
    render(false)
    return
  }
  if (a === 'library') return library()
  if (a === 'placement') {
    document.body.classList.add('lock')
    placement({
      match: m,
      text: data.script,
      onClose: () => document.body.classList.remove('lock'),
    })
    return
  }
  if (['camera', 'ingest', 'help'].includes(a)) {
    open(a)
    return
  }
  if (
    a === 'reset' &&
    confirm('Den Entwurf durch das ursprüngliche Skript ersetzen?')
  ) {
    data.script = m.script
    save()
    render()
  }
  if (a === 'copy') {
    try {
      await navigator.clipboard.writeText(data.script)
      notice('Skript kopiert')
    } catch {
      document.querySelector('#draft').select()
      notice('Text markiert. Wähle Kopieren.')
    }
  }
  if (a === 'download')
    download(
      rows()
        .map((x) => x.time + ' ' + x.text)
        .join('\n'),
      'Transkript',
    )
  if (a === 'export') download(data.script, 'Skript')
  if (a === 'delete' && confirm('Dieses Transkript vom Gerät löschen?')) {
    data.imports = data.imports.filter((x) => x.id !== source)
    save()
    read()
    render()
  }
  if (a === 'prev' || a === 'next') {
    page += a === 'next' ? 1 : -1
    render()
  }
  if (a.startsWith('fix-')) {
    const row = rows()[Number(a.slice(4))]
    const dialog = document.createElement('dialog')
    dialog.className = 'correction'
    dialog.innerHTML = `<form method="dialog"><h2>Passage korrigieren</h2><time>${esc(row.time)}</time><textarea required aria-label="Passage korrigieren"></textarea><div class="row"><button value="cancel" formnovalidate>Abbrechen</button><button class="primary" value="save">Speichern</button></div></form>`
    const input = dialog.querySelector('textarea')
    input.value = row.text
    dialog.onclose = () => {
      if (dialog.returnValue === 'save' && input.value.trim()) {
        row.text = input.value.trim().replace(/\s+/g, ' ')
        if (save()) notice('Transkript aktualisiert')
        document.querySelector('#lines').innerHTML = list()
      }
      dialog.remove()
    }
    app.append(dialog)
    dialog.showModal()
    input.focus()
    return
  }
  if (a.includes('-')) {
    const [kind, i] = a.split('-')
    const t =
      kind === 'event'
        ? m.events[i].text
        : kind === 'line'
          ? rows()[i].text
          : m.comments[i].text
    if (data.script.includes(t)) {
      notice('Schon im Skript')
      return
    }
    const end = data.script.lastIndexOf('Mein Name ist Conan')
    data.script =
      end < 0
        ? [data.script, t].join('\n\n').trim()
        : [data.script.slice(0, end).trim(), t, data.script.slice(end)]
            .join('\n\n')
            .trim()
    if (save()) notice('Ins Skript übernommen')
    b.innerHTML = icon(Check)
    if (view === 'games')
      document.querySelector('.story .label span').textContent =
        'ca. ' + duration() + ' Sek.'
  }
})
const direct = new URLSearchParams(location.search).get('take')
const selected = matches.find((x) => x.id === direct)
const cameraCode = location.hash.match(/^#camera=([a-zA-Z0-9_-]{43}\.[01])$/)
const receiverPath = location.pathname + '?mode=camera'
if (cameraCode) {
  history.replaceState(null, '', receiverPath)
  import('./wifi.js')
    .then(({ phone }) => phone(app, cameraCode[1]))
    .catch(() => {
      app.textContent =
        'Verbindung nicht verfügbar. Bitte den QR-Code erneut scannen.'
    })
} else if (
  new URLSearchParams(location.search).get('mode') === 'camera' ||
  location.hash.startsWith('#camera=')
) {
  app.innerHTML =
    '<section class="panel phone-pair"><h1>Kamera neu verbinden</h1><p>Am Mac „Neuer Code“ wählen oder den Prompter neu öffnen. Den QR-Code mit der iPhone-Kamera scannen. Der Teleprompter bleibt auf dem Mac.</p></section>'
} else {
  m =
    selected ||
    matches.find(
      (x) => x.id === new URLSearchParams(location.search).get('game'),
    ) ||
    matches[0]
  read()
  render()
  if (selected) open('camera')
}

// Safari can reuse the camera tab when only the pairing fragment changes.
window.addEventListener('hashchange', () => {
  if (
    location.hash.startsWith('#camera=') &&
    location.search === '?mode=camera'
  )
    location.reload()
})
