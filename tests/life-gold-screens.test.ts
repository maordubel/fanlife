/** LIFE GOLD — screen contracts held to the bible's exact primary labels (20_SCREENS_MOBILE_DESKTOP.md). */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {HOOD_WORDS} from '@/lib/life/hood/words'

const src = (f: string) => readFileSync(`components/clubs/life/hood/${f}`, 'utf8')

describe('U33 — Settings', () => {
  it('has the five sections in the bible order, with its exact labels', () => {
    expect(src('Screens.tsx')).toMatch(/SETTINGS_TABS = \['controls', 'graphics', 'audio', 'access', 'awake'\]/)
    expect(['controls', 'graphics', 'audio', 'access', 'awake'].map(k => HOOD_WORDS[`hood.set.tab.${k}`]))
      .toEqual(['Controls', 'Graphics', 'Audio', 'Accessibility', 'Keep screen awake'])
  })
  it('is a keyboard tablist: arrows, Home and End, roving tabindex', () => {
    const s = src('Screens.tsx')
    for (const k of ['role="tablist"', 'role="tab"', 'role="tabpanel"', "'ArrowDown'", "'Home'", "'End'", 'tabIndex={tab === k ? 0 : -1}']) expect(s).toContain(k)
  })
  it('stacks the tabs on a phone and puts them at the side on a desktop', () => {
    const c = readFileSync('components/clubs/life/hood/hood.module.css', 'utf8')
    expect(c).toMatch(/\.lgSetTabs \{ display: flex; flex-wrap: wrap/)
    expect(c).toMatch(/min-width: 900px\) \{\s*\.lgSetWrap \{ grid-template-columns: 14rem 1fr/)
  })
  it('spreads his HUD rows over the right sections', () => {
    const s = src('HudSettings.tsx')
    expect(s).toMatch(/part === 'controls' && <Seg<HudHand>/)
    expect(s).toMatch(/part === 'access' && <Seg<HudText>/)
    expect(s).toMatch(/part === 'graphics' && <Seg<HudGlass>/)
  })
})

describe('U11 — People & work', async () => {
  const {peopleWorkOf} = await import('@/lib/life/hood/people')
  const {STORY_WORDS} = await import('@/lib/life/hood/story/words')
  it('carries the exact labels People / Work / Promises', () => {
    expect(['people', 'work', 'promises'].map(k => HOOD_WORDS[`hood.pw.${k}`])).toEqual(['People', 'Work', 'Promises'])
  })
  it('shows only what the life observed: bonds closest first, promises open → kept → broken, the stage’s standing work', () => {
    const v = peopleWorkOf({age: 9, bonds: {dad: 3, mate: -1, kiosk: 0, neighbour: 5}, times: {}, flags: {'promise:pay-back': 'broken', 'promise:tell-dad': true, 'promise:meet-again': 'kept', 'other': 1}})
    expect(v.people.map(p => p.who)).toEqual(['neighbour', 'dad', 'mate'])
    expect(v.promises.map(p => p.state)).toEqual(['made', 'kept', 'broken'])
    expect(v.work.length).toBeGreaterThan(0)
    const m = peopleWorkOf({age: 30, bonds: {}, times: {}, flags: {'scene:cb-liron': 'try', 'aff:liron': 2, 'trust:liron': 1, 'scene:cb-amit': 'shout', 'aff:amit': -1}})
    expect(m.met).toEqual([{id: 'liron', aff: 2, trust: 1}, {id: 'amit', aff: -1, trust: 0}])
    for (const j of v.work) expect(STORY_WORDS[j.titleKey], j.titleKey).toBeTruthy()
    for (const p of v.promises) expect(STORY_WORDS[p.key], p.key).toBeTruthy()
  })
  it('is tabs on a phone and three columns on a desktop', () => {
    const c = readFileSync('components/clubs/life/hood/hood.module.css', 'utf8')
    expect(c).toMatch(/min-width: 900px\) \{\s*\.lgPwTabs \{ display: none; \}\s*\.lgPwCols \{ grid-template-columns: repeat\(3/)
  })
})

describe('U26 — Customization', async () => {
  const P = await import('@/lib/life/hood/print')
  it('carries the exact labels Preview / Reset / Apply', () => {
    expect(['preview', 'reset', 'apply'].map(k => HOOD_WORDS[`hood.print.${k}`])).toEqual(['Preview', 'Reset', 'Apply'])
  })
  it('prints only on a reproduction he owns, at the FAN LIFE store', () => {
    const kit = {year: 1990, season: '1990/91', src: '/x.webp'} as never
    const shirt = (kind: 'original' | 'reproduction', owned: boolean) => ({key: 'k', type: 'shirt', kind, kit, price: 4, owned}) as never
    expect(P.canPrint(shirt('reproduction', true), 'fanlife')).toBe(true)
    expect(P.canPrint(shirt('original', true), 'fanlife')).toBe(false)
    expect(P.canPrint(shirt('reproduction', false), 'fanlife')).toBe(false)
    expect(P.canPrint(shirt('reproduction', true), 'club')).toBe(false)
  })
  it('cleans the text, clamps the number, round-trips, and a blank print clears the flag', () => {
    expect(P.cleanName('  dé jong!7 o’neil-long-name')).toBe('D JONG ONEIL'.slice(0, 12))
    expect(P.cleanNumber(140)).toBe(99); expect(P.cleanNumber(0)).toBe(1)
    const f = P.applyPrint({a: 1}, 1990, {name: 'cohen', number: 7})
    expect(P.readPrint(f, 1990)).toEqual({name: 'COHEN', number: 7})
    expect(P.applyPrint(f, 1990, P.BLANK)).toEqual({a: 1})
  })
  it('uses tap controls for the number, never drag only', () => {
    const s = src('ShopModal.tsx')
    expect(s).toContain("w('hood.print.less')"); expect(s).toContain("w('hood.print.more')")
    expect(s).not.toMatch(/type="range"/)
  })
})

describe('U38 — Career desk (G11 founder, G12 owner)', async () => {
  const D = await import('@/lib/life/hood/desk')
  const {MISSIONS} = await import('@/lib/life/hood/story/director')
  it('carries the exact labels Review / Allocate / Confirm', () => {
    expect(['review', 'allocate', 'confirm'].map(k => HOOD_WORDS[`hood.desk.${k}`])).toEqual(['Review', 'Allocate', 'Confirm'])
  })
  it('opens only for the desk chapters, which exist in the game', () => {
    const ids = new Set(MISSIONS.map(m => m.id))
    for (const id of [...D.FOUNDER_MISSIONS, ...D.OWNER_MISSIONS]) expect(ids.has(id), id).toBe(true)
    const base = {open: null, done: [] as string[], flags: {}}
    expect(D.deskOf(base)).toBeNull()
    expect(D.deskOf({...base, open: {id: 'r-owner-s2', approach: 'x'}})).toBe('owner')
    expect(D.deskOf({...base, open: {id: 'found-yeses', approach: 'x'}})).toBe('founder')
    expect(D.deskOf({...base, done: ['found-yeses'], flags: {'desk:founder': 'full'}})).toBeNull()
  })
  it('owner: 78 units, full only at 60 + 18 with terms and proof; proof only after a commitment', () => {
    let o = D.ownerBlank(); expect(D.ownerReady(o)).toBe(false)
    for (let i = 0; i < 10; i++) o = D.stepAcquisition(o, 1)
    expect(o.acquisition).toBe(60); expect(D.reserveOf(o)).toBe(18)
    expect(D.ownerResult(o)).toBe('partial')
    expect(D.ownerResult({...o, terms: true, proof: true})).toBe('full')
    expect(D.ownerResult({...D.stepAcquisition(o, 1), terms: true, proof: true})).toBe('partial')
  })
  it('founder: full only with a day, three consents, separate funds and the kit counted', () => {
    const f = D.founderBlank(); expect(D.founderReady(f)).toBe(false)
    expect(D.founderResult({day: 'thu', consents: [true, true, true], separate: true, kitChecked: true})).toBe('full')
    expect(D.founderResult({day: 'thu', consents: [true, true, true], separate: false, kitChecked: true})).toBe('partial')
  })
  it('settles once and decline is recorded as just that', () => {
    const a = D.settleDesk({}, 'owner', 'declined'); expect(a).toEqual({'desk:owner': 'declined'})
    expect(D.settleDesk(a, 'owner', 'full')).toEqual(a)
  })
})

describe('match compression: 4–7 minutes, a big night 8–12', async () => {
  const L = await import('@/lib/life/hood/liveMatch')
  it('keeps the two lengths inside the bible bands, and the timeline honours the length it is given', () => {
    expect(L.MATCH_SECONDS).toBeGreaterThanOrEqual(240); expect(L.MATCH_SECONDS).toBeLessThanOrEqual(420)
    expect(L.BIG_MATCH_SECONDS).toBeGreaterThanOrEqual(480); expect(L.BIG_MATCH_SECONDS).toBeLessThanOrEqual(720)
    expect(L.timeline(null, {seconds: L.BIG_MATCH_SECONDS}).seconds).toBe(L.BIG_MATCH_SECONDS)
    expect(L.minuteAt(L.BIG_MATCH_SECONDS / 2, L.BIG_MATCH_SECONDS)).toBe(45)
  })
  it('the host picks the big length for a heist night', () => {
    expect(src('HoodHost.tsx')).toContain('heistOf(tn.of) ? BIG_MATCH_SECONDS : MATCH_SECONDS')
  })
})
