/**
 * LIFE · the playtest (owner's screenshots, 18.12.2026: walls walked through, the walk never ends, cards not collected,
 * mini-games blank, actions that do nothing). Plays the real game in Chromium against `next start` and checks, per city:
 *   walls · trees · the void · a sticker · a car · a 3D mini-game · the HUD's job line · a conversation's layout.
 * Output: $QA_OUT/<club>-<check>.jpg + report.json (pass/fail per check, with numbers). Exit 1 on any failed check.
 */
import {chromium} from 'playwright'
import {spawn} from 'node:child_process'
import {mkdirSync, mkdtempSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'

const port = '3252', base = `http://127.0.0.1:${port}`, KEY = 'qa-owner-key-0123456789abc'
const out = process.env.QA_OUT || '/tmp/life-playtest'; mkdirSync(out, {recursive: true})
const data = mkdtempSync(path.join(tmpdir(), 'fanlife-p-'))
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', port], {env: {...process.env, FAN_LIFE_ADMIN_KEY: KEY, FAN_LIFE_DATA_DIR: data}, stdio: ['ignore', 'pipe', 'pipe']})
const sleep = ms => new Promise(r => setTimeout(r, ms))
const rep = {checks: []}
let browser, failed = 0
const check = (club, name, ok, detail) => { rep.checks.push({club, name, ok: !!ok, detail}); if (!ok) failed++; console.log(`${ok ? '✓' : '✗'} ${club} · ${name} ${JSON.stringify(detail).slice(0, 300)}`) }

try {
  for (let n = 0; n < 240; n++) { try { if ((await fetch(base)).status < 500) break } catch {} await sleep(500) }
  browser = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']})
  const login = await browser.newContext(); const lp = await login.newPage()
  await lp.goto(base + '/master/login', {waitUntil: 'load'}); await lp.fill('#owner-key', KEY)
  await Promise.all([lp.waitForURL(u => !String(u).includes('/login'), {timeout: 120000}), lp.click('button[type=submit]')])
  const cookies = await login.cookies(); await login.close()
  for (const club of (process.env.QA_CLUBS || 'hapoel-tel-aviv,panathinaikos').split(',')) {
    const ctx = await browser.newContext({viewport: {width: 390, height: 844}, deviceScaleFactor: 1, hasTouch: true})
    await ctx.addCookies(cookies)
    await ctx.addInitScript(() => { try { localStorage.setItem('fanlife.life.hood.settings.v1', JSON.stringify({sound: false, quality: 'lite', voices: false, captions: true, lang: 'en'})) } catch {} })
    const page = await ctx.newPage(), errors = []
    page.on('pageerror', e => errors.push((e.stack || String(e)).slice(0, 700)))
    const ev = (fn, ...a) => page.evaluate(fn, ...a).catch(e => { errors.push('eval ' + String(e).slice(0, 200)); return null })
    const shot = name => page.screenshot({path: path.join(out, `${club}-${name}.jpg`), type: 'jpeg', quality: 78, timeout: 300000}).catch(() => {})
    await page.goto(`${base}/qa/life-world?club=${club}&start=play&quality=lite&city=1&filmrate=0`, {waitUntil: 'domcontentloaded', timeout: 300000})
    await page.waitForFunction(() => !!window.__hood && !!window.__hoodShell, null, {timeout: 600000, polling: 1000})
    await sleep(6000)
    const settle = async () => { for (let k = 0; k < 40; k++) {
      const o = await ev(() => ({sc: window.__hoodShell.screen, talk: !!document.querySelector('[data-life="hood-talk"]'), dlg: !!document.querySelector('[role="dialog"]:not([data-life="report-panel"])')}))
      if (o && o.sc === 'playing' && !o.talk && !o.dlg) return true
      await ev(() => { const b = [...document.querySelectorAll('button')].filter(b => b.offsetParent).find(b => /not now|continue|got it|skip|carry on|walk on|back to the street|later|close|resume|leave/i.test(`${b.textContent || ''} ${b.getAttribute('aria-label') || ''}`)); b?.click() })
      if (o && o.sc === 'pause') await ev(() => window.__hoodShell.go({t: 'resume'}))
      await sleep(1200) } return false }
    // the loading screen first, however long a busy runner takes over it: the count below is for what stands between it and the street
    // (24.12.2026: the screen was still loading when the forty tries ran out, and every later check of that city passed)
    await page.waitForFunction(() => window.__hoodShell.screen !== 'boot', null, {timeout: 600000, polling: 1000}).catch(() => {})
    // (a miss says what was on the glass)
    check(club, 'reaches free play', await settle(), {on: await ev(() => ({screen: window.__hoodShell.screen, dialog: document.querySelector('[role="dialog"]')?.getAttribute('data-life') ?? null, buttons: [...document.querySelectorAll('button')].filter(b => b.offsetParent).slice(0, 8).map(b => b.getAttribute('data-life') ?? b.textContent)}))})
    await shot('0-start')
    // (from here on he is put down all over the city: as one who strolls by his own hand, so that nobody calls him in the middle of it. His
    // father had begun to speak, and the next checks were walked with him on his way to the kept chair, 31.12.2026)
    await ev(() => window.__hoodRoam?.(0)); await settle()
    // helpers in the page: the district's footprints, the sim, a walk by the real keys
    await ev(() => {
      const H = window.__hood, d = H.level.hood.city.district
      window.__qa = {
        inside: (x, z) => d.buildings.some(b => { const p = b.p; let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[j], q = p[i]; if ((a.z > z) !== (q.z > z) && x < a.x + (z - a.z) * (q.x - a.x) / (q.z - a.z)) c = !c } return c }),
        nearestPath: (x, z) => { let bd = 1e9; for (const c of H.level.paths) { const dx = c.bx - c.ax, dz = c.bz - c.az, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - c.ax) * dx + (z - c.az) * dz) / L)); bd = Math.min(bd, Math.hypot(c.ax + dx * t - x, c.az + dz * t - z) - c.r) } return bd },
        put: (x, z, heading) => { const s = H.sim; s.x = x; s.z = z; s.vx = 0; s.vz = 0; if (heading !== undefined) s.heading = heading },
      }
    })
    const walk = async (ms) => { await ev(sec => { const s = window.__hood.sim; window.__hoodShell.step(sec, {x: Math.sin(s.heading), z: Math.cos(s.heading)}) }, ms / 1000); await sleep(300) }

    // 1 · walls: from the pavement in front of a building, walk straight at it
    const wall = await ev(() => {
      const H = window.__hood, d = H.level.hood.city.district, s = H.sim
      for (const b of d.buildings) { if (b.p.length < 4) continue; const cx = b.p.reduce((a, q) => a + q.x, 0) / b.p.length, cz = b.p.reduce((a, q) => a + q.z, 0) / b.p.length
        for (let a = 0; a < 16; a++) { const t = a / 16 * Math.PI * 2; for (let r = 4; r < 30; r += 1) { const x = cx + Math.cos(t) * r, z = cz + Math.sin(t) * r; if (!window.__qa.inside(x, z) && window.__qa.nearestPath(x, z) < -0.5 && Math.hypot(x - s.x, z - s.z) < 200) { window.__qa.put(x, z, Math.atan2(cx - x, cz - z)); return {from: {x, z}, centre: {x: cx, z: cz}} } } } }
      return null })
    if (wall) { await walk(4000); const p = await ev(() => ({x: window.__hood.sim.x, z: window.__hood.sim.z, inside: window.__qa.inside(window.__hood.sim.x, window.__hood.sim.z)})); check(club, 'cannot walk into a building', p && !p.inside, {wall, p}); await shot('1-wall') }
    else check(club, 'cannot walk into a building', false, {reason: 'no building beside a street found'})

    // 2 · the void: put him far outside the district and let go
    await ev(() => { const b = window.__hood.level.bounds; window.__qa.put(b.x1 - 2, b.z1 - 2) })
    await ev(() => window.__hoodShell.step(6))
    const v = await ev(() => ({x: window.__hood.sim.x, z: window.__hood.sim.z, off: window.__qa.nearestPath(window.__hood.sim.x, window.__hood.sim.z)}))
    check(club, 'is brought back from the void', v && v.off < 1.5, v)

    // 3 · trees (Tel Aviv has them): walk at a trunk
    const tree = await ev(() => { const d = window.__hood.level.hood.city.district, t = (d.trees || []).find(t => window.__qa.nearestPath(t.x, t.z) < -1); if (!t) return null; window.__qa.put(t.x, t.z + 3, Math.PI); return t })
    if (tree) { await walk(2500); const p = await ev(t => ({d: Math.hypot(window.__hood.sim.x - t.x, window.__hood.sim.z - t.z)}), tree); check(club, 'cannot walk through a tree', p && p.d > 0.3, {tree, ...p}) }

    // 4 · a sticker on the pavement is collected by walking over it
    const st = await ev(() => { const H = window.__hood, i = H.level.pickups.findIndex((p, k) => p.kind === 'sticker' && !H.sim.got[k]); if (i < 0) return null; const p = H.level.pickups[i]
      // (from open ground with nothing between: 2.5 m south of the first one is the inside of the kiosk, and which way he was let out of it was chance, 30.12.2026)
      const open = (x, z) => { const o = window.__hoodShell.open(x, z); return o === true || !!o && !('blocked' in o) }
      const from = Array.from({length: 16}, (_, k) => k / 16 * Math.PI * 2).find(t => [2.5, 2, 1.5, 1, 0.5].every(r => open(p.x + Math.sin(t) * r, p.z + Math.cos(t) * r))) ?? 0
      return {i, x: p.x, z: p.z, step: p.step, inside: p.inside, fx: p.x + Math.sin(from) * 2.5, fz: p.z + Math.cos(from) * 2.5, h: from + Math.PI} })
    // (put down and walked in one breath: on a slow machine a frame of the street ran between the two, his father called him, and he walked from somewhere else, 31.12.2026)
    if (st) { await settle(); st.end = await ev(p => { const s = window.__hood.sim; window.__qa.put(p.fx, p.fz, p.h); window.__hoodShell.step(1.8, {x: Math.sin(p.h), z: Math.cos(p.h)}); return {x: s.x, z: s.z, screen: window.__hoodShell.screen} }, st); await sleep(1500); await settle(); const got = await ev(i => window.__hood.sim.got[i], st.i); check(club, 'collects a sticker', got, st); await shot('4-sticker') }
    else check(club, 'collects a sticker', false, {reason: 'no sticker in the level'})

    // 5 · a car stops for him instead of driving through him
    // (one that drives, with road left before its next corner: cars turn into other streets, `lib/life/rush/traffic.ts`)
    // (the street has a clock of its own: it goes on while he stands in a talk or a film, sim.ts → streetT, 30.12.2026)
    const car = await ev(() => { const H = window.__hood, street = H.sim.t + (H.sim.stroll || 0), go = H.level.cars.filter(c => c.path && c.v > 0), ahead = c => { const all = c.path.cum[c.path.cum.length - 1]; return all - (((c.p0 + c.v * (street - (c.held || 0))) % all + all) % all) }
      const c = go.find(c => ahead(c) > 40) || go[0]; if (!c) return null; return {i: H.level.cars.indexOf(c)} })
    if (car) {
      const r = await ev(async i => { const H = window.__hood, c = H.level.cars[i], t = H.sim.t + (H.sim.stroll || 0)
        const lp = c.path, total = lp.cum[lp.cum.length - 1], u = ((c.p0 + c.v * (t + 1.5 - (c.held || 0))) % total + total) % total
        let k = 1; while (k < lp.cum.length - 1 && lp.cum[k] < u) k++
        const a = lp.pts[k - 1], b = lp.pts[k], f = (u - lp.cum[k - 1]) / ((lp.cum[k] - lp.cum[k - 1]) || 1)
        window.__qa.put(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f); return {held0: c.held || 0, hits0: H.sim.hits} }, car.i)
      await ev(() => window.__hoodShell.step(4))
      const r2 = await ev(i => ({held: window.__hood.level.cars[i].held || 0, hits: window.__hood.sim.hits}), car.i)
      check(club, 'a car stops for him', r && r2 && r2.held > r.held0 && r2.hits === r.hits0, {r, r2})
      await shot('5-car')
    }

    // 6 · a 3D mini-game played in the street opens on a picture with the act in it (not an empty sky). The crates are carried
    // where he stands; the pass and run asked for here before has a yard of its own since wave 7, a set far from any street
    await ev(() => { const H = window.__hood, c = H.level.hood.city.district.rooms.find(r => r.id === 'pitch') ?? H.level.hood.city.district.rooms[0]; window.__qa.put(c.door.x + c.face.x * 3, c.door.z + c.face.z * 3) })
    await settle(); await ev(() => window.__hoodShell.act('shirt-rescue')); await sleep(9000)
    // (a busy runner opens it later than nine seconds: 23.12.2026, it was on the picture a moment after the look)
    // (set down at the pitch, its own talk can open between the look for one and the act, and hold the glass until he answers it, so the act
    // never shows: answer it, and ask for the act again; 23.12.2026, Athens. A film of the street holds it the same way; 24.12.2026)
    // (the place itself may ask him first, and the look for free play can say yes to it: another game is then on the glass, on its own
    // set. It is left, and the act is asked for again; what is measured is the act that was asked for; 24.12.2026, Athens)
    const asked = () => ev(() => window.__act3d?.act() === 'shirt-rescue' && !!window.__act3d.frame())
    for (let k = 0; k < 40 && !(await asked()); k++) {
      if (await ev(() => !!window.__act3d && window.__act3d.act() !== 'shirt-rescue')) {
        await ev(() => { const b = [...document.querySelectorAll('button')].filter(b => b.offsetParent).find(b => /leave|close|×/i.test(`${b.textContent || ''} ${b.getAttribute('aria-label') || ''}`)); b?.click() })
        await sleep(2000); await settle(); await ev(() => window.__hoodShell.act('shirt-rescue')); await sleep(3000); continue }
      if (await ev(() => window.__hoodShell.screen !== 'playing' || !!document.querySelector('[data-life="hood-talk"]'))) { await settle(); await ev(() => window.__hoodShell.act('shirt-rescue')) }
      await sleep(1500) }
    const act = await ev(() => { const f = window.__act3d?.frame(); const s = window.__hood.sim; return f ? {act: window.__act3d.act(), anchor: f.anchor, sim: {x: s.x, z: s.z}} : null })
    const near = act && act.anchor ? Math.hypot(act.anchor.x - act.sim.x, act.anchor.z - act.sim.z) : null
    // a carry needs twenty-two open metres: it goes to the nearest street that has them (acts3d/index.ts → anchorInCity), so what is held
    // is that it is his own block, and on ground he can walk; never the void hundreds of metres off (owner, 18.12.2026)
    // (the sim's own rule of where a body may stand: a street, and since 19.12.2026 any open land too, so the children's pitch counts; 25.12.2026)
    const ground = act && act.anchor ? await ev(a => window.__hoodShell.open(a.x, a.z), act.anchor) : null
    // and the whole lane in front of him is open, not only the spot he stands on: a point every two metres, none of them in a house
    const lane = act && act.anchor ? await ev(a => { const off = []; for (let v = 0; v <= 22; v += 2) { const x = a.x + Math.sin(a.yaw) * v, z = a.z + Math.cos(a.yaw) * v; if (window.__qa.inside(x, z)) off.push(v) } return off }, act.anchor) : null
    check(club, 'a mini-game is framed on his own block, on open ground', act && act.act === 'shirt-rescue' && near !== null && near < 25 && ground === true && lane !== null && lane.length === 0, {act, near, ground, lane})
    await shot('6-act')
    await ev(() => { const b = [...document.querySelectorAll('button')].find(b => /leave|close|×/i.test(b.textContent || b.getAttribute('aria-label') || '')); b?.click() }); await sleep(2000); await settle()

    // 6b · the run: hold to sprint, the friend stops, going back for him is on the glass and works
    const open = async id => { await settle(); await ev(i => window.__hoodShell.act(i), id); await sleep(6000)
      await ev(() => document.querySelector('[data-life="act-play"]')?.click())
      for (let k = 0; k < 40 && (await ev(() => window.__act3d?.phase())) !== 'play'; k++) await sleep(500) }
    const leave = async () => { await ev(() => document.querySelector('[data-life="act-done"]')?.click()); await sleep(2500); await settle() }
    await open('last-bus'); await shot('6b-run-start')
    const run = await ev(() => { const s = window.__act3d.state(); s.held = true; let g = 0; while (s.pal.state === 'run' && !s.done && g++ < 200) { s.held = s.breath > 0.2; window.__act3d.ff(0.1) } s.held = false; return {pal: s.pal.state, breath: s.breath, v: s.v} })
    await sleep(900); await shot('6b-run-friend')
    const back = await ev(() => { const b = document.querySelector('[data-life="act-ctl-back"]'), r = b?.getBoundingClientRect(); b?.click(); return {offered: !!b, h: r ? Math.round(r.height) : 0, says: document.querySelector('[data-life="act-say"]')?.textContent ?? null} })
    const pair = await ev(() => { const s = window.__act3d.state(); let g = 0; while (s.pal.state === 'stitch' && !s.done && g++ < 100) window.__act3d.ff(0.1); return {pal: s.pal.state} })
    await sleep(900); await shot('6b-run-together')
    check(club, 'the run: the friend stops and can be fetched', run && back && back.offered && back.h >= 48 && pair && pair.pal === 'with', {run, back, pair})
    await leave()

    // 6c · yard football: a line drawn on the glass is on the street, and the ball flies it
    await open('street-football'); await shot('6c-yard')
    const line = Array.from({length: 14}, (_, i) => ({x: 195 + 70 * Math.sin((Math.PI * i) / 13) - 4 * i, y: 520 - (230 * i) / 13}))
    await page.mouse.move(line[0].x, line[0].y); await page.mouse.down(); for (const p of line.slice(1)) await page.mouse.move(p.x, p.y)
    await sleep(700); const drawn = await ev(() => { const s = window.__act3d.state(); return {draw: !!s.draw, bow: s.draw ? Math.max(...s.draw.off.map(Math.abs)) : 0} })
    await shot('6c-yard-drawn'); await page.mouse.up(); await sleep(150); await shot('6c-yard-flight')
    const flew = await ev(() => { const s = window.__act3d.state(); return {shots: s.shots, said: !!s.bark} })
    check(club, 'yard football: the drawn line is the kick', drawn && drawn.draw && drawn.bow > 0.4 && flew && flew.shots === 1, {drawn, flew})
    await ev(() => { const s = window.__act3d.state(); window.__act3d.ff(6); s.owed = 0; s.his = {t: 0.5, look: 1, side: 1, dive: null, over: false, saved: false} })
    await sleep(500); await shot('6c-yard-his-turn'); await leave()

    // 6d · the café: one room, everything in it a game; the cards on the table are Gate 9 on the year he lives, against the friend
    const sat = await ev(() => window.__hoodShell.venue?.('cafe.common-room.01')); await sleep(2500); await shot('6d-cafe-room')
    const room = await ev(() => ({things: [...document.querySelectorAll('[data-life="cafe-room"] [data-thing]')].map(b => { const r = b.getBoundingClientRect(); return {id: b.dataset.thing, w: Math.round(r.width), h: Math.round(r.height), name: b.textContent} }), broken: [...document.querySelectorAll('[data-life="cafe-room"] img')].filter(i => i.complete && !i.naturalWidth).length}))
    check(club, 'the café: the room opens, its things are named and a hand high', room && room.things.length >= 6 && room.things.every(t => t.w >= 48 && t.h >= 48 && t.name) && room.broken === 0, room)
    await ev(() => document.querySelector('[data-life="cafe-room"] [data-thing="rumble"]')?.click()); await sleep(2500)
    const table = await ev(() => { const f = document.querySelector('[data-life="club-break"] iframe'); return {src: f?.getAttribute('src') ?? null, tally: document.querySelector('[data-life="cafe-table"]')?.textContent ?? null} })
    if (table?.src) await page.frameLocator('[data-life="club-break"] iframe').locator('[data-testid="rumble"]').waitFor({timeout: 90000}).catch(() => {})
    const dealt = table?.src ? await page.frameLocator('[data-life="club-break"] iframe').locator('[data-testid="rumble"]').count() : 0
    await sleep(3000); await shot('6d-cafe')
    check(club, 'the café: the table deals on the year he lives, with the record on the board', sat && /year=\d{4}/.test(table?.src ?? '') && dealt === 1 && !!table.tally, {table, dealt})
    await ev(() => document.querySelector('[data-life="club-break"] header button')?.click()); await sleep(600); await ev(() => document.querySelector('[data-life="cafe-room"] header button')?.click()); await sleep(1500); await settle()

    // 7 · the HUD: the job line and its way chip never overlap
    const hud = await ev(() => { const j = document.querySelector('[data-life="hood-job"] b'), wy = document.querySelector('[data-life="hood-job"] bdi')?.parentElement; if (!j || !wy) return null; const a = j.getBoundingClientRect(), b = wy.getBoundingClientRect(); const ov = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)); return {overlap: Math.round(ov), job: [a.left, a.right], way: [b.left, b.right]} })
    check(club, 'the job line and its way do not overlap', hud && hud.overlap === 0, hud)
    const wayW = await ev(() => { const wy = document.querySelector('[data-life="hood-job"] bdi'); if (!wy || !wy.textContent) return {empty: true}; const r = wy.parentElement.getBoundingClientRect(); return {w: Math.round(r.width), h: Math.round(r.height), text: wy.textContent, cut: wy.scrollWidth - wy.clientWidth} })
    // (measured on the text itself: a short way, “117 m”, is whole in a chip of 57 px, and a long one was cut in one of 68, 30.12.2026)
    check(club, 'the way chip reads in one line, never crushed', wayW && (wayW.empty || (wayW.cut <= 1 && wayW.h <= 40)), wayW)
    await page.setViewportSize({width: 1366, height: 768}); await sleep(1500)
    const wayD = await ev(() => { const wy = document.querySelector('[data-life="hood-job"] bdi'); if (!wy || !wy.textContent) return {empty: true}; const r = wy.parentElement.getBoundingClientRect(); return {w: Math.round(r.width), h: Math.round(r.height), text: wy.textContent} })
    await page.setViewportSize({width: 390, height: 844}); await sleep(1500)
    check(club, 'the way chip reads in one line at a desk too', wayD && (wayD.empty || (wayD.w >= 60 && wayD.h <= 40)), wayD)

    // 7b · the child can take his bicycle from the HUD, one tap
    const ride = await ev(() => { const b = document.querySelector('[data-life="hood-ride"]'); if (!b) return null; const m0 = b.getAttribute('data-mode'); b.click(); return new Promise(r => setTimeout(() => r({m0, m1: document.querySelector('[data-life="hood-ride"]')?.getAttribute('data-mode')}), 400)) })
    check(club, 'takes the bicycle from the HUD', ride && ride.m0 !== ride.m1, ride)
    for (let k = 0; k < 3; k++) { const m = await ev(() => document.querySelector('[data-life="hood-ride"]')?.getAttribute('data-mode')); if (!m || m === 'walk') break; await ev(() => document.querySelector('[data-life="hood-ride"]')?.click()); await sleep(400) }

    // 8 · a conversation: the name plate (a narrator has none: his card) is inside the screen, no raw control words
    await ev(() => { const H = window.__hood, p = H.level.hood.people.find(p => p.id === 'kiosk') ?? H.level.hood.people[0]; window.__qa.put(p.x, p.z + 1.2, Math.PI) })
    await sleep(1500); await page.keyboard.press('KeyE')
    // (waited for, not timed: on a slow machine it opened after 4.6 s and a fixed 4.5 s read nothing, 23.12.2026)
    await page.waitForFunction(() => !!document.querySelector('[data-life="hood-talk"] [class*="lgPlate"], [data-life="hood-talk"] [data-face]'), null, {timeout: 60000, polling: 250}).catch(() => {}); await sleep(3000)
    const talk = await ev(() => { const t = document.querySelector('[data-life="hood-talk"]'); if (!t) return null; const pl = (t.querySelector('[class*="lgPlate"]') ?? t.querySelector('[data-face]'))?.getBoundingClientRect(); return {plateTop: pl ? Math.round(pl.top) : null, raw: /Hold line|Auto advance/.test(t.textContent || '')} })
    check(club, 'a conversation opens by the kiosk, laid out whole', talk && talk.plateTop !== null && talk.plateTop >= 0 && !talk.raw, talk)
    await shot('8-talk')

    // 9 · A1: beside Dad the Talk button (the thumb's own) opens the conversation, whatever spot stands near his step
    await settle()
    await ev(() => { const H = window.__hood, p = H.level.hood.people.find(p => p.id === 'dad') ?? H.level.hood.people[0]; window.__qa.put(p.x, p.z + 1.2, Math.PI) })
    // (waited for, not timed: the same commit passed and failed here on a fast and a slow machine, 24.12.2026)
    await page.waitForFunction(() => !!document.querySelector('[data-life="hood-act-talk"]'), null, {timeout: 60000, polling: 250}).catch(() => {}); await sleep(1500)
    await ev(() => { const b = document.querySelector('[data-life="hood-act-talk"]'); b?.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, pointerType: 'touch'})); b?.dispatchEvent(new PointerEvent('pointerup', {bubbles: true, pointerType: 'touch'})) })
    await page.waitForFunction(() => !!document.querySelector('[data-life="hood-talk"]') || ['dialogue', 'story'].includes(window.__hoodShell.screen), null, {timeout: 60000, polling: 250}).catch(() => {})
    const dadTalk = await ev(() => ({talk: !!document.querySelector('[data-life="hood-talk"]'), sc: window.__hoodShell.screen}))
    check(club, 'Talk beside Dad opens the conversation', dadTalk && (dadTalk.talk || dadTalk.sc === 'dialogue' || dadTalk.sc === 'story'), dadTalk)
    await shot('9-dad-talk')

    // 10 · the phone's stick: always there at rest, full size, inside the screen (owner, 18.12.2026)
    await settle()
    const stickRest = await ev(() => { const g = document.querySelector('[class*="lgStickGhost"]')?.getBoundingClientRect(); return g ? {w: Math.round(g.width), l: Math.round(g.left), b: Math.round(g.bottom), vw: innerWidth, vh: innerHeight} : null })
    check(club, 'the thumb stick waits at rest, full size, on screen', stickRest && stickRest.w >= 112 && stickRest.l >= 0 && stickRest.b <= stickRest.vh, stickRest)
    check(club, 'no page errors', errors.length === 0, errors.slice(0, 5))
    await ctx.close()
  }
} catch (e) { rep.fatal = String(e).slice(0, 500); failed++ } finally {
  writeFileSync(path.join(out, 'report.json'), JSON.stringify(rep, null, 1))
  await browser?.close(); server.kill('SIGTERM')
  console.log(`playtest: ${rep.checks.filter(c => c.ok).length}/${rep.checks.length} passed`)
  process.exitCode = failed ? 1 : 0
}
