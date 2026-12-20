/**
 * LIFE · proves the Spector.js wiring of the QA stand (app/qa/life-world/SpectorProbe.tsx) without a Next build: a blank
 * page loads the same pinned CDN file with the same SRI hash, spies on canvases, draws one WebGL frame with three.js and
 * captures it. Prints the capture's command count; exits 1 if the script, the hash or the capture fails.
 * Run: node scripts/life/qa/spector-smoke.mjs   (BENCH_CHROME=/path/to/chrome to choose the browser)
 */
import {readFileSync} from 'node:fs'
import {chromium} from 'playwright'

const src = readFileSync('app/qa/life-world/SpectorProbe.tsx', 'utf8')
const SRC = /SPECTOR_SRC = '([^']+)'/.exec(src)[1], SRI = /SPECTOR_SRI = '([^']+)'/.exec(src)[1]
const three = readFileSync('node_modules/three/build/three.module.min.js', 'utf8')
const browser = await chromium.launch({executablePath: process.env.BENCH_CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']})
try {
  const page = await browser.newPage()
  page.on('pageerror', e => console.error('page error:', e.message))
  // a local page; three comes from node_modules, Spector from the pinned CDN file
  await page.route('http://stand.test/**', r => r.request().url().endsWith('/three.js')
    ? r.fulfill({contentType: 'text/javascript', body: three})
    : r.fulfill({contentType: 'text/html', body: '<!doctype html><canvas id="c" width="320" height="200"></canvas>'}))
  await page.goto('http://stand.test/')
  // the stand loads it with integrity; so does this, and a wrong hash fails here as it would there
  const loaded = await page.evaluate(([u, h]) => new Promise(ok => { const s = document.createElement('script'); s.src = u; s.integrity = h; s.crossOrigin = 'anonymous'; s.onload = () => ok(true); s.onerror = () => ok(false); document.head.appendChild(s) }), [SRC, SRI])
  if (!loaded) throw new Error('Spector did not load with the pinned SRI hash')
  await page.addScriptTag({type: 'module', content: `import * as THREE from '/three.js'
    const spector = new window.SPECTOR.Spector(); spector.spyCanvases()
    window.__cap = new Promise(ok => spector.onCapture.add(c => { const cmds = c.commands || []; ok({commands: cmds.length, draws: cmds.filter(x => /^draw/.test(x.name)).length, programs: cmds.filter(x => x.name === 'useProgram').length}) }))
    const canvas = document.getElementById('c')
    const r = new THREE.WebGLRenderer({canvas}), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1.6, 0.1, 100)
    cam.position.set(2, 2, 4); cam.lookAt(0, 0, 0)
    scene.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshNormalMaterial()))
    const tick = () => { r.render(scene, cam); requestAnimationFrame(tick) }; tick()
    setTimeout(() => spector.captureCanvas(canvas), 300)`})
  await page.waitForFunction(() => !!window.__cap, null, {timeout: 15000})
  const cap = await page.evaluate(() => Promise.race([window.__cap, new Promise((_, no) => setTimeout(() => no(new Error('no capture in 15 s')), 15000))]))
  console.log('spector capture', JSON.stringify(cap))
  if (!(cap.commands > 0)) throw new Error('the capture holds no WebGL commands')
} finally { await browser.close() }
