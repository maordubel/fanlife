/**
 * LIFE · ACTS QA — every mini-game of the game opened in the real build, on a phone (390×844, touch) and a desktop
 * (1366×768): intro, play, result photographed; page errors, horizontal overflow, the tap control's size, the banter
 * lines and the result measured. Runs on GitHub's runner (the cloud machine cannot build). Changes nothing in the game.
 * Output: $QA_OUT/<size>/<act>-{1-intro,2-play,3-result}.jpg and report.json.
 */
import {chromium} from 'playwright'
import {spawn} from 'node:child_process'
import {mkdirSync, mkdtempSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'

const port = process.env.QA_PORT || '3231', base = `http://127.0.0.1:${port}`, KEY = 'qa-owner-key-0123456789abc'
const out = process.env.QA_OUT || '/tmp/life-qa'; mkdirSync(out, {recursive: true})
const data = mkdtempSync(path.join(tmpdir(), 'fanlife-qa-'))
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', port], {env: {...process.env, FAN_LIFE_ADMIN_KEY: KEY, FAN_LIFE_DATA_DIR: data}, stdio: ['ignore', 'pipe', 'pipe']})
let logs = ''; server.stdout.on('data', x => logs += x); server.stderr.on('data', x => logs += x)
const sleep = ms => new Promise(r => setTimeout(r, ms))
const CLUB = process.env.QA_CLUB || 'hapoel-petah-tikva'
const ACTS = (process.env.QA_ACTS || '').split(',').filter(Boolean)
const SIZES = {phone: {viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true}, desktop: {viewport: {width: 1366, height: 768}}}
const size = process.env.QA_SIZE || 'phone'
const report = {club: CLUB, size, acts: []}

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
  await page.goto(`${base}/qa/life-world?club=${CLUB}&start=play&quality=lite&clock=17:50`, {waitUntil: 'domcontentloaded', timeout: 180000})
  await page.waitForFunction(() => !!window.__hood && !!window.__hoodShell, null, {timeout: 240000, polling: 1000})
  await sleep(4000)
  const dir = path.join(out, size); mkdirSync(dir, {recursive: true})
  const shot = async name => { await page.screenshot({path: path.join(dir, name), type: 'jpeg', quality: 80, timeout: 60000}).catch(e => errs.push('shot ' + e.message.slice(0, 80))) }
  for (const act of ACTS) {
    const r = {act, card: false, played: false, result: null, barks: [], hints: [], overflow: false, tapPx: null, errors: [], seconds: 0}
    const e0 = errs.length, t0 = Date.now()
    try {
      // put away anything over the street first
      for (let k = 0; k < 6; k++) { await page.keyboard.press('Escape').catch(() => {}); await sleep(300) }
      // the act before is put away: its result carried on, or left
      for (let k = 0; k < 4; k++) { const left = await page.evaluate(() => { const b = document.querySelector('[data-life="act-continue"]') || document.querySelector('[data-life="act-done"]'); if (b) { b.click(); return true } return false }); if (!left) break; await sleep(1500) }
      await page.evaluate(id => window.__hoodShell.act(id), act)
      const card = await page.waitForSelector('[data-life="act-play"], [data-life="act-tap"]', {timeout: 25000}).catch(() => null)
      r.card = !!card
      await sleep(1200); await shot(`${act}-1-intro.jpg`)
      r.overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
      r.tapPx = await page.evaluate(() => { const b = document.querySelector('[data-life="act-tap"]')?.getBoundingClientRect(); return b ? [Math.round(b.width), Math.round(b.height)] : null })
      if (card) {
        await page.evaluate(() => document.querySelector('[data-life="act-play"]')?.click())
        await sleep(3500); await shot(`${act}-2-play.jpg`)
        const cv = await page.$('[data-life="act-canvas"]'), box = cv ? await cv.boundingBox() : null
        for (let i = 0; i < 260; i++) {
          const done = await page.$('[data-life="act-continue"]')
          if (done) break
          // a real hand: a drag across the field every few beats; the tap way the rest of the time
          if (box && i % 3 === 0) { const x = box.x + box.width * (0.2 + (i * 37 % 60) / 100), y = box.y + box.height * (0.3 + (i * 53 % 50) / 100); await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - box.width * 0.15, y - box.height * 0.18, {steps: 4}); await page.mouse.up() }
          else await page.evaluate(() => document.querySelector('[data-life="act-tap"]')?.click())
          const h = await page.evaluate(() => document.querySelector('[data-life="act-hint"]')?.textContent || '')
          if (h && !r.hints.includes(h)) r.hints.push(h)
          await sleep(450)
        }
        r.played = true
        await sleep(1500); await shot(`${act}-3-result.jpg`)
        r.result = await page.evaluate(() => ({stat: document.querySelector('[data-life="act-stat"]')?.textContent || null, story: document.querySelector('[data-life="act-story"]')?.textContent || null, again: !!document.querySelector('[data-life="act-again"]')}))
        await page.evaluate(() => document.querySelector('[data-life="act-continue"]')?.click())
      } else {
        // an act played in the street itself (acts3d): photograph it, give it time, and leave it
        await sleep(6000); await shot(`${act}-2-play.jpg`)
      }
    } catch (e) { r.errors.push(String(e.message).slice(0, 200)) }
    r.errors.push(...errs.slice(e0)); r.seconds = Math.round((Date.now() - t0) / 1000)
    report.acts.push(r); console.log(JSON.stringify(r))
    writeFileSync(path.join(out, `report-${size}.json`), JSON.stringify(report, null, 1))
    await sleep(1500)
  }
} catch (e) {
  report.fatal = String(e.message).slice(0, 400); console.log('FATAL', report.fatal)
} finally {
  writeFileSync(path.join(out, `report-${size}.json`), JSON.stringify(report, null, 1))
  writeFileSync(path.join(out, `server-${size}.log`), logs.slice(-20000))
  await browser?.close(); server.kill()
}
