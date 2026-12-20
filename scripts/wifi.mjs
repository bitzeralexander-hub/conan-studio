// HTTPS and ephemeral signaling for a trusted private Wi-Fi. Nothing is written to disk except the TLS key pair.
import { createServer } from 'node:https'
import { networkInterfaces, homedir } from 'node:os'
import { execFileSync } from 'node:child_process'
import {
  readFileSync,
  mkdirSync,
  existsSync,
  createReadStream,
  statSync,
} from 'node:fs'
import { join, extname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { WebSocketServer } from 'ws'
const dist = fileURLToPath(new URL('../dist/', import.meta.url))
const ip = networkInterfaces()[process.env.WIFI_INTERFACE || 'en0']?.find(
  (n) => n.family === 'IPv4',
)?.address
if (!ip || !/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip))
  throw Error('Kein privates WLAN verfügbar.')
const dir = join(homedir(), '.local/share/conan-wifi')
mkdirSync(dir, { recursive: true, mode: 0o700 })
const key = join(dir, ip + '-key.pem'),
  cert = join(dir, ip + '.pem')
if (!existsSync(key) || !existsSync(cert))
  execFileSync('mkcert', [
    '-key-file',
    key,
    '-cert-file',
    cert,
    ip,
    'localhost',
    '127.0.0.1',
  ])
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.wasm': 'application/wasm',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.gz': 'application/gzip',
  '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain',
}
const server = createServer(
  { key: readFileSync(key), cert: readFileSync(cert) },
  (req, res) => {
    const path = req.url.split('?')[0]
    if (
      !['GET', 'HEAD'].includes(req.method) ||
      !/^\/[a-zA-Z0-9_.\/-]*$/.test(path) ||
      path.includes('..')
    )
      return res.writeHead(404).end()
    const file = join(dist, path === '/' ? 'index.html' : path)
    const stat = statSync(file, { throwIfNoEntry: false })
    if (!stat?.isFile()) return res.writeHead(404).end()
    res.writeHead(200, {
      'Content-Type': types[extname(file)] || 'application/octet-stream',
      'Content-Length': stat.size,
      'Cache-Control': 'no-cache',
      'Referrer-Policy': 'no-referrer',
    })
    if (req.method === 'HEAD') return res.end()
    createReadStream(file)
      .on('error', () => res.destroy())
      .pipe(res)
  },
)
const rooms = new Map()
const sockets = new WebSocketServer({ noServer: true, maxPayload: 64000 })
server.on('upgrade', (req, socket, head) => {
  const m = req.url.match(/^\/pair\/([A-Za-z0-9_-]{43})\/(desk|phone)$/)
  if (
    !m ||
    req.headers.origin !== 'https://' + ip + ':8743' ||
    sockets.clients.size >= 24
  )
    return socket.destroy()
  const [, id, role] = m
  const room = rooms.get(id) || {}
  if (room[role]) return socket.destroy()
  sockets.handleUpgrade(req, socket, head, (ws) => {
    rooms.set(id, room)
    room[role] = ws
    const timer = setTimeout(() => ws.terminate(), 310000)
    ws.on('error', () => ws.terminate())
    ws.on('message', (body) =>
      room[role === 'desk' ? 'phone' : 'desk']?.send(body.toString()),
    )
    ws.on('close', () => {
      clearTimeout(timer)
      delete room[role]
      if (!room.desk && !room.phone) rooms.delete(id)
    })
  })
})
server.listen(8743, ip, () =>
  console.log('Conan Studio https://' + ip + ':8743/'),
)
