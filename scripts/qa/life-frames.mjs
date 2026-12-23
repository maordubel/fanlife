/**
 * LIFE · real frames of the real game on GitHub's runner, so nobody needs a dev server and a browser on a small machine.
 * The list is scripts/qa/life-frames.json; changing it on a branch films it ("LIFE frames"), and the pictures land on the
 * branch `life-frames/<branch>` and as an artifact.
 *
 * One frame: {name, query, w?, h?, screen?, dpr?, js?, wait?, ui?, free?}
 *   query   what follows /qa/life-world? (club, chapter, clock, quality …)
 *   screen  the screen's own pixels per CSS pixel (3 on an iPhone); dpr: what the game is told, when it must differ
 *   pick    points [across, down] in 0-1 whose things are named in report.json
 *   js      an expression run in the page that returns {x, z, heading}: where he stands (H is window.__hood)
 *   ui      false hides everything over the picture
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
    const ctx = await browser.newContext({viewport: {width: f.w ?? 390, height: f.h ?? 844}, deviceScaleFactor: f.screen ?? (phone ? 3 : 1), hasTouch: phone, isMobile: phone})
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
      // a chapter that opens with a short film keeps the lens: skip it, or the picture is the film's and not the street's
      for (let k = 0; k < 40 && await ev(() => window.__hoodShell.screen !== 'playing'); k++) { await page.keyboard.press('Escape'); await sleep(1500) }
      const stand = () => ev(js => { const H = window.__hood, at = new Function('H', `return (${js})`)(H); if (at) { const s = H.sim; s.x = at.x; s.z = at.z; s.vx = 0; s.vz = 0; if (at.heading !== undefined) s.heading = at.heading } }, f.js)
      if (f.js) await stand()
      await sleep(f.wait ?? 9000)
      // (such a film can also start when he is set down: skip it and set him down again)
      for (let k = 0; k < 8 && await ev(() => window.__hoodShell.screen !== 'playing'); k++) { await page.keyboard.press('Escape'); await sleep(1500); if (f.js) await stand() }
      // everything that arrived is on the camera: new things are held off it while they compile (slow in software)
      for (let k = 0, calm = 0; k < 90 && calm < 3; k++) { calm = await ev(() => window.__hoodGl?.()?.warming === false) ? calm + 1 : 0; await sleep(2000) }
      // a scene that opened by itself while he stood there turns the lens: close it, let the lens come back
      if (f.free !== false) for (let k = 0; k < 4 && await ev(() => !!document.querySelector('[data-life="hood-talk"]')); k++) { await page.keyboard.press('Escape'); await sleep(1500) }
      // a film that opened by itself (an arrival) is on his face, not on the place: let it end, then film
      for (let k = 0, on = 0; k < 90 && on < 2; k++) { on = await ev(() => window.__hoodShell?.screen === 'playing') ? on + 1 : 0; if (on < 2) { if (!on) { await page.keyboard.press('Escape'); await ev(() => [...document.querySelectorAll('button')].filter(b => b.offsetParent).find(b => /skip|continue|got it|resume|later|close/i.test(b.textContent || ''))?.click()) } await sleep(on ? 2500 : 1200) } }
      if (f.ui === false) await page.addStyleTag({content: 'body *:not(:has(canvas)):not(canvas){visibility:hidden!important}'})
      await page.screenshot({path: path.join(out, `${f.name}.png`), timeout: 300000})
      const info = await ev(() => { const c = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0], s = window.__hood.sim; return {canvas: c && [c.width, c.height], at: {x: s.x, z: s.z, heading: s.heading}, gl: window.__hoodGl?.(), profile: (() => { try { return {tris: window.__hoodProfile?.(false)?.slice(0, 45), calls: window.__hoodProfile?.(true)?.slice(0, 45), groups: Object.entries((window.__hoodProfile?.(true) ?? []).reduce((o, m) => { const k = m.name.split(' ')[0].split('/').slice(0, 2).join('/'); o[k] = (o[k] ?? 0) + m.n; return o }, {})).sort((a, b) => b[1] - a[1]).slice(0, 25)} } catch { return null } })()} })
      // `pick`: what stands under these points of the picture (0-1 across, 0-1 down), nearest first: a thing that looks wrong gets its name
      const picked = f.pick ? await ev(pts => pts.map(([x, y]) => window.__hoodPick?.(x * 2 - 1, 1 - y * 2) ?? null), f.pick) : undefined
      rep.push({...f, ...info, picked, playing, errors})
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
