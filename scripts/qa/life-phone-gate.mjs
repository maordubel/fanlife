/**
 * LIFE · the phone gate (owner, 28.12.2026: "make clear rules that stop the crashes: every time there is an update there is also a crash").
 *
 * Opens LIFE as a phone on High, on the production build, for both clubs, and writes down what EVERY frame hands to the graphics
 * card. Then takes the card away in the middle of the loading, the way the owner's iPhone did, and gives it back. The update is
 * refused (exit 1) when a frame hands over more than its portion, when the card holds more than its ceiling, when the page
 * throws, or when the street does not come back. A computer on High opens too, and has to come out of its opening film. Rule: docs/rules/life-card-in-portions.md.
 *
 * Software graphics: the seconds mean nothing here, the amounts are the phone's own.
 * `npm run life:phone-gate` (after a build) · `GATE_BASE=http://127.0.0.1:3111 GATE_COOKIES=<file>` uses a server already running.
 */
import {spawn} from 'node:child_process'
import {mkdirSync, mkdtempSync, readFileSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {chromium, devices} from 'playwright'
import {DESK, judge, LIMITS} from './life-phone-limits.mjs'

const port = process.env.GATE_PORT || '3229', base = process.env.GATE_BASE || `http://127.0.0.1:${port}`, KEY = 'gate-owner-key-0123456789'
const out = process.env.GATE_OUT || '/tmp/fanlife-phone-gate'; mkdirSync(out, {recursive: true})
const server = process.env.GATE_BASE ? null : spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', port], {env: {...process.env, FAN_LIFE_ADMIN_KEY: KEY, FAN_LIFE_DATA_DIR: mkdtempSync(path.join(tmpdir(), 'fanlife-gate-'))}, stdio: 'ignore'})

/** in the page, before anything else: every call that hands the card something is counted into its frame */
function watch(lose) {
  try { localStorage.setItem('fanlife.life.hood.settings.v1', JSON.stringify({sound: false, quality: 'high', voices: false, captions: true, lang: 'en'})) } catch { /* private mode */ }
  const P = WebGL2RenderingContext.prototype, log = window.__frames = [], nu = () => ({t: Math.round(performance.now()), programs: 0, shapes: 0, pictures: 0, draws: 0})
  let f = nu(), gl = null, made = 0
  const tell = (k, g) => { const o = P[k]; P[k] = function (...a) { g.call(this, a); return o.apply(this, a) } }, size = x => typeof x === 'number' ? x : x?.byteLength ?? 0
  tell('linkProgram', function () { f.programs++; made++; gl ??= this })
  tell('bufferData', a => { f.shapes += size(a[1]) })
  for (const k of ['texImage2D', 'texSubImage2D']) tell(k, a => { const s = a[a.length - 1], n = a.length > 7; f.pictures += s ? (n ? a[k === 'texImage2D' ? 3 : 4] * a[k === 'texImage2D' ? 4 : 5] : (s.width ?? 0) * (s.height ?? 0)) * 4 : 0 })
  for (const k of ['compressedTexImage2D', 'compressedTexSubImage2D']) tell(k, a => { f.pictures += a[a.length - 1]?.byteLength ?? 0 })
  for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) tell(k, () => { f.draws++ })
  // (how many programs the card holds: nearly every phone that lost its card had 150 to 210, docs/rules/life-only-what-is-due.md)
  setInterval(() => { window.__built = Math.max(window.__built ?? 0, window.__hoodGl?.()?.programs ?? 0) }, 400)
  // the opening film is a world of its own on the same card (docs/rules/life-opening-film.md): how far it was played, and the most the two held together
  setInterval(() => { const o = document.querySelector('[data-life="hood-opening"]'); if (!o) return; window.__film = Math.max(window.__film ?? 0, +o.dataset.t || 0); window.__filmHeld = Math.max(window.__filmHeld ?? 0, window.__hoodGl?.()?.card?.mb ?? 0) }, 400)
  const turn = () => { if (f.programs || f.shapes || f.pictures || f.draws) log.push(f); f = nu(); requestAnimationFrame(turn) }; requestAnimationFrame(turn)
  const loading = () => (window.__hoodShell?.screen ?? 'boot') === 'boot'
  const take = back => { const e = gl.getExtension('WEBGL_lose_context'), was = loading(); window.__lost = performance.now(); e.loseContext(); setTimeout(() => { window.__early ||= was && !loading(); window.__inLoad ||= was; e.restoreContext() }, back) }
  // 'late': the bar is full, the portions are laid (their small target is put down), and only his first picture is left: where the
  // owner's phone took it on 29.12.2026
  if (lose === 'late') tell('deleteFramebuffer', () => { if (gl && !window.__lost && document.querySelector('[role=progressbar][aria-valuenow="100"]')) take(1500) })
  // 'stroke': in the middle of what he is doing, when the case says so
  else if (lose === 'stroke') window.__take = () => take(1500)
  // 'twice': in the middle of the loading, and again a quarter of a second after the street first shows, as on the owner's phone on
  // 30.12.2026. This machine is slow, so the first fall is written down as a moment ago: on the phone the two were eleven seconds apart
  else if (lose === 'twice') { let n = 0; const id = setInterval(() => { if (!gl) return; if (!n && made >= 60) { n = 1; take(260) } else if (n && !loading() && !gl.isContextLost()) { clearInterval(id); setTimeout(() => {
    try { const k = 'fanlife.life.card.room.v1', r = JSON.parse(localStorage.getItem(k) ?? '{}'); localStorage.setItem(k, JSON.stringify({room: null, at: 0, ...r, falls: [Date.now() - 2000]})) } catch { /* private mode */ }
    window.__first = window.__lost; window.__again = performance.now(); take(260) }, 250) } }, 20) }
  else if (lose) { const id = setInterval(() => { if (!gl || made < lose) return; clearInterval(id); take(260) }, 20) }
}

