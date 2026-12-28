import {describe, expect, it} from 'vitest'
import {LEAVE_AFTER, MATCH_SECONDS, afterLeaving, at, chapterEnd, due, fill, minuteAt, matchClock, MATCH_OF_DAY, BIG_MATCH_SECONDS, goalPlan, liveCue, liveLine, timeline, type LiveEv} from '@/lib/life/hood/liveMatch'
import {HOOD_WORDS, hoodWord} from '@/lib/life/hood/words'
import type {ArchiveRef} from '@/lib/life/universal/types'

type Sc = {name: string; minute: number | null}[]
const night = (h: number, a: number, us: 'home' | 'away' = 'home', scorers?: Sc, id = 'f1'): ArchiveRef => ({factId: id, title: 'X', on: '1986-05-24', year: 1986, precision: 'day', hint: '', locale: 'en', sources: [],
  match: {home: 'Reds', away: 'Blues', homeGoals: h, awayGoals: a, us, result: 'won', note: null, ...(scorers ? {detail: {scorers, lineup: [], bench: []}} : {})} as never})
const goals = (t: ReturnType<typeof timeline>) => t.events.filter(e => e.kind === 'goal' || e.kind === 'against')
const word = (k: string) => hoodWord(k)
const o = (way: 'radio' | 'seen' | 'heard' | 'tv' | 'work' | 'late') => ({way, club: 'Reds', rival: 'Blues', word, has: (k: string) => k in HOOD_WORDS, result: 'won' as const})

describe('LIFE · the live match timeline (lib/life/hood/liveMatch.ts)', () => {
  const rows: ArchiveRef[] = [night(2, 1), night(0, 3), night(0, 0), night(1, 1, 'away'), night(3, 0, 'home', [{name: 'A', minute: 12}, {name: 'B', minute: 47}, {name: 'C', minute: 90}]), night(2, 0, 'home', [{name: 'A', minute: null}, {name: 'B', minute: null}]), night(1, 2, 'home', [{name: 'A', minute: 86}])]
  it('ends exactly on the row\'s score; only goals with a recorded minute are lived on the clock (GOLD 12)', () => {
    for (const n of rows) { const t = timeline(n), end = t.events[t.events.length - 1]!, m = n.match!, ours = m.us === 'home' ? m.homeGoals : m.awayGoals, theirs = m.us === 'home' ? m.awayGoals : m.homeGoals
      expect(end.kind).toBe('end'); expect([end.us, end.them]).toEqual([ours, theirs]); expect(end.sure).toBe(true)
      const minuted = (m.detail?.scorers ?? []).length === ours ? (m.detail?.scorers ?? []).filter(x => x.minute !== null).length : 0
      expect(goals(t).filter(e => e.kind === 'goal')).toHaveLength(minuted); expect(goals(t).filter(e => e.kind === 'against')).toHaveLength(0)
      expect(goals(t).every(e => e.minute !== null)).toBe(true)
      expect(t.events.filter(e => e.kind === 'half')).toHaveLength(1) }
  })
  it('gives a scorer or a minute only where the row records one, and never to a goal against', () => {
    expect(goals(timeline(night(2, 1)))).toHaveLength(0)
    expect(goals(timeline(night(2, 0, 'home', [{name: 'A', minute: null}, {name: 'B', minute: null}])))).toHaveLength(0)
    const t = timeline(night(1, 2, 'home', [{name: 'A', minute: 86}])), ours = goals(t).filter(e => e.kind === 'goal'), them = goals(t).filter(e => e.kind === 'against')
    expect(ours.map(e => [e.scorer, e.minute])).toEqual([['A', 86]]); expect(them).toHaveLength(0)
    // a scorer list that does not cover every goal of ours is not trusted for any of them
    expect(goals(timeline(night(2, 0, 'home', [{name: 'A', minute: 5}])))).toHaveLength(0)
  })
  it('is deterministic, monotone in time and in the recorded minutes, and score only ever goes up by one', () => {
    for (const n of rows) { const a = timeline(n), b = timeline(n); expect(b).toEqual(a)
      let prev = -1, pm = -1, us = 0, them = 0
      for (const e of a.events) { expect(e.t).toBeGreaterThanOrEqual(prev); prev = e.t; if (e.minute !== null) { expect(e.minute).toBeGreaterThanOrEqual(pm); pm = e.minute }
        if (e.kind === 'goal') us++; if (e.kind === 'against') them++; if (e.kind !== 'end') expect([e.us, e.them]).toEqual([us, them]) } }
    expect(timeline(night(2, 2, 'home', undefined, 'a')).events.map(e => e.kind)).toEqual(timeline(night(2, 2, 'home', undefined, 'a')).events.map(e => e.kind))
  })
  it('prints a running score only when one side has every goal; half-time only when known', () => {
    expect(goals(timeline(night(2, 1))).every(e => !e.sure)).toBe(true)
    expect(goals(timeline(night(3, 0))).every(e => e.sure)).toBe(true)
    expect(goals(timeline(night(0, 2))).every(e => e.sure)).toBe(true)
    expect(timeline(night(2, 0)).events.find(e => e.kind === 'half')!.sure).toBe(false)          // our goals have no minute: half-time score unknown
    const h = timeline(night(3, 0, 'home', [{name: 'A', minute: 12}, {name: 'B', minute: 47}, {name: 'C', minute: 90}])).events.find(e => e.kind === 'half')!
    expect(h.sure).toBe(true); expect([h.us, h.them]).toEqual([1, 0])
    expect(timeline(night(0, 0)).events.find(e => e.kind === 'half')!.sure).toBe(true)
    expect(timeline(night(1, 1)).events.find(e => e.kind === 'half')!.sure).toBe(false)
  })
  it('reads the clock: at(), due() and the cue (the roar only for ours)', () => {
    const t = timeline(night(1, 1)); expect(at(t, -1)).toHaveLength(0); expect(at(t, t.seconds)).toHaveLength(t.events.length)
    expect(due(t, 1, t.seconds)).toHaveLength(t.events.length - 1)
    expect(liveCue({kind: 'goal'} as LiveEv)).toBe('roar'); expect(liveCue({kind: 'against'} as LiveEv)).toBe('click')
    expect(timeline(null).events).toEqual([]); expect(timeline({...night(1, 0), match: undefined}).events).toEqual([])
    expect(goalPlan(night(2, 0, 'home', [{name: 'A', minute: 1}, {name: 'B', minute: 2}]).match).clocked).toBe(true)
  })
})

