/**
 * LIFE · the room bench: the flat and the tunnel drawn by the game's own code, with the Blender kit and without, at the
 * desk (1366×768, DPR 2, LOD0) and the phone (390×844, lite, LOD1). A JPEG and the draws and triangles of each.
 *   node scripts/life/blender/rooms/bench/run.mjs <out dir>
 * Software GL (SwiftShader): the counts are exact, a phone's milliseconds are not.
 */
import {build} from 'esbuild'
import {chromium} from 'playwright'
import {createServer} from 'node:http'
import {mkdirSync, readFileSync, writeFileSync, existsSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../..')
const out = process.argv[2] || '/tmp/life-room-bench'; mkdirSync(out, {recursive: true})
const stub = {name: 'stub', setup(b) { b.onResolve({filter: /^server-only$/}, () => ({path: 'server-only', namespace: 'stub'})); b.onLoad({filter: /.*/, namespace: 'stub'}, () => ({contents: 'export {}', loader: 'js'})) }}
const bundle = await build({entryPoints: [path.join(root, 'scripts/life/blender/rooms/bench/entry.ts')], bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2020', alias: {'@': root}, plugins: [stub], logLevel: 'error', define: {'process.env.NODE_ENV': '"production"'}, banner: {js: 'var process={env:{}};'}})
const html = `<!doctype html><meta charset=utf-8><style>html,body{margin:0;background:#000}canvas{display:block}</style><body><script>${bundle.outputFiles[0].text}</script>`
const MIME = {'.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary'}
const server = createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  if (u === '/') { res.writeHead(200, {'content-type': 'text/html'}); return res.end(html) }
  const f = path.join(root, 'public', path.normalize(u).replace(/^(\.\.[/\\])+/, ''))
  if (!f.startsWith(path.join(root, 'public')) || !existsSync(f)) { res.writeHead(404); return res.end() }
  res.writeHead(200, {'content-type': MIME[path.extname(f)] || 'application/octet-stream'}); res.end(readFileSync(f))
}).listen(0, '127.0.0.1')
await new Promise(r => server.once('listening', r))
const port = server.address().port
const browser = await chromium.launch({executablePath: process.env.BENCH_CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']})
const SCENES = (process.env.ROOMS || 'hta-1986:home:hapoel-tel-aviv:1986,hta-2005:home:hapoel-tel-aviv:2005,pao-1986:home:panathinaikos:1986,tunnel-ultras:tunnel:hapoel-tel-aviv:1986').split(',').map(s => s.split(':'))
const KITS = (process.env.KITS || '0,1').split(',').map(Number)
const TIERS = [{name: 'desk', w: 1366, h: 768, dpr: 2, lite: 0}, {name: 'phone', w: 390, h: 844, dpr: 1, lite: 1}].filter(t => !process.env.TIER || t.name === process.env.TIER)
const rep = []
for (const [name, room, club, year] of SCENES) for (const t of TIERS) for (const kit of KITS) {
  const page = await browser.newPage({viewport: {width: t.w, height: t.h}, deviceScaleFactor: t.dpr})
  const errors = []; page.on('pageerror', e => errors.push(String(e).slice(0, 200)))
  await page.goto(`http://127.0.0.1:${port}/?room=${room}&club=${club}&year=${year}&lite=${t.lite}&kit=${kit}&shop=${process.env.SHOP || 'club'}&view=${process.env.VIEW || 'ultras'}`)
  await page.waitForFunction(() => window.__bench?.ready, null, {timeout: 600000, polling: 500})
  const b = await page.evaluate(() => window.__bench)
  const file = `${kit ? 'after' : 'before'}-${name}-${t.name}-${t.w}x${t.h}.jpg`
  await page.screenshot({path: path.join(out, file), type: 'jpeg', quality: 82, timeout: 300000})
  rep.push({scene: name, tier: t.name, kit: !!kit, real: b.real, calls: b.calls, triangles: b.triangles, file, errors})
  console.log(JSON.stringify(rep.at(-1)))
  await page.close()
}
writeFileSync(path.join(out, 'room-bench.json'), JSON.stringify(rep, null, 1))
await browser.close(); server.close()
