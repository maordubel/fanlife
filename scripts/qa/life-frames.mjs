/**
 * LIFE · real frames of the real game on GitHub's runner, so nobody needs a dev server and a browser on a small machine.
 * The list is scripts/qa/life-frames.json; changing it on a branch films it ("LIFE frames"), and the pictures land on the
 * branch `life-frames/<branch>` and as an artifact.
 *
 * One frame: {name, query, w?, h?, screen?, dpr?, js?, wait?, ui?, free?}
 *   query   what follows /qa/life-world? (club, chapter, clock, quality …)
 *   screen  the screen's own pixels per CSS pixel (3 on an iPhone); dpr: what the game is told, when it must differ
 *   js      an expression run in the page that returns {x, z, heading}: where he stands (H is window.__hood)
 *   lang    the screen's language (en, he, el)
 *   steps   what is done next on the same page, in order: {js?, clear?, click?, drag?, wait?, shot?}; js runs with H and S (__hoodShell),
 *           click is a CSS selector pressed in the page, drag is [x0, y0, x1, y1] on the glass, shot names a picture;
 *           clear closes whatever the story opened over the walk (a film, a card, a talk); a press that finds nothing fails
 *           the frame and leaves a picture `-stuck`;
 *           with steps only their shots are taken
 *   ui      false hides everything over the picture
 *   free    false keeps a conversation that opened by itself (it is closed otherwise, because it turns the lens)
 * The sharpness governor is pinned: a software renderer's frame times say nothing about a phone's.
 */