async function login(browser) {
  if (process.env.GATE_COOKIES) return JSON.parse(readFileSync(process.env.GATE_COOKIES, 'utf8'))
  for (let n = 0; n < 240; n++) { try { if ((await fetch(base)).status < 500) break } catch { /* not up yet */ } await new Promise(r => setTimeout(r, 500)) }
  const c = await browser.newContext(), p = await c.newPage()
  await p.goto(base + '/master/login', {waitUntil: 'load'}); await p.fill('#owner-key', KEY)
  await Promise.all([p.waitForURL(u => !String(u).includes('/login'), {timeout: 120000}), p.click('button[type=submit]')])
  const k = await c.cookies(); await c.close(); return k
}

/** the films he sees on the way, one after the other in the street that stands: a small thing he won, a packet he found, a mood cut and a day
 *  going by. What a film hands over and what the card holds in it is measured like the opening (a film that ended closed the page, 28.12.2026) */
async function films(p, only) {
  const held = [], on = () => p.evaluate(() => window.__hoodFilmT?.() ?? null), free = () => p.evaluate(() => window.__hoodShell?.screen === 'playing' && !window.__hoodFilmT?.())
  // somebody may be talking to him (the first one is his father): he says "not now", the last answer of a talk, and is in the street again
  const notNow = () => p.evaluate(() => { if (Date.now() - (window.__no ?? 0) < 1500) return; const b = [...document.querySelectorAll('[data-foot] button')].filter(x => x.getClientRects().length).at(-1); if (b) { window.__no = Date.now(); b.click() } })
  const sayOn = () => p.evaluate(() => { if (![...document.querySelectorAll('[data-foot] button')].some(x => x.getClientRects().length)) document.querySelector('[data-life="hood-talk"] button[data-face]')?.click() })
  const began = await p.evaluate(() => window.__hoodPos()), STEPS = [[0, 0], [3, 0], [-3, 0], [0, -3], [6, -2], [-6, -2], [0, -6]]
  for (const [name, want, ask] of [['won', 'won-', () => window.__hoodWon('half-a-loaf')], ['packet', 'got-packet', () => window.__hoodFirst('packet')], ['shirt', 'got-shirt', () => window.__hoodWon('six-short')], ['mood', 'later-mavro', () => window.__hoodMood('later-mavro')], ['day', 'day-turn', null]]) { if (only && !only.includes(name)) continue
    // (a slow machine says a line slowly: what is said to him is tapped on, like anybody does, until there is something to answer)
    for (let n = 0; !(await free()); n++) { if (n > 600) throw new Error('he never got away from who speaks to him'); await notNow(); if (n % 5 === 4) await sayOn(); await p.waitForTimeout(400) }
    // (the day goes by over the street that already played the others: that is how it was when the page closed)
    // (a pane goes in a wall near him as the first of them is asked for: its glass and its frame are new to the card with the film)
    if (name === 'won') await p.evaluate(() => { window.__hoodShell?.smash?.() })
    // (seen free and asked in the same breath: his father began to speak between the two, the film waited behind the talk, and "never opened" was written over a card that held, 31.12.2026)
    const asked = async () => { let moved = 0; for (let n = 0; n < 600; n++) { const r = await p.evaluate(`window.__hoodShell?.screen === 'playing' && !window.__hoodFilmT?.() ? {said: (${ask})() ?? null} : null`); if (r) { if (r.said) return
      // (he may be on the chair kept for him at his father's table, or against a wall: he walks to the open street and it is asked for again. The film is still played or the case fails, 31.12.2026)
      const step = STEPS[moved++]; if (!step) { console.log(`        (${name}: there is no room for it anywhere he stood)`); return }
      const at = await p.evaluate(() => window.__hoodPos?.()); console.log(`        (${name}: no room for it where he stands, ${at}: he walks on)`)
      await p.evaluate(([x, z]) => window.__hoodStand(x, z, 0), [began[0] + step[0], began[1] + step[1]]); await p.waitForTimeout(1500); continue } await notNow(); if (n % 5 === 4) await sayOn(); await p.waitForTimeout(400) } throw new Error('he was never free for the film') }
    if (ask) await asked()
    const from = Date.now(); let jump = from, was = 0, last = null, moved = 0, seen = null, ended = false, mb = 0, textures = 0, day = ask ? null : 'on'; if (!ask) void dayTurns(p).then(() => { day = 'over' }, e => { day = 'failed'; console.log(`        (day: ${String(e.message).slice(0, 160)})`) })
    // (the day has its own two waits, for the night to come and for the film to move, and fails by them: a slow machine took 248 seconds over
    // it and a slower one was cut off at 300 in the middle of it, 29.12.2026)
    while (ask ? Date.now() - from < 300000 : day !== 'failed') { const f = await on(); if (f) { const [id, t] = f.split(' '); if (id.startsWith(want)) seen = id
        // (a film's clock goes one short step a picture, and a machine that takes seconds over a picture never saw the end of one: every
        // twelve seconds it is moved on by a second of the film where it did not get that far by itself, 29.12.2026; never while it stands
        // still because the street of its next picture is being laid: that picture would be stepped over before it was drawn)
        if (last !== null && +t > last) moved++; last = +t
        if (ask && moved > 1 && Date.now() - jump > 12000) { const to = +t - was < 1.2 ? +t + 1.2 : +t; if (to > +t) await p.evaluate(q => { window.__hoodFilmT?.(q) }, to); was = last = to; moved = 0; jump = Date.now() } } else if (ask ? seen || Date.now() - from > 60000 : day === 'over') { ended = !!seen; break } else if (ask) await notNow()
      const c = await p.evaluate(() => { const g = window.__hoodGl?.(); return [g?.card?.mb ?? 0, g?.textures ?? 0] }); mb = Math.max(mb, c[0]); textures = Math.max(textures, c[1]); await p.waitForTimeout(250) }
    held.push({name, film: seen, ended, mb, textures}); console.log(`        (${name}: ${seen ?? 'never opened'}, ${Math.round((Date.now() - from) / 1000)} s)`); await p.waitForTimeout(3000) }
  return held
}

