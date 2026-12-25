/**
 * His own clothes on his own body (lib/life/hood/closet.ts).
 *   node scripts/life/closet-shots.mjs look <out dir> [--club id] [--lite]   whole, front and back, to judge
 *   node scripts/life/closet-shots.mjs tiles [--ids a,b]                     one thing alone → public/life/closet/<id>.webp, or <club>/<id>.webp when it is in the club's colours
 */
import {createReadStream, existsSync, mkdirSync, statSync, writeFileSync} from 'node:fs'
import {createServer} from 'node:http'
import esbuild from 'esbuild'
import {chromium} from 'playwright'
const ROOT = new URL('../../', import.meta.url).pathname, [mode, ...args] = process.argv.slice(2), opt = k => { const i = args.indexOf('--' + k); return i < 0 ? null : args[i + 1] }
const bundle = async (f, extra) => (await esbuild.build({entryPoints: [ROOT + f], bundle: true, write: false, alias: {'@': ROOT.slice(0, -1)}, define: {'process.env.NODE_ENV': '"production"', 'process.env': '{}'}, logLevel: 'error', tsconfig: ROOT + 'tsconfig.json', ...extra})).outputFiles[0].text
const js = await bundle('scripts/life/closet-page.ts', {}), {CLOSET} = await import('data:text/javascript;base64,' + Buffer.from(await bundle('lib/life/hood/closet.ts', {format: 'esm'})).toString('base64'))
const T = {webp: 'image/webp', png: 'image/png', json: 'application/json', glb: 'model/gltf-binary', svg: 'image/svg+xml', js: 'text/javascript', wasm: 'application/wasm'}
const srv = createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') { r.setHeader('content-type', 'text/html'); return r.end('<body style="margin:0"><script src="/page.js"></script>') } if (u === '/page.js') { r.setHeader('content-type', T.js); return r.end(js) }
  const f = ROOT + 'public' + u; if (u.includes('..') || !existsSync(f) || !statSync(f).isFile()) { r.statusCode = 404; return r.end() } r.setHeader('content-type', T[f.split('.').pop()] ?? 'application/octet-stream'); createReadStream(f).pipe(r) })
await new Promise(r => srv.listen(0, r))
const CLUBS = {'hapoel-tel-aviv': ['#c8102e', '#ffffff'], panathinaikos: ['#0a6b3c', '#ffffff']}, clothOf = c => ({club: c, p: CLUBS[c][0], s: CLUBS[c][1]})
const b = await chromium.launch({executablePath: existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']})
const page = async () => { const p = await b.newPage({viewport: {width: 1600, height: 800}}); p.on('pageerror', e => console.log('ERR', String(e).slice(0, 400))); p.on('console', m => { if (/error|warn/i.test(m.type())) console.log(m.text().slice(0, 300)) }); await p.goto(`http://127.0.0.1:${srv.address().port}/${args.includes('--lite') ? '?lite' : ''}`); return p }
const B = {six: {look: 'hero-6', cast: 'boy', height: 1.2, child: true}, twelve: {look: 'hero-12', cast: 'boy', height: 1.45, child: true}, teen: {look: 'hero-15', cast: 'teen', height: 1.7}, own: {look: 'hta-pogi-15', cast: 'teen', height: 1.7}, little: {look: 'hta-pogi-6', cast: 'boy', height: 1.2, child: true}, grown: {look: 'hta-pogi-adult', cast: 'father', height: 1.78}}
if (mode === 'look') { const out = args[0]; mkdirSync(out, {recursive: true}); const p = await page(), club = opt('club') ?? 'hapoel-tel-aviv'
  const sheets = [[['six', 'tee', 'gym-shorts', 'court', 'cap'], ['twelve', 'flannel', 'ripped', 'skate', 'beanie'], ['teen', 'track', 'track-pants', 'runner', 'crossbody'], ['teen', 'hoodie', 'cargo', 'chunky', 'headphones']], [['twelve', 'polo', 'khaki', 'court'], ['teen', 'windbreaker', 'sweats', 'high', 'pouch'], ['teen', 'faded', 'black-jeans', 'boot', 'cap-back'], ['twelve', 'sailor', 'gym-shorts', 'high', 'wristband']], [['little', 'track', 'sweats', 'skate'], ['own', 'bomber', 'ripped', 'boot', 'satchel'], ['own', 'denim', 'black-jeans', 'high'], ['grown', 'hoodie', 'cargo', 'chunky', 'cap']]]
  const feet = [['skate', 'court', 'runner'], ['high', 'boot', 'chunky']].map(l => l.map(id => ['teen', id, 'gym-shorts']))
  for (const [i, s] of [...sheets, ...feet].entries()) { const url = await p.evaluate(([l, c, f]) => window.closet(l, c, null, 1600, f ? 460 : 800, f), [s.map(([k, ...ids]) => ({...B[k], ids})), clothOf(club), i >= sheets.length]).catch(e => { console.log(String(e).slice(0, 500)); return null }); if (url) writeFileSync(`${out}/${i}.png`, Buffer.from(url.split(',')[1], 'base64')) } }
else { const ids = opt('ids')?.split(','), jobs = CLOSET.filter(g => !ids || ids.includes(g.id)).flatMap(g => /club|deep/.test(JSON.stringify([g.top, g.bottom, g.shoe, g.piece])) ? Object.keys(CLUBS).map(c => [g, c]) : [[g, null]])
  await Promise.all([0, 1, 2].map(async () => { const p = await page(); for (let j; (j = jobs.shift());) { const [g, c] = j, url = await p.evaluate(([l, k, s]) => window.closet(l, k, s, l[0].ids[0] === 'wristband' ? 1600 : 560, l[0].ids[0] === 'wristband' ? 1600 : 560), [[{...(g.id === 'wristband' ? B.twelve : B.teen), ids: g.slot === 'shoes' ? [g.id, 'gym-shorts'] : [g.id]}], clothOf(c ?? 'hapoel-tel-aviv'), g.slot]).catch(e => { console.log(g.id, String(e).slice(0, 300)); return null }); if (!url) continue
    const dir = `${ROOT}public/life/closet${c ? '/' + c : ''}`; mkdirSync(dir, {recursive: true}); writeFileSync(`${dir}/${g.id}.webp`, Buffer.from(url.split(',')[1], 'base64')) } })) }
await b.close(); srv.close()
