/**
 * LIFE · the city district (round 1): screenshots of the hood on each prototype club's real streets, for the owner's
 * review. The hero is set down at the real rooms' doors one after another. Output: $QA_OUT/<club>-<n>-<room>.jpg + report.json.
 */
import {chromium} from 'playwright'
import {spawn} from 'node:child_process'
import {mkdirSync, mkdtempSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'

const port = '3251', base = `http://127.0.0.1:${port}`, KEY = 'qa-owner-key-0123456789abc'
const out = process.env.QA_OUT || '/tmp/life-city'; mkdirSync(out, {recursive: true})
const data = mkdtempSync(path.join(tmpdir(), 'fanlife-c-'))
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', port], {env: {...process.env, FAN_LIFE_ADMIN_KEY: KEY, FAN_LIFE_DATA_DIR: data}, stdio: ['ignore', 'pipe', 'pipe']})
const sleep = ms => new Promise(r => setTimeout(r, ms))
const rep = {}
let browser
try {
  for (let n = 0; n < 240; n++) { try { if ((await fetch(base)).status < 500) break } catch {} await sleep(500) }
  browser = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']})
  const login = await browser.newContext(); const lp = await login.newPage()
  await lp.goto(base + '/master/login', {waitUntil: 'load'}); await lp.fill('#owner-key', KEY)
  await Promise.all([lp.waitForURL(u => !String(u).includes('/login'), {timeout: 120000}), lp.click('button[type=submit]')])
  const cookies = await login.cookies(); await login.close()
  for (const club of (process.env.QA_CLUBS || 'panathinaikos,hapoel-tel-aviv').split(',')) {
    const r = rep[club] = {errors: [], shots: []}
    const ctx = await browser.newContext({viewport: {width: 960, height: 600}, deviceScaleFactor: 1})
    await ctx.addCookies(cookies)
    await ctx.addInitScript(() => { try { localStorage.setItem('fanlife.life.hood.settings.v1', JSON.stringify({sound: false, quality: 'high', voices: false, captions: false, lang: 'en'})) } catch {} })
    const page = await ctx.newPage()
    page.on('pageerror', e => r.errors.push(String(e).slice(0, 300)))
    const ev = (fn, ...a) => page.evaluate(fn, ...a).catch(e => { r.errors.push('eval ' + String(e).slice(0, 200)); return null })
    await page.goto(`${base}/qa/life-world?club=${club}&start=play&quality=high&clock=12:30&city=1`, {waitUntil: 'domcontentloaded', timeout: 180000})
    await page.waitForFunction(() => !!window.__hood && !!window.__hoodShell, null, {timeout: 300000, polling: 1000}); await sleep(8000)
    // past the title cards, films and talks to free play (as the act sampler does): Escape only while not playing
    const settle = async () => { for (let k = 0; k < 40; k++) {
      const o = await ev(() => ({sc: window.__hoodShell.screen ?? window.__hoodShell.game?.()?.screen, talk: !!document.querySelector('[data-life="hood-talk"]'), dlg: !!document.querySelector('[role="dialog"]')}))
      if (o && o.sc === 'playing' && !o.talk && !o.dlg) return true
      await ev(() => { const b = [...document.querySelectorAll('button')].filter(b => b.offsetParent).find(b => /not now|continue|got it|skip|carry on|walk on|back to the street|later|close|resume/i.test(b.textContent || '')); b?.click() })
      if (o && o.sc === 'pause') await ev(() => window.__hoodShell.go({t: 'resume'}))
      else if (o && o.sc !== 'playing' && k % 3 === 2) await page.keyboard.press('Escape').catch(() => {})
      await sleep(1200) } return false }
    r.settled = await settle()
    r.info = await ev(() => { const h = window.__hood; return {city: !!h.level.hood?.city, paths: h.level.paths?.length ?? 0, cars: h.level.cars.length, start: h.level.start, goal: h.level.goal} })
    await sleep(6000); r.gl = await ev(() => window.__hoodGl?.() ?? null); r.profile = await ev(() => { try { return (window.__hoodProfile?.() ?? []).slice(0, 12) } catch { return null } })
    const rooms = await ev(() => window.__hood.level.hood.city.district.rooms.map(q => ({id: q.id, door: q.door, face: q.face})))
    const want = ['home', 'kiosk', 'corner', 'cafe', 'bus', 'pitch', 'school', 'park', 'club-store', 'ground']
    let n = 0
    await settle()
    await page.screenshot({path: path.join(out, `${club}-${n++}-start.jpg`), type: 'jpeg', quality: 82, timeout: 300000})
    for (const id of want) {
      const q = (rooms || []).find(x => x.id === id); if (!q) continue
      // stand on the pavement a few metres out from the door, facing along the street
      // along the street, the way that leads on toward the ground (−z)
      await ev(q => { const s = window.__hood.sim; s.x = q.door.x + q.face.x * 2.5; s.z = q.door.z + q.face.z * 2.5; s.vx = 0; s.vz = 0; let ax = q.face.z, az = -q.face.x; if (az > 0) { ax = -ax; az = -az } s.heading = Math.atan2(ax, az); if (window.__hoodShell?.screen === 'paused') window.__hoodShell.resume?.() }, q)
      await sleep(5000); await settle(); await sleep(2500)
      const f = path.join(out, `${club}-${n++}-${id}.jpg`)
      await page.screenshot({path: f, type: 'jpeg', quality: 82, timeout: 300000}); r.shots.push(f)
      r[id] = await ev(() => ({x: window.__hood.sim.x, z: window.__hood.sim.z}))
    }
    // before: the same club's made-up street at the same hour, from his front door
    const bp = await ctx.newPage(); page.close().catch(() => {})
    await bp.goto(`${base}/qa/life-world?club=${club}&start=play&quality=high&clock=12:30`, {waitUntil: 'domcontentloaded', timeout: 180000})
    await bp.waitForFunction(() => !!window.__hood && !!window.__hoodShell, null, {timeout: 300000, polling: 1000}).catch(() => {}); await sleep(9000)
    for (let k = 0; k < 30; k++) { const o = await bp.evaluate(() => ({sc: window.__hoodShell.screen})).catch(() => null); if (o?.sc === 'playing') break; if (o?.sc === 'pause') await bp.evaluate(() => window.__hoodShell.go({t: 'resume'})).catch(() => {}); await bp.evaluate(() => { const b = [...document.querySelectorAll('button')].filter(b => b.offsetParent).find(b => /continue|skip|got it|close|not now/i.test(b.textContent || '')); b?.click() }).catch(() => {}); await sleep(1200) }
    await sleep(4000); r.glBefore = await bp.evaluate(() => window.__hoodGl?.() ?? null).catch(() => null)
    await bp.screenshot({path: path.join(out, `${club}-before.jpg`), type: 'jpeg', quality: 82, timeout: 300000})
    await ctx.close()
  }
} catch (e) { rep.fatal = String(e).slice(0, 500) } finally {
  writeFileSync(path.join(out, 'report.json'), JSON.stringify(rep, null, 1))
  await browser?.close(); server.kill('SIGTERM')
}
