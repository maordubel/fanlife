/**
 * LIFE · the city bench: pictures and weight of a real district in seconds, not a 45-minute CI build.
 * Bundles scripts/life/city/bench/entry.ts with esbuild (the game's own dressDistrict), serves public/ on a local port,
 * opens headless Chromium (SwiftShader), and for every viewpoint writes a JPEG plus draw calls, triangles and the CPU cost of submitting a frame
 * (firstMs includes shader compiles).
 *
 *   npm run life:city-bench                                   # both pilot cities, day, high
 *   BENCH_VIEWS=route,over npm run life:city-bench           # only the walk and the look over the district
 *   BENCH_CLUBS=panathinaikos BENCH_NIGHT=1 BENCH_LITE=1 npm run life:city-bench
 *   BENCH_OUT=/tmp/bench BENCH_YEAR=1990 BENCH_SIZE=390x844 BENCH_CHROME=/path/to/chrome ...
 *   BENCH_LITE=1 BENCH_SIZE=390x844 BENCH_VIEWS=route BENCH_BUDGET=1 ...   # the phone's budget: fails past it (rule life-day-and-weight)
 *   BENCH_AT="27.8,1.7,0,20,3,-10;…" BENCH_VIEWS=at ...       # looks of your own: the lens x,y,z and what it looks at x,y,z
 *   BENCH_PROFILE=1 ...                                      # per view, the heaviest mesh groups by draws and by triangles
 *   BENCH_FRAME=1 ...                                        # the game's frame: + the full city past the district + 44 people
 *   BENCH_LITE=1 BENCH_SIZE=390x844 BENCH_FRAME=1 BENCH_BUDGET=1 ...   # the phone's whole frame: route and gate views, fails past the budget
 *
 * Output: $BENCH_OUT/<club>/<nn>-<view>.jpg, $BENCH_OUT/report.json. Software GL: the numbers compare one commit with
 * another on the same machine; they are not a phone's frame rate (rule life-master-bible §5).
 */