/** a night goes by over his street, as it does several times in a quarter of an hour: the lens rises over the roofs and comes down
 *  at his door (the turn that closed the page on 28.12.2026). Talks and cards in the way are answered with their first button */
async function dayTurns(p) {
  for (let n = 0; (await p.evaluate(() => window.__hoodShell?.screen)) !== 'film'; n++) {
    if (n > 400) throw new Error('the night never came')
    // the hour is set late, once: what waits for him belongs to another hour, so the day goes by to it by itself
    await p.evaluate(() => { const h = window.__hoodShell; if (h.screen === 'playing') { if (!window.__late) { window.__late = true; window.__hoodDay(22 * 60) } return }
      const b = [...document.querySelectorAll('button')].filter(x => x.getClientRects().length); (document.querySelector('[data-foot] button') || b.find(x => x.closest('[role=dialog]')) || b.find(x => x.dataset.primary === 'true') || b[0])?.click() })
    await p.waitForTimeout(400)
  }
  // it plays to its end, however slow the machine: what is refused is a film that stands still for a minute and a half (a runner at half
  // the speed was still in the middle of a film that moved, after 240 seconds: 29.12.2026)
  const now = () => p.evaluate(() => (window.__hoodShell?.screen === 'film' ? window.__hoodFilmT?.() ?? '' : null))
  for (let at = await now(), moved = Date.now(); at !== null;) { await p.waitForTimeout(400); const f = await now(); if (f !== at) { at = f; moved = Date.now() } else if (Date.now() - moved > 90000) throw new Error(`the film of the day stood still at ${at}`) }
  await p.waitForTimeout(8000)
}

