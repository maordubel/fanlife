/**
 * LIFE · a sample transition for the owner's approval (15.12.2026): the "new day" film played in the real build in his
 * room, recorded at a quarter speed (software GL is slow) and played back at full speed, with the narrator's recorded
 * voice under it and the owner's score beneath. Output: /tmp/life-voice/sample-<size>.mp4.
 */
import {chromium} from 'playwright'
import {spawn, execFileSync} from 'node:child_process'
import {mkdirSync, mkdtempSync, readdirSync, writeFileSync, existsSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'

const port = '3250', base = `http://127.0.0.1:${port}`, KEY = 'qa-owner-key-0123456789abc', RATE = 0.25
const out = process.env.QA_OUT || '/tmp/life-voice'; mkdirSync(out, {recursive: true})
const size = process.env.QA_SIZE || 'phone', VP = size === 'phone' ? {width: 390, height: 844} : {width: 1280, height: 720}
const data = mkdtempSync(path.join(tmpdir(), 'fanlife-v-'))
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', port], {env: {...process.env, FAN_LIFE_ADMIN_KEY: KEY, FAN_LIFE_DATA_DIR: data}, stdio: ['ignore', 'pipe', 'pipe']})
const sleep = ms => new Promise(r => setTimeout(r, ms))
const rep = {size}
let browser
try {
  for (let n = 0; n < 240; n++) { try { if ((await fetch(base)).status < 500) break } catch {} await sleep(500) }
  browser = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']})
  const login = await browser.newContext(); const lp = await login.newPage()
  await lp.goto(base + '/master/login', {waitUntil: 'load'}); await lp.fill('#owner-key', KEY)
  await Promise.all([lp.waitForURL(u => !String(u).includes('/login'), {timeout: 120000}), lp.click('button[type=submit]')])
  const cookies = await login.cookies(); await login.close()
  const vdir = path.join(out, `raw-${size}`); mkdirSync(vdir, {recursive: true})
  const ctx = await browser.newContext({viewport: VP, deviceScaleFactor: 1, ...(size === 'phone' ? {hasTouch: true, isMobile: true} : {}), recordVideo: {dir: vdir, size: VP}})
  const t0 = Date.now()
  await ctx.addCookies(cookies)
  await ctx.addInitScript(() => { try { localStorage.setItem('fanlife.life.hood.settings.v1', JSON.stringify({sound: false, quality: 'high', voices: false})); localStorage.setItem('fanlife.life.hood.first.v1', JSON.stringify(['scene', 'shop', 'miss', 'map', 'cupboard', 'notebook'])) } catch {} })
  const page = await ctx.newPage()
  const ev = (fn, ...a) => page.evaluate(fn, ...a).catch(() => null)
  await page.goto(`${base}/qa/life-world?club=${process.env.QA_CLUB || 'hapoel-tel-aviv'}&start=play&quality=high&clock=07:40&filmrate=${RATE}`, {waitUntil: 'domcontentloaded', timeout: 180000})
  await page.waitForFunction(() => !!window.__hood && !!window.__hoodShell, null, {timeout: 240000, polling: 1000}); await sleep(6000)
  const settle = async () => { for (let k = 0; k < 40; k++) { const sc = await ev(() => window.__hoodShell.screen); if (sc === 'playing' && !(await ev(() => !!document.querySelector('[role="dialog"]')))) return; await ev(() => { const b = [...document.querySelectorAll('button')].find(b => /continue|got it|skip|carry on|walk on|back to the street|later/i.test(b.textContent || '') && b.offsetParent); if (b) b.click(); else if (window.__hoodShell.screen === 'pause') window.__hoodShell.go({t: 'resume'}); else if (window.__hoodShell.screen === 'film') document.querySelector('[data-life="hood-film"] button')?.click() }); await sleep(1500) } }
  await settle()
  // in his room, by the bed, facing the door: where a morning starts
  await ev(() => { const h = window.__hood.level.hood.home, r = h.rooms.room; window.__hood.sim.x = (r.x0 + r.x1) / 2; window.__hood.sim.z = (r.z0 + r.z1) / 2; window.__hood.sim.heading = Math.PI / 2 })
  await sleep(4000); await settle()
  const tStart = Date.now(); await ev(() => window.__hoodShell.film('new-day'))
  for (let k = 0; k < 40 && !(await ev(() => document.querySelector('[data-life="hood-narr"]')?.getAttribute('data-key'))); k++) await sleep(300)
  rep.narrAt = (Date.now() - tStart) / 1000
  rep.narr = await ev(() => ({key: document.querySelector('[data-life="hood-narr"]')?.getAttribute('data-key'), text: document.querySelector('[data-life="hood-narr"]')?.textContent}))
  for (let k = 0; k < 80; k++) { if ((await ev(() => window.__hoodShell.screen)) !== 'film') break; await sleep(500) }
  const tEnd = Date.now(); await sleep(1500)
  await ctx.close()
  const raw = path.join(vdir, readdirSync(vdir).find(f => f.endsWith('.webm')))
  rep.start = (tStart - t0) / 1000; rep.end = (tEnd - t0) / 1000
  // full speed: the film ran at a quarter, so a quarter of its length; a breath of picture before and after
  const ss = Math.max(0, rep.start - 0.4), dur = (rep.end - rep.start) + 0.8, fast = dur * RATE
  const vid = path.join(out, `v-${size}.mp4`)
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(ss), '-t', String(dur), '-i', raw, '-vf', `setpts=${RATE}*PTS,fps=30,scale=${VP.width * 2}:${VP.height * 2}:flags=lanczos,format=yuv420p`, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-an', vid])
  const voice = rep.narr?.key ? `public/life/voice/narrator/${rep.narr.key}.ogg` : null
  const music = 'public/life/music/daybyday.m4a'
  const inputs = ['-i', vid], filters = []
  let n = 1
  if (existsSync(music)) { inputs.push('-i', music); filters.push(`[${n}:a]atrim=0:${fast + 0.5},volume=0.16,afade=t=in:d=0.8,afade=t=out:st=${Math.max(0, fast - 1.2)}:d=1.2[m]`); n++ }
  if (voice && existsSync(voice)) { inputs.push('-i', voice); { const d = Math.round(Math.max(0, (rep.narrAt + 0.4) * RATE) * 1000); filters.push(`[${n}:a]adelay=${d}|${d},volume=1.0[v]`) }; n++ }
  const mixIn = ['[m]', '[v]'].filter(x => filters.some(f => f.endsWith(x)))
  const fin = path.join(out, `sample-${size}.mp4`)
  if (mixIn.length) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', `${filters.join(';')};${mixIn.join('')}amix=inputs=${mixIn.length}:duration=longest:normalize=0[a]`, '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-shortest', fin])
  else execFileSync('cp', [vid, fin])
  rep.fast = fast
} catch (e) { rep.error = String(e?.message || e).slice(0, 500) }
finally { writeFileSync(path.join(out, `sample-${size}.json`), JSON.stringify(rep, null, 1)); await browser?.close(); server.kill() }
