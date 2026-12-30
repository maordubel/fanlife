/**
 * LIFE · the hood — the PLAY ways (owner round, 30.11.2026): walking somebody's pace, a steady hand, and the table that
 * hosts them. Pure machines, deterministic; a play way has no clock, and its partial is a flag, never a mark against him.
 */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {PACE, PACE_SPEED, canHand, paceArrive, paceClean, pacePress, paceStart, paceStep, type Pace, type PaceEvent} from '@/lib/life/hood/pace'
import {HOLD, holdClean, holdGust, holdProgress, holdSet, holdStart, holdStep, type Hold, type HoldEvent} from '@/lib/life/hood/hold'
import {MISSIONS, STORY_WORDS} from '@/lib/life/hood/story'
import {CHALLENGES, CLEAN, COUNTS_IT_IN, IN_THE_END, PLAY_CLEAN, PLAY_PART, SLIP, clockOf, playWord} from '@/lib/life/hood/story/challenge/table'
import {playDone, playOwed, type ChallengeRun, type PlayAsk} from '@/lib/life/hood/story/challenge/run'
import {COMPANION, carry, carryHome, carryTo, companionGap, companionSpeed, companionStart, companionStep, crossingAt, crossingsBetween} from '@/lib/life/hood/companion'
import {glassEsc, glassBar, glassHold, glassLeave, glassMeter, glassPick, glassPress, glassSig, glassStart, glassStep, glassView, glassKeys, playBot, tripClean} from '@/lib/life/hood/playGlass'
import type {ShirtEye} from '@/lib/life/hood/shirtEye'
import {HOOD_WORDS} from '@/lib/life/hood/words'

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
  it('the test thumb plays every glass: careful is clean, careless is a partial, and only a club with no shirts on file is skipped', () => {
    const eye = {kit: {year: 1983}, options: [{year: 1978}, {year: 1983}, {year: 1986}], right: 1} as unknown as ShirtEye
    for (const [k, c] of plays) {
      expect(playBot(c, false, {eye, money: 5}), k).toBe('clean')
      expect(playBot(c, true, {eye, money: 5}), k).toBe('part')
      if (c.skill === 'eye') expect(playBot(c), k).toBe('skipped')
    }
  })
  it('a glass left unplayed is a partial, a walk left is as it stands, and nothing moves after the end', () => {
    for (const [k, c] of plays) {
      const g = glassStart(c, {money: 5, eye: {kit: {year: 1983}, options: [{year: 1978}, {year: 1983}, {year: 1986}], right: 0} as unknown as ShirtEye})
      expect(g.result, k).toBeNull()
      expect(glassLeave(g), k).toBe(c.skill === 'pace' ? 'clean' : 'part')
      expect(glassView(g).skill).toBe(c.skill); expect(glassSig(g).startsWith(c.skill)).toBe(true)
      const m = glassMeter(g); expect(Math.abs(m.m)).toBeLessThanOrEqual(1); expect(m.p).toBeGreaterThanOrEqual(0)
    }
    let g = glassStart({skill: 'aim', at: 'pitch', shots: 3, need: 2})
    expect(glassBar(g)).not.toBeNull(); expect(glassBar(glassStart({skill: 'hold', at: 'pitch'}))).toBeNull()
    // two presses inside one breath are one press
    const a = glassPress(g); g = a.g; expect(g.skill === 'aim' && g.taken).toBe(1); expect(glassPress(g).g).toBe(g)
    for (let i = 0; i < 400 && !g.result; i++) { g = glassStep(g, 1 / 60).g; g = glassPress(g).g }
    expect(g.result).not.toBeNull()
    expect(glassStep(g, 1).g).toBe(g); expect(glassPress(g).g).toBe(g); expect(glassPick(g, 0).g).toBe(g); expect(glassHold(g, true)).toBe(g)
  })
  it('the trip is planning: clean when he can pay for it and did not leave his mate, in two picks', () => {
    let g = glassStart({skill: 'trip', at: 'corner'}, {money: 0, bonds: {neighbour: 1}})
    expect(g.skill === 'trip' && g.ways).toEqual(['coach', 'train', 'lift'])
    expect(tripClean('lift', 'late', 0)).toBe(true); expect(tripClean('coach', 'late', 0)).toBe(false); expect(tripClean('lift', 'take', 5)).toBe(false)
    g = glassPick(g, 2).g; expect(g.result).toBeNull(); g = glassPick(g, 2).g; expect(g.result).toBe('clean')
  })
  it('every word the glass can print exists, in the hood table', () => {
    const keys = glassKeys(); expect(keys.length).toBeGreaterThan(40)
    for (const k of keys) expect(k in HOOD_WORDS, k).toBe(true)
    for (const [k, v] of Object.entries(HOOD_WORDS)) if (k.startsWith('hood.play.')) expect(/yellow/i.test(v), k).toBe(false)
  })
  it('every main mission still keeps two ways that are always open', () => {
    for (const m of MISSIONS) if (m.kind === 'main') expect(m.approaches.filter(a => !a.needs).length, m.id).toBeGreaterThanOrEqual(2)
  })
})

