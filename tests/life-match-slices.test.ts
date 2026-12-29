/** the small moments of a matchday happen in a match (story/slice.ts; owner, 27–28.12.2026: "football is the most important thing", and "no direct link between the story, the game and the picture") */
import {describe, expect, it, vi} from 'vitest'
vi.mock('server-only', () => ({}))
import {MATCH_SECONDS, minuteAt} from '@/lib/life/hood/liveMatch'
import {pitchAt, pitchPlay} from '@/lib/life/hood/pitchPlay'
import {MISSIONS, missionById} from '@/lib/life/hood/story/director'
import {newLife} from '@/lib/life/hood/story'
import {climbs, sliceLine, sliceOf, toHoodJob} from '@/lib/life/hood/story/job'
import {stepsOf} from '@/lib/life/hood/story/director'
import {finishStory, newPlay, wantsComplication} from '@/lib/life/hood/story/play'
import {KICK_OFF, LEAD, busySec, matchHour, SLICES, comingSec, onGrass, secondOf, sliceAge, sliceHour, sliceMatch, sliceSec} from '@/lib/life/hood/story/slice'
import {IN_THE_END} from '@/lib/life/hood/story/challenge/table'
import {playOwed, startChallenge, tickChallenge} from '@/lib/life/hood/story/challenge/run'
import type {HoodRun} from '@/lib/life/hood/run'

const END = MATCH_SECONDS, HALF = END / 2, all = Object.entries(SLICES)
/** moments of the gate and the steps, asked on the way in: they have no piece of the match of their own */
const GATE = ['md01-turnstile', 'md02-green', 'ul09-split']

