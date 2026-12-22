/**
 * LIFE · real frames of the real game on GitHub's runner, so nobody needs a dev server and a browser on a small machine.
 * The list is scripts/qa/life-frames.json; changing it on a branch films it ("LIFE frames"), and the pictures land on the
 * branch `life-frames/<branch>` and as an artifact.
 *
 * One frame: {name, query, w?, h?, screen?, dpr?, js?, wait?, ui?, free?, start?, lang?, play?, open?}
 *   query   what follows /qa/life-world? (club, chapter, clock, quality …)
 *   screen  the screen's own pixels per CSS pixel (3 on an iPhone); dpr: what the game is told, when it must differ
 *   js      an expression run in the page that returns {x, z, heading}: where he stands (H is window.__hood)
 *   ui      false hides everything over the picture
 *   start   'title' stays on the game's title (the street is played otherwise)
 *   lang    the language of the screen (en, he, el …; en when it is left out)
 *   play    'talk' · 'choice' · 'act' · 'mission' plays the chapter on by its own buttons until that is on the glass (then `js` places him)
 *   open    a selector pressed at the end (the map, the bag)
 *   free    false keeps a conversation that opened by itself (it is closed otherwise, because it turns the lens)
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
    await ctx.addInitScript(([dpr, q, lang]) => {
      window.__lifePin = true
      if (dpr) Object.defineProperty(window, 'devicePixelRatio', {get: () => dpr})
      try { localStorage.setItem('fanlife.life.hood.settings.v1', JSON.stringify({sound: false, quality: q, voices: false, captions: true, lang})) } catch {}
    }, [f.dpr ?? 0, quality, f.lang ?? 'en'])
    const page = await ctx.newPage(), errors = []
    page.on('pageerror', e => errors.push(String(e).slice(0, 300)))
    const ev = (fn, a) => page.evaluate(fn, a).catch(e => { errors.push(String(e).slice(0, 200)); return null })
    try {
      await page.goto(`${base}/qa/life-world?start=${f.start ?? 'play'}&filmrate=0&${f.query}`, {waitUntil: 'domcontentloaded', timeout: 300000})
      await page.waitForFunction(() => !!window.__hood && !!window.__hoodShell, null, {timeout: 600000, polling: 1000})
      // the picture is up (the software renderer takes minutes on a desk): the stage reports, and the opening screen has gone
      await page.waitForFunction(() => !!window.__hoodGl && ![...document.querySelectorAll('[role="status"][class*="lgBoot"]')].some(e => getComputedStyle(e).opacity !== '0'), null, {timeout: 900000, polling: 1500})
      await sleep(6000)
      // what is on the glass, and one press onward by the game's own buttons, in any language
      const want = f.play === 'mission' || !f.play ? 'clear' : f.play
      const glass = () => ev(() => { const q = s => document.querySelector(s), hud = q('[data-life="hood-hud"]')
        const g = {film: !!q('[class*="lgFilmSkip"], [data-life="hood-cine"]') || window.__hoodShell.screen === 'film', act: !!q('[data-life="act-play"]'), talk: !!q('[data-life="hood-talk"]'), choice: !!q('[data-life="hood-talk"] [data-role]'), dialog: !!q('[role="dialog"]:not([data-life="report-panel"]):not([data-life="hood-talk"])')}
        return {...g, clear: !g.film && !g.act && !g.talk && !g.dialog && window.__hoodShell.screen === 'playing', mission: hud?.dataset.hidden === 'false' && !!q('[data-life="hood-job"][data-line="mission"]')} })
      const onward = async () => { if ((await glass())?.film) await page.keyboard.press('Escape'); await ev(() => { const q = s => document.querySelector(s), seen = b => b.offsetParent
        const skip = q('[class*="lgFilmSkip"]'), leave = q('[data-life="act-done"]'), talk = q('[data-life="hood-talk"]'), use = q('[data-life="hood-use"] button'), box = [...document.querySelectorAll('[role="dialog"]:not([data-life="report-panel"])')].at(-1)
        if (skip) return skip.click()
        if (leave) return leave.click()
        if (talk) return (talk.querySelector('[data-role]') ?? talk.querySelector('[data-face]'))?.click()
        const bs = box ? [...box.querySelectorAll('button')].filter(seen) : []
        if (box) return (bs.find(b => b.dataset.cardPrimary === 'true' || b.dataset.primary === 'true') ?? bs.at(-1))?.click()
        return use?.click() }) }
      const toGiver = () => ev(() => { const H = window.__hood, P = H.level.hood.people, p = P.find(x => x.id === window.__hoodShell.giver) ?? P[0], s = H.sim
        s.x = p.x + 0.9; s.z = p.z + 1.3; s.vx = 0; s.vz = 0; s.heading = Math.PI * 1.2 })
      for (let k = 0; f.play && k < 120; k++) {
        const g = await glass(); if (!g) break
        if (f.play === 'mission' ? g.mission && g.clear : g[f.play]) break
        if (g.clear) await toGiver()
        await onward(); await sleep(1600)
      }
      await ev(() => document.querySelector('[class*="coach"] button')?.click())
      let playing = false
      for (let k = 0; !f.play && !f.start && k < 60; k++) { if ((await glass())?.clear) { playing = true; break } await onward(); await sleep(1200) }
      const place = async () => { if (f.js) await ev(js => { const H = window.__hood, at = new Function('H', `return (${js})`)(H); if (at) { const s = H.sim; s.x = at.x; s.z = at.z; s.vx = 0; s.vz = 0; if (at.heading !== undefined) s.heading = at.heading } }, f.js) }
      await place()
      await sleep(f.wait ?? 9000)
      // everything that arrived is on the camera: new things are held off it while they compile (slow in software)
      for (let k = 0, calm = 0; k < 90 && calm < 3; k++) { calm = await ev(() => window.__hoodGl?.()?.warming === false) ? calm + 1 : 0; await sleep(2000) }
      // a film, a card or a talk that opened by itself meanwhile is passed, and he is put back; a frame is taken of what it is for
      if (f.free !== false && !f.start) for (let k = 0, calm = 0; k < 90 && calm < 2; k++) {
        const ok = (await glass())?.[want]; calm = ok ? calm + 1 : 0
        if (!ok) { if (want !== 'clear' && (await glass())?.clear) await toGiver(); await onward(); await sleep(1600); await place() } else await sleep(2500)
        playing = want === 'clear' && !!ok
      }
      if (f.open) { await ev(s => document.querySelector(s)?.click(), f.open); await sleep(8000) }
      if (f.ui === false) await page.addStyleTag({content: 'body *:not(:has(canvas)):not(canvas){visibility:hidden!important}'})
      await page.screenshot({path: path.join(out, `${f.name}.png`), timeout: 300000})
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