/** the man and his dog on their round (hood/quarter/stroll.ts): walked up to, stroked, left and stroked again. A body, a coat of layers and a
 *  man's own face come to the card on the way there: each frame of it is held to the same limits, and the card may be taken with his hand
 *  on the dog's head (owner, 30.12.2026: what is new may not bring a crash) */
async function strokes(p, drawn, lose) {
  const there = () => p.evaluate(() => { const q = window.__quarter, o = q.stroll, a = o.man.face; q.go(o.dog.x + Math.sin(a) * 0.9 + Math.cos(a), o.dog.z + Math.cos(a) * 0.9 - Math.sin(a), a + Math.PI) })
  for (let n = 0; n < 2; n++) {
    await there(); await p.waitForFunction(() => window.__quarter.stroll.mode === 'wait' && document.querySelector('[data-life="quarter-dog"]'), null, {timeout: 120000, polling: 200})
    await p.waitForFunction(() => performance.getEntriesByType('resource').some(e => /pets\/shahor(-m)?\.glb/.test(e.name)), null, {timeout: 60000, polling: 200}); await p.waitForTimeout(3000)
    await p.evaluate(() => document.querySelector('[data-life="quarter-dog"]').click()); await p.waitForFunction(() => window.__quarter.stroll.pet > 0.3, null, {timeout: 60000, polling: 50})
    if (lose === 'stroke' && !n) { await p.evaluate(() => window.__take()); await p.waitForFunction(k => window.__frames.filter(f => f.t > window.__lost && f.draws > k).length >= 12, drawn, {timeout: 240000, polling: 500}) }
    await p.waitForFunction(() => window.__quarter.stroll.pet < 0, null, {timeout: 120000, polling: 200})
    await p.evaluate(() => { const q = window.__quarter; q.go(q.mouths[0].x + 3, q.mouths[0].z + 3) }); await p.waitForTimeout(3000)
  }
}

/** his own rooms over the street that stands: the wardrobe draws him once more, from the front, for its glass (a phone was closed on that
 *  very step after three minutes of play, 30.12.2026). Opened and closed twice, with the bag, the album and the map between */
async function rooms(p) {
  const at = s => p.waitForFunction(q => window.__hoodShell?.screen === q, s, {timeout: 60000, polling: 200})
  for (const to of ['cupboard', 'bag', 'album', 'map', 'cupboard']) {
    // (the street is his and the room is opened in the same breath: his father called him again between the two, 30.12.2026)
    for (let n = 0; !(await p.evaluate(t => { const h = window.__hoodShell; if (h.screen === 'playing') { h.go({t: 'open', to: t}); return true }
      if (['cupboard', 'bag', 'album', 'map', 'pause', 'notebook'].includes(h.screen)) h.go({t: 'back'})
      // (a line still being said is tapped on, as a thumb does: a runner draws a picture in two seconds, and the answers come after the last word)
      else ([...document.querySelectorAll('[data-foot] button')].filter(x => x.getClientRects().length).at(-1) ?? document.querySelector('[data-life="hood-talk"] > button[data-face]'))?.click()
      return false }, to)); n++) { if (n > 200) throw new Error(`he never came back to the street before the ${to}`); await p.waitForTimeout(400) }
    await at(to); await p.waitForTimeout(5000)
    if (to === 'cupboard') console.log(`        (the wardrobe: ${await p.evaluate(() => window.__hoodGl?.()?.card?.mb ?? 0)} MB held)`)
  }
}