describe('LIFE · what each way of knowing says', () => {
  const ev = (p: Partial<LiveEv>): LiveEv => ({kind: 'goal', t: 1, minute: null, scorer: null, us: 1, them: 0, sure: true, ...p})
  it('says the owner\'s line when scorer, minute and score are all recorded', () => {
    expect(liveLine(ev({scorer: 'Gili Landau', minute: 86}), o('radio'))).toBe('Goal by Gili Landau! 1–0 to Reds in the 86th minute!')
    expect(liveLine(ev({scorer: 'G', minute: 22}), o('radio'))).toContain('22nd'); expect(liveLine(ev({scorer: 'G', minute: 11}), o('radio'))).toContain('11th'); expect(liveLine(ev({scorer: 'G', minute: 3}), o('radio'))).toContain('3rd')
  })
  it('drops a clause it does not have: no scorer, no minute, no certain score; a goal against is short and flat', () => {
    expect(liveLine(ev({}), o('radio'))).toBe('A goal for Reds! 1–0 to Reds.')
    expect(liveLine(ev({sure: false}), o('radio'))).toBe('A goal for Reds!')
    expect(liveLine(ev({scorer: 'G', sure: false}), o('radio'))).toBe('Goal by G!')
    expect(liveLine(ev({kind: 'against', us: 0, them: 1, sure: false}), o('radio'))).toBe('Blues have scored. The ground goes quiet.')
    for (const way of ['radio', 'seen', 'heard', 'tv', 'work', 'late'] as const) for (const e of [ev({}), ev({scorer: 'G', minute: 5}), ev({kind: 'against', sure: false}), ev({kind: 'half', sure: false}), ev({kind: 'end', us: 2, them: 1})])
      expect(liveLine(e, o(way)), `${way}/${e.kind}`).not.toMatch(/\{|\}|\[|\]|undefined|null/)
  })
  it('never lets a goal against carry a name or a minute, and the heard way never names anybody', () => {
    expect(liveLine(ev({kind: 'against', scorer: 'X', minute: 9, sure: false} as never), o('radio'))).not.toMatch(/X|9/)
    expect(liveLine(ev({scorer: 'Gili', minute: 5}), o('heard'))).not.toContain('Gili')
  })
  it('half-time gives a score only when sure, and the whistle always does', () => {
    expect(liveLine(ev({kind: 'half', sure: false}), o('seen'))).not.toMatch(/\d/); expect(liveLine(ev({kind: 'half', sure: true}), o('seen'))).toContain('1–0')
    expect(liveLine(ev({kind: 'end', us: 2, them: 1}), o('seen'))).toContain('2–1')
  })
  it('fill drops a bracket when a placeholder is empty, and capitalises', () => { expect(fill('a [b {x}] c', {x: null})).toBe('A c'); expect(fill('a [b {x}]', {x: '1'})).toBe('A b 1') })
})

