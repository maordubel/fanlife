/**
 * LIFE · the entry probe (owner's report, Panathinaikos 21.12.2026: "the entry flickers and takes a long time to load"):
 * the real district and the full city on a running frame loop in headless Chromium (SwiftShader, the CPU throttled to a
 * phone's), reporting the longest main-thread task, the longest frame gap, when the facades and the full city arrive and
 * whether the city fades in or jumps in. Software GL: compare one commit with another on the same machine.
 *
 *   node scripts/life/city/entry-probe.mjs                       # panathinaikos, lite and high, CPU ×4
 *   PROBE_CLUBS=hapoel-tel-aviv PROBE_CPU=1 PROBE_MS=9000 BENCH_CHROME=/path/to/chrome node scripts/life/city/entry-probe.mjs
 *   PROBE_NOWIDE=1 ...                                           # the district alone (what the full city adds is the difference)
 *   PROBE_WIDE=lib/life/rush-render/look/wideCity.before.ts ...   # measure another wideCity.ts (an older commit's copy)
 */
import {build} from 'esbuild'
import {chromium} from 'playwright'
import {createServer} from 'node:http'
import {readFileSync, existsSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
const clubs = (process.env.PROBE_CLUBS || 'panathinaikos').split(',')
const cpu = Number(process.env.PROBE_CPU || 4), ms = Number(process.env.PROBE_MS || 8000)
const TOWN = {'hapoel-tel-aviv': 'tlv', panathinaikos: 'ath'}
const swap = process.env.PROBE_WIDE ? path.resolve(root, process.env.PROBE_WIDE) : null
const plugins = [{name: 'stub', setup(b) {
  b.onResolve({filter: /^server-only$/}, () => ({path: 'server-only', namespace: 'stub'}))
  b.onLoad({filter: /.*/, namespace: 'stub'}, () => ({contents: 'export {}', loader: 'js'}))
  if (swap) b.onResolve({filter: /look\/wideCity$/}, () => ({path: swap}))
}}]
const bundle = await build({entryPoints: [path.join(root, 'scripts/life/city/bench/entry-probe.ts')], bundle: true, write: false, format: 'iife',
  platform: 'browser', target: 'es2020', alias: {'@': root}, plugins, logLevel: 'error', define: {'process.env.NODE_ENV': '"production"'}, banner: {js: 'var process={env:{}};'}})
const html = `<!doctype html><meta charset=utf-8><style>html,body{margin:0;background:#000}canvas{display:block}</style><body><script>${bundle.outputFiles[0].text}</script>`
const MIME = {'.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg'}
const server = createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  if (u === '/') { res.writeHead(200, {'content-type': 'text/html'}); return res.end(html) }
  const f = path.join(root, 'public', path.normalize(u).replace(/^(\.\.[/\\])+/, ''))
  if (!f.startsWith(path.join(root, 'public')) || !existsSync(f)) { res.writeHead(404); return res.end() }
  res.writeHead(200, {'content-type': MIME[path.extname(f)] || 'application/octet-stream'}); res.end(readFileSync(f))
}).listen(0, '127.0.0.1')
await new Promise(r => server.once('listening', r))
const base = `http://127.0.0.1:${server.address().port}/`
const browser = await chromium.launch({executablePath: process.env.BENCH_CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']})
const out = {cpu, ms, wide: swap ? path.relative(root, swap) : 'current', runs: []}
try {
  for (const club of clubs) for (const lite of [true, false]) {
    const id = JSON.parse(readFileSync(path.join(root, 'club-packs', club, 'identity.json'), 'utf8'))
    const page = await browser.newPage({viewport: {width: 390, height: 844}})
    const errors = []; page.on('pageerror', e => errors.push(String(e).slice(0, 300)))
    await page.goto(base, {waitUntil: 'load'})
    if (cpu > 1) { const s = await page.context().newCDPSession(page); await s.send('Emulation.setCPUThrottlingRate', {rate: cpu}) }
    const r = await page.evaluate(o => window.__probe.run(o), {noWide: process.env.PROBE_NOWIDE === '1', club, town: TOWN[club] || 'other', year: 1995, lite, w: 390, h: 844, ms,
      policy: id.colorPolicy?.legacyRules ?? [], rivals: id.colorPolicy?.rivalForbiddenColors ?? id.rivalForbiddenColors ?? []})
    out.runs.push({club, lite, ...r, errors})
    await page.close()
  }
} finally { await browser.close(); server.close() }
console.log(JSON.stringify(out, null, 1))
