/**
 * LIFE's wardrobe on real bodies, front and back: the sheet a set is judged by (lib/life/wardrobe).
 *   node scripts/life/wardrobe-shots.mjs <out dir> [--ids a,b] [--group named|terrace|matchday|street] [--club id] [--lite] [--walk 1.3]
 */
import {createReadStream, existsSync, mkdirSync, readFileSync, statSync, writeFileSync} from 'node:fs'
import {createServer} from 'node:http'
import esbuild from 'esbuild'
import {chromium} from 'playwright'
const ROOT = new URL('../../', import.meta.url).pathname, args = process.argv.slice(2), opt = k => { const i = args.indexOf('--' + k); return i < 0 ? null : args[i + 1] }, out = args[0]
const bundle = async (f, extra) => (await esbuild.build({entryPoints: [ROOT + f], bundle: true, write: false, alias: {'@': ROOT.slice(0, -1)}, define: {'process.env.NODE_ENV': '"production"', 'process.env': '{}'}, logLevel: 'error', tsconfig: ROOT + 'tsconfig.json', ...extra})).outputFiles[0].text
const js = await bundle('scripts/life/wardrobe-page.ts', {})
const {SETS} = await import('data:text/javascript;base64,' + Buffer.from(await bundle('lib/life/wardrobe/sets.ts', {format: 'esm'})).toString('base64'))
const T = {webp: 'image/webp', png: 'image/png', json: 'application/json', glb: 'model/gltf-binary', svg: 'image/svg+xml', js: 'text/javascript', wasm: 'application/wasm'}
const srv = createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') { r.setHeader('content-type', 'text/html'); return r.end('<body style="margin:0"><script src="/page.js"></script>') } if (u === '/page.js') { r.setHeader('content-type', T.js); return r.end(js) }
  const f = ROOT + 'public' + u; if (u.includes('..') || !existsSync(f) || !statSync(f).isFile()) { r.statusCode = 404; return r.end() } r.setHeader('content-type', T[f.split('.').pop()] ?? 'application/octet-stream'); createReadStream(f).pipe(r) })
await new Promise(r => srv.listen(0, r))
const CLUB = opt('club') ?? 'hapoel-tel-aviv', C = {'hapoel-tel-aviv': ['#c8102e', '#ffffff'], panathinaikos: ['#0a6b3c', '#ffffff']}[CLUB] ?? ['#c8102e', '#ffffff']
const kits = JSON.parse(readFileSync(`${ROOT}public/club-kits/worn/${CLUB}.json`, 'utf8')).kits
const BODY = {boy: ['boy', 1.42, true], girl: ['girl', 1.38, true], teen: ['teen', 1.7], man: ['father', 1.78], woman: ['mother', 1.67], elder: ['grandfather', 1.72], elderwoman: ['grandmother', 1.6]}
const ids = opt('ids')?.split(','), sets = SETS.filter(s => ids ? ids.includes(s.id) : (!opt('group') || s.group === opt('group'))).filter((s, i, a) => a.findIndex(x => x.id === s.id) === i)
const jobs = sets.map((s, i) => { const fit = opt('fit') && s.fits.includes(opt('fit')) ? opt('fit') : s.fits[0], [cast, height, child] = BODY[fit]; return {set: s.id, cast, height, child, seed: 11 + i * 37, year: Math.max(s.years[0], Math.min(s.years[1] ?? 1996, Number(opt('year') ?? 1996))), hair: fit.startsWith('elder') ? '#a8a29a' : undefined} })
// --looks: our own people on their own faces (storyLook.ts), at their ages
const LOOKS = [['elder-linen', '', 'grandfather', 1.7, 60], ['elder-floral', '', 'grandmother', 1.6, 60], ['elder-woman', '', 'grandmother', 1.6, 60], ['dress-sixties', '', 'mother', 1.66, 30], ['office-sixties', '', 'father_heavy', 1.76, 40], ['season-shirt', '', 'grandfather', 1.7, 60], ['season-shirt', '', 'mother', 1.66, 40], ['matchday-track', '', 'mother_heavy', 1.66, 40], ['elder-woman', '', 'mother_heavy', 1.66, 45], ['dress-sixties', '', 'mother_heavy', 1.66, 45], ['knit-vest', '', 'mother_heavy', 1.66, 45], ['ofir-classic', 'look-friend', 'boy', 1.4, 11], ['kiosk-apron', 'look-kiosk', 'father_heavy', 1.74, 40], ['elder-supporter', '', 'father', 1.7, 60], ['shirt-and-shorts', '', 'teen', 1.72, 16], ['recent-shirt', '', 'father', 1.8, 30], ['banner-crew', '', 'teen', 1.74, 17], ['ofir-classic', 'mate', 'boy', 1.42, 11], ['ofir-legacy', 'mate', 'teen', 1.72, 16], ['ofir-away', 'mate', 'father', 1.8, 30], ['ofir-street', 'mate', 'teen', 1.72, 17], ['amit-boy', 'amit', 'boy', 1.4, 11], ['amit-youth', 'amit', 'teen', 1.7, 16], ['amit-grown', 'amit', 'father', 1.78, 32], ['keren-girl', 'keren', 'girl', 1.38, 11], ['keren-grown', 'keren', 'mother', 1.67, 20], ['efi-boy', 'efi', 'boy', 1.45, 11], ['efi-man', 'efi', 'father', 1.8, 30], ['dad-jacket', 'hta-kobi', 'father', 1.78, 40], ['kiosk-apron', 'hta-kiosk', 'father_heavy', 1.74, 40], ['barry-steps', 'elder', 'grandfather', 1.7, 60], ['ilan-landing', 'ilan', 'grandfather', 1.7, 60], ['yonatan-other', 'yonatan', 'teen', 1.7, 16]]
if (args.includes('--looks')) jobs.splice(0, jobs.length, ...LOOKS.map(([set, look, cast, height, age], i) => ({set, look, cast, height, age, child: age < 13, seed: 5 + i, year: 1996})).filter(j => !ids || ids.includes(j.set)))
mkdirSync(out, {recursive: true})
const PER = Number(opt('per') ?? 4), sheets = []; for (let i = 0; i < jobs.length; i += PER) sheets.push([i / PER, jobs.slice(i, i + PER)])
const b = await chromium.launch({executablePath: existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']})
await Promise.all([0, 1, 2].map(async () => { let p = null
  for (let s; (s = sheets.shift());) { if (!p) { p = await b.newPage({viewport: {width: 1600, height: 900}}); p.on('pageerror', e => console.log('ERR', String(e).slice(0, 400))); p.on('console', m => { if (/error|warn/i.test(m.type())) console.log(m.text().slice(0, 500)) }); await p.goto(`http://localhost:${srv.address().port}/${args.includes('--lite') ? '?lite' : ''}`) }
    const r = await p.evaluate(([l, c, k, w]) => window.sheet(l, c, k, w), [s[1], {club: CLUB, p: C[0], s: C[1]}, kits, Number(opt('walk') ?? 0)]).catch(e => ({err: String(e).slice(0, 600)}))
    if (r.err) { console.log(s[1].map(x => x.set).join(' '), r.err); continue }
    writeFileSync(`${out}/${String(s[0]).padStart(2, '0')}.png`, Buffer.from(r.url.split(',')[1], 'base64')); console.log(s[0], s[1].map(x => x.set).join(' | '), JSON.stringify(r.info)) } }))
await b.close(); srv.close()