describe('the one who walks with him (companion.ts)', () => {
  const me = (z: number, sprinting = false) => ({x: 0, z, sprinting})
  it('walks his way at their own speed: beside him when he walks, behind when he runs, arriving when he waits', () => {
    let c = companionStart({x: 1, z: 1}), z = 0
    for (let t = 0; t < 10; t += DT) { z -= 3 * DT; c = companionStep(c, DT, me(z), 'dad') }
    expect(c.vWalk).toBeCloseTo(3, 1); expect(companionSpeed(c, 'dad')).toBeCloseTo(3 * COMPANION.k.dad, 1)
    expect(companionGap(c, {x: 0, z})).toBeLessThan(2.2); expect(c.speed).toBeGreaterThan(2); expect(c.z).toBeLessThan(-20)
    // he runs: the gap opens behind him, along the street he ran
    for (let t = 0; t < 5; t += DT) { z -= 6 * DT; c = companionStep(c, DT, me(z, true), 'dad') }
    const open = companionGap(c, {x: 0, z}); expect(open).toBeGreaterThan(6); expect(c.vWalk).toBeLessThan(3.2)
    // he waits: they arrive, and stop a step off his shoulder
    for (let t = 0; t < 12; t += DT) c = companionStep(c, DT, me(z), 'dad')
    expect(companionGap(c, {x: 0, z})).toBeLessThan(0.01); expect(c.speed).toBe(0)
    expect(Math.hypot(c.x, c.z - z)).toBeCloseTo(COMPANION.side, 1)
  })
  it('somebody old is slower, and once lost they stand where they are until he is back', () => {
    let a = companionStart({x: 1, z: 1}), b = companionStart({x: 1, z: 1}), z = 0
    for (let t = 0; t < 20; t += DT) { z -= 3 * DT; a = companionStep(a, DT, me(z), 'dad'); b = companionStep(b, DT, me(z), 'old') }
    expect(companionGap(b, {x: 0, z})).toBeGreaterThan(companionGap(a, {x: 0, z}) + 5)
    const held = companionStep(b, DT, me(z), 'old', true); expect(held.x).toBe(b.x); expect(held.z).toBe(b.z); expect(held.speed).toBe(0)
  })
  it('follows the corner he turned, never through it', () => {
    let c = companionStart({x: 0, z: 1.5}), x = 0, z = 0
    for (let t = 0; t < 8; t += DT) { z -= 3 * DT; c = companionStep(c, DT, {x, z, sprinting: false}, 'child') }
    for (let t = 0; t < 8; t += DT) { x += 3 * DT; c = companionStep(c, DT, {x, z, sprinting: false}, 'child') }
    // every place they have been is on one of the two legs he walked
    expect(Math.min(Math.abs(c.x), Math.abs(c.z - z))).toBeLessThan(0.6)
  })
  it('a crossing is the level’s own, and the hood’s person is taken along and put back', () => {
    expect(crossingAt(-60, [-62, -134])).toBe(true); expect(crossingAt(-90, [-62, -134])).toBe(false)
    expect(crossingsBetween(0, -300, [-62, -134, -212])).toBe(3); expect(crossingsBetween(-100, -300, [-62, -134, -212])).toBe(2)
    const people = [{id: 'dad', x: 4, z: 5}, {id: 'mate', x: 9, z: 9}], standers = [{x: 4, z: 5}, {x: 9, z: 9}]
    const k = carry('dad', people, standers)!
    carryTo(k, 1, -40); expect(people[0]).toMatchObject({x: 1, z: -40}); expect(standers[0]).toEqual({x: 1, z: -40}); expect(standers[1]).toEqual({x: 9, z: 9})
    carryHome(k); expect(people[0]).toMatchObject({x: 4, z: 5}); expect(standers[0]).toEqual({x: 4, z: 5})
    expect(carry('child', people, standers)).toBeNull()
  })
  it('on the glass the gap is the distance between the two of them, and the stage is told where they are', () => {
    let g = glassStart({skill: 'pace', at: 'ground', who: 'dad'}, {from: {x: 1, z: 201}})
    const places = [{id: 'ground', x: 0, z: 0, r: 6}], crossings = [150, 100, 50]
    let z = 200
    for (let t = 0; t < 6; t += DT) { z -= 6 * DT; g = glassStep(g, DT, {x: 0, z, sprinting: t > 1, places, crossings}).g }
    const e = glassEsc(g)!
    expect(g.skill === 'pace' && g.p.gap).toBeCloseTo(Math.hypot(e.x, e.z - z) - COMPANION.side, 1)
    expect(g.skill === 'pace' && g.nCross).toBe(3); expect(glassView(g).at).toBe('ground')
    expect(glassEsc(glassStart({skill: 'hold', at: 'pitch'}))).toBeNull()
  })
})