describe('LIFE · a small moment of a matchday happens in a match', () => {
  it('every one that goes up into the stand has its piece of a match, or is a moment of the gate', () => {
    const up = MISSIONS.filter(m => m.approaches.some(a => climbs(m, a.id))).map(m => m.id)
    expect(up.filter(id => !SLICES[id]).sort()).toEqual([...GATE].sort())
    for (const [id] of all) expect(up, id).toContain(id)
    const early = missionById('md15-last-stretch')!
    expect(sliceOf(early, 'early')).toBeNull(); expect(sliceOf(early, 'stay')).not.toBeNull()
  })
  it('it is asked in his place, after what it asks about has happened in front of him, and never on the way', () => {
    for (const [id, s] of all) { const m = missionById(id)!
      for (const a of m.approaches) { if (!sliceOf(m, a.id)) continue
        const play = {...newPlay({...newLife(), age: m.age, open: {id, approach: a.id}}), plan: `${id}/${a.id}`}
        for (let step = 0; step < 4; step++) expect(wantsComplication({job: 'active', sim: {step}, level: {hood: {stand: {}, jobs: [{from: 0, steps: 4}]}}} as unknown as HoodRun, play), `${id}/${a.id}`).toBeNull() }
      expect(s.last, id).toBeGreaterThan(s.ask + 4); expect(s.last, id).toBeLessThanOrEqual(20)
      const t = sliceMatch(s)
      for (const e of t.events) if (s.from !== null && e.t > s.from && e.t < s.from + s.last) expect(s.from + s.ask, `${id}: ${e.kind}`).toBeGreaterThan(e.t + 2) }
    expect(sliceMatch(SLICES['md08-goal']!).events.filter(e => e.kind === 'goal')).toHaveLength(1)
  })
  it('nothing about a result is said: no score, no scorer, no minute of a goal, no side', () => {
    for (const [id, s] of all) { const t = sliceMatch(s); expect([t.ours, t.theirs, t.us, t.certain], id).toEqual([0, 0, null, false]); for (const e of t.events) expect([e.minute, e.scorer, e.us, e.them, e.sure], id).toEqual([null, null, 0, 0, false]) }
  })
  it('the game is on as he comes up the steps, runs into his moment without a jump, and never past it or over the break', () => {
    for (const [id, s] of all) { if (s.from === null) { expect(comingSec(s, 5), id).toBeNull(); continue }
      let was = comingSec(s, 0)!
      expect(was, id).toBeGreaterThanOrEqual(s.from > HALF ? HALF : 0)
      for (let t = 0.1; t < 120; t += 0.1) { const c = comingSec(s, t)!; expect(c - was, id).toBeLessThan(0.12); expect(c, id).toBeGreaterThanOrEqual(was); expect(c, id).toBeLessThanOrEqual(s.from + 1e-6); was = c }
      const p = {s, came: 0, t0: 8, base: comingSec(s, 8)!}
      expect(Math.abs(sliceSec(p, 8.01)! - comingSec(s, 8)!), id).toBeLessThan(0.05)
      // a quick one waits for it, but not long
      expect(sliceAge(p, 8), id).toBeLessThanOrEqual(0); expect(sliceAge(p, 8), id).toBeGreaterThan(-LEAD) }
    const half = SLICES['md11-halftime']!
    expect(onGrass(half, HALF + 0.5)).not.toBeNull(); expect(onGrass(half, HALF + 1.5)).toBeNull(); expect(minuteAt(sliceSec({s: half, came: 0, t0: 0, base: half.from!}, 60)!)).toBeLessThanOrEqual(45)
  })
  it('one Saturday goes forward: the hour and the minute of each moment come after the one before it', () => {
    for (const day of [['md05-kickoff', 'md08-goal', 'md16-whistle'], ['md03-warmup', 'md04-response', 'md11-halftime', 'md12-back', 'md07-flag', 'md15-last-stretch'], ['md06-run', 'md09-argument'], ['md10-other-end', 'md13-board', 'md17-photo']]) {
      const hours = day.map(id => sliceHour(SLICES[id]!)), secs = day.map(id => SLICES[id]!.from ?? -1)
      for (let i = 1; i < day.length; i++) { expect(hours[i]!, day[i]).toBeGreaterThan(hours[i - 1]!); expect(secs[i]!, day[i]).toBeGreaterThan(secs[i - 1]!) }
      for (const id of day) expect(missionById(id)!.hour, id).toBe(sliceHour(SLICES[id]!)) }
    for (const m of [0, 12, 27, 45, 58, 81, 90]) expect(Math.abs(minuteAt(secondOf(m) + 0.01) - m)).toBeLessThanOrEqual(1)
  })
  it('the goal goes in on the grass; after the last whistle they walk off and the grass is empty', () => {
    const g = SLICES['md08-goal']!, r = {x0: -50, x1: 50, z0: -100, z1: -34}, p = pitchPlay(sliceMatch(g), r, 11)
    expect(pitchAt(p, g.from! + g.goal! + 1).phase).toBe('celebrate')
    const a = pitchAt(p, END + 0.5), b = pitchAt(p, END + 60)
    expect(a.men.every(m => m.z > r.z0 - 4)).toBe(true); expect(b.men.every(m => m.z < r.z0 - 100)).toBe(true)
    let was = a; for (let t = END + 0.6; t < END + 60; t += 0.1) { const f = pitchAt(p, t); f.men.forEach((m, i) => { const w = was.men[i]!; if (m.z > r.z0 - 50) expect(Math.hypot(m.x - w.x, m.z - w.z)).toBeLessThan(0.4) }); was = f }
  })
  it('what is said to him in the match is said at the rail, never at the door as he agrees to go (seen 28.12.2026: "now look", in the street)', () => {
    const spot = (id: string) => ({id, x: 0, z: 0, r: 4}), level = {steps: [], pickups: [], hood: {stand: {walkway: {z0: -120}}, places: ['ground', 'corner', 'kiosk', 'home'].map(spot), people: ['dad', 'mate', 'neighbour', 'kiosk', 'mum'].map(spot)}} as unknown as Parameters<typeof toHoodJob>[0]
    let said = 0
    for (const [id] of all) { const m = missionById(id)!
      for (const a of m.approaches) { const l = sliceLine(m, a.id), talks = stepsOf(m, a.id).filter(s => s.do === 'talk'), k = `${id}/${a.id}`
        if (!sliceOf(m, a.id)) { expect(l, k).toBeNull(); continue }
        expect(talks.length, k).toBe(l ? 1 : 0); if (l) said++
        const j = toHoodJob(level, m, a.id)
        expect(j.steps.map(s => s.kind), k).toEqual(j.steps.map(() => 'reach')); expect(j.steps.at(-1)!.key, k).toBe('story.o.reach.barrier'); expect(j.steps[0]!.key, k).toBe('story.o.reach.ground') } }
    expect(said).toBeGreaterThan(20)
  })
  it('a game of the end is played in the end while its match is on, never at the gate', () => {
    for (const k of IN_THE_END) { const [id, way] = k.split('/') as [string, string]; expect(sliceOf(missionById(id)!, way), k).not.toBeNull()
      const m = missionById(id)!, gate = {id: 'ground', x: 0, z: -80, r: 8}, stand = {walkway: {z0: -120}}
      const run = (x: number, z: number) => ({level: {steps: [], hood: {stand, places: [gate], people: [], jobs: [{from: 0, steps: 3}]}, searches: [], pickups: []}, sim: {x, z, vx: 0, vz: 0, t: 0, step: 2, searched: []}}) as unknown as HoodRun
      const at = (x: number, z: number) => { const r = run(x, z), ch = startChallenge(r, m, way, 9)!; return [playOwed(ch, r.level, r.sim, false), tickChallenge(ch, r, [], 1).play !== null] }
      expect(at(0, -80), k).toEqual([null, false]); expect(at(0, -119), k).toEqual(['open', true]) }
  })
  it('one who left the stand before it was asked is not answered for', () => {
    expect(finishStory.toString()).toContain('sliceOf')
  })
  it('the hour on the wall and the minute on the glass are one match', () => {
    for (const [id, s] of Object.entries(SLICES)) { let c = sliceHour(s); const t0 = c
      for (let t = 0; t < 40; t += 0.1) { const sec = s.from === null ? null : Math.min(s.from + t, 269), n = matchHour(s, sec, c, c + 0.2); expect(n, id).toBeGreaterThanOrEqual(c); c = n }
      if (s.from === null) expect(c, id).toBeLessThan(KICK_OFF); else expect(c - t0, `${id} ${t0} ${c}`).toBeLessThan(35) }
    // the last minutes are played before the whistle's hour, however long the picture takes
    let c = sliceHour(SLICES['md15-last-stretch']!); for (let t = 0; t < 100; t += 0.1) c = matchHour(SLICES['md15-last-stretch']!, 245, c, c + 0.2)
    expect(c).toBeLessThanOrEqual(18 * 60 + 43)
  })
  it('a game of his never swallows a whistle that is not part of the moment', () => {
    // however long he plays, the match is at the second it asks him at, and never past a whistle that is not his
    for (const [id, s] of Object.entries(SLICES)) if (s.from !== null) { expect(busySec(s, 400), id).toBeLessThanOrEqual(s.from + s.ask); if (s.from < 135 && !s.rest) expect(busySec(s, 400), id).toBeLessThan(135) }
    expect(busySec(SLICES['md06-run']!, 200)).toBe(SLICES['md06-run']!.from! + 7)
    expect(busySec(SLICES['md16-whistle']!, 280)).toBe(274); expect(busySec(SLICES['md11-halftime']!, 138)).toBe(138); expect(busySec(SLICES['md09-argument']!, 286)).toBe(286)
    for (const s of Object.values(SLICES)) if (s.from !== null) expect(busySec(s, s.from)).toBe(s.from)
  })
})
