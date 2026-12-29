/** LIFE · the film kit: the whole town of the running game, written out for Blender. node town.mjs <out> <query> (server on 3218, built with stage.patch). */
import {closeSync, mkdirSync, openSync, writeFileSync, writeSync} from 'node:fs'
import {createRequire} from 'node:module'
import {bundle} from './bundle.mjs'
const {chromium} = createRequire(import.meta.url)('playwright'), base = process.env.B || 'http://localhost:3218', KEY = process.env.FAN_LIFE_ADMIN_KEY, [,, dir, q, club = 'hapoel-tel-aviv'] = process.argv, nap = ms => new Promise(r => setTimeout(r, ms))
// the camera goes over the ground and over the city, so everything the game streams in is in
const CAMS = club === 'panathinaikos' ? [[180, 150, -330, 0, 0, -600, 50, 9000, 0.0006], [-110, 60, -480, 0, 4, -596, 46, 6000, 0.0007], [90, 50, -760, 0, 4, -596, 50, 6000, 0.0006]] : [[-60, 210, 260, -20, 0, -900, 52, 9000, 0.0006], [150, 85, -1446, 0, 8, -1616, 44, 6000, 0.0007]]
const b = await chromium.launch({executablePath: process.env.BENCH_CHROME || undefined, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']})
const c = await b.newContext({viewport: {width: 405, height: 720}, hasTouch: true, isMobile: true}), p = await c.newPage(), ev = (f, a) => p.evaluate(f, a), L = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a)
p.on('pageerror', e => L('ERR', String(e).slice(0, 300)))
await p.goto(base + '/master/login'); await p.fill('#owner-key', KEY); await Promise.all([p.waitForURL(u => !String(u).includes('/login'), {timeout: 60000}), p.click('button[type=submit]')])
await c.addInitScript(() => { window.__lifePin = true; try { localStorage.setItem('fanlife.life.hood.settings.v1', JSON.stringify({sound: false, quality: 'high', voices: false, captions: true, lang: 'he'})) } catch {} })
await p.goto(`${base}/qa/life-world?start=play&filmrate=0&club=${club}&city=1&quality=high&time=dusk&${q}`, {waitUntil: 'domcontentloaded', timeout: 120000})
await p.waitForFunction(() => window.__hood && window.__hoodShell && window.__hoodGl && !document.querySelector('[data-life="hood-boot"]'), null, {timeout: 900000, polling: 1500})
for (let k = 0; k < 12; k++) { if (await ev(() => window.__hoodShell.screen === 'playing')) break; await p.keyboard.press('Escape'); await nap(1000) }
L('up'); for (const v of CAMS) { await ev(v => { window.__adCam = v }, v); await nap(9000) }
await p.addScriptTag({content: await bundle()}); const m = await ev(() => window.__street(window.__adStage.scene)); L('meshes', m.meshes.length, m.size / 1e6)
mkdirSync(dir, {recursive: true}); const fd = openSync(dir + '/geo.bin', 'w'); for (let a = 0; a < m.size; a += 6e6) writeSync(fd, Buffer.from(await ev(([a, b]) => window.__part(a, b), [a, Math.min(m.size, a + 6e6)]), 'base64')); closeSync(fd)
for (const k of m.images) writeFileSync(`${dir}/${k}.png`, Buffer.from((await ev(k => window.__image(k), k)).split(',')[1], 'base64'))
writeFileSync(dir + '/geo.json', JSON.stringify(m)); await b.close(); L('end', m.images.length)