import {build} from 'esbuild'
import {chromium} from 'playwright'
import {createServer} from 'node:http'
import {mkdirSync, readFileSync, writeFileSync, existsSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
const out = process.env.BENCH_OUT || '/tmp/life-city-bench'
const clubs = (process.env.BENCH_CLUBS || 'hapoel-tel-aviv,panathinaikos').split(',')
const [w, h] = (process.env.BENCH_SIZE || '960x600').split('x').map(Number)
const night = process.env.BENCH_NIGHT === '1', lite = process.env.BENCH_LITE === '1'
const year = Number(process.env.BENCH_YEAR || 1995)
const only = (process.env.BENCH_VIEWS || '').split(',').filter(Boolean) // e.g. route,over,door-kiosk
const profile = process.env.BENCH_PROFILE === '1' // per view: the 25 heaviest mesh groups by draw calls
// the in-game frame (rule life-day-and-weight, 22.12.2026): the streets plus the full city round them and the people
const frame = process.env.BENCH_FRAME === '1'
/** the views the budget holds: the walk; with the whole frame, also the ground's two gates (the matchday's busiest look) */
const gated = v => v.startsWith('route') || (frame && v.startsWith('gate-'))
// the phone's frame budget for the walk (rule life-day-and-weight §5, 21.12.2026): every route view under both, per pass
const BUDGET = {calls: Number(process.env.BENCH_MAX_CALLS || 500), triangles: Number(process.env.BENCH_MAX_TRIANGLES || 600000)}
const at = (process.env.BENCH_AT || '').split(';').filter(Boolean).map(l => l.split(',').map(Number))
const TOWN = {'hapoel-tel-aviv': 'tlv', panathinaikos: 'ath', 'aek-athens': 'ath', olympiacos: 'ath'}
const t0 = Date.now()
mkdirSync(out, {recursive: true})

const stub = {name: 'stub', setup(b) {
  b.onResolve({filter: /^server-only$/}, () => ({path: 'server-only', namespace: 'stub'}))
  b.onLoad({filter: /.*/, namespace: 'stub'}, () => ({contents: 'export {}', loader: 'js'}))
}}
const bundle = await build({entryPoints: [path.join(root, 'scripts/life/city/bench/entry.ts')], bundle: true, write: false, format: 'iife',
  platform: 'browser', target: 'es2020', alias: {'@': root}, plugins: [stub], logLevel: 'error', define: {'process.env.NODE_ENV': '"production"'}, banner: {js: 'var process={env:{}};'}})
const js = bundle.outputFiles[0].text
const html = `<!doctype html><meta charset=utf-8><style>html,body{margin:0;background:#000}canvas{display:block}</style><body><script>${js}</script>`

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
const report = {commit: process.env.GITHUB_SHA || null, size: `${w}x${h}`, night, lite, frame, year, gl: 'swiftshader', clubs: {}}
try {
  for (const club of clubs) {
    const quarter = club.startsWith('athens/'), packed = path.join(root, 'club-packs', quarter ? 'panathinaikos' : club, 'identity.json'), id = existsSync(packed) ? JSON.parse(readFileSync(packed, 'utf8')) : {} /* (a club of the database: no colour is refused here) */ // (a quarter of Athens: BENCH_CLUBS=athens/piraeus)
    const policy = id.colorPolicy?.legacyRules ?? [], rivals = id.colorPolicy?.rivalForbiddenColors ?? id.rivalForbiddenColors ?? []
    const page = await browser.newPage({viewport: {width: w, height: h}})
    const errors = []; page.on('pageerror', e => errors.push(String(e).slice(0, 300))); page.on('console', m => { if (m.type() === 'error' && /shader|program|THREE/i.test(m.text())) errors.push(m.text().slice(0, 900)) })
    await page.goto(base, {waitUntil: 'load'})
    if (!await page.evaluate(() => !!window.__bench)) throw new Error('bench did not load: ' + errors.join(' | '))
    const info = await page.evaluate(o => window.__bench.run(o), {club, town: quarter ? 'ath' : TOWN[club] || 'other', year, at, night, lite, frame, w, h, policy, rivals})
    for (const t of info.split ?? []) errors.push('parts of one thing leave the lens apart: ' + t)
    const dir = path.join(out, club); mkdirSync(dir, {recursive: true})
    const views = []
    for (let i = 0; i < info.views.length; i++) {
      if (only.length && !only.some(k => info.views[i].startsWith(k))) continue
      const v = await page.evaluate(k => window.__bench.shot(k), i)
      const file = `${String(i).padStart(2, '0')}-${v.view}.jpg`
      await page.locator('canvas').screenshot({timeout: 180000, path: path.join(dir, file), type: 'jpeg', quality: 80})
      const row = {file, ...v.stats, view: v.view}
      if (profile) { const all = await page.evaluate(k => window.__bench.profile(k), i); row.top = all.slice(0, 25); row.topTriangles = [...all].sort((a, b) => b.triangles - a.triangles).slice(0, 25) }
      views.push(row)
    }
    const calls = views.map(v => v.calls).sort((a, b) => a - b), tris = views.map(v => v.triangles).sort((a, b) => a - b)
    report.clubs[club] = {buildMs: info.build, buildings: info.buildings, streets: info.streets, errors,
      maxCalls: calls.at(-1), medianCalls: calls[calls.length >> 1], maxTriangles: tris.at(-1), views}
    console.log(`${club}: build ${info.build} ms · ${views.length} views · calls ≤ ${calls.at(-1)} · tris ≤ ${tris.at(-1)} · errors ${errors.length}`); for (const e of errors.slice(0, 3)) console.log(e)
    await page.close()
  }
} finally { await browser.close(); server.close() }
if (process.env.BENCH_BUDGET === '1') {
  const over = Object.entries(report.clubs).flatMap(([club, c]) => c.views.filter(v => gated(v.view) && (v.calls >= BUDGET.calls || v.triangles >= BUDGET.triangles)).map(v => `${club} / ${v.view}: ${v.calls} calls, ${v.triangles} triangles`))
  report.budget = {...BUDGET, over}
  if (!lite) console.log('budget: measured on phone quality only (BENCH_LITE=1); skipped')
  else if (over.length) { console.log(`OVER the phone budget (< ${BUDGET.calls} calls, < ${BUDGET.triangles} triangles):\n  ` + over.join('\n  ')); process.exitCode = 1 }
  else console.log(`within the phone budget: every ${frame ? 'route and gate view of the whole frame' : 'route view'} < ${BUDGET.calls} calls and < ${BUDGET.triangles} triangles`)
}
report.seconds = Math.round((Date.now() - t0) / 1000)
writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2))
console.log(`done in ${report.seconds} s → ${out}`)
if (Object.values(report.clubs).some(c => c.errors.length)) process.exitCode = 1

// Review the existing frames without another scene build.
if (clubs.every(c => ['hapoel-tel-aviv','panathinaikos'].includes(c))) {
  const {review} = await import('../assets/review.mjs')
  const result = await review(out, process.env.BENCH_BASELINE)
  if (result.hard.length) process.exitCode = 1
}
