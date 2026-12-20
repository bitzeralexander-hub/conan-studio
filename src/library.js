import './library.css'

let opening
async function db() {
  if (!opening)
    opening = new Promise((resolve, reject) => {
      const req = indexedDB.open('conan-studio-videos', 1)
      req.onupgradeneeded = () => {
        for (const key of ['videos', 'info', 'settings'])
          req.result.createObjectStore(key)
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    }).catch((err) => {
      opening = null
      throw err
    })
  return opening
}
async function run(stores, action, mode = 'readonly') {
  const database = await db()
  return new Promise((resolve, reject) => {
    const tx = database.transaction(stores, mode)
    const result = action((key) => tx.objectStore(key))
    tx.oncomplete = () => resolve(result?.result)
    tx.onabort = () => reject(tx.error)
  })
}
const directory = () =>
  run(['settings'], (store) => store('settings').get('folder'))
const all = async () =>
  (await run(['info'], (store) => store('info').getAll())).sort(
    (a, b) => b.date - a.date,
  )
async function put(file, title, date) {
  const id = file.name + '-' + file.size
  const info = { id, title, name: file.name, size: file.size, date }
  await run(
    ['videos', 'info'],
    (store) => {
      store('videos').put(file, id)
      store('info').put(info, id)
    },
    'readwrite',
  )
}
export async function archiveTake(file, title) {
  await put(file, title, Date.now())
  try {
    const folder = await directory()
    if (!folder) return 'In Meine Videos gespeichert'
    if ((await folder.queryPermission({ mode: 'readwrite' })) !== 'granted')
      return 'Nur im Browser · Ordner neu verbinden'
    const handle = await folder.getFileHandle(file.name, { create: true })
    const stream = await handle.createWritable()
    await stream.write(file)
    await stream.close()
    return 'In Meine Videos und im Ordner gespeichert'
  } catch {
    return 'Nur im Browser · Ordnerkopie fehlgeschlagen'
  }
}

export function library() {
  const dialog = document.createElement('dialog')
  dialog.className = 'video-library'
  dialog.setAttribute('aria-label', 'Meine Videos')
  dialog.innerHTML = `<section><div class="vl-head"><h2>Meine Videos</h2><button aria-label="Schließen">×</button></div>
  <p>Aufnahmen und Schnitte bleiben in diesem Browser. Beim Löschen der Websitedaten gehen sie verloren.</p>
  <div class="vl-actions"><button class="vl-add">Videos importieren</button><button class="vl-folder">Ordner verbinden</button></div>
  <input hidden type="file" multiple accept="video/*,.mov,.mp4,.webm">
  <p class="vl-note"></p><button class="vl-unlink" hidden>Ordner trennen</button><p role="status"></p><div class="vl-player" hidden><video playsinline controls></video><div><a>Herunterladen</a><button>Aus Videothek entfernen</button></div></div>
  <div class="vl-list"></div></section>`
  document.body.append(dialog)
  dialog.showModal()
  const $ = (s) => dialog.querySelector(s),
    list = $('.vl-list'),
    note = $('.vl-note'),
    status = $('[role=status]'),
    video = $('video'),
    player = $('.vl-player'),
    link = $('a'),
    input = $('input'),
    folderButton = $('.vl-folder')
  let url,
    current,
    busy = false,
    folder
  function reset() {
    video.pause()
    video.removeAttribute('src')
    video.load()
    if (url) URL.revokeObjectURL(url)
    url = current = null
    player.hidden = true
  }
  dialog.onclose = () => {
    reset()
    dialog.remove()
  }
  $('.vl-head button').onclick = () => dialog.close()
  dialog.oncancel = (e) => {
    if (busy) e.preventDefault()
  }
  function loading(value) {
    busy = value
    for (const button of dialog.querySelectorAll('button'))
      button.disabled = value
  }
  async function render() {
    const items = await all()
    list.replaceChildren()
    if (!items.length)
      list.textContent =
        'Noch keine Videos. Nimm deinen ersten Take auf oder importiere ältere Videos.'
    for (const item of items) {
      const row = document.createElement('button')
      row.innerHTML =
        '<span>▶</span><div><strong></strong><small></small></div>'
      row.querySelector('strong').textContent = item.title
      row.querySelector('small').textContent =
        new Date(item.date).toLocaleString('de-DE', {
          dateStyle: 'short',
          timeStyle: 'medium',
        }) +
        ' · ' +
        (item.size / 1e6).toFixed(1) +
        ' MB'
      row.onclick = async () => {
        reset()
        current = item
        try {
          const file = await run(['videos'], (s) => s('videos').get(item.id))
          if (current !== item) return
          if (!file) throw Error()
          url = URL.createObjectURL(file)
          video.src = link.href = url
          link.download = item.name
          player.hidden = false
          player.scrollIntoView({ block: 'nearest' })
          video.play().catch(() => {})
          for (const btn of list.children)
            btn.setAttribute('aria-pressed', String(btn === row))
        } catch {
          status.textContent =
            'Video nicht verfügbar. Bitte erneut importieren.'
        }
      }
      list.append(row)
    }
  }
  $('.vl-player button').onclick = async () => {
    if (
      !current ||
      !confirm(
        'Dieses Video aus dem Browser entfernen? Die Datei im Ordner bleibt erhalten.',
      )
    )
      return
    const id = current.id
    try {
      await run(
        ['info', 'videos'],
        (s) => {
          s('info').delete(id)
          s('videos').delete(id)
        },
        'readwrite',
      )
      reset()
      await render()
      status.textContent = 'Video entfernt.'
    } catch {
      status.textContent = 'Entfernen fehlgeschlagen.'
    }
  }
  $('.vl-unlink').onclick = async () => {
    try {
      await run(
        ['settings'],
        (s) => s('settings').delete('folder'),
        'readwrite',
      )
      folder = null
      hint()
      status.textContent = 'Ordner getrennt. Die Dateien bleiben erhalten.'
    } catch {
      status.textContent = 'Ordner konnte nicht getrennt werden.'
    }
  }
  function hint() {
    $('.vl-unlink').hidden = !folder
    folderButton.hidden = !window.showDirectoryPicker
    note.textContent = folderButton.hidden
      ? 'Lade wichtige Videos zusätzlich herunter.'
      : folder
        ? 'Ordner „' +
          folder.name +
          '“ · Neue Videos werden bei aktivem Schreibzugriff auch dort gesichert.'
        : 'Am Mac „Filme/Conan Studio“ verbinden, um die bisherigen Videos zu importieren und neue Takes zusätzlich dort zu sichern.'
    folderButton.textContent = folder
      ? 'Ordner aktualisieren'
      : 'Ordner verbinden'
  }
  async function ingest(files) {
    loading(true)
    let added = 0,
      failed = 0
    try {
      const ids = new Set((await all()).map((i) => i.id))
      for (const file of files) {
        if (
          !/\.(mp4|mov|m4v|webm)$/i.test(file.name) &&
          !file.type.startsWith('video/')
        )
          continue
        const id = file.name + '-' + file.size
        if (ids.has(id) || !file.size) continue
        status.textContent = 'Importiere ' + file.name
        try {
          await put(file, file.name, file.lastModified)
          ids.add(id)
          added++
        } catch {
          failed++
        }
      }
      await render()
      status.textContent =
        added +
        ' neu importiert' +
        (failed
          ? ' · ' + failed + ' fehlgeschlagen. Speicherplatz prüfen.'
          : '')
    } catch {
      status.textContent = 'Videothek nicht verfügbar. Browserspeicher prüfen.'
    } finally {
      loading(false)
      input.value = ''
    }
  }
  $('.vl-add').onclick = () => input.click()
  input.onchange = () => ingest([...input.files])
  dialog.ondragover = (e) => e.preventDefault()
  dialog.ondrop = (e) => {
    e.preventDefault()
    if (!busy) ingest([...e.dataTransfer.files])
  }
  folderButton.onclick = async () => {
    try {
      const chosen = await window.showDirectoryPicker({
        mode: 'readwrite',
        startIn: folder || 'videos',
      })
      loading(true)
      const files = []
      for await (const entry of chosen.values()) {
        if (entry.kind === 'file' && /\.(mp4|mov|m4v|webm)$/i.test(entry.name))
          files.push(await entry.getFile())
      }
      await run(
        ['settings'],
        (s) => s('settings').put(chosen, 'folder'),
        'readwrite',
      )
      folder = chosen
      hint()
      await ingest(files)
    } catch (err) {
      if (err.name !== 'AbortError')
        status.textContent =
          'Ordner nicht verfügbar. Nutze „Videos importieren“.'
    } finally {
      loading(false)
    }
  }
  hint()
  Promise.all([render(), directory()])
    .then(([, dir]) => {
      folder = dir
      hint()
    })
    .catch(() => {
      status.textContent = 'Kein Zugriff auf den Browserspeicher.'
    })
}
