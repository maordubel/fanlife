/**
 * LIFE · Ussishkin — the hall as the GAME draws it (the shipped GLB + the skin of hallBowl.ts), from the reference cameras.
 *
 *   node scripts/life/blender/ussishkin/game_shots.mjs <out> [A0347 B0000 seat door ...] [--frames <folder of stills>]
 *     [--skin hapoel|other] [--lite] [--code] [--size 960x540] [--year 2004]
 *
 * A name from cameras.json uses that solved camera; `door baseline bank chairs desk shirts memory` are the game's own
 * shots. With --frames each picture is laid beside its still. --code draws the fallback (no Blender building).
 * --cam u,y,v,yaw,pitch,f,day|night adds a shot named `cam` from anywhere in the bowl.
 * Software GL: the draw calls and triangles are true, the milliseconds are not a phone's.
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
for (let i = 0; i < args.length; i++) { const a = args[i]; if (a === '--lite' || a === '--code') opt[a.slice(2)] = true; else if (a.startsWith('--')) opt[a.slice(2)] = args[++i]; else names.push(a) }
const out = names.shift(); if (!out) { console.error('usage: game_shots.mjs <out> [shots] [--frames dir]'); process.exit(2) }
mkdirSync(out, {recursive: true})
const cams = JSON.parse(readFileSync(path.join(here, 'cameras.json'), 'utf8')).shots, shots = names.length || opt.cam ? names : Object.keys(cams)
if (opt.cam) { const [u, y, v, yaw, pitch, f, mood] = opt.cam.split(','); cams.cam = {ref: 'none', pos: [+u, +y, +v], angles: [+yaw, +pitch, 0], f: +f, mood}; if (!shots.includes('cam')) shots.push('cam') }
const [w, h] = (opt.size || '960x540').split('x').map(Number), skin = opt.skin || 'hapoel'
const kit = skin === 'hapoel' ? {ink: '#c8102e', paper: '#ffffff', name: 'Hapoel Tel Aviv', initials: 'HTA'} : {ink: '#13784a', paper: '#f4f1ea', name: 'Another Club', initials: 'AC'}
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
    const c = cams[name], still = opt.frames && c && path.join(opt.frames, c.ref)
    const meta = still && existsSync(still) ? await sharp(still).metadata() : null, W = meta ? Math.round(h * meta.width / meta.height) : w
    await page.setViewportSize({width: W, height: h})
    const stats = await page.evaluate(o => window.__hall(o), {w: W, h, lite: !!opt.lite, code: !!opt.code, original: skin === 'hapoel', year: Number(opt.year || 2004), night: c ? c.mood === 'night' : true,
      shot: c ? (c.mood === 'night' ? 'bank' : 'baseline') : name, cam: c ? {pos: c.pos, angles: c.angles, f: c.f} : null, kit})
    const shot = await page.locator('canvas').screenshot({type: 'png'}), file = path.join(out, `game-${name}.jpg`)
    if (meta) await sharp({create: {width: W * 2 + 8, height: h, channels: 3, background: '#111'}}).composite([{input: await sharp(still).resize(W, h).toBuffer(), left: 0, top: 0}, {input: shot, left: W + 8, top: 0}]).jpeg({quality: 86}).toFile(file)
    else await sharp(shot).jpeg({quality: 86}).toFile(file)
    console.log(name, JSON.stringify(stats))
  }
} finally { await browser.close(); server.close() }
if (failed) process.exitCode = 1