/** the two rented flats that are furnished as homes (places/venue.ts FITTED), straight after each other: the room, then its balcony with the
 *  town behind the rail. Their pictures and the view's two come to the card as he arrives, and the first flat's go when the second's come */
async function flats(p) {
  const drew = async n => { const k = await p.evaluate(() => window.__frames.length); await p.waitForFunction(q => window.__frames.length >= q, k + n, {timeout: 120000, polling: 200}) }
  // (they are shut to him until he looks for a home: the case opens on the day he does, and a talk that is open is left)
  // a talk that opens is left, and nothing else is pressed: Escape in the street itself is the pause card, and a room behind that card was
  // passed without being drawn once (30.12.2026). So the room is only passed when he stood in it, playing, before its pictures and after them
  const screen = () => p.evaluate(() => window.__hoodShell?.screen), free = async () => { for (let i = 0; i < 40; i++) { const at = await screen(); if (at === 'playing') return; if (at === 'dialogue' || at === 'story') await p.keyboard.press('Escape'); await p.waitForTimeout(500) } throw new Error(`the flats were not reached: the game stood on ${await screen()}`) }
  for (const [id, room, off] of [['flat_luxury', [3.2, 1.6, 0.4], [5.95, 2.9, 1.57]], ['flat_average', [2.5, 2.4, 0.2], [4.6, 1.15, 1.57]]]) for (const at of [room, off]) {
    await free()
    if (!await p.evaluate(([i, a]) => window.__hoodVenue(i, ...a), [id, at])) throw new Error(`${id} is not in his street`)
    await p.waitForTimeout(6000) /* (the lens comes after him from the street) */; await free(); await drew(8); if (await screen() !== 'playing') { await free(); await drew(8) } if (process.env.GATE_SHOTS) await p.screenshot({path: path.join(out, `${id}-${at === off ? 'balcony' : 'room'}.png`), timeout: 90000}).catch(() => undefined)
  }
}

