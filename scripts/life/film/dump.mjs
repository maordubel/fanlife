/** LIFE · the film kit: `node scripts/life/film/dump.mjs <out folder> [name ...]` writes the scenes of scenes.mjs as geometry for render.py. */
import {build} from 'esbuild'
import {chromium} from 'playwright'
import {createServer} from 'node:http'
import {existsSync, mkdirSync, openSync, readFileSync, statSync, writeFileSync, writeSync, closeSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {SCENES} from './scenes.mjs'

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../../..'), pub = path.join(root, 'public')
const [out, ...want] = process.argv.slice(2); if (!out) { console.error('usage: dump.mjs <out> [scene ...]'); process.exit(2) }
const all = process.env.SCENES ? JSON.parse(readFileSync(process.env.SCENES, 'utf8')) : SCENES, names = want.length ? want : Object.keys(all)
const js = (await build({entryPoints: [path.join(here, 'page.ts')], bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2022', alias: {'@': root}, nodePaths: [path.join(root, 'node_modules')], logLevel: 'error', tsconfig: path.join(root, 'tsconfig.json'), define: {'process.env.NODE_ENV': '"production"', 'process.env': '{}'}})).outputFiles[0].text
const MIME = {webp: 'image/webp', png: 'image/png', json: 'application/json', glb: 'model/gltf-binary', svg: 'image/svg+xml', wasm: 'application/wasm', js: 'text/javascript'}
const server = createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') { r.setHeader('content-type', 'text/html'); return r.end('<!doctype html><meta charset=utf-8><body><script src=/page.js></script>') } if (u === '/page.js') { r.setHeader('content-type', MIME.js); return r.end(js) } const f = path.join(pub, path.normalize(u)); if (!f.startsWith(pub) || !existsSync(f) || !statSync(f).isFile()) { r.statusCode = 404; return r.end() } r.setHeader('content-type', MIME[f.split('.').pop()] ?? 'application/octet-stream'); r.end(readFileSync(f)) })
await new Promise(r => server.listen(0, '127.0.0.1', r))
const browser = await chromium.launch({executablePath: process.env.BENCH_CHROME || undefined, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']})
await Promise.all(Array.from({length: Number(process.env.LANES || 2)}, async () => { for (let n; (n = names.shift());) {
  const page = await browser.newPage(), dir = path.join(out, n), t0 = Date.now(); mkdirSync(dir, {recursive: true})
  page.on('pageerror', e => console.log(n, 'page error', String(e).slice(0, 400))); page.on('console', m => { if (/image|no |skipped/.test(m.text())) console.log(n, m.text().slice(0, 200)) })
  await page.goto(`http://127.0.0.1:${server.address().port}/`)
  const meta = await page.evaluate(a => window.__dump(a), all[n]), fd = openSync(path.join(dir, 'geo.bin'), 'w')
  for (let a = 0; a < meta.size; a += 6e6) writeSync(fd, Buffer.from(await page.evaluate(([a, b]) => window.__part(a, b), [a, Math.min(meta.size, a + 6e6)]), 'base64'))
  closeSync(fd)
  for (const k of meta.images) writeFileSync(path.join(dir, `${k}.png`), Buffer.from((await page.evaluate(k => window.__image(k), k)).split(',')[1], 'base64'))
  writeFileSync(path.join(dir, 'geo.json'), JSON.stringify(meta)); console.log(n, `${meta.meshes.length} meshes`, `${(meta.size / 1e6).toFixed(1)} MB`, `${meta.images.length} images`, `${Math.round((Date.now() - t0) / 1000)} s`); await page.close()
} }))
await browser.close(); server.close()