import {spawn} from 'node:child_process'
import {cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {chromium} from 'playwright'

const KEY = 'qa-owner-key-1234567890', port = '3217', base = `http://localhost:${port}`
const out = process.env.QA_OUT || '/tmp/life-frames'; mkdirSync(out, {recursive: true})
const list = JSON.parse(readFileSync(new URL('./life-frames.json', import.meta.url), 'utf8')).frames
const sleep = ms => new Promise(r => setTimeout(r, ms))
// what a frame needs of the site's own data (the shop's public products): scripts/qa/life-frames-data, copied, never written to
const dataDir = mkdtempSync(path.join(tmpdir(), 'fanlife-f-')), seed = new URL('./life-frames-data', import.meta.url)
if (existsSync(seed)) cpSync(seed, dataDir, {recursive: true})
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', port], {env: {...process.env, FAN_LIFE_ADMIN_KEY: KEY, FAN_LIFE_DATA_DIR: dataDir}, stdio: 'ignore'})
const rep = []
let browser
try {
  for (let n = 0; n < 240; n++) { try { if ((await fetch(base)).status < 500) break } catch {} await sleep(500) }
  browser = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']})
  const login = await browser.newContext(), lp = await login.newPage()
  await lp.goto(base + '/master/login', {waitUntil: 'load'}); await lp.fill('#owner-key', KEY)
  await Promise.all([lp.waitForURL(u => !String(u).includes('/login'), {timeout: 120000}), lp.click('button[type=submit]')])
  const cookies = await login.cookies(); await login.close()
  const film = async f => {
    const phone = (f.w ?? 390) < 700, quality = new URLSearchParams(f.query).get('quality') ?? (phone ? 'lite' : 'high')
    const ctx = await browser.newContext({viewport: {width: f.w ?? 390, height: f.h ?? 844}, deviceScaleFactor: f.screen ?? (phone ? 3 : 1), hasTouch: phone})
    await ctx.addCookies(cookies)
    await ctx.addInitScript(([dpr, q, lang]) => {
      window.__lifePin = true
      if (dpr) Object.defineProperty(window, 'devicePixelRatio', {get: () => dpr})
      try { localStorage.setItem('fanlife.life.hood.settings.v1', JSON.stringify({sound: false, quality: q, voices: false, captions: true, lang})) } catch {}
    }, [f.dpr ?? 0, quality, f.lang ?? 'en'])
    const page = await ctx.newPage(), errors = []
    page.on('pageerror', e => errors.push(String(e).slice(0, 300)))
    const ev = (fn, a) => page.evaluate(fn, a).catch(e => { errors.push(String(e).slice(0, 200)); return null })
    try {
      await page.goto(`${base}/qa/life-world?start=play&filmrate=0&${f.query}`, {waitUntil: 'domcontentloaded', timeout: 300000})
      await page.waitForFunction(() => !!window.__hood && !!window.__hoodShell, null, {timeout: 600000, polling: 1000})
      // the picture is up (the software renderer takes minutes on a desk): the stage reports, and the opening screen has gone
      await page.waitForFunction(() => !!window.__hoodGl && ![...document.querySelectorAll('[role="status"][class*="lgBoot"]')].some(e => getComputedStyle(e).opacity !== '0'), null, {timeout: 900000, polling: 1500})
      await sleep(6000)
      let playing = false
      for (let k = 0; k < 60; k++) {
        const o = await ev(() => ({sc: window.__hoodShell.screen, over: !!document.querySelector('[data-life="hood-talk"], [role="dialog"]:not([data-life="report-panel"])')}))
        if (o?.sc === 'playing' && !o.over) { playing = true; break }
        await ev(() => { [...document.querySelectorAll('button')].filter(b => b.offsetParent).find(b => /not now|continue|got it|skip|carry on|walk on|back to the street|later|close|resume|המשך|דלג|לא עכשיו|הבנתי|סגור|סגירה|להמשיך/i.test(b.textContent || ''))?.click() })
        await sleep(1200)
      }
      if (f.js) await ev(js => { const H = window.__hood, at = new Function('H', `return (${js})`)(H); if (at) { const s = H.sim; s.x = at.x; s.z = at.z; s.vx = 0; s.vz = 0; if (at.heading !== undefined) s.heading = at.heading } }, f.js)
      await sleep(f.wait ?? 9000)
      // everything that arrived is on the camera: new things are held off it while they compile (slow in software)
      for (let k = 0, calm = 0; k < 90 && calm < 3; k++) { calm = await ev(() => window.__hoodGl?.()?.warming === false) ? calm + 1 : 0; await sleep(2000) }
      // a scene that opened by itself while he stood there turns the lens: close it, let the lens come back
      if (f.free !== false) for (let k = 0; k < 4 && await ev(() => !!document.querySelector('[data-life="hood-talk"]')); k++) { await page.keyboard.press('Escape'); await sleep(1500) }
      if (f.ui === false) await page.addStyleTag({content: 'body *:not(:has(canvas)):not(canvas){visibility:hidden!important}'})
      if (!f.steps) await page.screenshot({path: path.join(out, `${f.name}.png`), timeout: 300000})
      for (const st of f.steps ?? []) {
        if (st.js) await ev(js => { new Function('H', 'S', js)(window.__hood, window.__hoodShell) }, st.js)
        if (st.clear) for (let k = 0, calm = 0; k < 90 && calm < 4; k++) {
          calm = await ev(() => { const free = window.__hoodShell.screen === 'playing' && !document.querySelector('[data-life="hood-talk"], [data-life="hood-film"], [role="dialog"]:not([data-life="report-panel"])'); if (!free) [...document.querySelectorAll('button')].filter(b => b.offsetParent).find(b => /not now|continue|got it|skip|carry on|walk on|back to the street|later|close|resume|המשך|דלג|לא עכשיו|הבנתי|סגור|סגירה|להמשיך/i.test((b.textContent || '') + (b.getAttribute('aria-label') || '')))?.click(); return free }) ? calm + 1 : 0
          if (!calm && k % 6 === 5) await page.keyboard.press('Escape')
          await sleep(1200)
        }
        if (st.click && !await ev(q => !!document.querySelector(q), st.click)) { await page.screenshot({path: path.join(out, `${f.name}-stuck.png`), timeout: 300000}); throw new Error(`nothing to press: ${st.click} on ${await ev(() => window.__hoodShell.screen + ' ' + (document.querySelector('[data-life="hood-floor"]')?.getAttribute('data-view') ?? 'no floor'))}`) }
        if (st.click) await ev(q => { document.querySelector(q)?.click() }, st.click)
        if (st.drag) { const [x0, y0, x1, y1] = st.drag; await page.mouse.move(x0, y0); await page.mouse.down(); await page.mouse.move((x0 + x1) / 2, (y0 + y1) / 2, {steps: 4}); await page.mouse.move(x1, y1, {steps: 4}); await page.mouse.up() }
        await sleep(st.wait ?? 4000)
        if (st.shot) await page.screenshot({path: path.join(out, `${f.name}-${st.shot}.png`), timeout: 300000})
      }
      const info = await ev(() => { const c = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0], s = window.__hood.sim; return {canvas: c && [c.width, c.height], at: {x: s.x, z: s.z, heading: s.heading}, gl: window.__hoodGl?.()} })
      rep.push({...f, ...info, playing, errors})
    } catch (e) { rep.push({...f, fatal: String(e).slice(0, 400), errors}) } finally { await ctx.close() }
    console.log(JSON.stringify(rep.at(-1)).slice(0, 700))
  }
  const queue = [...list]
  await Promise.all([0, 1].map(async () => { for (let f; (f = queue.shift());) await film(f) }))
} catch (e) { rep.push({fatal: String(e).slice(0, 400)}) } finally {
  writeFileSync(path.join(out, 'report.json'), JSON.stringify(rep, null, 1))
  await browser?.close(); server.kill('SIGTERM')
  process.exitCode = rep.length && rep.every(r => !r.fatal) ? 0 : 1
}
