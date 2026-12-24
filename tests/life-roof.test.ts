/** LIFE · the night on the roof (the approved script, chapter 5): the ladder, two jumps by lightning, the big one, the line he holds. */
import {describe, expect, it} from 'vitest'
import {ROOF, ROOF_DEF, ROOF_RUN, atToll, canLeave, canSwap, edgeAhead, giveIt, goPast, gustAt, jumpNow, leap, leaveIt, reachUp, roofAt, roofInput, roofStep, roofTap, settle, type Deal, type RoofS} from '@/lib/life/hood/acts3d/roof'
import {actControl, controlsNow} from '@/lib/life/hood/acts/controls'
import {ACTS3D_WORDS} from '@/lib/life/hood/acts3d/words'
import {missionById, newLife, nextMissions, resolve} from '@/lib/life/hood/story/director'
import {newPlay, owesTurn, wantsComplication} from '@/lib/life/hood/story/play'
import {afterLines} from '@/lib/life/hood/story/remember'
import {withTrack} from '@/lib/life/hood/story/tracks'
import type {StoryState} from '@/lib/life/hood/story/types'
import type {HoodRun} from '@/lib/life/hood/run'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'

const DT = 1 / 30
const start = (seed = 7, level = 0) => ROOF_DEF.start({act: ROOF_RUN, seed, level})
type Way = {deal?: Deal; swap?: boolean; leave?: boolean; late?: boolean; line?: boolean}
/** a boy who does what the glass tells him */
const boy = (w: Way) => { let n = 0; return (s: RoofS) => { n++
  if (s.phase === 'climb') { if (n % 7 === 0 && gustAt(s) === 0) reachUp(s, s.hand || 1) }
  else if (s.phase === 'run') {
    if (atToll(s) && w.deal !== 'past') { if (s.big.v - s.v < 2) settle(s, w.deal ?? 'owe'); s.held = s.big.v - s.v > 2; return }
    const o = s.things.find(x => x.v > s.v - 0.4 && x.v - s.v < 4); s.want = o ? (o.u > 0 ? -1.2 : 1.2) : s.big.at === 'aside' ? -Math.sign(s.big.u) * 0.7 : 0; s.held = true
    if (atToll(s) && s.big.v - s.v < 2.2) goPast(s)
    const e = edgeAhead(s); if (!w.late && e !== null && e < 0.8 && s.speed > 4) leap(s)
  } else if (s.phase === 'line') { s.thumb = w.line === false ? null : {...s.spot}; if (w.swap) giveIt(s); if (w.leave) leaveIt(s) }
} }
const play = (s: RoofS, w: Way = {}): RoofS => { const b = boy(w); while (!s.done && s.t < 160) { b(s); roofStep(s, DT) } return s }