async function run(browser, cookies, {name, club, lose, turns, plays, desk, fresh, stop, dog, wears, plain, homes}) {
  // (one drawn pixel per point: what is handed over is the same, and software draws it in a third of the time)
  const c = await browser.newContext(desk ? {viewport: {width: 1024, height: 560}} : {...devices['iPhone 14'], deviceScaleFactor: 1}), errors = []; let shown = []
  await c.addCookies(cookies); await c.addInitScript(watch, lose)
  const p = await c.newPage(); p.on('pageerror', e => errors.push(e.message.slice(0, 200)))
  let reached = true
  // the reader of the packed pictures does not arrive (a lift, a slow line, a busy phone): the desk's own files come instead, under the same ceiling
  if (plain) await p.route('**/life/lib/basis/**', r => r.abort())
  // a quarter on foot is a light street: from its stairs a phone draws about a hundred things and never the 150 the story's street is known by
  // (a runner waited four minutes for a passer-by to make them up, 30.12.2026). The largest portion of it while it is laid is 34. This only
  // says when it is drawn; no limit is moved by it, and he turns all the way round in it, so its heaviest view is the one measured
  const drawn = stop ? 80 : LIMITS.street
  try {
    // (a quarter of Athens on foot is a page of its own: docs/rules/life-athens-map.md)
    await p.goto(stop ? `${base}/clubs/${club}/life/athens?to=${stop}&from=ampelokipoi&year=${dog ? 2010 : 1995}&quality=high` : `${base}/qa/life-world?club=${club}&quality=high&start=${fresh ? 'title&filmwait=1&filmrate=1.01' : 'play'}${homes ? '&chapter=move-out' : ''}${turns || plays /* (a held hour never goes by) */ ? '' : '&clock=17:00'}`, {waitUntil: 'domcontentloaded', timeout: 240000})
    // a new life the way a player starts one: the title, his name, the opening film on its own set, and the street under its last light
    if (fresh) { await p.waitForFunction(() => window.__hoodShell?.screen === 'title', null, {timeout: 420000, polling: 500}); await p.evaluate(() => window.__hoodShell.go({t: 'new'})); await p.waitForSelector('form', {timeout: 60000}); await p.evaluate(() => document.querySelector('form').requestSubmit()) }
    // however slow the machine, a film that moves is waited for: what is refused is one that stands still, or a street that does not come after it
    // (a slow runner was two seconds before the end of a film that moved when seven minutes were over: 30.12.2026)
    for (let at = -1, moved = Date.now(), from = moved; ;) {
      if (Date.now() - from > 25 * 60000) throw new Error(`the opening film still ran after twenty-five minutes, at ${at}`)
      const [open, f] = await p.evaluate(() => [['playing', 'dialogue', 'story'].includes(window.__hoodShell?.screen), window.__film ?? 0]); if (open) break
      if (f !== at) { at = f; moved = Date.now() } else if (Date.now() - moved > (at > 0 ? 240000 : 420000)) throw new Error(at > 0 ? `the opening film stood still at ${at}` : 'the street did not come')
      await p.waitForTimeout(500)
    }
    // the street itself is drawn (a whole frame, not a portion of one), after the card was given back as well
    await p.waitForFunction(n => window.__frames.some(f => f.t > (window.__lost ?? 0) && f.draws > n), drawn, {timeout: 240000, polling: 500})
    // what the card holds afterwards is read when the street has drawn itself a dozen times, a third of a second on a phone: it gives
    // back with every picture it draws, and in software a picture takes two seconds (136 MB at the 2nd, 111 at the 10th)
    if (lose && lose !== 'stroke') await p.waitForFunction(n => window.__frames.filter(f => f.t > window.__lost && f.draws > n).length >= 12, drawn, {timeout: 240000, polling: 500})
    // a computer stood still on the opening film: the film has to run, and the street after it has to be reached by itself
    // (his father speaks to him as soon as he stands there: the first day since 31.12.2026, and a quick loading finds him in that talk already)
    if (desk) await p.waitForFunction(() => ['playing', 'dialogue'].includes(window.__hoodShell?.screen), null, {timeout: 240000, polling: 500})
    if (stop) for (let i = 1; i <= 8; i++) { const n = await p.evaluate(a => { window.__quarter.turn(a); return window.__frames.length }, i * Math.PI / 4); await p.waitForFunction(k => window.__frames.length >= k + 3, n, {timeout: 60000, polling: 200}) }
    if (lose === 'twice') { await p.waitForFunction(() => window.__again, null, {timeout: 240000, polling: 200}); await p.waitForFunction(n => window.__frames.filter(f => f.t > window.__again && f.draws > n).length >= 12, drawn, {timeout: 240000, polling: 500}) }
    if (dog) await strokes(p, drawn, lose)
    if (homes) await flats(p)
    if (turns) await dayTurns(p); else await p.waitForTimeout(12000)
    if (wears) await rooms(p)
    if (plays) shown = await films(p, plays === true ? null : plays)
  } catch (e) { reached = false; errors.push(String(e.message).slice(0, 160)) }
  const seen = await p.evaluate(() => ({frames: window.__frames, film: window.__film ?? 0, filmHeld: window.__filmHeld ?? null, lost: window.__lost ?? null, again: window.__again ?? null, early: !!window.__early, loading: window.__lost ? !!window.__inLoad : null, held: window.__hoodGl?.()?.card?.mb ?? null, built: window.__built ?? null, sorry: !!document.querySelector('[data-life="hood-sorry"]')})).catch(() => ({frames: [], lost: null, held: null, sorry: false}))
  await p.screenshot({path: path.join(out, `${name}.png`), timeout: 90000}).catch(() => undefined); await c.close()
  if (lose === 'stroke') seen.loading = null // (taken in the middle of play: that is what this case tries)
  const r = {...seen, reached, errors, wasLost: !!lose, filmDue: !!fresh, twice: lose === 'twice', held: seen.held === null ? null : Math.max(seen.held, ...shown.map(f => f.mb)), films: plays ? shown : null, asked: plays === true ? 5 : plays?.length ?? 0}, bad = judge(r, desk ? DESK : LIMITS), top = k => Math.max(0, ...seen.frames.map(f => f[k]))
  writeFileSync(path.join(out, `${name}.json`), JSON.stringify(r))
  console.log(`${bad.length ? 'REFUSED' : 'ok     '} ${name}: most in one frame ${top('programs')} programs, ${(top('shapes') / 1e6).toFixed(1)} MB shapes, ${(top('pictures') / 1e6).toFixed(1)} MB pictures, ${top('draws')} draws; card holds ${r.held ?? '?'} MB and ${r.built ?? '?'} programs, ${seen.filmHeld ?? '?'} in the opening film (played to ${seen.film ?? 0} s)`)
  for (const f of shown) console.log(`        ${f.name}: ${f.film ?? 'never opened'}, ${f.mb} MB held, ${f.textures} pictures`)
  for (const b of bad) console.log(`        ${b}`)
  return bad.length
}