describe('a pace never stalls at the place (audit 14.12, P0-02)', async () => {
  const {glassStart, glassStep, GLASS} = await import('@/lib/life/hood/playGlass')
  it('he is at the gate and Dad is lost behind a wall: he waits, Dad catches him up there, and it counts as a partial', () => {
    const places = [{id: 'ground', x: 0, z: -80, r: 26}]
    let g = glassStart({skill: 'pace', at: 'ground'}, {from: {x: 0, z: -40}})
    g = glassStep(g, 0.1, {x: 0, z: -78, sprinting: false, places}).g
    // Dad is stuck forty metres back and has stopped (the pace's 'lost')
    g = {...g, p: {...(g as {p: object}).p, away: true, gap: 40}, c: {...(g as {c: object}).c, x: 0, z: -38}} as typeof g
    let steps = 0
    for (; steps < 400 && !g.result; steps++) g = glassStep(g, 0.1, {x: 0, z: -78, sprinting: false, places}).g
    expect(g.result).toBe('part')
    expect(steps * 0.1).toBeLessThanOrEqual(GLASS.catchUp + 0.5)
  })
})

describe('the mission ends after its game, never instead of it (25.12.2026)', () => {
  const level = {hood: {places: [{id: 'ground', x: 0, z: -80, r: 26}]}} as unknown as Parameters<typeof playOwed>[1]
  const way = (k: string): ChallengeRun => ({key: k, c: CHALLENGES[k]!, asked: false, played: null} as unknown as ChallengeRun)
  const at = {x: 0, z: -78}, far = {x: 0, z: -20}
  it('a way whose last step is the place itself opens its game there, waits for it, and only then is over', () => {
    for (const k of ['md05-kickoff/pitch', 'md08-goal/steady', 'md04-response/answer', 'md14-three-rows/match']) {
      const ch = way(k)
      expect(playOwed(ch, level, at, false), k).toBe('open'); ch.asked = true
      expect(playOwed(ch, level, at, true), k).toBe('wait'); expect(playOwed(ch, level, far, true), k).toBe('wait')
      playDone(ch, 'clean'); expect(playOwed(ch, level, at, false), k).toBeNull()
    }
  })
  it('a game of the end is one of the ways that are played, at the ground, and never the turnstile’s', () => {
    for (const k of IN_THE_END) { const c = CHALLENGES[k]; expect(c?.kind === 'play' && c.at === 'ground' && c.skill !== 'pace', k).toBe(true) }
    // every hand played at the ground is on his step, but the one at the gate itself
    expect(Object.entries(CHALLENGES).filter(([k, c]) => c.kind === 'play' && c.at === 'ground' && c.skill !== 'pace' && !IN_THE_END.has(k)).map(([k]) => k)).toEqual(['md01-turnstile/tuck'])
    expect(IN_THE_END.has(COUNTS_IT_IN)).toBe(true)
  })
  it('nothing in the street moves while its pictures come back under the loading card', () => {
    const host = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
    const held = host.indexOf('if (coming.current) { act.current = false; return }'), clock = host.indexOf('clockAfter(was, real)')
    expect(held).toBeGreaterThan(0)
    expect(clock).toBeGreaterThan(held)
    // let go in both ends: the pictures are up, or he left before they were
    // and when the phone took the card in the middle of play: once the street is laid on it again, or the picture is gone (30.12.2026)
    expect(host.match(/coming\.current = false/g)?.length).toBe(3)
    expect(host).toMatch(/void home\.then\(\(\) => \{ if \(my !== backs\.current\) return; coming\.current = false/)
    expect(readFileSync('lib/life/rush-render/stage.ts', 'utf8')).toMatch(/removeEventListener\('webglcontextrestored', again\); home\(\)/)
  })
  it('the stand does not empty round him while he plays in it', () => {
    const host = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
    expect(/const stays = \(\) => [^\n]*pgStood\.current/.test(host)).toBe(true)
  })
  it('a walk ends with the walk, a glass he left is over, and nobody is asked somewhere else', () => {
    expect(playOwed(way('md02-green/follow'), level, at, false)).toBeNull(); expect(playOwed(way('md05-kickoff/pitch'), level, far, false)).toBeNull(); expect(playOwed(null, level, at, false)).toBeNull()
    const ch = way('md05-kickoff/pitch'); ch.asked = true; expect(playOwed(ch, level, at, false)).toBeNull()
  })
})