describe('the night on the roof', () => {
  it.each([1, 7, 31, 90, 404])('one who waits for the wind and the light brings the voice back (seed %i)', seed => { const s = play(start(seed)); expect(s.done).toBe(true); expect(s.hung).toBe(0); expect(s.slips).toBe(0); expect(s.out).toBe('held'); expect(ROOF_DEF.stars(s)).toBe(3) })
  it('it is a game of about a minute and a half, never a wait', () => { const s = play(start()); expect(s.t).toBeGreaterThan(40); expect(s.t).toBeLessThan(100) })
  it.each(['owe', 'word', 'past'] as const)('all three ways round the big one go on, and are remembered (%s)', deal => { const s = play(start(3), {deal}); expect(s.done).toBe(true); expect(s.deal).toBe(deal); expect(ROOF_DEF.result(s).flags['roof:deal']).toBe(deal) })
  it('nobody falls: a jump that never came ends on the pipe, and the one who pulls him up writes it down', () => { const s = play(start(), {late: true}); expect(s.hung).toBeGreaterThan(0); expect(s.done).toBe(true); expect(s.deal).toBe('owe'); expect(ROOF_DEF.result(s).flags['roof:hung']).toBe(true); expect(ROOF_DEF.stars(s)).toBeLessThan(3) })
  it('a hand moved in a gust costs him two rungs', () => { const s = start(); while (gustAt(s) < 1) { roofStep(s, DT) } s.y = s.toY = -2; reachUp(s, 1); expect(s.slips).toBe(1); expect(s.toY).toBeCloseTo(-2 - ROOF.slip) })
  it('one hand after the other: the same hand twice is nothing', () => { const s = start(); reachUp(s, 1); const y = s.toY; reachUp(s, 1); expect(s.toY).toBe(y); reachUp(s, -1); expect(s.toY).toBeCloseTo(y + ROOF.rung) })
  it('a full run clears both gaps from the last stretch, a walk does not', () => { const s = start(); s.v = ROOF.roofs[0].v1 - 0.4; s.speed = ROOF.max; expect(jumpNow(s)).toBe(true); s.speed = 2; expect(jumpNow(s)).toBe(false); for (const v of [5, 20, 40]) expect(roofAt(v)).not.toBeNull(); expect(roofAt(14)).toBeNull() })
  it('he stops at the edge when he lets himself stop', () => { const s = start(); s.phase = 'run'; s.y = 0; s.v = 12.2; s.speed = 1.8; s.held = false; for (let i = 0; i < 60; i++) roofStep(s, DT); expect(s.v).toBeLessThanOrEqual(ROOF.roofs[0].v1); expect(s.phase).toBe('run') })
  it('his arm does not last: the big one takes it for a minute, once', () => { const s = play(start(5), {swap: true}); expect(s.swapped).toBe(true); expect(s.out).toBe('shared'); expect(canSwap(s)).toBe(false) })
  it('he may let go and run down to hear it, only once there is something to hear', () => { const s = play(start(5), {leave: true}); expect(s.out).toBe('left'); expect(ROOF_DEF.stars(s)).toBeGreaterThan(0); expect(canLeave({phase: 'line', pt: 3})).toBe(false) })
  it('nobody on the line: the building hears a hiss, and the night ends all the same', () => { const s = play(start(), {line: false}); expect(s.out).toBe('lost'); expect(s.done).toBe(true); expect(ROOF_DEF.stars(s)).toBe(0); expect(ROOF_DEF.result(s).flags['roof:line']).toBe('lost') })
  it('one key is enough, and never three stars', () => { const s = start(); let n = 0; while (!s.done && s.t < 200) { if (++n % 14 === 0) roofTap(s); roofStep(s, DT) } expect(s.done).toBe(true); expect(['held', 'shared']).toContain(s.out); expect(ROOF_DEF.stars(s)).toBeLessThan(3) })
  const atBig = () => { const s = start(); s.phase = 'run'; s.y = 0; s.v = ROOF.bigV - 3.4; return s }
  it('the helping button brings him to the big one and waits: every answer is still his', () => {
    for (const id of ['owe', 'word', 'past']) { const s = atBig(); roofTap(s); for (let i = 0; i < 300; i++) roofStep(s, DT); expect(s.deal).toBeNull(); expect(controlsNow(s as never).map(c => c.id)).toContain(id); actControl(s as never, id, true); expect(s.deal).toBe(id); for (let i = 0; i < 400 && s.phase === 'run'; i++) roofStep(s, DT); expect(s.phase, id).toBe('line') }
  })
  it('stopped before him, he can still jump past; lifting the thumb there says nothing', () => {
    const s = atBig(); roofInput(s, {k: 'down', p: {x: 0.5, y: 0.6}}); for (let i = 0; i < 6; i++) roofStep(s, DT); roofInput(s, {k: 'up', p: {x: 0.5, y: 0.6}}); for (let i = 0; i < 60; i++) roofStep(s, DT); expect(s.deal).toBeNull(); expect(s.air).toBe(0)
    s.held = true; for (let i = 0; i < 60; i++) roofStep(s, DT); expect(s.speed).toBe(0); goPast(s); expect(s.deal).toBe('past'); for (let i = 0; i < 30; i++) roofStep(s, DT); expect(s.v).toBeGreaterThan(s.big.v)
  })
  it('the storm never beats faster than three times in a second (WCAG 2.3.1), and every run still sees the hole in the fence', () => {
    let seen = 0; for (let seed = 1; seed <= 120; seed++) { const s = play(start(seed)), peaks = s.strikes.filter(x => x < s.t).flatMap(x => [x, x + 0.16]).sort((a, b) => a - b); for (const p of peaks) expect(peaks.filter(x => x >= p && x < p + 1).length, `${seed}`).toBeLessThanOrEqual(3); if (s.hole) seen++ }
    expect(seen).toBeGreaterThan(110)
  })
  it('the tank is really in the way, for a run that never steers and for a jump; ten rungs are ten hands', () => {
    const tank = start().things.find(o => o.k === 'tank')!
    for (const jump of [false, true]) { const s = start(); s.phase = 'run'; s.y = 0; s.held = true; let hit = false; for (let i = 0; i < 90; i++) { if (jump && s.v > 4.6 && s.v < 5 && s.air <= 0) leap(s); roofStep(s, DT); hit ||= s.stumble > 0 } expect(hit, `${jump}`).toBe(true); expect(s.v).toBeLessThan(tank.v) }
    const s = start(); s.gusts = []; let n = 0; while (s.phase === 'climb' && n < 30) { reachUp(s, s.hand || 1); n++; for (let i = 0; i < 20; i++) roofStep(s, DT) } expect(n).toBe(10)
  })
  it('a run held by the button is let go when the answer is given', () => { const s = atBig(); actControl(s as never, 'run', true); for (let i = 0; i < 30; i++) roofStep(s, DT); actControl(s as never, 'word', true); for (let i = 0; i < 60; i++) roofStep(s, DT); expect(s.held).toBe(false); expect(s.phase).toBe('run'); expect(s.speed).toBe(0) })
  it('the turn that asks if he heard it waits for the roof, and the roof is only ever offered to a child', () => {
    for (const [id, club] of [['hta-the-roof', 'hapoel-tel-aviv'], ['pao-the-roof', 'panathinaikos']] as const) {
      const m = missionById(id)!, run = {job: 'active', sim: {step: 1}, level: {hood: {jobs: [{from: 0, steps: 2}]}}} as unknown as HoodRun
      const play = (flags: StoryState['flags']) => ({...newPlay(withTrack(newLife(), club)), plan: `${id}/ladder`, state: {...withTrack(newLife(), club), flags: {[`track:${club}`]: true, ...flags}}})
      expect(m.turnAfterGame).toBe(true); expect(wantsComplication(run, play({}))).toBeNull(); expect(wantsComplication(run, play({[`act:${id}`]: 'clean'}))?.id).toBe(id)
      const life = withTrack(newLife(), club), at = (age: number) => nextMissions({...life, age, flags: {...life.flags, 'story:done:pao-circle': true}}).some(o => o.mission.id === id); expect(at(7)).toBe(true); for (const age of [12, 18, 45]) expect(at(age), `${age}`).toBe(false)
    }
  })
  it('nobody says he was the aerial for him: a roof he never climbed, or refused, leaves the turn unsaid; one he did climb is asked before the end', () => {
    for (const [id, club] of [['hta-the-roof', 'hapoel-tel-aviv'], ['pao-the-roof', 'panathinaikos']] as const) {
      const life = withTrack({...newLife(), age: 7, open: {id, approach: 'ladder'}} as StoryState, club), at = (flags: StoryState['flags']) => ({...newPlay({...life, flags: {...life.flags, ...flags}}), plan: `${id}/ladder`})
      expect(resolve(life).state.flags[`story:met:${id}`]).toBeUndefined(); expect(resolve(life, 'tell').state.flags[`story:met:${id}`]).toBe('tell')
      expect(owesTurn(at({}))).toBeNull(); expect(owesTurn(at({[`act:${id}`]: 'left'}))).toBeNull(); expect(owesTurn(at({[`act:${id}`]: 'clean'}))?.id).toBe(id); expect(owesTurn({...at({[`act:${id}`]: 'clean'}), choice: 'tell'})).toBeNull()
    }
  })
  it('the big one remembers how he was passed, at the next big night', () => { for (const mission of ['hta-how-many', 'pao-first-to-see']) for (const v of ['owe', 'word', 'past']) expect(afterLines({...newLife(), flags: {'roof:deal': v}}, mission, 9)).toContain(`story.mem.roof.${v}`) })
  it('a thumb runs him and lifting it is the jump', () => { const s = start(); s.phase = 'run'; s.y = 0; roofInput(s, {k: 'down', p: {x: 0.5, y: 0.6}, aim: null, t: 0} as never); for (let i = 0; i < 25; i++) roofStep(s, DT); expect(s.speed).toBeGreaterThan(3); roofInput(s, {k: 'move', p: {x: 0.6, y: 0.6}, aim: null, t: 0} as never); expect(s.want).toBeGreaterThan(0.4); roofInput(s, {k: 'up', p: {x: 0.6, y: 0.6}, aim: null, t: 0} as never); expect(s.air).toBeGreaterThan(0) })
  it('the answers are on the glass only while he is in the way', () => { const s = start(), ids = () => controlsNow(s as never).map(c => c.id); expect(ids()).toEqual([]); s.phase = 'run'; expect(ids()).toEqual(['run']); s.v = ROOF.bigV - 2; expect(ids()).toEqual(['owe', 'word', 'past']); settle(s, 'word'); expect(ids()).toEqual(['run']) })
  it('he sees the hole in the fence from the last roof, by lightning', () => { expect(ROOF_DEF.result(play(start(2))).flags['roof:saw-hole']).toBe(true) })
  it('what is said over a game fits a bubble: eight words and 46 characters, in three languages (rule life-speech)', () => {
    for (const t of [ACTS3D_WORDS, he, el] as Record<string, string>[]) for (const [k, v] of Object.entries(t)) if (/^story\.act3d\.[^.]+\.say\./.test(k)) { expect(v.length, k).toBeLessThanOrEqual(46); expect(v.split(/\s+/).filter(x => /[\p{L}\p{N}]/u.test(x)).length, k).toBeLessThanOrEqual(8) }
  })
})
