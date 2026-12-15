/**
 * LIFE · QA round 4 — U09 archive preview (open, swipe, zoom, keys, back, full archive → leave card + ticket, reload → same
 * picture), the performance meter, and the eight arc acts, in the real build on phone, desktop and landscape.
 */
import {chromium} from 'playwright'
import {spawn} from 'node:child_process'
import {mkdirSync, mkdtempSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'

const port = '3234', base = `http://127.0.0.1:${port}`, KEY = 'qa-owner-key-0123456789abc'
const out = process.env.QA_OUT || '/tmp/life-qa'; mkdirSync(out, {recursive: true})
const data = mkdtempSync(path.join(tmpdir(), 'fanlife-qa-'))
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', port], {env: {...process.env, FAN_LIFE_ADMIN_KEY: KEY, FAN_LIFE_DATA_DIR: data}, stdio: ['ignore', 'pipe', 'pipe']})
let logs = ''; server.stdout.on('data', x => logs += x); server.stderr.on('data', x => logs += x)
const sleep = ms => new Promise(r => setTimeout(r, ms))
const size = process.env.QA_SIZE || 'phone'
const SIZES = {phone: {viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true}, desktop: {viewport: {width: 1366, height: 768}}, land: {viewport: {width: 844, height: 390}, hasTouch: true, isMobile: true}}
const rep = {size, steps: []}, errs = []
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
  await ctx.addInitScript(() => { try { localStorage.setItem('fanlife.life.hood.settings.v1', JSON.stringify({sound: false, quality: 'lite', perf: true})) } catch {} })
  const page = await ctx.newPage(); page.on('pageerror', e => errs.push(String(e.message).slice(0, 200)))
  const shot = async n => { await page.screenshot({path: path.join(out, `${size}-${n}.jpg`), type: 'jpeg', quality: 80, timeout: 120000}).catch(e => errs.push('shot ' + e.message.slice(0, 60))) }
  const sh = (fn, ...a) => page.evaluate(fn, ...a).catch(e => { errs.push('eval ' + String(e.message).slice(0, 80)); return null })
  const url = `${base}/qa/life-world?club=${process.env.QA_CLUB || 'hapoel-tel-aviv'}&start=play&quality=lite&clock=16:40`
  const boot = async () => {
    await page.goto(url, {waitUntil: 'domcontentloaded', timeout: 180000})
    await page.waitForFunction(() => !!window.__hood && !!window.__hoodShell, null, {timeout: 240000, polling: 1000}); await sleep(6000)
    await sleep(4000)
    for (let k = 0; k < 60; k++) {
      const st = await page.evaluate(() => {
        if (window.__hoodShell.archive) return 'archive'
        if (window.__hoodShell.screen === 'playing' && !document.querySelector('[role="dialog"]')) return 'street'
        const b = [...document.querySelectorAll('button')].find(b => /continue|got it|skip|start|play|later|carry on|walk on|back to the street/i.test((b.textContent || '') + ' ' + (b.getAttribute('aria-label') || '')) && b.offsetParent)
        if (b) { b.click(); return 'clicked' } return 'wait' }).catch(() => 'wait')
      if (st === 'street' || st === 'archive') return st
      if (st === 'wait') await page.keyboard.press('Escape').catch(() => {})
      await sleep(1500)
    }
    return 'stuck'
  }
  note('boot', await boot())
  await shot('0-street-perf')
  note('perf', await sh(() => document.querySelector('[data-life="hood-perf"]')?.textContent ?? null))
  // U22 → U09: the street must be quiet (the first arrival's film plays on its own)
  const settle = async () => { let calm = 0; for (let k = 0; k < 60 && calm < 3; k++) { const sc = await sh(() => window.__hoodShell.screen); if (sc === 'playing') calm++; else { calm = 0; if (sc === 'pause') await sh(() => window.__hoodShell.go({t: 'resume'})); else await sh(() => document.querySelector('[data-life="hood-film"] button, button[data-card-primary]')?.click()) } await sleep(1500) } }
  await settle()
  for (let k = 0; k < 4; k++) { await sh(() => window.__hoodShell.shop('club', {m: 'heritage', i: 0})); await sleep(2500); if (await sh(() => window.__hoodShell.screen === 'store')) break; await settle() }
  note('store', await sh(() => window.__hoodShell.screen))
  await shot('1-heritage')
  note('heritage-photo-btn', await sh(() => !!document.querySelector('[data-life="hood-shop-photo"]')))
  await sh(() => document.querySelector('[data-life="hood-shop-photo"]')?.click()); await sleep(2000)
  if (!(await sh(() => !!window.__hoodShell.archive))) { await sh(() => window.__hoodShell.photo(0)); await sleep(1500) }
  await shot('2-preview')
  note('preview', await sh(() => ({i: window.__hoodShell.archive?.i, n: window.__hoodShell.archive?.items.length, text: document.querySelector('[data-life="hood-archive"]')?.textContent?.slice(0, 300)})))
  note('overflow', await sh(() => document.documentElement.scrollWidth > innerWidth))
  const box = await page.$('[data-life="hood-archive-photo"]'), b = box ? await box.boundingBox() : null
  if (b) {
    const cx = b.x + b.width / 2, cy = b.y + b.height / 2
    await page.mouse.move(cx + b.width * 0.3, cy); await page.mouse.down(); await page.mouse.move(cx - b.width * 0.3, cy, {steps: 6}); await page.mouse.up(); await sleep(800)
    note('after-swipe', await sh(() => window.__hoodShell.archive?.i))
    await page.mouse.click(cx, cy); await sleep(120); await page.mouse.click(cx, cy); await sleep(800)
    note('after-dbltap', await sh(() => window.__hoodShell.archive?.zoom)); await shot('3-zoom')
    await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx + 60, cy + 40, {steps: 5}); await page.mouse.up(); await sleep(500)
    note('after-pan', await sh(() => window.__hoodShell.archive?.pan))
    await page.keyboard.press('0'); await page.keyboard.press('ArrowRight'); await sleep(500)
    note('after-keys', await sh(() => ({i: window.__hoodShell.archive?.i, z: window.__hoodShell.archive?.zoom})))
    await page.mouse.move(cx, cy); await page.mouse.wheel(0, -200); await sleep(500); note('after-wheel', await sh(() => window.__hoodShell.archive?.zoom))
  }
  // browser back closes it, the game stays
  if (await sh(() => !!window.__hoodShell.archive)) await page.goBack({timeout: 15000}).catch(e => errs.push('back ' + e.message.slice(0, 60))); await sleep(2500)
  note('after-back', await sh(() => ({archive: !!window.__hoodShell.archive, screen: window.__hoodShell.screen, url: location.pathname})))
  // open again → full archive → leave card and ticket
  if (!(await sh(() => window.__hoodShell.screen === 'store'))) { await settle(); await sh(() => window.__hoodShell.shop('club', {m: 'heritage', i: 0})); await sleep(2000) }
  await sh(() => window.__hoodShell.photo(1)); await sleep(1500)
  await sh(() => document.querySelector('[data-life="hood-archive-full"]')?.click()); await sleep(2000)
  await shot('4-leave')
  note('leave', await sh(() => ({card: document.querySelector('[data-life="hood-leave"]')?.textContent?.slice(0, 260), go: document.querySelector('[data-life="hood-leave-go"]')?.tagName, ticket: Object.keys(localStorage).filter(k => k.includes('archive-return')).map(k => localStorage.getItem(k))})))
  // back from the archive: reload, the same picture opens again
  const want = await sh(() => window.__hoodShell.archive?.items[window.__hoodShell.archive.i]?.id)
  note('want', want)
  note('reboot', await boot()); await settle(); await sleep(2000)
  note('reopened', await sh(() => ({id: window.__hoodShell.archive?.items[window.__hoodShell.archive.i]?.id ?? null, ticketLeft: Object.keys(localStorage).some(k => k.includes('archive-return'))})))
  await shot('5-reopened')
  await sh(() => document.querySelector('[data-life="hood-archive-close"]')?.click()); await sleep(800)
  await sh(() => window.__hoodShell.go({t: 'back'})); await settle()
  // Help (27) and Settings (keys, full screen, captions, meter)
  await sh(() => window.__hoodShell.go({t: 'open', to: 'pause'})); await sleep(1500); await shot('7-pause')
  await sh(() => window.__hoodShell.go({t: 'open', to: 'help'})); await sleep(1500); await shot('7-help')
  note('help', await sh(() => document.querySelector('[data-life="hood-help"]')?.textContent?.slice(0, 300)))
  const inp = await page.$('[data-life="hood-help-search"]'); if (inp) { await inp.fill('radio'); await sleep(800); await shot('7-help-search') }
  note('help-cards', await sh(() => document.querySelectorAll('[data-life^="hood-help-card-"]').length))
  await sh(() => window.__hoodShell.go({t: 'back'})); await sleep(800)
  await sh(() => window.__hoodShell.go({t: 'open', to: 'settings'})); await sleep(1500); await shot('7-settings')
  note('keys', await sh(() => !!document.querySelector('[data-life="hood-keys"]')))
  await sh(() => window.__hoodShell.go({t: 'back'})); await sleep(600); await sh(() => window.__hoodShell.go({t: 'resume'})); await settle()
  // the arc acts
  for (const id of ['raid-slip', 'drum-tempo', 'guarantee-sign', 'crest-kit', 'lost-child', 'leaflet-ledger', 'combo-two', 'exhibition']) {
    await sh(i => window.__hoodShell.act(i), id); await sleep(2500)
    await shot(`6-${id}-intro`)
    await sh(() => document.querySelector('[data-life="act-play"]')?.click()); await sleep(2500)
    await shot(`6-${id}-play`)
    for (let k = 0; k < 160; k++) { const done = await sh(() => { if (document.querySelector('[data-life="act-story"]')) return true; document.querySelector('[data-life="act-tap"]')?.click(); return false }); if (done) break; await sleep(300) }
    await shot(`6-${id}-result`)
    note(`act-${id}`, await sh(() => ({open: !!document.querySelector('[data-life="hood-act"]'), over: document.documentElement.scrollWidth > innerWidth, story: document.querySelector('[data-life="act-story"]')?.textContent ?? null})))
    for (let k = 0; k < 4; k++) { await sh(() => document.querySelector('[data-life="act-continue"], [data-life="act-done"], [data-life="act-skip"]')?.click()); await sleep(900) }
    await settle()
  }
} catch (e) { errs.push('fatal ' + String(e?.message || e).slice(0, 300)) }
finally {
  rep.errors = errs; rep.logTail = logs.slice(-1500)
  writeFileSync(path.join(out, `${size}-report.json`), JSON.stringify(rep, null, 1))
  await browser?.close(); server.kill()
}
