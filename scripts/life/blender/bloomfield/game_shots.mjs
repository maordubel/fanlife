/**
 * LIFE · old Bloomfield as the GAME draws it (the shipped GLBs + look/bloomfieldOld.ts), from any place in the real ground.
 *
 *   node scripts/life/blender/bloomfield/game_shots.mjs <out> [names from views.json ...] [--frames <folder of stills>]
 *     [--ground leoforos|goumas|karaiskakis|oaka-panathinaikos|oaka-olympiacos|oaka-aek] [--year 2010] [--view family|ultras] [--crowd] [--lite] [--size 960x540] [--cam x,y,z,yaw,pitch,f[,roll]]
 *
 * Frame: metres, x east, y up, z south, origin on the centre spot; yaw 0 looks north, + turns to the east (the same as
 * cameras.json). With --frames each picture is laid beside its still; the stills are never committed.
 * A stand he stands in is left out by the game: the default `ultras` view leaves out the north, `family` the east.
 */
import {build} from 'esbuild'
import {chromium} from 'playwright'
import {createServer} from 'node:http'
import {existsSync, mkdirSync, readFileSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import sharp from 'sharp'

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../../../..')
const args = process.argv.slice(2), opt = {}, names = []
for (let i = 0; i < args.length; i++) { const a = args[i]; if (['--lite', '--crowd', '--night'].includes(a)) opt[a.slice(2)] = true; else if (a.startsWith('--')) opt[a.slice(2)] = args[++i]; else names.push(a) }
const out = names.shift(); if (!out) { console.error('usage: game_shots.mjs <out> [views] [--cam ...]'); process.exit(2) }
mkdirSync(out, {recursive: true})
const file = path.join(here, '..', ...(/^(goumas|karaiskakis|oaka)/.test(opt.ground || '') ? ['rivals', `${opt.ground.split('-')[0]}-views.json`] : [opt.ground || 'bloomfield', 'views.json'])), views = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}
if (opt.cam) { const [x, y, z, yaw, pitch, f, roll] = opt.cam.split(',').map(Number); views.cam = {pos: [x, y, z], yaw, pitch, f, roll: roll || 0}; names.push('cam') }
const shots = names.length ? names : Object.keys(views), [w, h] = (opt.size || '960x540').split('x').map(Number)
const js = (await build({entryPoints: [path.join(here, 'game/entry.ts')], bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2020', alias: {'@': root}, logLevel: 'error', define: {'process.env.NODE_ENV': '"production"'}, banner: {js: 'var process={env:{}};'}})).outputFiles[0].text
const pub = path.join(root, 'public'), MIME = {'.webp': 'image/webp', '.glb': 'model/gltf-binary', '.json': 'application/json', '.png': 'image/png'}
const server = createServer((q, r) => {
  const u = decodeURIComponent(new URL(q.url, 'http://x').pathname)
  if (u === '/') { r.writeHead(200, {'content-type': 'text/html'}); return r.end(`<!doctype html><meta charset=utf-8><style>body{margin:0}canvas{display:block}</style><body><script>${js}</script>`) }
  const f = path.join(pub, path.normalize(u)); if (!f.startsWith(pub) || !existsSync(f)) { r.writeHead(404); return r.end() }
  r.writeHead(200, {'content-type': MIME[path.extname(f)] || 'application/octet-stream'}); r.end(readFileSync(f))
}).listen(0, '127.0.0.1')
await new Promise(r => server.once('listening', r))
const browser = await chromium.launch({executablePath: process.env.BENCH_CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']})
let failed = 0
try {
  const page = await browser.newPage({viewport: {width: w, height: h}})
  page.on('pageerror', e => { failed++; console.log('page error', String(e).slice(0, 400)) })
  await page.goto(`http://127.0.0.1:${server.address().port}/`)
  for (const name of shots) {
    const c = views[name]; if (!c) { console.log('no such view', name); failed++; continue }
    const still = opt.frames && c.ref && path.join(opt.frames, c.ref), meta = still && existsSync(still) ? await sharp(still).metadata() : null, W = meta ? Math.round(h * meta.width / meta.height) : w
    await page.setViewportSize({width: W, height: h})
    const stats = await page.evaluate(o => window.__bowl(o), {w: W, h, lite: !!opt.lite, year: Number(opt.year || c.year || 2010), night: !!opt.night, view: opt.view || c.view || 'ultras', crowd: !!opt.crowd, ground: opt.ground, cam: {...c, roll: c.roll || 0}})
    const shot = await page.locator('canvas').screenshot({type: 'png'}), to = path.join(out, `${name}.jpg`)
    if (meta) await sharp({create: {width: W * 2 + 8, height: h, channels: 3, background: '#111'}}).composite([{input: await sharp(still).resize(W, h).toBuffer(), left: 0, top: 0}, {input: shot, left: W + 8, top: 0}]).jpeg({quality: 86}).toFile(to)
    else await sharp(shot).jpeg({quality: 86}).toFile(to)
    console.log(name, JSON.stringify(stats))
  }
} finally { await browser.close(); server.close() }
if (failed) process.exitCode = 1
