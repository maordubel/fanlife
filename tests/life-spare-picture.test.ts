import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {readEntrySettings} from '@/lib/life/entry'
import {DEFAULT_SETTINGS, readSettings, settingsKey, type Store} from '@/lib/life/hood/save'
import {ceilingKey, chose, fell, highHolds, markUp, openOn, upKey} from '@/lib/life/hood/spare'

const store = (o: Record<string, string> = {}): Store & {o: Record<string, string>} => ({o, getItem: k => o[k] ?? null, setItem: (k, v) => { o[k] = v }, removeItem: k => { delete o[k] }})
const high = {...DEFAULT_SETTINGS, quality: 'high' as const, phoneHigh: true}

describe('a phone that could not hold the picture opens the next time with a lighter one', () => {
  it('a page killed under High opens on the light picture, then on the softest, and never lower', () => {
    const s = store(); markUp(s, 'high')
    const a = openOn(s, high, true)
    expect(a).toMatchObject({spare: false, lowered: true}); expect(a.settings.quality).toBe('lite')
    markUp(s, 'lite'); expect(openOn(s, a.settings, true)).toMatchObject({spare: true, lowered: true})
    markUp(s, 'spare'); expect(openOn(s, a.settings, true)).toMatchObject({spare: true, lowered: true})
  })
  it('a page left, closed or hidden leaves no mark: nothing is lowered', () => {
    const s = store(); markUp(s, 'high'); markUp(s, null)
    expect(openOn(s, high, true)).toEqual({settings: high, spare: false, lowered: false})
  })
  it('what was learned holds at every later opening, and is said only once', () => {
    const s = store(); markUp(s, 'lite'); const first = openOn(s, DEFAULT_SETTINGS, false).settings
    expect(first.quality).toBe('lite'); expect(openOn(s, first, true)).toEqual({settings: first, spare: true, lowered: false})
  })
  it("a phone's High from before the guard is not carried over; a computer's is", () => {
    const old = {...DEFAULT_SETTINGS, quality: 'high' as const}
    expect(openOn(store(), old, true).settings.quality).toBe('lite'); expect(openOn(store(), old, false).settings.quality).toBe('high')
  })
  it('High chosen by hand is a new try, and any other setting touched is not', () => {
    const s = store({[ceilingKey]: 'spare'})
    expect(chose(s, high, {...high, sound: false}).quality).toBe('high'); expect(s.o[ceilingKey]).toBe('spare')
    const now = chose(s, {...DEFAULT_SETTINGS, quality: 'lite'}, {...DEFAULT_SETTINGS, quality: 'high'})
    expect(now.phoneHigh).toBe(true); expect(s.o[ceilingKey]).toBeUndefined(); expect(openOn(s, now, true).settings.quality).toBe('high')
  })
  it('a picture lost before his eyes teaches the same, with no page killed', () => {
    const s = store(); fell(s); expect(s.o[ceilingKey]).toBeUndefined()
    markUp(s, 'high'); fell(s); markUp(s, null); expect(openOn(s, high, true).settings.quality).toBe('lite')
  })
  it('no storage, or a refused one, still opens', () => {
    const bad: Store = {getItem: () => { throw new Error('x') }, setItem: () => { throw new Error('x') }, removeItem: () => { throw new Error('x') }}
    for (const s of [null, bad]) { markUp(s, 'high'); fell(s); expect(openOn(s, high, false).settings.quality).toBe('high') }
  })
  it('the choice survives being stored, in the game and on the entry', () => {
    const s = store({[settingsKey]: JSON.stringify(high)})
    expect(readSettings(s).phoneHigh).toBe(true); expect(readEntrySettings(s).phoneHigh).toBe(true)
    expect(highHolds(s, readEntrySettings(s), true)).toBe(true); s.o[upKey] = 'high'; expect(highHolds(s, readEntrySettings(s), true)).toBe(false)
  })
  it('the host learns before it builds, and marks the picture only while it is up and seen', () => {
    const h = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
    expect(h.indexOf('openOn(storeRef.current')).toBeLessThan(h.indexOf('setPrefsOn(true)'))
    expect(h).toMatch(/markUp\(storeRef\.current, document\.hidden \? null : rung\)/)
    expect(h).toMatch(/addEventListener\('pagehide', left\)/)
  })
})
