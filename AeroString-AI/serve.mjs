// Offline localhost launcher for the prebuilt release, with no npm dependencies.
import { createServer } from 'node:http'
import { createReadStream, existsSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { extname, join, sep } from 'node:path'
const base = fileURLToPath(new URL('./dist/', import.meta.url))
if (!existsSync(join(base, 'index.html'))) throw Error('Run npm run build first')
const files = new Map(
  readdirSync(base, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => {
      const file = join(f.parentPath, f.name)
      return ['/' + file.slice(base.length).split(sep).join('/'), file]
    }),
)
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.css': 'text/css',
  '.wasm': 'application/wasm',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain',
}
createServer((req, res) => {
  const path = req.url.split('?')[0]
  const file = files.get(path === '/' ? '/index.html' : path)
  if (!file) {
    res.writeHead(404)
    res.end()
    return
  }
  res.writeHead(200, {
    'Content-Type': types[extname(file)] || 'application/octet-stream',
    'Permissions-Policy': 'camera=(self), microphone=()',
    'X-Content-Type-Options': 'nosniff',
  })
  createReadStream(file)
    .on('error', () => res.destroy())
    .pipe(res)
}).listen(4173, '127.0.0.1', () =>
  console.log('Aerostring is available at http://127.0.0.1:4173 — press Ctrl+C to stop'),
)

if (process.platform === 'win32') {
  const { execFile } = await import('node:child_process')
  setTimeout(() => execFile('explorer.exe', ['http://127.0.0.1:4173']), 600)
}
