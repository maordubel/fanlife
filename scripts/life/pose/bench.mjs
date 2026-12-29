/**
 * LIFE · the pose bench: every body of the kit in every way it can stand, hold and gesture, as the game itself poses it.
 *
 *   node scripts/life/pose/bench.mjs <out> [pose ...]        # npm run life:pose-bench -- <out>
 *     --yaw 0.6 --view hands|upper|full --set bodies|street|canon --size 1800x700 --at 4
 *
 * A pose is an idle of the street (`pockets`), a gesture (`g:open`), `sit`, `sit-talk`, `talk`, `walk`, `run`, or a body of the
 * crowd, baked once and held still (`still:cheer`; `far:cheer` its light body). `kerb`, `step` and `meet` are people on ground
 * that is not level and before each other's faces; `kerb:off` as it was before (rule life-feet-and-gaze).
 */
import {build} from 'esbuild'
import {chromium} from 'playwright'
import {createServer} from 'node:http'
import {existsSync, mkdirSync, readFileSync} from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
export const IDLES = ['weight', 'hip', 'loose', 'talk', 'crossed', 'pockets', 'behind', 'phone', 'paper', 'count', 'bounce', 'drum', 'camera', 'watch', 'point', 'smoke', 'beer']
export const GESTURES = ['open', 'point', 'shoulder', 'ruffle', 'wave', 'lift', 'thumb', 'cheer', 'nod', 'laugh', 'shrug', 'give', 'scarfOn', 'hug', 'hold', 'held', 'carryKid', 'play', 'kick']
const HEIGHT = {boy: 1.3, girl: 1.28, teen: 1.72, father: 1.8, father_heavy: 1.8, mother: 1.66, mother_heavy: 1.64, grandfather: 1.74, grandmother: 1.6}
export const SETS = {
  players: ['pl-winger', 'pl-keeper', 'pl-stopper', 'bb-guard', 'bb-centre', 'bb-forward', 'bb-shooter'].map(own => ({own, cast: 'father', height: 1.8})),
  near: [['father', 1.8, .3], ['mother', 1.66, 0], ['grandfather', 1.74, .8]].map(([cast, height, phase]) => ({cast, height, phase})),
  bodies: Object.entries(HEIGHT).map(([cast, height]) => ({cast, height, child: cast === 'boy' || cast === 'girl'})),
  canon: [['father', 'look-hta-kobi', 1.82], ['mother', 'look-hta-rachel', 1.64], ['grandfather', 'look-hta-kiosk', 1.74], ['grandmother', 'look-hta-neighbour', 1.6], ['boy', 'look-hta-pogi-8', 1.3, true], ['teen', 'look-hta-amit', 1.75], ['father', 'look-hta-efi', 1.8], ['mother', 'look-hta-keren', 1.66], ['teen', 'look-hta-ofir', 1.7]].map(([cast, look, height, child]) => ({cast, look, height, child})),
}
export const poseOf = p => /^(still|far):/.test(p) ? {pose: {}, still: p.split(':')[1], light: p.startsWith('far')} : p.startsWith('g:') ? {pose: {gesture: p.slice(2), speak: 0}} : p === 'sit' ? {pose: {sit: true}} : p === 'sit-talk' ? {pose: {sit: true, talk: true}} : p === 'talk' ? {pose: {talk: true, speak: 1}}
  : p === 'walk' ? {pose: {speed: 1.4}} : p === 'run' ? {pose: {speed: 5}} : p === 'own' ? {pose: {}} : {pose: {idle: p}}

export async function openBench(entry = 'entry.ts') {
  const js = (await build({entryPoints: [path.join(root, 'scripts/life/pose', entry)], bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2020', alias: {'@': root}, logLevel: 'error', define: {'process.env.NODE_ENV': '"production"'}, banner: {js: 'var process={env:{}};'}})).outputFiles[0].text
  const pub = path.join(root, 'public'), MIME = {'.webp': 'image/webp', '.glb': 'model/gltf-binary', '.json': 'application/json', '.png': 'image/png'}
  const server = createServer((q, r) => {
    const u = decodeURIComponent(new URL(q.url, 'http://x').pathname)
    if (u === '/') { r.writeHead(200, {'content-type': 'text/html'}); return r.end(`<!doctype html><meta charset=utf-8><style>body{margin:0}canvas{display:block}</style><body><script>${js.replaceAll('</script', '<\\/script')}</script>`) }
    const f = path.join(pub, path.normalize(u)); if (!f.startsWith(pub) || !existsSync(f)) { r.writeHead(404); return r.end() }
    r.writeHead(200, {'content-type': MIME[path.extname(f)] || 'application/octet-stream'}); r.end(readFileSync(f))
  }).listen(0, '127.0.0.1')
  await new Promise(r => server.once('listening', r))
  const browser = await chromium.launch({executablePath: process.env.BENCH_CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']})
  const page = await browser.newPage(); page.on('pageerror', e => console.log('page error', String(e).slice(0, 400)))
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') { const s = m.text(); if (!/GPU stall|GL Driver/.test(s)) console.log(s.slice(0, 300)) } })
  await page.goto(`http://127.0.0.1:${server.address().port}/`)
  const looks = await page.evaluate(() => window.__pose?.ready())
  return {page, looks, close: async () => { await browser.close(); server.close() }}
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), opt = {}, names = []
  for (let i = 0; i < args.length; i++) if (args[i].startsWith('--')) opt[args[i].slice(2)] = args[++i]; else names.push(args[i])
  const out = names.shift(); if (!out) { console.error('usage: bench.mjs <out> [pose ...]'); process.exit(2) }
  mkdirSync(out, {recursive: true})
  const [w, h] = (opt.size || '1800x520').split('x').map(Number), B = await openBench()
  try {
    await B.page.setViewportSize({width: w, height: h})
    for (const p of names.length ? names : [...IDLES, ...GESTURES.map(g => 'g:' + g), 'sit', 'sit-talk', 'talk', 'walk', 'run']) {
      if (/^(kerb|step|meet)(:off)?$/.test(p)) {
        await B.page.evaluate(o => window.__pose.together(o), {kind: p.split(':')[0], off: p.endsWith(':off'), w, h, seconds: Number(opt.at || 3), ...(opt.yaw ? {side: Number(opt.yaw)} : {})})
        await sharp(await B.page.locator('canvas').screenshot({type: 'png'})).jpeg({quality: 88}).toFile(path.join(out, `${p.replace(':', '-')}${opt.tag || ''}.jpg`)); console.log(p); continue
      }
      const who = SETS[opt.set || 'bodies'].map(x => ({...x}))
      await B.page.evaluate(o => window.__pose.shoot(o), {who, ...poseOf(p), seconds: Number(opt.at || 3), yaw: Number(opt.yaw || 0), view: opt.view || 'full', w, h})
      await sharp(await B.page.locator('canvas').screenshot({type: 'png'})).jpeg({quality: 88}).toFile(path.join(out, `${p.replace(':', '-')}${opt.tag || ''}.jpg`)); console.log(p)
    }
  } finally { await B.close() }
}
