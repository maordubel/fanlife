/**
 * LIFE · the soak (engine round, owner 15.12.2026: "no stuck game flow, the screen runs fully"). A bot plays the real
 * build from the title for QA_MIN minutes like a restless player: walks, talks, takes every card, plays every act through
 * its one-button way, opens and shuts the map and the pause, presses Escape and Back at odd moments, hides the tab, and
 * reloads now and then. It writes down every moment the game would not let him go on:
 *   stuck    — the same screen and the same words for STUCK_S seconds, whatever he presses
 *   frozen   — in the street with nothing over it, and none of four directions moves him
 *   error    — a page error
 * plus the frame times it saw. Shots of every finding. Changes nothing in the game.
 */
import {chromium} from 'playwright'
import {spawn} from 'node:child_process'
import {mkdirSync, mkdtempSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'

const port = process.env.QA_PORT || '3240', base = `http://127.0.0.1:${port}`, KEY = 'qa-owner-key-0123456789abc'
const out = process.env.QA_OUT || '/tmp/life-soak'; mkdirSync(out, {recursive: true})
const club = process.env.QA_CLUB || 'hapoel-tel-aviv', size = process.env.QA_SIZE || 'phone', MIN = Number(process.env.QA_MIN || 20), STUCK_S = 50
const data = mkdtempSync(path.join(tmpdir(), 'fanlife-soak-'))
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', port], {env: {...process.env, FAN_LIFE_ADMIN_KEY: KEY, FAN_LIFE_DATA_DIR: data}, stdio: ['ignore', 'pipe', 'pipe']})
let logs = ''; server.stdout.on('data', x => logs += x); server.stderr.on('data', x => logs += x)
const sleep = ms => new Promise(r => setTimeout(r, ms))
const SIZES = {phone: {viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true}, desktop: {viewport: {width: 1366, height: 768}}, land: {viewport: {width: 844, height: 390}, hasTouch: true, isMobile: true}}
const rnd = (() => { let s = 12345; return () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff })()
const pick = a => a[Math.floor(rnd() * a.length)]
const rep = {club, size, minutes: MIN, findings: [], screens: {}, acts: {}, frames: [], reloads: 0, ages: [], done: []}
let browser, page, shotN = 0
const shot = async n => { try { await page.screenshot({path: path.join(out, `${size}-${String(shotN++).padStart(3, '0')}-${n}.jpg`), type: 'jpeg', quality: 70, timeout: 60000}) } catch {} }
const find = async (k, v) => { rep.findings.push({t: Math.round((Date.now() - T0) / 1000), k, v}); console.log('FINDING', k, JSON.stringify(v).slice(0, 300)); await shot(k) }
const ev = (fn, ...a) => page.evaluate(fn, ...a).catch(() => null)
let T0 = Date.now()

/** what is on the glass now */
const look = () => ev(() => {
  const sh = window.__hoodShell, r = window.__hood
  const vis = el => { if (!el) return false; const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(el).visibility !== 'hidden' }
  const dlg = [...document.querySelectorAll('[role="dialog"]')].filter(vis)
  const act = document.querySelector('[data-life="hood-act"]')
  const words = (dlg.at(-1)?.textContent || document.querySelector('main, section')?.textContent || '').replace(/\s+/g, ' ').slice(0, 160)
  return {screen: sh?.screen ?? null, dlg: dlg.length, act: vis(act), x: r?.sim?.x ?? null, z: r?.sim?.z ?? null, words, age: sh?.state?.()?.age ?? null, done: sh?.state?.()?.done?.length ?? null}
})
/** press the most forward button on the top card (primary first), never Leave/Quit/real purchase */
const answer = () => ev(() => {
  const vis = el => { const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0 && !el.disabled }
  const top = [...document.querySelectorAll('[role="dialog"], [data-life="hood-act"], section[data-life]')].filter(vis).at(-1) || document.body
  const bad = /quit|save and leave|open website|secure checkout|delete|new life|leave the game/i
  const bs = [...top.querySelectorAll('button, a[role="button"]')].filter(b => vis(b) && !bad.test(b.textContent || '') && !b.closest('[data-life="hood-perf"]'))
  const b = bs.find(x => x.dataset.primary === 'true' || x.dataset.cardPrimary === 'true') || bs.find(x => /continue|play|go|begin|carry on|got it|yes|start|next|resume|skip/i.test(x.textContent || '')) || bs[Math.floor(Math.random() * bs.length)]
  if (b) { b.click(); return (b.textContent || b.getAttribute('aria-label') || '').trim().slice(0, 40) } return null
})
const holdKey = async (k, ms) => { await page.keyboard.down(k); await sleep(ms); await page.keyboard.up(k) }
const playAct = async () => {
  const id = await ev(() => document.querySelector('[data-life="hood-act"]')?.getAttribute('data-act') || document.querySelector('[data-life="hood-act"] h2, [data-life="hood-act"] h1')?.textContent?.slice(0, 30) || '?')
  rep.acts[id] = (rep.acts[id] || 0) + 1
  for (let k = 0; k < 220; k++) {
    const st = await ev(() => {
      if (!document.querySelector('[data-life="hood-act"]')) return 'gone'
      const c = document.querySelector('[data-life="act-continue"]'); if (c) { c.click(); return 'cont' }
      if (document.querySelector('[data-life="act-story"]')) { const d = document.querySelector('[data-life="act-done"]'); d?.click(); return 'end' }
      const p = document.querySelector('[data-life="act-play"]'); if (p) { p.click(); return 'play' }
      const t = document.querySelector('[data-life="act-tap"]'); if (t && !t.disabled) { t.click(); return 'tap' }
      return 'wait' })
    if (st === 'gone') return
    await sleep(250)
  }
  await find('act-long', {id})
}

try {
  for (let n = 0; n < 240; n++) { try { if ((await fetch(base)).status < 500) break } catch {} await sleep(500) }
  browser = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']})
  const login = await browser.newContext(); const lp = await login.newPage()
  await lp.goto(base + '/master/login', {waitUntil: 'load'}); await lp.fill('#owner-key', KEY)
  await Promise.all([lp.waitForURL(u => !String(u).includes('/login'), {timeout: 120000}), lp.click('button[type=submit]')])
  const cookies = await login.cookies(); await login.close()
  const ctx = await browser.newContext({...SIZES[size], deviceScaleFactor: 1}); await ctx.addCookies(cookies)
  await ctx.addInitScript(() => { try { if (!localStorage.getItem('fanlife.life.hood.settings.v1')) localStorage.setItem('fanlife.life.hood.settings.v1', JSON.stringify({sound: false, quality: 'lite'})) } catch {} })
  page = await ctx.newPage()
  page.on('pageerror', e => { void find('error', String(e.message).slice(0, 300)) })
  page.on('console', m => { if (m.type() === 'error' && !/favicon|404|Failed to load resource/i.test(m.text())) rep.findings.push({t: Math.round((Date.now() - T0) / 1000), k: 'console', v: m.text().slice(0, 200)}) })
  const url = `${base}/qa/life-world?club=${club}&start=title&quality=lite`
  await page.goto(url, {waitUntil: 'domcontentloaded', timeout: 180000})
  await page.waitForFunction(() => !!window.__hoodShell, null, {timeout: 240000, polling: 1000})
  const tb = Date.now(); await page.waitForFunction(() => window.__hoodShell?.screen && window.__hoodShell.screen !== 'boot', null, {timeout: 300000, polling: 500}).catch(() => {}); rep.bootS = Math.round((Date.now() - tb) / 100) / 10
  rep.warm = await ev(() => window.__hoodShell?.warm ?? null)
  T0 = Date.now()
  let sig = '', since = Date.now(), lastGl = 0, lastReload = Date.now(), lastStuckSig = ''
  while (Date.now() - T0 < MIN * 60000) {
    const s = await look()
    if (!s) { await sleep(1000); continue }
    rep.screens[s.screen] = (rep.screens[s.screen] || 0) + 1
    if (s.age !== null && rep.ages.at(-1) !== s.age) rep.ages.push(s.age)
    // stuck: the same screen and words, whatever he has pressed
    const now = `${s.screen}|${s.dlg}|${s.act}|${s.words}`
    if (now !== sig) { sig = now; since = Date.now() }
    else if (Date.now() - since > STUCK_S * 1000 && s.screen !== 'playing' && lastStuckSig !== sig) { lastStuckSig = sig; await find('stuck', {screen: s.screen, words: s.words}); await page.keyboard.press('Escape'); since = Date.now() }
    // frames
    if (Date.now() - lastGl > 15000) { lastGl = Date.now(); const g = await ev(() => window.__hoodGl?.()); if (g) rep.frames.push({t: Math.round((Date.now() - T0) / 1000), fps: g.fps, ms: g.ms, calls: g.calls, tris: g.triangles, screen: s.screen, real: await ev(() => new Promise(res => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 1000) requestAnimationFrame(f); else res(n) }; requestAnimationFrame(f) }))}) }
    // a reload now and then (a phone that dropped the tab): he must come back to Continue and to where he was
    if (Date.now() - lastReload > 6 * 60000 && s.screen === 'playing' && !s.dlg && !s.act) {
      lastReload = Date.now(); rep.reloads++
      const before = {x: s.x, z: s.z, done: s.done}
      await page.reload({waitUntil: 'domcontentloaded', timeout: 180000}); await page.waitForFunction(() => !!window.__hoodShell, null, {timeout: 240000, polling: 1000}); await sleep(4000)
      for (let k = 0; k < 30; k++) { const t = await look(); if (t?.screen === 'title') { const ok = await ev(() => { const b = [...document.querySelectorAll('button')].find(x => /continue/i.test(x.textContent || '')); b?.click(); return !!b }); if (!ok) await find('no-continue', {}); break } await sleep(1000) }
      await sleep(5000); const after = await look()
      if (after && before.done !== null && after.done !== null && after.done < before.done) await find('lost-progress', {before, after})
      continue
    }
    if (s.act) { await playAct(); continue }
    if (s.screen === 'title') { await ev(() => [...document.querySelectorAll('button')].find(x => /continue|new life/i.test(x.textContent || ''))?.click()); await sleep(1500); continue }
    if (s.screen === 'name') { const i = await page.$('input'); if (i) { await i.fill('Avi'); await page.keyboard.press('Enter') } else await answer(); await sleep(1500); continue }
    if (['settings', 'help', 'map', 'bag', 'cupboard', 'album', 'notebook', 'slip'].includes(s.screen) && !s.dlg) { await page.keyboard.press(rnd() < 0.5 ? 'Escape' : 'Escape'); await sleep(900); continue }
    if (s.screen !== 'playing' || s.dlg) {
      // a restless player: sometimes Escape or Back instead of the button
      const r = rnd()
      if (r < 0.12) await page.keyboard.press('Escape')
      else if (r < 0.16 && s.screen === 'playing') await page.goBack({timeout: 5000}).catch(() => {})
      else if (!(await answer())) await page.keyboard.press('Escape')
      await sleep(900); continue
    }
    // in the street
    const r = rnd()
    if (r < 0.55) {
      // mostly he follows the glass's arrow (the next corner on the way to whoever has the mission), sometimes he wanders
      const nav = rnd() < 0.8 ? await ev(() => { const n = window.__hoodShell.nav?.(), r = window.__hood; return n && n.way && n.yaw !== null ? {wx: n.way.x - r.sim.x, wz: n.way.z - r.sim.z, yaw: n.yaw} : null }) : null
      let k = pick(['KeyW', 'KeyW', 'KeyW', 'KeyA', 'KeyD', 'KeyS'])
      if (nav) { const fx = Math.sin(nav.yaw), fz = Math.cos(nav.yaw), f = nav.wx * fx + nav.wz * fz, rr = -nav.wx * fz + nav.wz * fx
        k = Math.abs(f) >= Math.abs(rr) ? (f > 0 ? 'KeyW' : 'KeyS') : (rr > 0 ? 'KeyD' : 'KeyA') }
      const a = await look(); await holdKey(k, 900 + rnd() * 1400); const b = await look()
      if (a && b && a.screen === 'playing' && b.screen === 'playing' && !b.dlg && !b.act && Math.hypot((b.x ?? 0) - (a.x ?? 0), (b.z ?? 0) - (a.z ?? 0)) < 0.05) {
        let moved = false
        for (const d of ['KeyW', 'KeyS', 'KeyA', 'KeyD']) { const c = await look(); await holdKey(d, 1800); const e = await look(); if (!c || !e || e.screen !== 'playing' || e.dlg) { moved = true; break } if (Math.hypot(e.x - c.x, e.z - c.z) > 0.05) { moved = true; break } }
        if (!moved) await find('frozen', {x: b.x, z: b.z, words: b.words})
      }
    } else if (r < 0.80) { await page.keyboard.press('KeyE'); await sleep(800) }
    else if (r < 0.86) { await page.keyboard.press('KeyM'); await sleep(1500); await page.keyboard.press('Escape') }
    else if (r < 0.91) { await page.keyboard.press('Escape'); await sleep(1200); await page.keyboard.press('Escape') }
    else if (r < 0.94) { await ev(() => { document.dispatchEvent(new Event('visibilitychange')) }); await sleep(500) }
    else { await page.goBack({timeout: 5000}).catch(() => {}); await sleep(1500) }
    await sleep(300)
  }
  const fin = await look(); rep.end = fin
  rep.done = await ev(() => window.__hoodShell?.state?.()?.done ?? [])
  await shot('end')
} catch (e) { rep.findings.push({k: 'fatal', v: String(e?.message || e).slice(0, 400)}) }
finally {
  rep.logTail = logs.slice(-2000)
  writeFileSync(path.join(out, `${size}-${club}-report.json`), JSON.stringify(rep, null, 1))
  console.log('SUMMARY', JSON.stringify({findings: rep.findings.length, kinds: rep.findings.reduce((m, f) => (m[f.k] = (m[f.k] || 0) + 1, m), {}), ages: rep.ages, acts: Object.keys(rep.acts).length, reloads: rep.reloads}))
  await browser?.close(); server.kill()
}