let browser, bad = 0
try {
  browser = await chromium.launch({executablePath: process.env.GATE_CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']})
  const cookies = await login(browser), only = process.env.GATE_ONLY
  // (in halves, side by side, when CI asks: GATE_PART 1/2 and 2/2 together are every case)
  const [part, parts] = (process.env.GATE_PART ?? '1/1').split('/').map(Number)
  const cases = [{name: 'hapoel-opens', club: 'hapoel-tel-aviv', fresh: true}, {name: 'hapoel-card-taken', club: 'hapoel-tel-aviv', lose: 60 /* the middle of the loading: it builds about 110 since 30.12.2026, and 183 before */}, {name: 'hapoel-card-taken-late', club: 'hapoel-tel-aviv', lose: 'late'}, {name: 'hapoel-card-twice', club: 'hapoel-tel-aviv', lose: 'twice'}, {name: 'panathinaikos-opens', club: 'panathinaikos', fresh: true, plays: ['mood'] /* the print in its own green: it is inked again here */}, {name: 'hapoel-day-turns', club: 'hapoel-tel-aviv', turns: true}, {name: 'hapoel-films', club: 'hapoel-tel-aviv', plays: true}, {name: 'hapoel-computer-opens', club: 'hapoel-tel-aviv', desk: true, fresh: true}, {name: 'athens-piraeus', club: 'panathinaikos', stop: 'piraeus'}, {name: 'athens-kentro-card-taken', club: 'panathinaikos', stop: 'monastiraki', lose: 'late'}, {name: 'athens-kypseli-dog', club: 'panathinaikos', stop: 'kypseli', dog: true}, {name: 'athens-kypseli-stroke-card-taken', club: 'panathinaikos', stop: 'kypseli', dog: true, lose: 'stroke'}, {name: 'panathinaikos-rooms', club: 'panathinaikos', wears: true}, {name: 'hapoel-plain-pictures', club: 'hapoel-tel-aviv', plain: true}, {name: 'hapoel-flats', club: 'hapoel-tel-aviv', homes: true}, {name: 'aek-street', club: 'aek-athens'}, {name: 'olympiacos-street', club: 'olympiacos'} /* the two laid on Athens' map: held to the same limits before they open */]
  if (!(parts >= 1 && part >= 1 && part <= parts)) throw new Error(`GATE_PART ${process.env.GATE_PART}: no such part`)
  for (const [i, x] of cases.entries()) if ((only ? x.name.includes(only) : i % parts === part - 1)) bad += await run(browser, cookies, x)
} finally { await browser?.close(); server?.kill() }
if (bad) { console.log('\nThis update would strain a phone. It does not go up until the numbers are back under the limit (docs/rules/life-card-in-portions.md).'); process.exit(1) }
