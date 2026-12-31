/**
 * LIFE · real frames of the real game on GitHub's runner, so nobody needs a dev server and a browser on a small machine.
 * The list is scripts/qa/life-frames.json; changing it on a branch films it ("LIFE frames"), and the pictures land on the
 * branch `life-frames/<branch>` and as an artifact.
 *
 * One frame: {name, query, w?, h?, screen?, dpr?, js?, steps?, wait?, ui?, free?, start?, lang?, play?, open?, talk?}
 *   query   what follows /qa/life-world? (club, chapter, clock, quality …)
 *   screen  the screen's own pixels per CSS pixel (3 on an iPhone); dpr: what the game is told, when it must differ
 *   pick    points [across, down] in 0-1 whose things are named in report.json
 *   js      an expression run in the page that returns {x, z, heading}: where he stands (H is window.__hood)
 *   lang    the language of the screen (en, he, el …; en when it is left out)
 *   play    'talk' · 'choice' · 'act' · 'mission' plays the chapter on by its own buttons until that is on the glass (then `js` places him)
 *   talk    {say?, n?, pick?}: a conversation filmed beat by beat, `<name>-01.png` … and one sheet of them all. `say` opens it
 *           ({who, key} · {conv, branch} · {comp}: window.__hoodSay; left out, the street opens it by itself), `n` frames at the most,
 *           `pick` the answer taken each time one is asked. report.json gets, per frame, the words on the glass and the share it covers
 *   ui      false hides everything over the picture
 *   start   'title' stays on the game's title (the street is played otherwise)
 *   open    a selector pressed at the end (the map, the bag)
 *   steps   what is done next on the same page, in order: {js?, click?, drag?, wait?, shot?}; js runs with H and S (__hoodShell),
 *           click is a CSS selector pressed in the page, drag is [x0, y0, x1, y1] on the glass, shot names a picture;
 *           with steps only their shots are taken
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
// QA_SHARD=2/6: every sixth frame from the second (the workflow deals the list out to several machines)
const [part, parts] = (process.env.QA_SHARD || '1/1').split('/').map(Number)
const list = JSON.parse(readFileSync(new URL('./life-frames.json', import.meta.url), 'utf8')).frames.filter((_, i) => i % parts === part - 1)
const sleep = ms => new Promise(r => setTimeout(r, ms))
// what a frame needs of the site's own data (the shop's public products): scripts/qa/life-frames-data, copied, never written to
const dataDir = mkdtempSync(path.join(tmpdir(), 'fanlife-f-')), seed = new URL('./life-frames-data', import.meta.url)
if (existsSync(seed)) cpSync(seed, dataDir, {recursive: true})
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', port], {env: {...process.env, FAN_LIFE_ADMIN_KEY: KEY, FAN_LIFE_DATA_DIR: dataDir}, stdio: 'ignore'})
const rep = []
let browser
try {
  for (let n = 0; n < 240; n++) { try { if ((await fetch(base)).status < 500) break } catch {} await sleep(500) }
  browser = await chromium.launch({...(process.env.QA_CHROME ? {executablePath: process.env.QA_CHROME} : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']})
  const login = await browser.newContext(), lp = await login.newPage()
  await lp.goto(base + '/master/login', {waitUntil: 'load'}); await lp.fill('#owner-key', KEY)
  await Promise.all([lp.waitForURL(u => !String(u).includes('/login'), {timeout: 120000}), lp.click('button[type=submit]')])
  const cookies = await login.cookies(); await login.close()
  /** nothing over the street: a card, a film, a talk that opened by itself is walked on from, in any language */
  const clear = async ev => {
    for (let k = 0, calm = 0; k < 30 && calm < 3; k++) {
      calm = (await ev(() => { const q = s => document.querySelector(s), box = [...document.querySelectorAll('[role="dialog"]:not([data-life="report-panel"]):not([data-life="hood-talk"])')].at(-1)
        const bs = box ? [...box.querySelectorAll('button')].filter(b => b.offsetParent) : [], b = q('[data-life="hood-talk"] [data-leave]') ?? q('[class*="lgFilmSkip"]') ?? bs.find(b => b.dataset.primary === 'true') ?? bs.at(-1)
        b?.click(); return !b && window.__hoodShell.screen === 'playing' })) ? calm + 1 : 0
      await sleep(1300)
    }
  }
  /** one conversation, beat by beat. The talk's clock is stepped by hand (Talk.tsx → __talkStep), so every beat is filmed whole */
  const filmTalk = async (page, ev, f) => {
    const t = f.talk, rows = [], imgs = []
    // a conversation that opened by itself is not the one asked for
    if (t.say) await clear(ev)
    await ev(() => { window.__talkStep = {ms: 0} })
    if (t.say) await ev(q => window.__hoodSay?.(q), t.say)
    for (let k = 0; k < 90 && !(await ev(() => !!document.querySelector('[data-life="hood-talk"]'))); k++) await sleep(1000)
    await sleep(3500)
    // a software renderer is seconds behind a phone: what is landing on the glass is finished before it is filmed
    const land = async () => { for (let k = 0; k < 3; k++) { await ev(() => { for (const a of document.getAnimations()) if (a.effect?.getComputedTiming().iterations !== Infinity) a.finish() }); await ev(() => new Promise(r => { let n = 4; const f = () => --n ? requestAnimationFrame(f) : r(); requestAnimationFrame(f) })); await sleep(250) } }
    const look = () => ev(() => { const q = document.querySelector('[data-life="hood-talk"]'); if (!q) return null
      const W = innerWidth, H = innerHeight, rects = [...document.querySelectorAll('[data-life="hood-talk"] :is([data-beat], [data-role], [data-leave], [class*="card"], [class*="choice"]), [class*="lgBars"][data-on="true"] i')].map(e => e.getBoundingClientRect()).filter(b => b.width && b.height)
      let on = 0, all = 0; for (let y = 3; y < H; y += 6) for (let x = 3; x < W; x += 6) { all++; if (rects.some(b => x > b.left && x < b.right && y > b.top && y < b.bottom)) on++ }
      const words = [...q.querySelectorAll('[data-beat] p, [class*="text"] [aria-hidden="true"]')].map(e => (e.textContent || '').trim()), roles = [...q.querySelectorAll('[data-role]')]
      return {sig: `${q.dataset.ix}|${[...q.querySelectorAll('[data-beat]')].map(e => e.dataset.beat)}|${roles.length}|${words[0] ?? ''}`, ix: q.dataset.ix, words, answers: roles.map(e => e.textContent.trim()), cover: Math.round(on / all * 1000) / 10} })
    for (let i = 0, asked = 0; i < (t.n ?? 16); i++) {
      if (!(await look())) break
      const old = !(await look())?.ix
      if (old) await sleep(5000)
      await land()
      // the first picture after a change can be the one before it (the renderer is a beat behind): thrown away
      await page.screenshot({timeout: 300000}); await land()
      const shot = await page.screenshot({path: path.join(out, `${f.name}-${String(i + 1).padStart(2, '0')}.png`), timeout: 300000}), now = await look(); if (!now) break
      imgs.push(shot.toString('base64')); rows.push(now)
      if (now.answers.length) await ev(n => { const c = document.querySelectorAll('[data-role]'); c[Math.min(n, c.length - 1)]?.click() }, t.pick?.[asked++] ?? 0)
      else if (old) await ev(() => document.querySelector('[data-life="hood-talk"] [data-face]')?.click())
      else for (let k = 0; k < 60; k++) { await ev(() => { window.__talkStep.ms = 110 }); await sleep(120); const s = await look(); if (!s || s.sig !== now.sig) break }
      await sleep(1600)
    }
    const w = f.w ?? 390, c = await browser.newContext(), p = await c.newPage(); await p.setViewportSize({width: Math.min(6, imgs.length || 1) * (w + 8), height: 100})
    await p.setContent(`<body style="margin:0;background:#111;display:flex;flex-wrap:wrap;gap:8px">${imgs.map(x => `<img src="data:image/png;base64,${x}" style="width:${w}px">`).join('')}`); await p.waitForTimeout(500)
    await p.screenshot({path: path.join(out, `${f.name}-sheet.jpg`), type: 'jpeg', quality: 86, fullPage: true, timeout: 300000}); await c.close()
    return rows
  }
  const film = async f => {
    const phone = (f.w ?? 390) < 700, quality = new URLSearchParams(f.query).get('quality') ?? (phone ? 'lite' : 'high')
    const ctx = await browser.newContext({viewport: {width: f.w ?? 390, height: f.h ?? 844}, deviceScaleFactor: f.screen ?? (phone ? 3 : 1), hasTouch: phone, isMobile: phone})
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
      await page.waitForFunction(() => !!window.__hoodGl && ![...document.querySelectorAll('[data-life="hood-boot"]')].length, null, {timeout: 900000, polling: 1500})
      await sleep(6000)
      // plays the opening on by its own buttons, in any language, until what the frame is for is on the glass
      for (let k = 0; f.play && k < 90; k++) {
        const got = await ev(() => { const q = s => document.querySelector(s), hud = q('[data-life="hood-hud"]')
          return {film: !!q('[class*="lgFilmSkip"]'), act: !!q('[data-life="act-play"]'), talk: !!q('[data-life="hood-talk"]'), choice: !!q('[data-life="hood-talk"] [data-role]'), dialog: !!q('[role="dialog"]:not([data-life="report-panel"])'), mission: hud?.dataset.hidden === 'false' && !!q('[data-life="hood-job"] [class*="sub"]')} })
        if (!got) break
        const clear = !got.film && !got.act && !got.talk && !got.dialog
        if (f.play === 'mission' ? got.mission && clear : got[f.play]) break
        await ev(() => { const q = s => document.querySelector(s), seen = b => b.offsetParent
          const skip = q('[class*="lgFilmSkip"]'), leave = q('[data-life="act-done"]'), talk = q('[data-life="hood-talk"]'), use = q('[data-life="hood-use"] button'), box = [...document.querySelectorAll('[role="dialog"]:not([data-life="report-panel"])')].at(-1)
          if (skip) return skip.click()
          if (leave) return leave.click()
          if (talk) return (talk.querySelector('[data-role]') ?? talk.querySelector('[data-face]'))?.click()
          const bs = box ? [...box.querySelectorAll('button')].filter(seen) : [...document.querySelectorAll('button')].filter(b => seen(b) && !b.closest('[data-life="hood-hud"]') && /coach/i.test(b.parentElement?.className ?? ''))
          if (box) return (bs.find(b => b.dataset.primary === 'true') ?? bs.at(-1))?.click()
          if (use) return use.click()
          const H = window.__hood, P = H.level.hood.people, p = P.find(x => x.id === window.__hoodShell.giver) ?? P[0], s = H.sim
          s.x = p.x + 0.9; s.z = p.z + 1.3; s.vx = 0; s.vz = 0; s.heading = Math.PI * 1.2 })
        await sleep(1600)
      }
      await ev(() => document.querySelector('[class*="coach"] button')?.click())
      for (let k = 0; !f.play && !f.start && k < 40; k++) {
        const o = await ev(() => ({sc: window.__hoodShell.screen, over: !!document.querySelector('[data-life="hood-talk"], [role="dialog"]:not([data-life="report-panel"])')}))
        if (o?.sc === 'playing' && !o.over) break
        await ev(() => { [...document.querySelectorAll('button')].filter(b => b.offsetParent).find(b => /not now|continue|got it|skip|carry on|walk on|back to the street|later|close|resume/i.test(b.textContent || ''))?.click()
          // the same in any other language: by what the button is, not by its words
          const q = s => document.querySelector(s), box = [...document.querySelectorAll('[role="dialog"]:not([data-life="report-panel"]):not([data-life="hood-talk"])')].at(-1), bs = box ? [...box.querySelectorAll('button')].filter(b => b.offsetParent) : []
          ;(q('[class*="lgFilmSkip"]') ?? q('[data-life="hood-talk"] [data-leave]') ?? bs.find(b => b.dataset.primary === 'true') ?? bs.at(-1))?.click() })
        await sleep(1200)
      }
      // a chapter that opens with a short film keeps the lens: skip it, or the picture is the film's and not the street's
      const live = !f.start && !f.play && !f.talk && f.free !== false
      for (let k = 0; live && k < 40 && await ev(() => window.__hoodShell.screen !== 'playing'); k++) { await page.keyboard.press('Escape'); await sleep(1500) }
      const stand = async () => { if (f.js) await ev(js => { const H = window.__hood, at = new Function('H', `return (${js})`)(H); if (at) { const s = H.sim; s.x = at.x; s.z = at.z; s.vx = 0; s.vz = 0; if (at.heading !== undefined) s.heading = at.heading } }, f.js) }
      await stand(); if (f.calm) { await sleep(4000); await clear(ev); await stand() }
      await sleep(f.wait ?? 9000)
      // (such a film can also start when he is set down: skip it and set him down again)
      for (let k = 0; live && k < 8 && await ev(() => window.__hoodShell.screen !== 'playing'); k++) { await page.keyboard.press('Escape'); await sleep(1500); if (f.js) await stand() }
      // everything that arrived is on the camera: new things are held off it while they compile
      for (let k = 0, calm = 0; k < 90 && calm < 3; k++) { calm = await ev(() => window.__hoodGl?.()?.warming === false) ? calm + 1 : 0; await sleep(2000) }
      // a scene that opened by itself while he stood there turns the lens: close it, let the lens come back (`free: false` keeps it)
      if (f.free !== false && !f.play && !f.talk) for (let k = 0; k < 4 && await ev(() => !!document.querySelector('[data-life="hood-talk"]')); k++) { await page.keyboard.press('Escape'); await sleep(1500) }
      // a film that opened by itself (an arrival) is on his face, not on the place: let it end, then film
      for (let k = 0, on = 0; live && k < 90 && on < 2; k++) { on = await ev(() => window.__hoodShell?.screen === 'playing') ? on + 1 : 0; if (on < 2) { if (!on) { await page.keyboard.press('Escape'); await ev(() => [...document.querySelectorAll('button')].filter(b => b.offsetParent).find(b => /skip|continue|got it|resume|later|close/i.test(b.textContent || ''))?.click()) } await sleep(on ? 2500 : 1200) } }
      // the software renderer is seconds behind: until everything that is owed has arrived and the lens stands by him, the canvas still
      // holds the picture from before he was set down (31.12.2026: six of eleven were of the front door). Then one picture is thrown away
      const settled = () => ev(() => { const g = window.__hoodGl?.(), s = window.__hood.sim; return !!g && !g.warming && !['laying', 'shapes'].includes(g.phase) && Math.hypot(g.lens.x - s.x, g.lens.z - s.z) < 9 })
      if (live) { for (let k = 0, calm = 0; k < 120 && calm < 3; k++) { calm = await settled() ? calm + 1 : 0; await sleep(2000) } await stand(); await sleep(4000); await page.screenshot({timeout: 300000}); await sleep(3000) }
      // (whoever walks up to him while he waits there is in the lens: a picture of the place is taken with nobody talking to him)
      if (live) for (let k = 0; k < 6 && await ev(() => window.__hoodShell.screen !== 'playing' || !!document.querySelector('[data-life="hood-talk"]')); k++) { await page.keyboard.press('Escape'); await ev(() => (document.querySelector('[data-life="hood-talk"] [data-leave]') ?? document.querySelector('[class*="lgFilmSkip"]'))?.click()); await sleep(2500); await stand(); await sleep(3500); await page.screenshot({timeout: 300000}) }
      if (f.ui === false) await page.addStyleTag({content: 'body *:not(:has(canvas)):not(canvas){visibility:hidden!important}'})
      if (f.talk) { const talk = await filmTalk(page, ev, f), state = talk.length ? undefined : await ev(() => ({screen: window.__hoodShell.screen, boxes: [...document.querySelectorAll('[role="dialog"]')].map(b => (b.dataset.life ?? '') + ' ' + (b.textContent ?? '').slice(0, 120))})); if (!talk.length) await page.screenshot({path: path.join(out, `${f.name}-stuck.png`), timeout: 300000}).catch(() => {}); rep.push({name: f.name, lang: f.lang, talk, state, errors}); return }
      if (f.open) { await ev(s => document.querySelector(s)?.click(), f.open); await sleep(8000) }
      if (!f.steps) await page.screenshot({path: path.join(out, `${f.name}.png`), timeout: 300000})
      for (const st of f.steps ?? []) {
        if (st.js) await ev(js => { new Function('H', 'S', js)(window.__hood, window.__hoodShell) }, st.js)
        if (st.click) await ev(q => { const b = document.querySelector(q); if (!b) throw new Error('nothing to press: ' + q); b.click() }, st.click)
        if (st.drag) { const [x0, y0, x1, y1] = st.drag; await page.mouse.move(x0, y0); await page.mouse.down(); await page.mouse.move((x0 + x1) / 2, (y0 + y1) / 2, {steps: 4}); await page.mouse.move(x1, y1, {steps: 4}); await page.mouse.up() }
        await sleep(st.wait ?? 4000)
        if (st.shot) await page.screenshot({path: path.join(out, `${f.name}-${st.shot}.png`), timeout: 300000})
      }
      const info = await ev(() => { const c = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0], s = window.__hood.sim; return {canvas: c && [c.width, c.height], at: {x: s.x, z: s.z, heading: s.heading}, gl: window.__hoodGl?.(), profile: (() => { try { return {tris: window.__hoodProfile?.(false)?.slice(0, 45), calls: window.__hoodProfile?.(true)?.slice(0, 45), groups: Object.entries((window.__hoodProfile?.(true) ?? []).reduce((o, m) => { const k = m.name.split(' ')[0].split('/').slice(0, 2).join('/'); o[k] = (o[k] ?? 0) + m.n; return o }, {})).sort((a, b) => b[1] - a[1]).slice(0, 25)} } catch { return null } })()} })
      // `pick`: what stands under these points of the picture (0-1 across, 0-1 down), nearest first: a thing that looks wrong gets its name
      const picked = f.pick ? await ev(pts => pts.map(([x, y]) => window.__hoodPick?.(x * 2 - 1, 1 - y * 2) ?? null), f.pick) : undefined
      rep.push({...f, ...info, picked, errors})
    } catch (e) { rep.push({...f, fatal: String(e).slice(0, 400), errors}) } finally { await ctx.close() }
    console.log(JSON.stringify(rep.at(-1)).slice(0, 700))
  }
  const queue = [...list]
  await Promise.all([0, 1].map(async () => { for (let f; (f = queue.shift());) await film(f) }))
} catch (e) { rep.push({fatal: String(e).slice(0, 400)}) } finally {
  writeFileSync(path.join(out, parts > 1 ? `report-${part}.json` : 'report.json'), JSON.stringify(rep, null, 1))
  await browser?.close(); server.kill('SIGTERM')
  process.exitCode = rep.length && rep.every(r => !r.fatal) ? 0 : 1
}
