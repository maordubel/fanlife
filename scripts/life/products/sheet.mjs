/**
 * LIFE · our own products side by side, as the game's own reader loads them (a look before they ship).
 *   node scripts/life/products/sheet.mjs <out.jpg> [--phone]
 */
import {build} from 'esbuild'
import {chromium} from 'playwright'
import {existsSync, readdirSync, readFileSync} from 'node:fs'
import {createServer} from 'node:http'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), out = process.argv[2], phone = process.argv.includes('--phone'), dir = path.join(root, 'public/life/products')
const ids = readdirSync(dir).filter(f => f.endsWith('.glb') && !f.endsWith('-m.glb')).map(f => f.slice(0, -4))
const code = `import * as T from 'three'; import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'; import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
window.go = async (ids, tail) => { const gl = new T.WebGLRenderer({antialias: true, preserveDrawingBuffer: true}); gl.setSize(1500, 1200); gl.setScissorTest(true); gl.toneMapping = T.ACESFilmicToneMapping; document.body.append(gl.domElement)
  const env = new T.PMREMGenerator(gl).fromScene(new RoomEnvironment()).texture, tris = {}
  for (let i = 0; i < ids.length; i++) { const g = await new GLTFLoader().loadAsync('/' + ids[i] + tail + '.glb'), s = new T.Scene(); s.background = new T.Color('#d8d2c8'); s.environment = env; s.add(g.scene)
    const sun = new T.DirectionalLight('#fff', 1.6); sun.position.set(2, 4, 3); s.add(sun); const b = new T.Box3().setFromObject(g.scene), c = b.getCenter(new T.Vector3()), r = b.getSize(new T.Vector3()).length() / 2, cam = new T.PerspectiveCamera(26, 500 / 400, .001, 20), d = r / Math.sin(13 * Math.PI / 180) * 1.02
    cam.position.set(c.x + d * .42, c.y + d * .42, c.z + d * .8); cam.lookAt(c); const x = i % 3 * 500, y = 800 - Math.floor(i / 3) * 400; gl.setViewport(x, y, 500, 400); gl.setScissor(x, y, 500, 400); gl.info.reset(); gl.render(s, cam); tris[ids[i]] = [gl.info.render.triangles, gl.info.render.calls, b.getSize(new T.Vector3()).toArray().map(v => +v.toFixed(3))] }
  return tris }`
const js = (await build({stdin: {contents: code, resolveDir: root}, bundle: true, write: false, format: 'iife', logLevel: 'error'})).outputFiles[0].text
const server = createServer((q, r) => { const f = path.join(dir, path.basename(q.url)); if (q.url === '/') { r.writeHead(200, {'content-type': 'text/html'}); return r.end(`<!doctype html><meta charset=utf-8><body style="margin:0"><script>${js}</script>`) } if (!existsSync(f)) { r.writeHead(404); return r.end() } r.writeHead(200); r.end(readFileSync(f)) }).listen(0, '127.0.0.1')
await new Promise(r => server.once('listening', r))
const exe = '/opt/pw-browsers/chromium', b = await chromium.launch({executablePath: process.env.BENCH_CHROME || (existsSync(exe) ? exe : undefined), args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']})
const p = await b.newPage({viewport: {width: 1500, height: 1200}}); await p.goto(`http://127.0.0.1:${server.address().port}/`)
console.log(JSON.stringify(await p.evaluate(([i, t]) => window.go(i, t), [ids, phone ? '-m' : '']))); await sharp(await p.locator('canvas').screenshot()).jpeg({quality: 88}).toFile(out); await b.close(); server.close()
