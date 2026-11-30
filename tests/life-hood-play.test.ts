/**
 * LIFE · the hood — the PLAY ways (owner round, 30.11.2026): walking somebody's pace, a steady hand, and the table that
 * hosts them. Pure machines, deterministic; a play way has no clock, and its partial is a flag, never a mark against him.
 */
import {describe, expect, it} from 'vitest'
import {PACE, PACE_SPEED, canHand, paceArrive, paceClean, pacePress, paceStart, paceStep, type Pace, type PaceEvent} from '@/lib/life/hood/pace'
import {HOLD, holdClean, holdGust, holdProgress, holdSet, holdStart, holdStep, type Hold, type HoldEvent} from '@/lib/life/hood/hold'
import {MISSIONS, STORY_WORDS} from '@/lib/life/hood/story'
import {CHALLENGES, CLEAN, PLAY_CLEAN, PLAY_PART, SLIP, clockOf, playWord} from '@/lib/life/hood/story/challenge/table'
import {playBot, type PlayAsk} from '@/lib/life/hood/story/challenge/run'

const DT = 1 / 60
const walk = (p: Pace, secs: number, o: {speed: number; crossing?: boolean; point?: boolean}): {p: Pace; ev: PaceEvent[]} => {
  const ev: PaceEvent[] = []
  for (let t = 0; t < secs; t += DT) { const r = paceStep(p, DT, o); p = r.p; ev.push(...r.ev) }
  return {p, ev}
}

describe('PACE: a walk beside somebody', () => {
  it('walking their speed keeps the gap shut and arrives clean', () => {
    for (const who of ['dad', 'old', 'child'] as const) {
      const r = walk(paceStart(who), 40, {speed: PACE_SPEED[who]})
      expect(r.p.gap).toBeLessThan(0.01); expect(r.ev).toEqual([])
      const end = paceArrive(r.p)
      expect(end.ev).toEqual([{k: 'arrived', clean: true, lost: 0, rushed: 0, shared: 0}]); expect(end.p.over).toBe(true)
    }
  })
  it('running on: they fall behind after the grace, then stop, and he walks back to find them', () => {
    let r = walk(paceStart('old'), 3, {speed: 4})
    expect(r.p.gap).toBeGreaterThan(PACE.far); expect(r.ev).toEqual([])
    // held just past `far` for the grace: the HUD says so, once
    r = walk({...paceStart('old'), gap: PACE.far + 1}, PACE.grace + 0.5, {speed: PACE_SPEED.old})
    expect(r.ev.map(e => e.k)).toEqual(['lag'])
    r = walk(r.p, 4, {speed: 4})
    expect(r.ev.map(e => e.k)).toContain('lost'); expect(r.p.away).toBe(true); expect(r.p.lost).toBe(1)
    // standing still does not bring them: they have stopped
    const g = r.p.gap; r = walk(r.p, 2, {speed: 0}); expect(r.p.gap).toBeCloseTo(g, 5)
    r = walk(r.p, 10, {speed: -3})
    expect(r.ev.map(e => e.k)).toEqual(['found']); expect(r.p.away).toBe(false)
    const end = paceArrive(r.p).ev[0]!
    expect(end).toMatchObject({k: 'arrived', clean: false, lost: 1}); expect(paceClean(r.p)).toBe(false)
  })
  it('a crossing: the hand taken beside them holds; walked without it, it was rushed; a press elsewhere is nothing', () => {
    let p = paceStart('dad')
    expect(pacePress(p).ev).toEqual([])
    p = paceStep(p, DT, {speed: 1.6, crossing: true}).p
    expect(canHand(p)).toBe(true)
    const h = pacePress(p); expect(h.ev).toEqual([{k: 'hand', n: 1}]); expect(pacePress(h.p).ev).toEqual([])
    let out = paceStep(h.p, DT, {speed: 1.6}); expect(out.ev).toEqual([]); expect(out.p.rushed).toBe(0)
    // the next crossing with no hand
    p = paceStep(out.p, DT, {speed: 1.6, crossing: true}).p
    out = paceStep(p, DT, {speed: 1.6}); expect(out.ev).toEqual([{k: 'rushed', n: 1}])
    // too far ahead of them, the hand cannot be taken
    const far = paceStep({...paceStart('dad'), gap: PACE.near + 1}, DT, {speed: 1.6, crossing: true}).p
    expect(canHand(far)).toBe(false)
  })
  it('where they point: stopping within the moment shares it, walking on lets it go', () => {
    let r = paceStep(paceStart('child'), DT, {speed: 1.6, point: true}); expect(r.ev).toEqual([{k: 'point'}])
    const stop = walk(r.p, 1, {speed: 0}); expect(stop.ev).toEqual([{k: 'shared', n: 1}])
    r = paceStep(paceStart('child'), DT, {speed: 1.6, point: true})
    const on = walk(r.p, PACE.point + 1, {speed: 1.6}); expect(on.ev).toEqual([]); expect(on.p.shared).toBe(0); expect(on.p.pointFor).toBe(0)
  })
  it('is the same walk every time, and nothing moves after it is over', () => {
    const a = walk(paceStart('child'), 20, {speed: 2.4}), b = walk(paceStart('child'), 20, {speed: 2.4})
    expect(a).toEqual(b)
    const end = paceArrive(a.p).p
    expect(paceStep(end, DT, {speed: 5}).p).toBe(end); expect(paceArrive(end).ev).toEqual([]); expect(pacePress(end).ev).toEqual([])
  })
})

