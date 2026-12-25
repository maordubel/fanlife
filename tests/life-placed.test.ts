/**
 * The six games that were built and stood in no one's life (24.12.2026): each has a place now, on the line of somebody who
 * says what the game does. Held here: every one of them is reached, in both pilot clubs, in a version it has; and no game
 * of the six comes back within three chapters of itself.
 */
import {describe, expect, it} from 'vitest'
import '@/lib/life/hood/acts/acts'
import {def3d, goesUnknown, newAct3d} from '@/lib/life/hood/acts3d'
import type {FlightS} from '@/lib/life/hood/acts3d/flight'
import type {HoodRun} from '@/lib/life/hood/run'
import {seaClose} from '@/lib/life/hood/city'
import {MISSIONS, missionById, newLife, stepsOf} from '@/lib/life/hood/story/director'
import {dueNow, missionWaits, newPlay, wantsComplication} from '@/lib/life/hood/story/play'
import {actAfterSay} from '@/lib/life/hood/story/script'
import {missionClub, storyOrder} from '@/lib/life/hood/story/story-order'
import {IN_FULL, IN_FULL_AT, TURN_ON_THE_WAY, wayAct, wayActVariant} from '@/lib/life/hood/story/way-acts'
import {STORY_WORDS} from '@/lib/life/hood/story/words'

const SIX = ['hold-tongue', 'turn-and-take', 'three-windows', 'straight-face', 'run-for-it', 'through-crowd']
const PLACED = [...Object.entries(IN_FULL_AT).map(([k, o]) => [k, o.act as string, o.v] as const), ...Object.entries(IN_FULL).map(([k, a]) => [k, a as string, undefined] as const)].filter(([, a]) => SIX.includes(a))