describe('LIFE · the match is lived at the ground: when the chapter may finish', () => {
  const tl = timeline(night(2, 1)), total = tl.events.length
  it('keeps the chapter open while the match goes on and he is in the ground', () => {
    expect(chapterEnd({sec: 10, seconds: MATCH_SECONDS, sent: 0, total, outFor: 0})).toBeNull()
    expect(chapterEnd({sec: MATCH_SECONDS, seconds: MATCH_SECONDS, sent: total - 1, total, outFor: 0})).toBeNull()   // the whistle not yet said
    expect(chapterEnd({sec: MATCH_SECONDS - 1, seconds: MATCH_SECONDS, sent: total, total, outFor: 0})).toBeNull()
  })
  it('finishes at full time, and when he has been outside the ground long enough, not before', () => {
    expect(chapterEnd({sec: MATCH_SECONDS, seconds: MATCH_SECONDS, sent: total, total, outFor: 0})).toBe('full-time')
    expect(chapterEnd({sec: 30, seconds: MATCH_SECONDS, sent: 1, total, outFor: LEAVE_AFTER - 0.1})).toBeNull()
    expect(chapterEnd({sec: 30, seconds: MATCH_SECONDS, sent: 1, total, outFor: LEAVE_AFTER})).toBe('left')
  })
  it('the clock on the glass shows the minute only: 0 to 90, 45 at half-time', () => {
    expect(minuteAt(0)).toBe(0); expect(minuteAt(MATCH_SECONDS / 2)).toBe(45); expect(minuteAt(MATCH_SECONDS)).toBe(90); expect(minuteAt(MATCH_SECONDS * 5)).toBe(90)
    let p = 0; for (let t = 0; t <= MATCH_SECONDS; t += 1) { const m = minuteAt(t); expect(m).toBeGreaterThanOrEqual(p); p = m }
    expect(hoodWord('hood.md.clock', {minute: '34'})).toBe('34′')
  })
  it('leaving early leaves the rest unknown: only the goals still to come, heard from the street, with no name, minute or tally', () => {
    const t2 = timeline(night(3, 0, 'home', [{name: 'Alpha', minute: 12}, {name: 'Bravo', minute: 47}, {name: 'Cairo', minute: 90}])), rest = afterLeaving(t2, 2)
    expect(rest.every(e => e.kind === 'goal' || e.kind === 'against')).toBe(true); expect(rest).toHaveLength(2)
    for (const e of rest) { const line = liveLine(e, o('heard')); expect(line).not.toMatch(/\d|Alpha|Bravo|Cairo/); expect(line.length).toBeGreaterThan(5) }
    expect(afterLeaving(t2, t2.events.length)).toEqual([])
    for (const e of afterLeaving(tl, 0)) expect(liveLine(e, o('heard'))).not.toMatch(/\d/)
  })
})

