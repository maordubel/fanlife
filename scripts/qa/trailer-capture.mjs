/**
 * TRAILER CAPTURE — the LIFE game itself, photographed and filmed for the owner's trailer (14.12.2026: "only material
 * that is in the game"). Runs on the production build in a real browser (GitHub's runner: the cloud machine has too
 * little memory for the build). Nothing here changes the game.
 *
 *   stills  — every club × three hours: the street at each named place, inside both shops, the terrace, the screens
 *             (map, notebook, cupboard, bag, settings), a meeting card, the title screen. Wide 1920x1080 and tall 1080x1920.
 *   clips   — a few shots filmed frame by frame on a stepped clock (requestAnimationFrame and performance.now are held
 *             and advanced 1/30 s per frame), so the motion is smooth however slow the software renderer is.
 * Output: $CAPTURE_OUT (default /tmp/trailer-capture), uploaded by .github/workflows/trailer-capture.yml.
 */
import {chromium} from 'playwright'
import {spawn} from 'node:child_process'
import {mkdirSync, mkdtempSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'

const port = process.env.CAPTURE_PORT || '3229', base = `http://127.0.0.1:${port}`, KEY = 'capture-owner-key-0123456789'
const out = process.env.CAPTURE_OUT || '/tmp/trailer-capture'; mkdirSync(out, {recursive: true})
const data = mkdtempSync(path.join(tmpdir(), 'fanlife-capture-'))
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', port], {env: {...process.env, FAN_LIFE_ADMIN_KEY: KEY, FAN_LIFE_DATA_DIR: data}, stdio: ['ignore', 'pipe', 'pipe']})
let logs = ''; server.stdout.on('data', x => logs += x); server.stderr.on('data', x => logs += x)
const log = []; const note = (...a) => { const s = a.join(' '); log.push(s); console.log(s) }
const sleep = ms => new Promise(r => setTimeout(r, ms))

// the stepped clock: off while the page loads, on while a clip is filmed
const CLOCK = `(() => { const rRAF = window.requestAnimationFrame.bind(window), rNow = performance.now.bind(performance); let on = false, base = 0, v = 0, q = []
  window.__vt = {start() { on = true; base = rNow(); v = 0 }, stop() { on = false; q.splice(0).forEach(f => rRAF(f)) }, step(ms) { v += ms; const t = base + v; q.splice(0).forEach(f => { try { f(t) } catch (e) {} }) }}
  performance.now = () => on ? base + v : rNow()
  window.requestAnimationFrame = f => on ? (q.push(f), q.length) : rRAF(f) })()`

const CLUBS = (process.env.CAPTURE_CLUBS || 'olympiacos,hapoel-tel-aviv,celtic,st-pauli,panathinaikos,aek-athens').split(',')
const HOURS = (process.env.CAPTURE_HOURS || '12:30,17:50,21:30').split(',')
const ALL_SIZES = {wide: {width: 1920, height: 1080}, tall: {width: 1080, height: 1920}}
const SIZES = Object.fromEntries((process.env.CAPTURE_SIZES || 'wide,tall').split(',').map(k => [k, ALL_SIZES[k]]))

let browser
try {
  for (let n = 0; n < 240; n++) { try { if ((await fetch(base)).status < 500) break } catch {} await sleep(500) }
  browser = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']})
  // one owner session for every context: the stand is closed to anyone else
  const login = await browser.newContext(); const lp = await login.newPage()
  await lp.goto(base + '/master/login', {waitUntil: 'load'}); await lp.fill('#owner-key', KEY)
  await Promise.all([lp.waitForURL(u => !String(u).includes('/login'), {timeout: 120000}), lp.click('button[type=submit]')])
  const cookies = await login.cookies(); await login.close()

  const open = async (size, url) => {
    const ctx = await browser.newContext({viewport: SIZES[size], deviceScaleFactor: 1, hasTouch: size === 'tall'}); await ctx.addCookies(cookies); await ctx.addInitScript(CLOCK)
    const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(String(e.message).slice(0, 160)))
    await page.goto(base + url, {waitUntil: 'domcontentloaded', timeout: 180000})
    await page.waitForFunction(() => !!window.__hood && !!window.__hood.level?.hood, null, {timeout: 240000, polling: 1000})
    await sleep(3000)
    await clear(page)
    return {ctx, page, errs}
  }
  // into the street: wait out the boot, then put away every card over it (the chapter card's own button) until the HUD shows
  const clear = async page => {
    for (let k = 0; k < 30; k++) {
      const st = await page.evaluate(() => {
        const hud = document.querySelector('[data-life="hood-job"]'), r = hud?.getBoundingClientRect()
        if (hud && r && r.width > 0 && getComputedStyle(hud).visibility !== 'hidden' && !document.querySelector('[role="dialog"]')) return 'street'
        const b = [...document.querySelectorAll('button')].find(b => /continue|got it|close|skip|start|play|later/i.test((b.textContent || '') + ' ' + (b.getAttribute('aria-label') || '')) && b.offsetParent)
        if (b) { b.click(); return 'clicked' }
        return 'wait'
      }).catch(() => 'wait')
      if (st === 'street') return true
      if (st === 'wait') await page.keyboard.press('Escape').catch(() => {})
      await sleep(1500)
    }
    note('clear: the street never showed'); return false
  }
  const shot = async (page, name) => { await page.evaluate(() => { window.__vt.start(); for (let k = 0; k < 24; k++) window.__vt.step(1000 / 30) }).catch(() => {})
    await page.screenshot({path: path.join(out, name + '.jpg'), type: 'jpeg', quality: 92, timeout: 180000}).catch(e => note('shot failed', name, e.message.slice(0, 80))); await page.evaluate(() => window.__vt.stop()).catch(() => {}); note('shot', name, new Date().toISOString().slice(11, 19)) }
  const go = async (page, x, z, heading) => { await page.evaluate(([x, z, h]) => { const s = window.__hood.sim; s.x = x; s.z = z; s.vx = 0; s.vz = 0; if (h !== null) s.heading = h }, [x, z, heading ?? null]); await sleep(300) }

  // ── stills ───────────────────────────────────────────────────────────────────────────────────────────────
  for (const size of Object.keys(SIZES)) for (const club of CLUBS) for (const hour of HOURS) {
    const tag = `${size}-${club}-${hour.replace(':', '')}`
    let s
    try { s = await open(size, `/qa/life-world?club=${club}&start=play&quality=high&clock=${hour}`) } catch (e) { note('open failed', tag, e.message.slice(0, 120)); continue }
    const {page} = s
    try {
      await shot(page, `${tag}-start`)
      const meta = await page.evaluate(() => { const h = window.__hood.level.hood; return {places: h.places.map(p => ({id: p.id, x: p.x, z: p.z})), shops: h.shops ? Object.fromEntries(Object.entries(h.shops).map(([k, v]) => [k, {door: v.door, dir: v.dir, floor: v.rooms.floor, heritage: v.rooms.heritage}])) : null, stand: h.stand ? {walkway: h.stand.walkway} : null, cast: (h.cast ?? []).map(c => ({id: c.id, x: c.x, z: c.z, face: c.face}))} })
      // each named place, from a step back on the pavement
      for (const p of meta.places) { await go(page, p.x, p.z + 4, Math.PI); await shot(page, `${tag}-place-${p.id}`) }
      // inside the shops: the floor, the heritage corner
      if (meta.shops) for (const [id, sp] of Object.entries(meta.shops)) {
        const f = sp.floor, hr = sp.heritage
        await go(page, (f.x0 + f.x1) / 2, sp.dir > 0 ? f.z0 + 0.8 : f.z1 - 0.8, sp.dir > 0 ? 0 : Math.PI); await shot(page, `${tag}-shop-${id}-floor`)
        await go(page, (hr.x0 + hr.x1) / 2 + 1, (hr.z0 + hr.z1) / 2, null); await shot(page, `${tag}-shop-${id}-heritage`)
      }
      // the terrace from the walkway
      if (meta.stand) { const w = meta.stand.walkway; await go(page, (w.x0 + w.x1) / 2, (w.z0 + w.z1) / 2, Math.PI); await shot(page, `${tag}-stand`) }
      // a meeting: walk up to the first cast member in his years and press the use key
      if (hour === '17:50' && meta.cast.length) { const c = meta.cast[0]; await go(page, c.x + Math.sin(c.face) * 1.6, c.z + Math.cos(c.face) * 1.6, c.face + Math.PI); await page.keyboard.press('e'); await sleep(2500); await shot(page, `${tag}-meet-${c.id}`); await clear(page) }
      // the screens, once per club and size
      if (hour === HOURS[0]) for (const to of ['map', 'notebook', 'cupboard', 'bag', 'settings']) {
        await page.evaluate(t => window.__hoodShell?.go({t: 'open', to: t}), to).catch(() => {}); await sleep(2500); await shot(page, `${tag}-screen-${to}`); await clear(page)
      }
    } catch (e) { note('stills failed', tag, e.message.slice(0, 160)) }
    if (s.errs.length) note('page errors', tag, s.errs.slice(0, 3).join(' | '))
    await s.ctx.close()
  }

  // the title screen
  if (CLUBS[0] === 'olympiacos') for (const size of Object.keys(SIZES)) {
    try { const ctx = await browser.newContext({viewport: SIZES[size]}); await ctx.addCookies(cookies); const p = await ctx.newPage()
      await p.goto(base + '/qa/life-world?club=olympiacos&quality=high&clock=18:40', {waitUntil: 'domcontentloaded'}); await sleep(25000); await shot(p, `${size}-title`); await ctx.close() } catch (e) { note('title failed', e.message.slice(0, 120)) }
  }

  // ── clips: a stepped clock, 30 frames a second ─────────────────────────────────────────────────────────────
  const CLIPS = [
    {name: 'walk-street-dusk', club: 'olympiacos', hour: '18:40', keys: ['w'], secs: 5},
    {name: 'walk-street-noon', club: 'hapoel-tel-aviv', hour: '12:30', keys: ['w'], secs: 5},
    {name: 'run-street-night', club: 'celtic', hour: '21:30', keys: ['w', 'Shift'], secs: 4},
    {name: 'walk-into-shop', club: 'olympiacos', hour: '17:50', keys: ['w'], secs: 5, at: 'shop'},
    {name: 'terrace-night', club: 'st-pauli', hour: '21:30', keys: ['w'], secs: 4, at: 'stand'},
  ]
  for (const size of Object.keys(SIZES)) for (const c of CLIPS.filter(c => CLUBS.includes(c.club))) {
    let s
    try { s = await open(size, `/qa/life-world?club=${c.club}&start=play&quality=high&clock=${c.hour}`) } catch (e) { note('clip open failed', c.name, e.message.slice(0, 120)); continue }
    const {page} = s, dir = path.join(out, `clip-${size}-${c.name}`); mkdirSync(dir, {recursive: true})
    try {
      if (c.at === 'shop') { const sp = await page.evaluate(() => { const v = window.__hood.level.hood.shops?.club; return v ? {door: v.door, dir: v.dir} : null }); if (sp) await go(page, sp.door.x, sp.door.z - sp.dir * 3.5, sp.dir > 0 ? 0 : Math.PI) }
      if (c.at === 'stand') { const w = await page.evaluate(() => window.__hood.level.hood.stand?.walkway ?? null); if (w) await go(page, (w.x0 + w.x1) / 2 - 6, (w.z0 + w.z1) / 2, Math.PI / 2) }
      await page.evaluate(() => window.__vt.start())
      for (const k of c.keys) await page.keyboard.down(k)
      const n = Math.min(c.secs, Number(process.env.CAPTURE_CLIP_SECS || 4)) * 30
      for (let f = 0; f < n; f++) {
        await page.evaluate(() => window.__vt.step(1000 / 30))
        await page.screenshot({path: path.join(dir, String(f).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 90, timeout: 120000})
      }
      for (const k of c.keys) await page.keyboard.up(k)
      await page.evaluate(() => window.__vt.stop())
      note('clip', size, c.name, n, 'frames')
    } catch (e) { note('clip failed', size, c.name, e.message.slice(0, 160)) }
    await s.ctx.close()
  }
} catch (e) { note('capture failed', e.message) }
finally {
  writeFileSync(path.join(out, 'capture-log.txt'), log.join('\n') + '\n\n--- server ---\n' + logs.slice(-20000))
  await browser?.close().catch(() => {}); server.kill('SIGTERM')
}
