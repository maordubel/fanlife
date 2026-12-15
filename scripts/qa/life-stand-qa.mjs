/**
 * LIFE · U14/U15 QA — the terrace and the concourse in the real build, phone (390×844 touch) and desktop (1366×768).
 * The stand opens a matchday chapter, the hero is put in the tunnel (concourse) and then on the walkway (terrace); each
 * bar is photographed, its actions pressed, page errors and overflow measured. Changes nothing in the game.
 */
import {chromium} from 'playwright'
import {spawn} from 'node:child_process'
import {mkdirSync, mkdtempSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'

const port = '3233', base = `http://127.0.0.1:${port}`, KEY = 'qa-owner-key-0123456789abc'
const out = process.env.QA_OUT || '/tmp/life-qa'; mkdirSync(out, {recursive: true})
const data = mkdtempSync(path.join(tmpdir(), 'fanlife-qa-'))
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', port], {env: {...process.env, FAN_LIFE_ADMIN_KEY: KEY, FAN_LIFE_DATA_DIR: data}, stdio: ['ignore', 'pipe', 'pipe']})
let logs = ''; server.stdout.on('data', x => logs += x); server.stderr.on('data', x => logs += x)
const sleep = ms => new Promise(r => setTimeout(r, ms))
const size = process.env.QA_SIZE || 'phone'
const SIZES = {phone: {viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true}, desktop: {viewport: {width: 1366, height: 768}}, land: {viewport: {width: 844, height: 390}, hasTouch: true, isMobile: true}}
const rep = {size, steps: []}
const note = (k, v) => { rep.steps.push({k, v}); console.log(k, JSON.stringify(v)) }
let browser
try {
  for (let n = 0; n < 240; n++) { try { if ((await fetch(base)).status < 500) break } catch {} await sleep(500) }
  browser = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']})
  const login = await browser.newContext(); const lp = await login.newPage()
  await lp.goto(base + '/master/login', {waitUntil: 'load'}); await lp.fill('#owner-key', KEY)
  await Promise.all([lp.waitForURL(u => !String(u).includes('/login'), {timeout: 120000}), lp.click('button[type=submit]')])
  const cookies = await login.cookies(); await login.close()
  const ctx = await browser.newContext({...SIZES[size], deviceScaleFactor: 1}); await ctx.addCookies(cookies)
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(String(e.message).slice(0, 200)))
  const shot = async n => { await page.screenshot({path: path.join(out, `${size}-${n}.jpg`), type: 'jpeg', quality: 80, timeout: 120000}).catch(e => errs.push('shot ' + e.message.slice(0, 60))) }
  await page.goto(`${base}/qa/life-world?club=${process.env.QA_CLUB || 'hapoel-tel-aviv'}&start=play&quality=lite&clock=19:40&chapter=the-way-in`, {waitUntil: 'domcontentloaded', timeout: 180000})
  await page.waitForFunction(() => !!window.__hood && !!window.__hoodShell, null, {timeout: 240000, polling: 1000})
  await sleep(6000)
  // into the street: put away every card over it (its own button) until the HUD shows
  const clear = async () => { for (let k = 0; k < 40; k++) {
    const st = await page.evaluate(() => {
      const hud = document.querySelector('[data-life="hood-job"]'), r = hud?.getBoundingClientRect()
      if (hud && r && r.width > 0 && getComputedStyle(hud).visibility !== 'hidden' && !document.querySelector('[role="dialog"]')) return 'street'
      const b = [...document.querySelectorAll('button')].find(b => /continue|got it|close|skip|start|play|later|carry on|walk on|back to the street/i.test((b.textContent || '') + ' ' + (b.getAttribute('aria-label') || '')) && b.offsetParent)
      if (b) { b.click(); return 'clicked' } return 'wait' }).catch(() => 'wait')
    if (st === 'street') return true
    if (st === 'wait') await page.keyboard.press('Escape').catch(() => {})
    await sleep(1500) } return false }
  note('street', await clear())
  // a matchday evening
  await page.evaluate(() => window.__hoodShell.patch({day: 6}))
  await sleep(2000)
  const put = async where => page.evaluate(w => { const r = window.__hood, sp = r.level.hood.stand; r.sim.x = 0; r.sim.z = w === 'tunnel' ? (sp.tunnel.z0 + sp.wallZ) / 2 : sp.walkway.z0 + 2.4 }, where)
  // the first arrival at the ground plays its film: wait it out, then stand in the tunnel again
  for (let k = 0; k < 6; k++) { await put('tunnel'); await sleep(4000); await clear(); await sleep(1500); if (await page.$('[data-life="hood-concourse"]')) break }
  const conc = await page.$('[data-life="hood-concourse"]'); note('concourse', !!conc)
  await shot('1-concourse')
  if (conc) {
    await page.click('[data-life="hood-concourse-look"]').catch(e => errs.push('look ' + e.message.slice(0, 60))); await sleep(1500); await shot('2-concourse-look')
    note('concourse-text', await page.evaluate(() => document.querySelector('[data-life="hood-concourse"]')?.textContent))
    await page.click('[data-life="hood-concourse-enter"]').catch(e => errs.push('enter ' + e.message.slice(0, 60))); await sleep(9000)
    note('after-enter-z', await page.evaluate(() => ({z: window.__hood.sim.z, wz: window.__hood.level.hood.stand.walkway.z1})))
  }
  await put('walkway'); await sleep(5000); await clear(); await put('walkway'); await sleep(3000)
  const ter = await page.$('[data-life="hood-terrace"]'); note('terrace', !!ter)
  await shot('3-terrace')
  if (ter) {
    await page.click('[data-life="hood-terrace-join"]'); await sleep(800)
    for (let i = 0; i < 24; i++) { await page.click('[data-life="hood-terrace-beat"]').catch(() => {}); if (i % 6 === 5) await page.click('[data-life="hood-terrace-switch"]').catch(() => {}); await sleep(480) }
    await shot('4-terrace-play')
    note('terrace-text', await page.evaluate(() => document.querySelector('[data-life="hood-terrace"]')?.textContent))
    note('buttons', await page.evaluate(() => [...document.querySelectorAll('[data-life^="hood-terrace-"]')].map(b => { const r = b.getBoundingClientRect(); return [b.getAttribute('data-life'), Math.round(r.width), Math.round(r.height), r.right <= innerWidth && r.bottom <= innerHeight] })))
  }
  // ── the last seven screens ──
  const sh = (fn, ...a) => page.evaluate(fn, ...a).catch(e => errs.push('eval ' + String(e.message).slice(0, 80)))
  const closeAct = async () => { for (let k = 0; k < 3; k++) { await sh(() => document.querySelector('[data-life="act-continue"], [data-life="act-done"]')?.click()); await sleep(1200) } }
  // U36 radio
  await sh(() => window.__hoodShell.act('radio-dial')); await sleep(2500); await sh(() => document.querySelector('[data-life="act-play"]')?.click()); await sleep(3500)
  note('radio-controls', await page.evaluate(() => [...document.querySelectorAll('[data-life^="act-ctl-"]')].map(b => b.textContent)))
  const aer = await page.$('[data-life="act-ctl-aerial"]'); if (aer) { const b = await aer.boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); for (let k = 0; k < 8; k++) { await sh(() => document.querySelector('[data-life="act-ctl-up"]')?.click()); await sleep(300) } await shot('5-radio-controls'); await page.mouse.up() }
  await closeAct()
  // U35 Last Square
  note('act-open-before-tile', await page.evaluate(() => !!document.querySelector('[data-life="hood-act"]')))
  await sh(() => window.__hoodShell.act('tile-flick')); for (let k = 0; k < 15 && !(await page.$('[data-life="act-play"]')); k++) await sleep(1000); await sh(() => document.querySelector('[data-life="act-play"]')?.click()); await sleep(3500)
  note('tile-controls', await page.evaluate(() => [...document.querySelectorAll('[data-life^="act-ctl-"]')].map(b => b.textContent)))
  const pw = await page.$('[data-life="act-ctl-power"]'); if (pw) { await sh(() => document.querySelector('[data-life="act-ctl-aim"]')?.click()); const b = await pw.boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await sleep(500); await shot('6-tile-power'); await page.mouse.up() }
  await sleep(1500); await closeAct()
  // U17 aftermath
  await clear(); await sh(() => window.__hoodShell.after('the-way-in')); for (let k = 0; k < 10 && !(await page.$('[data-life="hood-story-remember"]')); k++) await sleep(1000)
  note('remember', await page.evaluate(() => document.querySelector('[data-life="hood-story-remember"]')?.textContent || null))
  await shot('7-aftermath'); await sh(() => document.querySelector('[data-life="hood-story-remember"]')?.click()); await sleep(800)
  note('remembered', await page.evaluate(() => document.querySelector('[data-life="hood-story-remember"]')?.textContent || null))
  await clear()
  // U37 travel
  await sh(() => window.__hoodShell.beat({k: 'gesture', id: 'trip', mission: 'seat:coach'})); await sleep(2500)
  note('travel', await page.evaluate(() => document.querySelector('[data-life="hood-travel"]')?.textContent?.slice(0, 200) || null))
  await sh(() => document.querySelector('[data-life="hood-travel-seat-take"]')?.click()); await sleep(500); await shot('8-travel')
  await sh(() => document.querySelector('[data-life="hood-travel-cancel"]')?.click()); await sleep(1500); await clear()
  // U32 city map
  await sh(() => window.__hoodShell.go({t: 'open', to: 'map'})); await sleep(3000)
  await sh(() => document.querySelector('[data-life="hood-map-city"]')?.click()); await sleep(2500)
  note('city', await page.evaluate(() => document.querySelector('[data-life="hood-city-map"]')?.textContent?.slice(0, 240) || null))
  await shot('9-city')
  await sh(() => document.querySelector('[data-life="hood-city-close"]')?.click()); await sleep(1500); await clear()
  // U16 local pitch: into the centre circle, the press starts the game
  await sh(() => { const r = window.__hood, c = r.level.hood.court; if (c) { r.sim.x = c.centre.x; r.sim.z = c.centre.z } }); await sleep(2500)
  for (let k = 0; k < 3 && !(await page.$('[data-life="hood-pitch"]')); k++) { await page.keyboard.press('e'); await sleep(800); await sh(() => [...document.querySelectorAll('button')].find(b => /talk|play to two/i.test((b.textContent || '') + (b.getAttribute('aria-label') || '')) && b.offsetParent)?.click()); await sleep(2000) }
  if (await page.$('[data-life="hood-pitch-pass"]')) { await sh(() => document.querySelector('[data-life="hood-pitch-pass"]')?.click()); await sleep(600) }
  note('pitch', await page.evaluate(() => document.querySelector('[data-life="hood-pitch"]')?.textContent || null))
  await shot('10-pitch')
  note('overflow', await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1))
  note('errors', errs)
} catch (e) { note('fatal', String(e.message).slice(0, 300)) } finally {
  writeFileSync(path.join(out, `report-${size}.json`), JSON.stringify(rep, null, 1)); await browser?.close(); server.kill()
}