describe('LIFE · the hour on the glass and the minute beside it tell one story', () => {
  it.each([MATCH_SECONDS, BIG_MATCH_SECONDS])('a match of %d seconds takes two halves and a break of the street\'s day, never an evening', n => {
    let c = 1010; for (let t = 0; t < n; t++) c = matchClock(c, 1, n)
    expect(c - 1010).toBeCloseTo(MATCH_OF_DAY, 3); expect(MATCH_OF_DAY).toBeGreaterThanOrEqual(105); expect(MATCH_OF_DAY).toBeLessThanOrEqual(115)
    expect(matchClock(1010, -3, n)).toBe(1010)
  })
})

describe('LIFE · only the recorded is lived (GOLD 12, audit 14.12 P0)', () => {
  it('a result alone: no goal on the clock, the whistle reveals the record\'s score, the order is "result"', () => {
    const t = timeline(night(2, 1)), end = t.events[t.events.length - 1]!
    expect(t.order).toBe('result'); expect(goals(t)).toHaveLength(0)
    expect([end.us, end.them]).toEqual([2, 1]); expect(t.events.find(e => e.kind === 'half')!.sure).toBe(false)
  })
  it('every goal minuted: nothing staged, no note, the order is "recorded"', () => {
    const t = timeline(night(3, 0, 'home', [{name: 'A', minute: 12}, {name: 'B', minute: 47}, {name: 'C', minute: 90}]))
    expect(t.order).toBe('recorded'); expect(t.events.some(e => e.staged)).toBe(false)
    expect(timeline(night(0, 0)).order).toBe('recorded')
  })
  it('ours minuted, theirs not: "partial", only their goals staged', () => {
    const t = timeline(night(1, 2, 'home', [{name: 'A', minute: 86}])), g = goals(t)
    expect(t.order).toBe('partial')
    expect(g.map(e => [e.kind, e.minute])).toEqual([['goal', 86]]); expect(g[0]!.sure).toBe(false) // their goals' order unknown
  })
  it('a goal in stoppage time or extra time keeps its minute and lands before the whistle, in order', () => {
    for (const sc of [[{name: 'A', minute: 30}, {name: 'B', minute: 93}], [{name: 'A', minute: 95}, {name: 'B', minute: 118}]]) {
      const t = timeline(night(2, 0, 'home', sc)), g = goals(t), end = t.events[t.events.length - 1]!
      expect(g.map(e => e.minute)).toEqual(sc.map(x => x.minute)); expect(g.every(e => e.t < end.t)).toBe(true)
      expect(g[0]!.t).toBeLessThanOrEqual(g[1]!.t); expect(t.order).toBe('recorded')
    }
  })
})

import {liveFlag, liveKeep, liveKept} from '@/lib/life/hood/liveMatch'
describe('LIFE · a reload mid-match (audit 14.12, P0)', () => {
  it('keeps what was lived and when he reached the barrier; a garbled flag is a fresh evening', () => {
    const L = {sent: 3, t0: 412.37, filmed: true}
    expect(liveKept(liveKeep(L))).toEqual({sent: 3, t0: 412.4, filmed: true})
    expect(liveKept(liveKeep({sent: 0, t0: null, filmed: false}))).toEqual({sent: 0, t0: null, filmed: false})
    for (const bad of [undefined, 7, 'x|y|z', '-1||0', '1000|5|1']) expect(liveKept(bad).sent).toBe(0)
    expect(liveFlag('w3d6:final')).toBe('live:w3d6:final')
  })
  it('the events still due after a reload are only the ones not yet lived', () => {
    const t = timeline(night(3, 0, 'home', [{name: 'A', minute: 12}, {name: 'B', minute: 47}, {name: 'C', minute: 90}])), all = due(t, 0, t.seconds), half = Math.floor(all.length / 2)
    expect(due(t, half, t.seconds)).toEqual(all.slice(half))
  })
})
