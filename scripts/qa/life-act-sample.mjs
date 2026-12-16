/**
 * LIFE · Act One for review (16.12.2026, "it flickers, it jumps"): the film is filmed exactly. Its clock is stepped at
 * 24 fps (?filmrate=0 + __hoodFrame), the drawing scale is pinned, and each frame is read from the canvas in the frame it
 * is drawn. The glass over it (bars, subtitles, names, the chapter card) is shot once per shot from the page itself, with
 * the picture hidden, so the type is the game's own. Output: /tmp/life-act/{f/*.jpg, glass-*.png, act.json}.
 */
import {chromium} from 'playwright'
import {spawn} from 'node:child_process'
import {mkdirSync, mkdtempSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'

const port = '3250', base = `http://127.0.0.1:${port}`, KEY = 'qa-owner-key-0123456789abc', FPS = 24
const SHOTS = (process.env.SHOTS || '3.0,4.5,3.2,1.4,2.2,3.6,1.2,6.0,3.6').split(',').map(Number), LEN = SHOTS.reduce((a, b) => a + b, 0)
const out = process.env.QA_OUT || '/tmp/life-act', fr = path.join(out, 'f'); mkdirSync(fr, {recursive: true})
const VP = {width: 405, height: 720}
const data = mkdtempSync(path.join(tmpdir(), 'fanlife-a-'))
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', port], {env: {...process.env, FAN_LIFE_ADMIN_KEY: KEY, FAN_LIFE_DATA_DIR: data}, stdio: ['ignore', 'pipe', 'pipe']})
const sleep = ms => new Promise(r => setTimeout(r, ms))
const rep = {LEN, SHOTS}
let browser
try {
  for (let n = 0; n < 240; n++) { try { if ((await fetch(base)).status < 500) break } catch {} await sleep(500) }
  browser = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']})
  const login = await browser.newContext(); const lp = await login.newPage()
  await lp.goto(base + '/master/login', {waitUntil: 'load'}); await lp.fill('#owner-key', KEY)
  await Promise.all([lp.waitForURL(u => !String(u).includes('/login'), {timeout: 120000}), lp.click('button[type=submit]')])
  const cookies = await login.cookies(); await login.close()
  const ctx = await browser.newContext({viewport: VP, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true})
  await ctx.addCookies(cookies)
  await ctx.addInitScript(() => { try { localStorage.setItem('fanlife.life.hood.settings.v1', JSON.stringify({sound: false, quality: 'high', voices: false, captions: false})); localStorage.setItem('fanlife.life.hood.first.v1', JSON.stringify(['scene', 'shop', 'miss', 'map', 'cupboard', 'notebook'])) } catch {} })
  const page = await ctx.newPage()
  page.on('pageerror', e => { rep.errors = [...(rep.errors ?? []), String(e).slice(0, 200)] })
  const ev = (fn, ...a) => page.evaluate(fn, ...a).catch(e => { rep.evErr = String(e).slice(0, 200); return null })
  await page.goto(`${base}/qa/life-world?club=${process.env.QA_CLUB || 'hapoel-tel-aviv'}&start=play&quality=high&clock=07:40&filmrate=0`, {waitUntil: 'domcontentloaded', timeout: 180000})
  await page.waitForFunction(() => !!window.__hood && !!window.__hoodShell && !!window.__hoodFrame, null, {timeout: 240000, polling: 1000}); await sleep(6000)
  const settle = async () => { for (let k = 0; k < 40; k++) {
    const open = await ev(() => ({sc: window.__hoodShell.screen, talk: !!document.querySelector('[data-life="hood-talk"]'), dlg: !!document.querySelector('[role="dialog"]')}))
    if (open && open.sc === 'playing' && !open.talk && !open.dlg) return true
    await page.keyboard.press('Escape').catch(() => {})
    await ev(() => { const bs = [...document.querySelectorAll('button')].filter(b => b.offsetParent); const b = bs.find(b => /not now|continue|got it|skip|carry on|walk on|back to the street|later|close/i.test((b.textContent || '') + ' ' + (b.getAttribute('aria-label') || ''))); if (b) b.click(); else if (window.__hoodShell.screen === 'pause') window.__hoodShell.go({t: 'resume'}) })
    await sleep(1200) } return false }
  rep.settled = await settle()
  rep.film = await ev(() => { window.__hoodShell.film('act-child'); return window.__hoodShell.screen })
  await sleep(4000)
  // warm the street once (the first frames of a new place compile its shaders)
  for (const t of [0.1, 8, 15, 21, 26]) { await ev(t => window.__hoodFrame(t), t) }
  // the glass of every shot, shot once from the page with the picture hidden
  let t0 = 0
  for (let i = 0; i < SHOTS.length && !process.env.SKIP_GLASS; i++) {
    const mid = t0 + Math.min(SHOTS[i] * 0.7, SHOTS[i] - 0.05)
    await ev(t => window.__hoodFrame(t), mid); await sleep(1500)
    await ev(() => { const s = document.createElement('style'); s.id = '__glass'; s.textContent = 'canvas{visibility:hidden!important} html,body,body *{background-color:transparent!important}'; document.head.appendChild(s) })
    await page.screenshot({path: path.join(out, `glass-${i}.png`), omitBackground: true, timeout: 300000})
    await ev(() => document.getElementById('__glass')?.remove())
    t0 += SHOTS[i]
  }
  rep.narr = await ev(() => document.querySelector('[data-life="hood-narr"]')?.getAttribute('data-key') ?? null)
  // the picture, 24 frames a second, each read in the frame it is drawn
  const N = Math.round(LEN * FPS); const T = Date.now()
  for (let i = Number(process.env.START || 0); i < N; i++) {
    const url = await ev(t => window.__hoodFrame(t), i / FPS)
    if (url) writeFileSync(path.join(fr, `a${String(i).padStart(4, '0')}.jpg`), Buffer.from(url.split(',')[1], 'base64'))
    else rep.missing = (rep.missing ?? 0) + 1
    if (i % 48 === 0) { console.log('frame', i, '/', N, Math.round((Date.now() - T) / 1000), 's'); writeFileSync(path.join(out, 'act.json'), JSON.stringify({...rep, upto: i}, null, 1)) }
  }
  rep.frames = N
  // after the film: the street he is handed, a few real frames
  await ev(t => window.__hoodFilmT(t), LEN + 0.05); await sleep(500)
  for (let i = 0; i < 24; i++) { const url = await ev(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => { const cs = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0]; r(cs?.toDataURL('image/jpeg', 0.92)) })))); if (url) writeFileSync(path.join(fr, `b${String(i).padStart(4, '0')}.jpg`), Buffer.from(url.split(',')[1], 'base64')) }
  await page.screenshot({path: path.join(out, 'glass-after.png'), timeout: 300000})
  rep.screenAfter = await ev(() => window.__hoodShell.screen)
} catch (e) { rep.error = String(e?.message || e).slice(0, 500) }
finally { writeFileSync(path.join(out, 'act.json'), JSON.stringify(rep, null, 1)); await browser?.close(); server.kill() }
