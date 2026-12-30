/**
 * LIFE · what stands behind the hand games: his own kitchen, the kiosk, the terrace, the street, photographed in the running game
 * (rule life-close-ups-are-ours). A lens of its own, nobody of the story in it (HoodHost → `__hoodStill`).
 *
 *   npx next build && FAN_LIFE_ADMIN_KEY=<key> npx next start -p 3231
 *   BACKS_BASE=http://127.0.0.1:3231 BACKS_KEY=<key> node scripts/life/pose/backs.mjs [--raw <folder>] [--club <id>] [--only kitchen,kiosk]
 */
import {createHash} from 'node:crypto'; import {mkdirSync, readFileSync, writeFileSync} from 'node:fs'; import path from 'node:path'; import {chromium} from 'playwright'; import sharp from 'sharp'
import {BACKS} from './backs-lenses.mjs'
const base = process.env.BACKS_BASE || 'http://127.0.0.1:3231', key = process.env.BACKS_KEY || '', args = process.argv.slice(2), opt = n => (args.includes(n) ? args[args.indexOf(n) + 1] : null)
const raw = opt('--raw'), only = opt('--only')?.split(','), SIDE = 1024, TABLE = 'lib/life/hood/acts/backs.ts', sleep = ms => new Promise(r => setTimeout(r, ms))
/** whatever the story has open is closed: a film to its end, a talk left */
const clear = async page => { for (let i = 0; i < 20; i++) { const s = await page.evaluate(() => window.__hoodShell.screen); if (s === 'playing') return; if (s === 'film') await page.evaluate(() => window.__hoodFilmT?.(9999)); else await page.evaluate(() => { const q = document.querySelector('[data-life="hood-talk"] [data-leave]') || document.querySelector('[data-life="hood-talk"]'); q?.click() }); await sleep(900) } }
const browser = await chromium.launch({executablePath: process.env.BENCH_CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']})
try { const door = await browser.newContext(), q = await door.newPage(); await q.goto(base + '/master/login'); await q.fill('#owner-key', key); await Promise.all([q.waitForURL(u => !String(u).includes('/login'), {timeout: 120000}), q.click('button[type=submit]')]); const cookies = await door.cookies()
  for (const club of opt('--club')?.split(',') ?? Object.keys(BACKS)) { const ages = {}; for (const [id, b] of Object.entries(BACKS[club])) if (!only || only.includes(id)) (ages[b.age ?? 9] ??= []).push([id, b])
    for (const [age, list] of Object.entries(ages)) { const ctx = await browser.newContext({viewport: {width: SIDE, height: SIDE}, deviceScaleFactor: 1}); await ctx.addCookies(cookies)
      await ctx.addInitScript(() => { try { localStorage.setItem('fanlife.life.hood.settings.v1', JSON.stringify({sound: false, quality: 'high', voices: false, captions: false, lang: 'en'})) } catch {} })
      const page = await ctx.newPage(); page.on('pageerror', e => console.log('page error', String(e).slice(0, 200))); page.setDefaultTimeout(300000)
      await page.goto(`${base}/qa/life-world?club=${club}&start=play&filmrate=0`, {waitUntil: 'domcontentloaded'}); await page.waitForFunction(() => !!window.__hoodStill && !!window.__hoodShell && !document.querySelector('[data-life="hood-boot"]'), null, {timeout: 300000, polling: 1000})
      await page.addStyleTag({content: 'body *{visibility:hidden!important}canvas[data-back]{visibility:visible!important}'}); await page.evaluate(() => [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0].setAttribute('data-back', ''))
      await page.evaluate(a => { window.__hoodShell.patch?.({age: a}); if (window.__hoodShell.story?.state) window.__hoodShell.story.state.age = a }, +age); await sleep(9000)
      for (const [id, b] of list) { const [x, y, z, lx, ly, lz, fov] = b.lens
        await clear(page)
        // (he is put there too: what lies far from him is not laid; and it is a film at once, so that nobody comes to talk to him)
        await page.evaluate(([cam, clock, x, z]) => { const s = window.__hood.sim; s.x = x; s.z = z; for (const q of window.__hood.level.hood.people) if (Math.hypot(q.x - cam.x, q.z - cam.z) < 30) q.x += 400; /* (the ones of the story: the game draws its own people over this) */ for (const q of window.__hood.level.standers) if (q.cast && Math.hypot(q.x - cam.x, q.z - cam.z) < 9) q.cast.to = 0; window.__hoodStill(cam, clock); window.__hoodShell.go({t: 'film'}) }, [{x, y, z, lx, ly, lz, fov}, b.clock ?? 630, b.at?.[0] ?? x, b.at?.[1] ?? z]); await sleep(b.wait ?? 14000)
        const on = await page.evaluate(() => [window.__hoodShell.screen, window.__hoodFilmT?.()].join(' ')); if (!/^film last-shot/.test(on)) console.log('not taken:', id, on)
        const png = await page.screenshot({type: 'png', timeout: 300000}); const name = `${club}-${id}`
        if (raw) { mkdirSync(raw, {recursive: true}); await sharp(png).jpeg({quality: 88}).toFile(path.join(raw, `${name}.jpg`)) }
        else { const buf = await sharp(png).webp({quality: 80}).toBuffer(), hash = createHash('sha256').update(buf).digest('hex').slice(0, 8); mkdirSync('public/life/backs', {recursive: true}); writeFileSync(`public/life/backs/${name}.webp`, buf)
          writeFileSync(TABLE, readFileSync(TABLE, 'utf8').replace(new RegExp(`('${name}': )'[0-9a-f]*'`), `$1'${hash}'`)) }
        console.log(name) }
      await ctx.close() } } } finally { await browser.close() }