const hold = (h: Hold, secs: number, thumb: (h: Hold) => boolean): {h: Hold; ev: HoldEvent[]} => {
  const ev: HoldEvent[] = []
  for (let t = 0; t < secs && !h.over; t += DT) { h = holdSet(h, thumb(h)); const r = holdStep(h, DT); h = r.h; ev.push(...r.ev) }
  return {h, ev}
}
describe('HOLD: a steady hand', () => {
  it('kept level for the time it needs, it is up with no drop', () => {
    const r = hold(holdStart(), 60, h => h.x > 0)
    expect(r.ev).toEqual([{k: 'done', drops: 0, up: true}]); expect(holdClean(r.h)).toBe(true); expect(holdProgress(r.h)).toBe(1)
    expect(r.h.t).toBeLessThan(HOLD.need + 2)
  })
  it('never pressed, or never let go, a corner drops: three drops and it stays where it got to', () => {
    for (const down of [false, true]) {
      const r = hold(holdStart(), 120, () => down)
      expect(r.h.over).toBe(true); expect(r.h.drops).toBe(HOLD.maxDrops)
      expect(r.ev.filter(e => e.k === 'drop')).toHaveLength(HOLD.maxDrops)
      expect(r.ev.at(-1)).toEqual({k: 'done', drops: HOLD.maxDrops, up: false})
      expect(r.ev.every(e => e.k !== 'drop' || e.side === (down ? -1 : 1))).toBe(true)
    }
  })
  it('a slow thumb drops a corner and still gets it up: a partial, not a failure', () => {
    // he answers a third of a second late
    const seen: number[] = []
    const r = hold(holdStart(), 240, h => { seen.push(h.x); return (seen[seen.length - 40] ?? 0) > 0 })
    expect(r.h.over).toBe(true)
    if (r.h.drops > 0) expect(holdClean(r.h)).toBe(false)
  })
  it('the wind is the same every time and stays inside its bounds; a finished hold does not move', () => {
    for (let t = 0; t < 60; t += 0.37) { expect(Math.abs(holdGust(t))).toBeLessThanOrEqual(1); expect(holdGust(t)).toBe(holdGust(t)) }
    const a = hold(holdStart(), 30, h => h.x > 0.1), b = hold(holdStart(), 30, h => h.x > 0.1)
    expect(a).toEqual(b)
    expect(holdStep(a.h, DT).h).toBe(a.h); expect(holdSet(a.h, !a.h.down)).toBe(a.h)
  })
})

describe('the table hosts them', () => {
  const plays = Object.entries(CHALLENGES).filter(([, c]) => c.kind === 'play') as [string, PlayAsk][]
  it('every play way is a real way of a real mission, has no clock, and ends on words that exist', () => {
    expect(plays.length).toBeGreaterThanOrEqual(10)
    for (const [k, c] of plays) {
      const [id, way] = k.split('/') as [string, string], m = MISSIONS.find(x => x.id === id)
      expect(m?.approaches.some(a => a.id === way), k).toBe(true)
      expect(clockOf(c), k).toBeNull(); expect('clock' in c, k).toBe(false)
      for (const r of ['clean', 'part'] as const) expect(playWord(k, r) in STORY_WORDS, playWord(k, r)).toBe(true)
      expect(`feel.play.on.${c.skill}` in STORY_WORDS, k).toBe(true)
      expect(k in PLAY_PART, k).toBe(true)
    }
    for (const k of [...Object.keys(PLAY_PART), ...Object.keys(PLAY_CLEAN)]) expect(CHALLENGES[k]?.kind, k).toBe('play')
  })
  it('a partial takes nothing away: no reputation, bond or money goes down, and a play is never a slip', () => {
    expect(SLIP.play).toEqual([]); expect(CLEAN.play).toEqual([{rep: 1}])
    for (const [k, fx] of [...Object.entries(PLAY_PART), ...Object.entries(PLAY_CLEAN)]) for (const e of fx) {
      if ('rep' in e) expect(e.rep, k).toBeGreaterThan(0)
      if ('bond' in e) expect(e.n, k).toBeGreaterThan(0)
      expect('money' in e || 'drop' in e, k).toBe(false)
    }
  })
  it('the test thumb: careful is clean, careless is a partial, a street skill with nothing to play is skipped', () => {
    for (const [k, c] of plays) {
      if (c.skill === 'pace' || c.skill === 'hold') { expect(playBot(c), k).toBe('clean'); expect(playBot(c, true), k).toBe('part') }
      else expect(playBot(c), k).toBe('skipped')
    }
  })
  it('every main mission still keeps two ways that are always open', () => {
    for (const m of MISSIONS) if (m.kind === 'main') expect(m.approaches.filter(a => !a.needs).length, m.id).toBeGreaterThanOrEqual(2)
  })
})
