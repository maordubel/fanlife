/**
 * LIFE · real frames of the real game on GitHub's runner, so nobody needs a dev server and a browser on a small machine.
 * The list is scripts/qa/life-frames.json; changing it on a branch films it ("LIFE frames"), and the pictures land on the
 * branch `life-frames/<branch>` and as an artifact.
 *
 * One frame: {name, query, w?, h?, screen?, dpr?, js?, wait?, ui?, free?}
 *   query   what follows /qa/life-world? (club, chapter, clock, quality …)
 *   screen  the screen's own pixels per CSS pixel (3 on an iPhone); dpr: what the game is told, when it must differ
 *   js      an expression run in the page that returns {x, z, heading}: where he stands (H is window.__hood)
 *   ui      false hides everything over the picture
 *   free    false keeps a conversation that opened by itself (it is closed otherwise, because it turns the lens)
 *   film    {secs, fps, each}: not one picture but a run of them (<name>-0001.jpg …) on a clock the script turns itself, so
 *           a software renderer films the game at its true speed; `each` runs before every picture (t: seconds into it)
 *   then    (film) runs once, after everything before the walk was let through
 * The sharpness governor is pinned: a software renderer's frame times say nothing about a phone's.
 */
import {spawn} from 'node:child_process'
import {mkdirSync, mkdtempSync, readFileSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {chromium} from 'playwright'

const KEY = 'qa-owner-key-1234567890', port = '3217', base = `http://localhost:${port}`
const out = process.env.QA_OUT || '/tmp/life-frames'; mkdirSync(out, {recursive: true})
const list = JSON.parse(readFileSync(new URL('./life-frames.json', import.meta.url), 'utf8')).frames
const sleep = ms => new Promise(r => setTimeout(r, ms))
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', port], {env: {...process.env, FAN_LIFE_ADMIN_KEY: KEY, FAN_LIFE_DATA_DIR: mkdtempSync(path.join(tmpdir(), 'fanlife-f-'))}, stdio: 'ignore'})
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
    await ctx.addInitScript(([dpr, q]) => {
      window.__lifePin = true
      if (dpr) Object.defineProperty(window, 'devicePixelRatio', {get: () => dpr})
      try { localStorage.setItem('fanlife.life.hood.settings.v1', JSON.stringify({sound: false, quality: q, voices: false, captions: true, lang: 'en'})) } catch {}
    }, [f.dpr ?? 0, quality])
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
        await ev(() => { [...document.querySelectorAll('button')].filter(b => b.offsetParent).find(b => /not now|continue|got it|skip|carry on|walk on|back to the street|later|close|resume/i.test(b.textContent || ''))?.click() })
        await sleep(1200)
      }
      if (f.js) await ev(js => { const H = window.__hood, at = new Function('H', `return (${js})`)(H); if (at) { const s = H.sim; s.x = at.x; s.z = at.z; s.vx = 0; s.vz = 0; if (at.heading !== undefined) s.heading = at.heading } }, f.js)
      await sleep(f.wait ?? 9000)
      // everything that arrived is on the camera: new things are held off it while they compile (slow in software)
      for (let k = 0, calm = 0; k < 90 && calm < 3; k++) { calm = await ev(() => window.__hoodGl?.()?.warming === false) ? calm + 1 : 0; await sleep(2000) }
      // a scene that opened by itself while he stood there turns the lens: close it, let the lens come back
      if (f.free !== false) for (let k = 0; k < 4 && await ev(() => !!document.querySelector('[data-life="hood-talk"]')); k++) { await page.keyboard.press('Escape'); await sleep(1500) }
      if (f.ui === false) await page.addStyleTag({content: 'body *:not(:has(canvas)):not(canvas){visibility:hidden!important}'})
      if (f.film) {
        // whatever plays before the walk (a chapter's film, a card) is let through on the real clock first
        for (let k = 0; k < 60; k++) {
          const free = await ev(() => window.__hoodShell.screen === 'playing' && !window.__hoodShell.nav().film)
          if (free) { await sleep(3000); if (await ev(() => window.__hoodShell.screen === 'playing' && !window.__hoodShell.nav().film)) break }
          await ev(() => { [...document.querySelectorAll('button')].filter(b => b.offsetParent).find(b => /^(skip|continue|carry on|got it|walk on)/i.test((b.textContent || '').trim()))?.click() }); await sleep(2500)
        }
        if (f.then) await ev(js => new Function('H', 'S', js)(window.__hood, window.__hoodShell), f.then)
        await ev(() => { const q = []; let now = performance.now(), id = 0; const raf = window.requestAnimationFrame.bind(window)
          performance.now = () => now; window.requestAnimationFrame = fn => { q.push([++id, fn]); return id }; window.cancelAnimationFrame = i => { const k = q.findIndex(e => e[0] === i); if (k >= 0) q.splice(k, 1) }
          window.__tick = ms => new Promise(r => { now += ms; const run = q.splice(0); for (const [, fn] of run) fn(now); raf(() => r(run.length)) }) })
        const {secs, fps, each} = f.film
        for (let k = 0; k < secs * fps; k++) {
          await ev(([js, t]) => new Function('H', 'S', 't', js)(window.__hood, window.__hoodShell, t), [each ?? '', k / fps])
          await ev(ms => window.__tick(ms), 1000 / fps)
          await page.screenshot({path: path.join(out, `${f.name}-${String(k + 1).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 86, timeout: 300000})
        }
      } else await page.screenshot({path: path.join(out, `${f.name}.png`), timeout: 300000})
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
