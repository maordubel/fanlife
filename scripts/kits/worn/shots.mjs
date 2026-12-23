/**
 * npm run kits:shots · the garment's own picture of every shirt written by hand (checked against its original, or read off the archive's record): the game's jersey,
 * front on, transparent, `public/club-kits/worn/shot/<club>/<id>.webp`. `export-kit-svgs.mjs` puts it in the shirt's card, so every feature that
 * shows a kit drawing (album, gates, trivia, share cards, shop, films) shows the same accurate shirt from one source.
 *   node scripts/kits/worn/shots.mjs [club …] [--only id,id]
 */
import {existsSync, mkdirSync, readFileSync, readdirSync, statSync, createReadStream} from 'node:fs'
import {createServer} from 'node:http'
import esbuild from 'esbuild'
import {chromium} from 'playwright'
import sharp from 'sharp'
const ROOT = new URL('../../../', import.meta.url).pathname, args = process.argv.slice(2), at = args.indexOf('--only'), only = at < 0 ? null : args.splice(at, 2)[1].split(',')
const js = (await esbuild.build({entryPoints: [ROOT + 'scripts/kits/worn/shot-page.ts'], bundle: true, write: false, alias: {'@': ROOT.slice(0, -1)}, define: {'process.env.NODE_ENV': '"production"', 'process.env': '{}'}, logLevel: 'error', tsconfig: ROOT + 'tsconfig.json'})).outputFiles[0].text
const T = {svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', json: 'application/json', glb: 'model/gltf-binary'}
const srv = createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') { r.setHeader('content-type', 'text/html'); return r.end('<script src="/page.js"></script>') } if (u === '/page.js') { r.setHeader('content-type', 'text/javascript'); return r.end(js) } const f = ROOT + 'public' + u; if (u.includes('..') || !existsSync(f) || !statSync(f).isFile()) { r.statusCode = 404; return r.end() } r.setHeader('content-type', T[f.split('.').pop()] ?? 'application/octet-stream'); createReadStream(f).pipe(r) }).listen(0)
const hand = c => { const f = ROOT + `content/manual/kits-worn/${c}.json`; return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')).kits : {} } // every shirt written by hand, checked against a picture or read off the archive's description
const jobs = readdirSync(ROOT + 'public/club-kits/worn').filter(f => f.endsWith('.json') && (!args.length || args.includes(f.slice(0, -5)))).flatMap(f => JSON.parse(readFileSync(ROOT + 'public/club-kits/worn/' + f, 'utf8'))).flatMap(b => b.kits.filter(k => (k.grade === 'checked' || k.id in hand(b.club)) && (!only || only.includes(k.id))).map(k => [b.club, k]))
const o = {args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}, browser = await chromium.launch({...o, executablePath: '/opt/pw-browsers/chromium'}).catch(() => chromium.launch(o))
let n = 0
await Promise.all([0, 1, 2].map(async () => { const p = await browser.newPage(); p.on('pageerror', e => console.log(String(e).slice(0, 300))); await p.goto(`http://localhost:${srv.address().port}/`)
  for (let j; (j = jobs.shift());) { const [club, k] = j, url = await p.evaluate(k => window.shot(k), k); mkdirSync(`${ROOT}public/club-kits/worn/shot/${club}`, {recursive: true})
    await sharp(Buffer.from(url.slice(url.indexOf(',') + 1), 'base64')).resize(720).webp({quality: 82, alphaQuality: 90, effort: 5}).toFile(`${ROOT}public/club-kits/worn/shot/${club}/${k.id}.webp`); n++ } }))
console.log(n, 'shirts'); await browser.close(); srv.close()
