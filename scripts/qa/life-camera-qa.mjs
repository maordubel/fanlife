/**
 * LIFE · ONE CAMERA QA (owner 15.12.2026): the same chase rig everywhere he walks. In each space (the street, every room of
 * the flat, the school's corridor and class, both shops, two places, the ground's walkway) he is put in the middle and walks
 * four ways; a shot after each. The lens's height over his floor and its distance behind him are measured every time.
 */
import {chromium} from 'playwright'
import {spawn} from 'node:child_process'
import {mkdirSync, mkdtempSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'

const port = '3241', base = `http://127.0.0.1:${port}`, KEY = 'qa-owner-key-0123456789abc'
const out = process.env.QA_OUT || '/tmp/life-cam'; mkdirSync(out, {recursive: true})
const size = process.env.QA_SIZE || 'phone', club = process.env.QA_CLUB || 'hapoel-tel-aviv'
const data = mkdtempSync(path.join(tmpdir(), 'fanlife-cam-'))
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', port], {env: {...process.env, FAN_LIFE_ADMIN_KEY: KEY, FAN_LIFE_DATA_DIR: data}, stdio: ['ignore', 'pipe', 'pipe']})
const sleep = ms => new Promise(r => setTimeout(r, ms))
const SIZES = {phone: {viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true}, desktop: {viewport: {width: 1366, height: 768}}}
const rep = {size, club, spaces: [], errors: []}
let browser
try {
  for (let n = 0; n < 240; n++) { try { if ((await fetch(base)).status < 500) break } catch {} await sleep(500) }
  browser = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']})
  const login = await browser.newContext(); const lp = await login.newPage()
  await lp.goto(base + '/master/login', {waitUntil: 'load'}); await lp.fill('#owner-key', KEY)
  await Promise.all([lp.waitForURL(u => !String(u).includes('/login'), {timeout: 120000}), lp.click('button[type=submit]')])
  const cookies = await login.cookies(); await login.close()
  const ctx = await browser.newContext({...SIZES[size], deviceScaleFactor: 1}); await ctx.addCookies(cookies)
  await ctx.addInitScript(() => { try { localStorage.setItem('fanlife.life.hood.settings.v1', JSON.stringify({sound: false, quality: 'lite'})); localStorage.setItem('fanlife.life.hood.first.v1', JSON.stringify(['scene', 'shop', 'miss', 'map', 'cupboard', 'notebook'])) } catch {} })
  const page = await ctx.newPage(); page.on('pageerror', e => rep.errors.push(String(e.message).slice(0, 200)))
  const ev = (fn, ...a) => page.evaluate(fn, ...a).catch(e => { rep.errors.push('eval ' + String(e.message).slice(0, 120)); return null })
  await page.goto(`${base}/qa/life-world?club=${club}&start=play&quality=lite&clock=16:30`, {waitUntil: 'domcontentloaded', timeout: 180000})
  await page.waitForFunction(() => !!window.__hood && !!window.__hoodShell, null, {timeout: 240000, polling: 1000}); await sleep(6000)
  const settle = async () => { for (let k = 0; k < 40; k++) { const sc = await ev(() => window.__hoodShell.screen); if (sc === 'playing' && !(await ev(() => !!document.querySelector('[role="dialog"]')))) return; await ev(() => { const b = [...document.querySelectorAll('button')].find(b => /continue|got it|skip|carry on|walk on|back to the street|later/i.test(b.textContent || '') && b.offsetParent); if (b) b.click(); else if (window.__hoodShell.screen === 'pause') window.__hoodShell.go({t: 'resume'}) }); await page.keyboard.press('Escape').catch(() => {}); await sleep(1200) } }
  await settle()
  const spaces = await ev(() => {
    const h = window.__hood.level.hood, mid = r => ({x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2}), out = []
    out.push({id: 'street', ...{x: 0, z: window.__hood.sim.z - 20}})
    if (h.home) for (const [k, r] of Object.entries(h.home.rooms)) out.push({id: `flat-${k}`, ...mid(r)})
    if (h.yard) for (const [k, r] of Object.entries(h.yard.rooms)) out.push({id: `school-${k}`, ...mid(r)})
    if (h.shops) for (const [k, p] of Object.entries(h.shops)) out.push({id: `shop-${k}`, x: p.door.x, z: p.frontZ + p.dir * 5})
    if (h.venues) for (const [k, v] of Object.entries(h.venues).slice(0, 1)) if (v) out.push({id: `place-${k}`, x: v.door.x, z: v.frontZ + v.dir * 3})
    if (h.stand) out.push({id: 'ground-walkway', x: 0, z: (h.stand.walkway.z0 + h.stand.walkway.z1) / 2})
    return out
  })
  // the doorway: from the pavement into the flat's hall, a shot every 0.3 s (the zoom-in)
  { const d = await ev(() => { const h = window.__hood.level.hood.home; return h ? {x: h.wallX + 3, z: h.door.z, ix: h.wallX - 2} : null })
    if (d) { await settle(); await ev(q => { const r = window.__hood; r.sim.x = q.x; r.sim.z = q.z }, d); await sleep(3000); await settle(); await ev(q => { const r = window.__hood; r.sim.x = q.x; r.sim.z = q.z }, d); await sleep(1500)
      const go = await ev(q => { const n = window.__hoodShell.nav?.(); return n ? n.yaw : null }, d)
      // walk toward the door (−x) with the key that points there in the lens's frame
      const yaw = go ?? Math.PI, fx = Math.sin(yaw), fz = Math.cos(yaw), f = -1 * fx, rr = -1 * -fz
      const key = Math.abs(f) >= Math.abs(rr) ? (f > 0 ? 'KeyW' : 'KeyS') : (rr > 0 ? 'KeyD' : 'KeyA')
      await page.keyboard.down(key)
      for (let k = 0; k < 12; k++) { await sleep(300); await page.screenshot({path: path.join(out, `${size}-doorway-${String(k).padStart(2, '0')}.jpg`), type: 'jpeg', quality: 70, timeout: 90000}).catch(() => {}) }
      await page.keyboard.up(key)
      rep.doorway = await ev(() => ({x: window.__hood.sim.x, lens: window.__hoodGl?.().lens}))
    } }
  for (const sp of spaces || []) {
    const row = {id: sp.id, shots: []}
    await ev(p => { const r = window.__hood; r.sim.x = p.x; r.sim.z = p.z }, sp); await sleep(2500); await settle()
    for (const k of ['KeyW', 'KeyD', 'KeyS', 'KeyA']) {
      if (await ev(() => window.__hoodShell.screen === 'pause')) { await ev(() => window.__hoodShell.go({t: 'resume'})); await sleep(800) }
      await page.keyboard.down(k); await sleep(1300); await page.keyboard.up(k); await sleep(1800)
      const m = await ev(() => { const g = window.__hoodGl?.(), r = window.__hood; const L = g?.lens; return L ? {h: +(L.y).toFixed(2), back: +Math.hypot(L.x - r.sim.x, L.z - r.sim.z).toFixed(2), fov: L.fov, screen: window.__hoodShell.screen, pick: [[0, 0.7], [0, 0.4], [0.5, 0.5], [-0.5, 0.5]].map(([a, b]) => (window.__hoodPick?.(a, b) || []).slice(0, 2))} : null })
      row.shots.push({k, m}); await page.screenshot({path: path.join(out, `${size}-${sp.id}-${k}.jpg`), type: 'jpeg', quality: 70, timeout: 90000}).catch(() => {})
    }
    rep.spaces.push(row); console.log(sp.id, JSON.stringify(row.shots.map(s => s.m)).slice(0, 2000))
  }
} catch (e) { rep.errors.push('fatal ' + String(e?.message || e).slice(0, 300)) }
finally { writeFileSync(path.join(out, `${size}-report.json`), JSON.stringify(rep, null, 1)); await browser?.close(); server.kill() }
