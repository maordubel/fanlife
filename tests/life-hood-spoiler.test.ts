import {readdirSync, readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {knows, view} from '@/lib/life/hood/spoiler'
import type {ArchiveRef} from '@/lib/life/universal/types'

const night = (h: number, a: number): ArchiveRef => ({factId: 'f1', title: `Reds ${h}-${a} Blues`, on: '1986-05-24', year: 1986, precision: 'day', hint: '', locale: 'en', sources: [{title: 't', publisher: 'The Paper', url: null}], match: {home: 'Reds', away: 'Blues', homeGoals: h, awayGoals: a, us: 'home', result: 'won', note: null} as never})

describe('LIFE · the result is lived (lib/life/hood/spoiler.ts)', () => {
  it('knows only the sides before the night is lived, live on the matchday it is open, the result once done', () => {
    expect(knows({mission: 'm', day: 2, done: [], open: 'm'})).toBe('sides')
    expect(knows({mission: 'm', day: 6, done: [], open: null})).toBe('sides')
    expect(knows({mission: 'm', day: 6, done: [], open: 'm'})).toBe('live')
    expect(knows({mission: 'm', day: 6, done: ['m'], open: 'm'})).toBe('result')
    expect(knows({mission: null, day: 6, done: []})).toBe('none')
  })
  it('never prints a score or the title (a scoreline) before the night is lived', () => {
    for (const k of ['none', 'sides', 'live'] as const) {
      const v = view(night(2, 1), k), all = JSON.stringify(v)
      expect(v.result).toBeNull(); expect(v.title).toBeNull(); expect(all).not.toMatch(/2[-–]1/); expect(v.slate?.result ?? null).toBeNull(); expect(v.slate?.title ?? null).toBeNull()
    }
    expect(view(night(2, 1), 'sides').kicker).toBe('24 May 1986 · Reds v Blues')
    expect(view(night(2, 1), 'none').sides).toBeNull()
    const r = view(night(2, 1), 'result'); expect(r.result).toBe('Reds 2–1 Blues'); expect(r.title).toBe('Reds 2-1 Blues'); expect(r.kicker).toContain('2–1')
  })
  it('names the sides from a title that is plainly a scoreline when the row has no match facts, and from nothing else', () => {
    expect(view({...night(2, 1), match: undefined}, 'sides').sides).toBe('Reds v Blues')
    expect(view({...night(2, 1), match: undefined, title: 'The long night'}, 'sides').sides).toBeNull()
  })
})

/* The guard: a screen of the hood reads a night's result only through the gate. The files below are read for after-the-night
   screens only and are allowed to touch a night's raw fields; every other file in components/clubs/life/hood must not. */
const ALLOW: Record<string, string> = {
  'Cupboard.tsx': 'stubs: only nights in play.state.done (lived)',
}
describe('LIFE · no component reads a night outside the gate', () => {
  const dir = 'components/clubs/life/hood', files = readdirSync(dir).filter(f => f.endsWith('.tsx'))
  const FORBIDDEN = [/\bslateOf\(/, /\.match\??\.(homeGoals|awayGoals|result)\b/, /\bnight\??\.title\b/, /\bn\.title\b/, /\bnightLine\(.*result/, /GOAL_AFTER/, /goalAt/]
  it('uses spoiler.ts view() for every night, and none of the raw reads', () => {
    for (const f of files) { if (ALLOW[f]) continue
      const src = readFileSync(`${dir}/${f}`, 'utf8')
      for (const re of FORBIDDEN) expect(src, `${f}: ${re}`).not.toMatch(re) }
  })
  it('the host routes the accept banner, the HUD kicker and the film stubs through the gate', () => {
    const src = readFileSync(`${dir}/HoodHost.tsx`, 'utf8')
    expect(src).toMatch(/view\(n, 'sides'\)\.kicker/)           // nightLine: the accept banner and the HUD kicker
    expect(src).toMatch(/knows\(\{mission: nid/)                 // the film stub reads what he may know
    expect(src).not.toMatch(/slateDate\(n\.on\)\s*:\s*String\(n\.year\)\}\s*·/)
  })
  it('the allow-list names only files that exist', () => { for (const f of Object.keys(ALLOW)) expect(files).toContain(f) })
})
