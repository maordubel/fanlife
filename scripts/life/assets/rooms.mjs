import {chromium} from 'playwright'
import {spawn} from 'node:child_process'
import {mkdirSync, mkdtempSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'

const port = '3268', base = `http://127.0.0.1:${port}`, KEY = 'qa-owner-key-0123456789abc'
const out = process.env.QA_OUT || '/tmp/life-room-review'; mkdirSync(out, {recursive: true})
const data = mkdtempSync(path.join(tmpdir(), 'fanlife-p-'))
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', port], {env: {...process.env, FAN_LIFE_ADMIN_KEY: KEY, FAN_LIFE_DATA_DIR: data}, stdio: 'ignore'})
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
    await ctx.addInitScript(() => { try { localStorage.setItem('fanlife.life.hood.settings.v1', JSON.stringify({sound: false, quality: 'lite', voices: false, captions: true})) } catch {} })
    const page = await ctx.newPage(), errors = []
    page.on('pageerror', e => errors.push((e.stack || String(e)).slice(0, 700)))
    const ev = (fn, ...a) => page.evaluate(fn, ...a).catch(e => { errors.push('eval ' + String(e).slice(0, 200)); return null })
    const shot = name => page.screenshot({path: path.join(out, `${club}-${name}.jpg`), type: 'jpeg', quality: 78, timeout: 300000})
    await page.goto(`${base}/qa/life-world?club=${club}&start=play&quality=lite&city=1&clock=12:00&filmrate=0`, {waitUntil: 'domcontentloaded', timeout: 300000})
    await page.waitForFunction(() => !!window.__hood && !!window.__hoodShell, null, {timeout: 600000, polling: 1000})
    await sleep(6000)
    const settle = async () => { for (let k = 0; k < 40; k++) {
      const o = await ev(() => ({sc: window.__hoodShell.screen, talk: !!document.querySelector('[data-life="hood-talk"]'), dlg: !!document.querySelector('[role="dialog"]:not([data-life="report-panel"])')}))
      if (o && o.sc === 'playing' && !o.talk && !o.dlg) return true
      await ev(() => { const b = [...document.querySelectorAll('button')].filter(b => b.offsetParent).find(b => /not now|continue|got it|skip|carry on|walk on|back to the street|later|close|resume/i.test(b.textContent || '')); b?.click() })
      if (o && o.sc === 'pause') await ev(() => window.__hoodShell.go({t: 'resume'}))
      await sleep(1200) } return false }
    check(club, 'reaches free play', await settle(), {})
    const rooms = await page.evaluate(() => window.__hood.level.hood.city.district.rooms)
    const expected=['home','ground','school','pitch','kiosk','cafe','club-store','fanlife-store','hall']
    const ids=new Set(rooms.map(r=>r.id))
    const missing=expected.filter(id=>!ids.has(id))
    check(club,'district loaded',rooms.length>=23 && ids.size===rooms.length && !missing.length,{count:rooms.length,missing})
    for (const [width,height] of [[390,844],[1366,768]]) {
      await page.setViewportSize({width,height})
      for (const {id,door,face} of rooms) {
        const sample = await page.evaluate(async ({id,door,face}) => {
          const {sim,level} = window.__hood
          const plan = level.hood
          const rect = id==='home' ? plan.home?.rooms.room :
            id==='school' ? plan.yard?.lot : id==='pitch' ? plan.court?.lot :
            id==='club-store' ? plan.shops?.club.lot : id==='fanlife-store' ? plan.shops?.fanlife.lot :
            plan.venues?.[id.replaceAll('-','_')]?.lot
          const center = rect && Number.isFinite(rect.x0+rect.x1+rect.z0+rect.z1)
          const x = center ? (rect.x0+rect.x1)/2 : door.x-face.x*1.6
          const z = center ? (rect.z0+rect.z1)/2 : door.z-face.z*1.6
          Object.assign(sim,{x,z,vx:0,vz:0,heading:Math.atan2(-face.x,-face.z)})
          for(let i=0;i<24;i++) await new Promise(requestAnimationFrame)
          const {failed,clock,calls,triangles} = window.__hoodGl()
          return {failed,clock,calls,triangles,location:center?'centre':'threshold',drift:Math.hypot(sim.x-x,sim.z-z),roots:window.__hoodRoots()}
        },{id,door,face})
        const name = width+'-'+id
        await shot(name)
        const max = Math.max(...sample.roots.map(r=>Math.abs(r.cm)))
        console.log(club,name,'roots',sample.roots.length,'max cm',max)
        check(club,name, sample.failed?.length===0 && sample.drift<1 && sample.roots.length>0 && max<=5,sample)
        writeFileSync(path.join(out,'report.json'),JSON.stringify(rep))
      }
    }
    check(club, 'no page errors', errors.length === 0, errors.slice(0, 5))
    await ctx.close()
  }
} catch (e) { rep.fatal = String(e).slice(0, 500); failed++ } finally {
  writeFileSync(path.join(out, 'report.json'), JSON.stringify(rep, null, 1))
  await browser?.close(); server.kill('SIGTERM')
  console.log(`playtest: ${rep.checks.filter(c => c.ok).length}/${rep.checks.length} passed`)
  process.exitCode = failed ? 1 : 0
}
