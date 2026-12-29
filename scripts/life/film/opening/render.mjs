/**
 * LIFE · FILM THE OPENING (rule life-opening-film): `node scripts/life/film/opening/render.mjs <club> <tall|wide> <work dir>`
 * A club's film is the same film in its own colours, town and ground: add it to clubs.json, run this twice (tall, wide), and list
 * it in `lib/life/hood/birthFilm.ts → BIRTH_CLIPS`. The film is filmed without a word on it: the words are live, in the player's
 * language, with the names of his family. A frame already on disk is kept, so a stopped run goes on where it was.
 * Needs a Chromium (`CHROME`, or the one Playwright finds) and ffmpeg. About 20 to 40 minutes a clip with no graphics card.
 */
import {spawnSync} from 'node:child_process'
import {createServer} from 'node:http'
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {extname, join, resolve} from 'node:path'
import {build} from 'esbuild'

const [club, side, work] = process.argv.slice(2), FPS = 24, ROOT = process.cwd()
const SIZE = {tall: {w: 360, h: 720, dpr: 2}, wide: {w: 1280, h: 720, dpr: 1.5}}[side]
if (!club || !SIZE || !work) { console.error('render.mjs <club> <tall|wide> <work dir>'); process.exit(1) }
const dir = resolve(work), js = join(dir, `js-${club}-${side}`), out = join(dir, `${club}-${side}`); mkdirSync(js, {recursive: true}); mkdirSync(out, {recursive: true})
await build({entryPoints: {stage: 'scripts/life/film/opening/stage.tsx'}, bundle: true, format: 'esm', splitting: true, outdir: js, jsx: 'automatic', tsconfig: 'tsconfig.json', loader: {'.module.css': 'local-css'}, define: {'process.env.NODE_ENV': '"production"'}, alias: {'@': ROOT}, external: ['node:*'], logLevel: 'error'})
writeFileSync(join(js, 'index.html'), '<!doctype html><meta charset=utf8><link rel=stylesheet href=/_js/stage.css><style>:root{--lg-cream:#f5eee0;--life-scene-black:#060504}html,body{margin:0;height:100%;background:#000;overflow:hidden}canvas{position:absolute;inset:0;width:100%;height:100%}@font-face{font-family:"Life Latin Head";font-weight:800;src:url(/fonts/weekly-body-latin.woff2)}@font-face{font-family:"Weekly Greek Caps";src:url(/fonts/fira-sans-extra-condensed-greek-800-normal.woff2);unicode-range:U+0370-03FF}</style><canvas></canvas><div id=glass></div><script type=module src=/_js/stage.js></script>')
const TYPE = {'.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json', '.wasm': 'application/wasm', '.woff2': 'font/woff2'}
const server = createServer((q, s) => { const u = decodeURIComponent(q.url.split('?')[0]), f = u.startsWith('/_js/') ? join(js, u.slice(5)) : join(ROOT, 'public', u)
  if (!existsSync(f)) { s.writeHead(404); s.end(); return } s.writeHead(200, {'content-type': TYPE[extname(f)] ?? 'application/octet-stream'}); s.end(readFileSync(f)) }).listen(0, '127.0.0.1')
await new Promise(r => server.once('listening', r)); const at = `http://127.0.0.1:${server.address().port}/_js/index.html?club=${club}&dpr=${SIZE.dpr}`

const {birthClipEnd, birthStart} = await import('data:text/javascript,' + encodeURIComponent((await build({entryPoints: ['lib/life/hood/birthFilm.ts'], bundle: true, format: 'esm', write: false})).outputFiles[0].text))
const {chromium} = createRequire(import.meta.url)('playwright')
// the clip ends where the game's own street takes over (birthClipEnd). The takes meet on a cut, so nothing that moves is started twice in a shot
const all = Math.ceil(birthClipEnd() * FPS), cut = s => Math.ceil(birthStart(s) * FPS), takes = [[0, cut('walk')], [cut('walk'), cut('stand')], [cut('stand'), all]]
const name = i => join(out, `${String(i).padStart(5, '0')}.jpg`)
await Promise.all(takes.map(async ([a, b]) => { let i = a; while (i < b && existsSync(name(i))) i++; if (i >= b) return
  const chrome = await chromium.launch({...(process.env.CHROME ? {executablePath: process.env.CHROME} : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']})
  const p = await chrome.newPage({viewport: {width: SIZE.w, height: SIZE.h}, deviceScaleFactor: SIZE.dpr}); p.on('pageerror', e => console.log('page error', e.message))
  await p.goto(at); await p.waitForFunction(() => window.__ready, null, {timeout: 400_000})
  for (let k = Math.max(a, i - 24); k < b; k++) { await p.evaluate(t => window.__draw(t), k / FPS); if (k >= i) await p.screenshot({path: name(k), type: 'jpeg', quality: 94, timeout: 180_000}) }
  await chrome.close(); console.log(`${club} ${side}: ${a} to ${b}`) }))
server.close()
const to = join(ROOT, 'public/life/film/opening'); mkdirSync(to, {recursive: true}); const file = join(to, `${club}-${side}.mp4`)
const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', join(out, '%05d.jpg'), '-frames:v', String(all), '-vf', 'hqdn3d=1.2:1.2:4:4', '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-crf', '25', '-preset', 'veryslow', '-g', '48', '-an', '-movflags', '+faststart', file], {stdio: 'inherit'})
// (the still that stands until the film moves, and in place of it when it cannot)
if (!r.status) spawnSync('ffmpeg', ['-v', 'error', '-y', '-ss', '10.6', '-i', file, '-frames:v', '1', '-q:v', '4', file.replace('.mp4', '.jpg')], {stdio: 'inherit'})
console.log(r.status ? 'FAILED' : `made ${file}`); process.exit(r.status ?? 1)