describe('the six have a place in the story', () => {
  it('every one of them, and nobody is left out', () => { expect([...new Set(PLACED.map(p => p[1]))].sort()).toEqual([...SIX].sort()) })
  it.each(PLACED.map(p => [...p]))('%s plays %s', (key, act, v) => {
    const [m, way] = key!.split('/') as [string, string], mission = missionById(m)!, a = wayAct(mission, way)
    expect(a?.act).toBe(act); expect(wayActVariant(mission, way, act as never)).toBe(v)
    // the word that opens it is a line of that way, and it has words; or he has got to the place it happens in
    const o = IN_FULL_AT[key!], st = mission.approaches.find(x => x.id === way)!.steps[a!.at]!
    if (o?.say) { expect(st.do === 'talk' && st.say).toBe(o.say); expect(STORY_WORDS[o.say as never]).toBeTruthy() }
    if (o?.go) expect(st).toMatchObject({do: 'reach', at: o.go})
  })
  /**
   * A mission asks one question of its own (its turn), and a game may not answer it first. Each of these was read against
   * its mission's turn; a turn that changes brings the game back to be read again.
   */
  it('a game does not answer the question its mission still has to ask', () => {
    const turns = Object.fromEntries(PLACED.map(([key]) => [key, missionById(key!.split('/')[0]!)!.complication?.choices.map(c => c.id).join(' ') ?? '']))
    expect(turns).toEqual({
      // under the stand he is seen or he is not; whether Dad is told comes after
      'no-ticket/fence': 'truth cover',
      // he rode it: what he says about it at work is the turn
      'the-only-bus/board': 'truth excuse silence',
      // through the crowd to the bay; which bus he takes there is the turn
      'm10-rival-bus/crowd': 'board refuse fare',
      'the-new-gate/a-piece-of-the-old': 'a-new-step where-dad-stands',
      // led away from the storeroom; the steward with the torch is the turn
      'their-banner/the-decoy': 'run leave-it',
      // one more evening of three chairs; what he does about the three he missed is the turn
      'life-three-chairs/the-chairs': 'company acknowledge continue',
      // his face held on their bus; what he says to the old man who asks about the coat is the turn
      'pao-other-side/with-him': 'fever one-button',
    })
  })
  it('he is through the gap before he is under the stand, and the usher lets him pass without a ticket in his hand', () => {
    const m = missionById('no-ticket')!, at = wayAct(m, 'fence')!.at, steps = m.approaches.find(x => x.id === 'fence')!.steps
    expect(steps.slice(0, at + 1).some(s => s.do === 'talk' && s.say === 'story.s.no-ticket.crew')).toBe(true); expect(steps[at]).toMatchObject({do: 'reach', at: 'pitch'})
    expect(STORY_WORDS['story.act.hold-tongue.story.board-seen' as never] as string).not.toMatch(/ticket/)
  })
  it('the evening in three rooms has his father’s table in it, and no child nobody asked him about', () => {
    const s = newAct3d('three-windows' as never, {seed: 1}); expect(def3d(s.act).cast(s).map(c => c.who)).toEqual(expect.arrayContaining(['dad', 'mate'])); expect(def3d(s.act).cast(s).some(c => c.who === 'kid')).toBe(false)
  })
  it('the last bus is theirs, and whether he boards it is still to be asked: no game puts him on one first', () => {
    expect(['bus-fare', 'four-journeys', 'last-bus', 'platform-run', 'straight-face']).not.toContain(wayAct(missionById('m10-rival-bus')!, 'rival')?.act)
  })
  it('first what he does, then what he is asked about it: nothing of the mission moves on while a game is called, played or its turn is due', () => {
    const at = (plan: string) => ({...newPlay({...newLife(), age: 18, open: {id: plan.split('/')[0]!, approach: plan.split('/')[1]!}}), plan}), run = (step: number, steps: number) => ({job: 'active', sim: {step}, level: {hood: {jobs: [{from: 0, steps}]}}}) as unknown as HoodRun
    // on their bus: due as soon as he has got on, so it is held while the ride is called or played, and then asked
    const bus = at('the-only-bus/board')
    expect(wantsComplication(run(1, 2), bus)?.id).toBe('the-only-bus'); expect(missionWaits(run(1, 2), bus, true)).toBe(true); expect(missionWaits(run(1, 2), bus, false)).toBe(true); expect(missionWaits(run(1, 2), {...bus, choice: 'truth'}, false)).toBe(false)
    // the gap in the fence: his friend's word is not yet the night under the stand, and he saw you comes after it
    const fence = at('no-ticket/fence')
    expect(wantsComplication(run(1, 3), fence)).toBeNull(); expect(missionWaits(run(1, 3), fence, false)).toBe(false); expect(wantsComplication(run(2, 3), fence)?.id).toBe('no-ticket')
    expect(wantsComplication(run(1, 2), at('no-ticket/ask-dad'))?.id).toBe('no-ticket')
    // he would not get on, and walks to the next one: he has not arrived anywhere yet, so nobody asks why he looks like that
    expect(wantsComplication(run(1, 3), at('the-only-bus/refuse'))).toBeNull(); expect(wantsComplication(run(2, 3), at('the-only-bus/refuse'))?.id).toBe('the-only-bus')
    // the police line is on the road, before the wrong gate (and inside the ground there is one step more, the rail: the same moment)
    expect(wantsComplication(run(2, 6), at('the-promise/the-final'))).toBeNull(); expect(wantsComplication(run(3, 6), at('the-promise/the-final'))?.id).toBe('the-promise')
    expect(wantsComplication(run(3, 5), at('the-promise/the-final'))?.id).toBe('the-promise')
  })
  it('a turn written for the road is a real way of a real mission', () => {
    for (const k of TURN_ON_THE_WAY) { const [id, way] = k.split('/'), m = missionById(id!); expect(m?.complication && (!way || m.approaches.some(a => a.id === way)), k).toBeTruthy() }
  })
  it('in every way of the life his game comes before the question about it, the question at the end of his way, and the last word after both', () => {
    const early: string[] = [], lost: string[] = []; let ways = 0
    for (const m of MISSIONS) for (const a of m.approaches) {
      const w = wayAct(m, a.id), steps = stepsOf(m, a.id).length, said = a.steps.findIndex(s => s.do === 'talk' && actAfterSay(s.say) !== null), game = w?.at ?? said
      if (!m.complication) continue
      ways++
      const id = `${m.id}/${a.id}`, play = {...newPlay({...newLife(), age: m.age, open: {id: m.id, approach: a.id}, flags: {[`act:${m.id}`]: 'clean'}}), plan: id}, run = (step: number) => ({job: 'active', sim: {step}, level: {hood: {jobs: [{from: 0, steps}]}}}) as unknown as HoodRun
      // the steps after which the question is due: never one before the game's own, and always at least one (a turn about the game waits for the game itself)
      const due = Array.from({length: steps}, (_, s) => s).filter(s => wantsComplication(run(s), play))
      if (!due.length) lost.push(id); else if (!m.turnAfterGame && ((due[0]! <= game && game + 1 < steps) || due[0]! < steps - (TURN_ON_THE_WAY.has(m.id) || TURN_ON_THE_WAY.has(id) ? 2 : 1))) early.push(id)
      // the last word waits for the answer
      if (m.close && dueNow(run(steps - 1), {...play, choice: m.complication.choices[0]!.id}) !== m) lost.push(`${id} (close)`)
    }
    expect(ways).toBeGreaterThan(500); expect(early).toEqual([]); expect(lost).toEqual([])
  })
  it('among the other side he is in nobody’s shirt, and in his own everywhere else', () => {
    const open = (id: string, v?: string) => goesUnknown(newAct3d(id as never, {seed: 1, v}))
    expect(open('straight-face', 'bus')).toBe(true); expect(open('straight-face')).toBe(true); expect(open('through-crowd', 'against')).toBe(true)
    expect(open('straight-face', 'awake')).toBe(false); expect(open('through-crowd', 'rows')).toBe(false); expect(open('run-for-it', 'bait')).toBe(false)
  })
  it('the sea is offered only where it is a run away', () => {
    expect(seaClose('hapoel-tel-aviv')).toBe(true); expect(seaClose('panathinaikos')).toBe(false); expect(seaClose('aek-athens')).toBe(false); expect(seaClose(null)).toBe(false)
    const last = (coast: boolean) => { const s = newAct3d('run-for-it' as never, {seed: 3, v: 'bait', coast}) as FlightS; s.phase = 'last'; s.pt = 1; return s }
    const swipe = (s: FlightS) => { const d = def3d('run-for-it'); d.input(s, {k: 'down', p: {x: 0.7, y: 0.5}, t: 0, aim: null}); d.input(s, {k: 'move', p: {x: 0.3, y: 0.5}, t: 0.1, aim: null}); d.input(s, {k: 'up', p: {x: 0.3, y: 0.5}, t: 0.12, aim: null}); return s.out }
    expect(swipe(last(true))).toBe('sea'); expect(swipe(last(false))).toBe('home')
  })
  it.each(['hapoel-tel-aviv', 'panathinaikos'])('%s meets all six, and none twice within three chapters', club => {
    const order = storyOrder(club), at = PLACED.filter(([key]) => [null, club].includes(missionClub(missionById(key!.split('/')[0]!)!))).map(([key, act]) => ({act, i: order.findIndex(m => m.id === key!.split('/')[0])}))
    expect(new Set(at.map(p => p.act)).size).toBe(SIX.length)
    for (const p of at) expect(p.i, p.act).toBeGreaterThanOrEqual(0)
    for (const a of at) for (const b of at) if (a !== b && a.act === b.act && a.i !== b.i) expect(Math.abs(a.i - b.i), a.act).toBeGreaterThan(3)
  })
})
