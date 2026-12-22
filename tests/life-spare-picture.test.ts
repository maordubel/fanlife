import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {readEntrySettings} from '@/lib/life/entry'
import {DEFAULT_SETTINGS, readSettings, settingsKey, type Store} from '@/lib/life/hood/save'
import {SPARE_MS, WEIGHT, ceilingKey, chose, fell, highHolds, markUp, openOn, renew, tabName, upKey} from '@/lib/life/hood/spare'

const store = (o: Record<string, string> = {}): Store & {o: Record<string, string>} => ({o, getItem: k => o[k] ?? null, setItem: (k, v) => { o[k] = v }, removeItem: k => { delete o[k] }})
const high = {...DEFAULT_SETTINGS, quality: 'high' as const}

const T = 1_800_000_000_000, me = 'me', open = (s: Store | null, set: typeof DEFAULT_SETTINGS, coarse = true, now = T, tab = me) => openOn(s, set, coarse, tab, now)
const rungOf = (s: {o: Record<string, string>}) => s.o[ceilingKey] ? (JSON.parse(s.o[ceilingKey]!) as {rung: string}).rung : null

describe('a phone that could not hold the picture opens the next time with a lighter one', () => {
  it('a page killed under High opens on the light picture, then on the softest, and never lower', () => {
    const s = store(); markUp(s, 'high', me, T)
    const a = open(s, high)
    expect(a).toMatchObject({spare: false, lowered: true}); expect(a.settings.quality).toBe('lite')
    markUp(s, 'lite', me, T); expect(open(s, a.settings)).toMatchObject({spare: true, lowered: true})
    markUp(s, 'spare', me, T); expect(open(s, a.settings)).toMatchObject({spare: true, lowered: true})
  })
  it('a page left, closed or hidden leaves no mark: nothing is lowered', () => {
    const s = store(); markUp(s, 'high', me, T); markUp(s, null, me)
    expect(open(s, high)).toEqual({settings: high, spare: false, lowered: false, died: null, raised: false})
  })
  it('the game open in another window is not a death, and its mark is left alone; one nobody beats any more is', () => {
    const s = store(); markUp(s, 'high', 'other', T - 2000)
    expect(open(s, high)).toEqual({settings: high, spare: false, lowered: false, died: null, raised: false}); expect(s.o[upKey]).toBeDefined()
    markUp(s, null, me); expect(s.o[upKey]).toBeDefined()
    expect(open(s, high, false, T + 3000)).toEqual({settings: high, spare: false, lowered: false, died: null, raised: false}) // a desk's neighbour may be a slow one
    expect(open(s, high, true, T + 3000).settings.quality).toBe('lite') // a phone has no neighbour: reopened in a new tab after a kill
  })
  it('what was learned holds at later openings and is said once; the softest rung is tried again after a week', () => {
    const s = store(); markUp(s, 'lite', me, T); const first = open(s, DEFAULT_SETTINGS, false).settings
    expect(first.quality).toBe('lite'); expect(open(s, first)).toEqual({settings: first, spare: true, lowered: false, died: null, raised: false})
    expect(open(s, first, true, T + SPARE_MS + 1).spare).toBe(false)
  })
  it("High stays High on a phone that never fell, whenever it was chosen (owner, 22.12.2026: the light picture is not what he plays on)", () => {
    const old = {...DEFAULT_SETTINGS, quality: 'high' as const}
    expect(open(store(), old)).toEqual({settings: old, spare: false, lowered: false, died: null, raised: false}); expect(open(store(), old, false).settings.quality).toBe('high')
  })
  it('a quality chosen by hand is a new try, even over a death not yet read; any other setting touched is not', () => {
    const s = store(); markUp(s, 'lite', me, T); open(s, DEFAULT_SETTINGS); expect(rungOf(s)).toBe('spare')
    expect(chose(s, high, {...high, sound: false}).quality).toBe('high'); expect(rungOf(s)).toBe('spare')
    markUp(s, 'high', me, T)
    const now = chose(s, {...DEFAULT_SETTINGS, quality: 'lite'}, {...DEFAULT_SETTINGS, quality: 'high'})
    expect(rungOf(s)).toBeNull(); expect(open(s, now).settings.quality).toBe('high')
  })
  it('a picture lost before his eyes teaches the same, with no page killed', () => {
    const s = store(); fell(s, me); expect(rungOf(s)).toBeNull()
    markUp(s, 'high', me, T); fell(s, me, T); markUp(s, null, me); expect(open(s, high).settings.quality).toBe('lite')
  })
  it('no storage, a refused one or a garbled mark still opens', () => {
    const bad: Store = {getItem: () => { throw new Error('x') }, setItem: () => { throw new Error('x') }, removeItem: () => { throw new Error('x') }}
    for (const s of [null, bad, store({[upKey]: 'high', [ceilingKey]: '{'})]) { fell(s, me); expect(open(s, high, false).settings.quality).toBe('high') }
  })
  it('what another weight taught is forgotten: High comes back once, its death is still told, and this weight teaches anew', () => {
    const old = (rung: string) => JSON.stringify({rung, at: T, tab: me}), lite = {...high, quality: 'lite' as const}
    // the phone of 22.12.2026: killed on High under the old weight, the new one opened on light and kept it as his choice
    const s = store({[ceilingKey]: old('lite')})
    expect(open(s, lite)).toEqual({settings: high, spare: false, lowered: false, died: null, raised: true}); expect(s.o[ceilingKey]).toBeUndefined()
    // a page the old weight killed: told to the desk, never a reason to lower
    const t = store({[upKey]: old('high')})
    expect(highHolds(t, high, true, me, T)).toBe(true); expect(open(t, high)).toMatchObject({settings: high, lowered: false, died: 'high'}); expect(t.o[upKey]).toBeUndefined()
    // from the softest rung he keeps the light picture, not the softest; a light one chosen by hand has no ceiling and stays
    expect(open(store({[ceilingKey]: old('spare')}), lite)).toMatchObject({settings: lite, spare: false}); expect(renew(store(), lite)).toBe(lite)
    // killed on High under this weight: lowered as ever, and it holds
    markUp(s, 'high', me, T); expect(JSON.parse(s.o[upKey]!).w).toBe(WEIGHT)
    const a = open(s, high); expect(a.settings.quality).toBe('lite'); expect(open(s, a.settings).settings.quality).toBe('lite')
  })
  it('a window keeps its name when the browser reloads it', () => {
    const s = store(); expect(tabName(s)).toBe(tabName(s)); expect(tabName(store({[upKey]: 'kept'}))).toBe('kept'); expect(tabName(null)).toBeTruthy()
  })
  it('the choice survives being stored, in the game and on the entry', () => {
    const s = store({[settingsKey]: JSON.stringify(high)})
    expect(readSettings(s).quality).toBe('high'); expect(readEntrySettings(s).quality).toBe('high')
    expect(highHolds(s, readEntrySettings(s), true, me, T)).toBe(true); markUp(s, 'high', me, T); expect(highHolds(s, readEntrySettings(s), true, me, T)).toBe(false)
  })
  it('the host learns before it builds, and marks the picture only while it is up and seen', () => {
    const h = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
    expect(h.indexOf('openOn(storeRef.current')).toBeLessThan(h.indexOf('setPrefsOn(true)'))
    expect(h).toMatch(/markUp\(storeRef\.current, document\.hidden \? null : rung, tab\)/)
    expect(h).toMatch(/addEventListener\('pagehide', left\)/)
  })
})
