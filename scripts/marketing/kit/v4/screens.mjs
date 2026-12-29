/** Real screens of FAN LIFE's own games, for the v4 pictures (owner, 14.11.2026: "screenshots from inside our games,
 *  sometimes inside a phone, so people see at a glance that it is worth going in to play").
 *  capture(page, route) loads the route at phone size, closes the ad and cookie layers, and returns a PNG of the
 *  screen; with {play:true} it presses the gate's own start button first, so the shot is the game itself.
 *  CLI (CI only — the workspace cannot reach production): node screens.mjs <outDir> [club…] */
import {mkdirSync, writeFileSync} from 'node:fs'
import path from 'node:path'

export const SITE = process.env.SITE || 'https://fanlife.dubelteam.com'
export const GATE_KEYS = ['xi', 'trivia', 'lineup', 'kit-builder', 'kits', 'memory', 'polls', 'goal', 'royal-rumble', 'blind-cow', 'derby', 'archive', 'timeline']
/** a kit's gate name → its route key */
export const GATE_ROUTE = {'ALL-TIME XI': 'xi', 'TRIVIA WING': 'trivia', 'HISTORICAL LINE-UP': 'lineup', 'KIT BUILDER': 'kit-builder', 'SHIRT COLLECTION': 'kits', MEMORY: 'memory',
  'TERRACE VOTE': 'polls', 'GOAL RECONSTRUCTION': 'goal', 'ROYAL RUMBLE': 'royal-rumble', 'BLIND COW': 'blind-cow', 'THE DERBY': 'derby', 'LIVING ARCHIVE': 'archive', TIMELINE: 'timeline'}

const QUIET = `
  [class*="ad-slot"],[class*="adslot"],[id*="google_ads"],ins.adsbygoogle,[aria-label="Advertisement"],[data-ad],.fc-consent-root,#cookie,[class*="cookie"],[class*="consent"]{display:none!important}
  *{animation-duration:0s!important;transition-duration:0s!important;caret-color:transparent!important}`

/** a screen with next to nothing on it is a loader, whatever it says */
export const isLoader = words => { const w = String(words || '').replace(/\s+/g, ' ').trim(); return w.length < 40 || (w.length < 140 && /kick-?off soon|loading|one moment/i.test(w)) }
const waiting = page => page.evaluate(() => [...document.querySelectorAll('body *')].filter(e => e.children.length === 0 && e.textContent.trim() && !/^(SCRIPT|STYLE|NOSCRIPT)$/.test(e.tagName) && e.checkVisibility?.() !== false).filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight }).map(e => e.textContent).join(' ')).then(isLoader).catch(() => false)

export async function capture(page, route, {play = false, scroll = 0} = {}) {
  await page.goto(SITE + route, {waitUntil: 'domcontentloaded', timeout: 30000}).catch(() => {})
  await page.waitForLoadState('load', {timeout: 8000}).catch(() => {})
  await page.waitForTimeout(1500)
  await page.addStyleTag({content: QUIET}).catch(() => {})
  // the small floating ad card and its ✕, if the page drew one. Only a class that IS an ad: "ad" anywhere in a class also
  // matched "shadow" and "heading", and removed the whole game from its own picture (found 29.12.2026)
  await page.evaluate(() => document.querySelectorAll('[aria-label*="lose ad" i], [class~="ad"] button').forEach(b => b.closest('[class~="ad"],[class^="ad-"],[class*=" ad-"],[data-ad],aside')?.remove())).catch(() => {})
  // a game's opening (Legends Manager's hall of fame) covers the game: walk in, or wait until it leaves by itself
  const enter = page.getByText(/^enter$/i).first()
  if (await enter.isVisible().catch(() => false)) await enter.click({timeout: 2000}).catch(() => {})
  await enter.waitFor({state: 'hidden', timeout: 8000}).catch(() => {})
  // the gate's "How to play" sheet opens over the game: close it, the game itself is the shot
  for (let i = 0; i < 2; i++) { const c = page.getByRole('button', {name: /^close$/i}).first(); if (await c.isVisible().catch(() => false)) { await c.click().catch(() => {}); await page.waitForTimeout(700) } }
  if (play) {
    const go = page.getByRole('button', {name: /^(gate ?\d* ?)?(kick off|start|play|let'?s go|deal|spin)/i}).first()
    if (await go.isVisible().catch(() => false)) { await go.click().catch(() => {}); await page.waitForTimeout(1800) }
  }
  if (scroll) { await page.evaluate(y => window.scrollTo(0, y), scroll); await page.waitForTimeout(400) }
  await page.waitForTimeout(600)
  // the shot is the game or there is no shot: a loader ("Kick-off soon") went out inside a phone in December 2026
  for (let i = 0; i < 10 && await waiting(page); i++) await page.waitForTimeout(1000)
  if (await waiting(page)) throw Error(`${route}: still loading`)
  return page.screenshot({type: 'png'})
}

export async function phonePage(browser) {
  const ctx = await browser.newContext({viewport: {width: 390, height: 844}, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'en-GB'})
  await ctx.addCookies([{name: 'fl_consent', value: 'essential', url: SITE}]).catch(() => {})
  return ctx.newPage()
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const {chromium} = await import('playwright')
  const out = process.argv[2] || 'screens'
  // 24.11.2026: the screens of the newest designs — the welcome, the club picker, the album, the shop, the market, LIFE's
  // coming-soon, every open club's home and its gates; the hub pages also at desk size (two designs, never one scaled)
  const clubs = process.argv.slice(3).length ? process.argv.slice(3) : ['panathinaikos', 'olympiacos', 'aek-athens', 'celtic', 'zrinjski-mostar', 'hapoel-tel-aviv', 'st-pauli', 'atalanta', 'hapoel-petah-tikva', 'raja-casablanca', 'fenerbahce', 'partizan-belgrade']
  mkdirSync(out, {recursive: true})
  const browser = await chromium.launch()
  const page = await phonePage(browser)
  const HUB = [['hub-home', '/'], ['hub-clubs', '/clubs'], ['hub-our-games', '/our-games'], ['hub-album', '/album'], ['hub-shop', '/shop'], ['hub-market', '/market'], ['hub-life-soon', '/coming-soon/life'], ['hub-today', '/today']]
  const shots = [...HUB, ['legends', '/all-football/legends'], ['legends-play', '/all-football/legends', true]]
  for (const c of clubs) {
    shots.push([`${c}-home`, `/clubs/${c}`], [`${c}-kit-archive`, `/clubs/${c}/kit-archive`])
    for (const g of GATE_KEYS) shots.push([`${c}-${g}-play`, `/clubs/${c}/${g}`, true])
  }
  for (const [name, route, play] of shots) {
    try { writeFileSync(path.join(out, name + '.png'), await capture(page, route, {play})); console.log('ok', name) } catch (e) { console.log('miss', name, String(e?.message || e).slice(0, 120)) }
  }
  const desk = await (await browser.newContext({viewport: {width: 1440, height: 900}, deviceScaleFactor: 1, locale: 'en-GB'})).newPage()
  await desk.context().addCookies([{name: 'fl_consent', value: 'essential', url: SITE}]).catch(() => {})
  for (const [name, route] of HUB) {
    try { writeFileSync(path.join(out, name + '-desk.png'), await capture(desk, route)); console.log('ok', name + '-desk') } catch (e) { console.log('miss', name + '-desk', String(e?.message || e).slice(0, 120)) }
  }
  await browser.close()
}
