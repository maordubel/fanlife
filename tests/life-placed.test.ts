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
import {MISSIONS, missionById, newLife, resolve, stepsOf} from '@/lib/life/hood/story/director'
import {FLARE_OUT} from '@/lib/life/hood/story/flare'
import {dueNow, missionWaits, newPlay, owesTurn, turnNow, wantsComplication} from '@/lib/life/hood/story/play'
import {actAfterSay} from '@/lib/life/hood/story/script'
import {missionClub, storyOrder} from '@/lib/life/hood/story/story-order'
import {ULTRAS} from '@/lib/life/hood/story/ultras'
import {actVariant} from '@/lib/life/hood/story/script'
import {TURN_ACTS, turnAct} from '@/lib/life/hood/story/call'
import {CHALLENGES} from '@/lib/life/hood/story/challenge/table'
import {turnInMatch} from '@/lib/life/hood/story/lived'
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
    if (o?.get) expect(st).toMatchObject({do: 'collect', at: o.get})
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
      // under the coats in the wave of the goal; whether he tells it is the turn
      'md08-goal/crowd': 'did-you quiet',
      // back to his step after the break; what he says about being late is the turn
      'md12-back/wait': 'kept-it no-matter',
      // through the crowd to the bay; which bus he takes there is the turn
      'm10-rival-bus/crowd': 'board refuse fare',
      'the-new-gate/a-piece-of-the-old': 'a-new-step where-dad-stands',
      // led away from the storeroom; the steward with the torch is the turn
      'their-banner/the-decoy': 'run leave-it',
      // one more evening of three chairs; what he does about the three he missed is the turn
      'life-three-chairs/the-chairs': 'company acknowledge continue',
      // his face held on their bus; what he says to the old man who asks about the coat is the turn
      'pao-other-side/with-him': 'fever one-button',
      // out of the yards with a torn knee; whether he says so at home is the turn, and it is asked after
      'half-a-loaf/the-yards': 'not-yet all-of-it',
      // out of their street; the turn is where he was running to, when training is over
      'wrong-shirt/as-it-is': 'beside-him run-ahead',
      // the same street with the seams out, against their own people coming home singing: the turn is the same
      'wrong-shirt/inside-out': 'beside-him run-ahead',
      // he told it as big as he liked; the turn is a game in the yard
      'f05-after/bigger': 'win outside judge',
      // one question in each, and it is the game's
      'other-half/sit-down': '', 'the-photo/after-it': '', 'rubber-band/sit': '', 'good-tickets/after-him': '',
      // everything is ready the night before; the one with no ticket stands at the gate on the day
      'forty-people/all-of-it': 'yours all-wait',
      // the bank, the team and the press have had their week; what the money of the first Monday is for is the turn
      'r-owner-s3/the-shutter': 'service reserve delegate',
      'happy-city/the-walk': '', 'lent-drum/by-ear': '', 'our-own-wall/hang-it': '', 'wet-socks/by-hand': '', 'until-morning/all-three': '', 'the-small-lamp/beside-the-bed': '', 'one-more-seat/all-of-them': '', 'the-shutters/the-third-buyer': '',
    })
  })
  /** the six and the two minutes, version by version: every one is opened by a way, an answer or a big night */
  it('every version that is drawn has its chapter', () => {
    const ALL: Record<string, readonly string[]> = {'eye-level': ['father', 'third', 'late'], 'hold-tongue': ['kitchen', 'board', 'dad', 'ofir', 'scarf'], 'straight-face': ['bus', 'awake', 'bluff'], 'three-windows': ['three', 'four', 'night', 'week', 'row'], 'turn-and-take': ['down', 'up', 'leak'], 'run-for-it': ['yards', 'their-street', 'catch', 'market', 'bait', 'crowd', 'sound', 'retell'], 'through-crowd': ['legs', 'rows', 'against'], 'two-minutes': ['quiet', 'line']}
    const open = new Set<string>(), add = (act: string, v?: string) => { if (ALL[act]) open.add(`${act}/${v ?? ALL[act]![0]}`) }
    for (const m of MISSIONS) for (const a of m.approaches) { const w = wayAct(m, a.id); if (w) add(w.act, actVariant(m.id, w.act) ?? wayActVariant(m, a.id, w.act)) }
    for (const [k, a] of Object.entries(TURN_ACTS)) { const [m, c] = k.split('/') as [string, string]; add(a, wayActVariant(missionById(m)!, c, a)) } for (const u of Object.values(ULTRAS)) add(u.act, u.v)
    const waits = Object.entries(ALL).flatMap(([a, vs]) => vs.map(v => `${a}/${v}`)).filter(k => !open.has(k))
    // (twelve waited until the grown nights, grown-nights.ts: a new version is placed in the change that draws it)
    expect(waits).toEqual([]); expect(open.size).toBeGreaterThanOrEqual(Object.values(ALL).flat().length)
  })
  it('an answer that is itself the going opens its own game, in its own version: the little one, the kitchen, Dad’s hand, the rubber band', () => {
    const OPENS = {'nobody-went-home/lift-them': 'eye-level/late', 'nobody-went-home/the-old-crew': 'eye-level/late', 'half-a-loaf/not-yet': 'hold-tongue/kitchen', 'wrong-shirt/beside-him': 'hold-tongue/dad'}
    expect(Object.keys(TURN_ACTS).sort()).toEqual(Object.keys(OPENS).sort())
    for (const [k, v] of Object.entries(OPENS)) { const [m, c] = k.split('/') as [string, string], act = turnAct(m, `story:answer:${c}`)!; expect(missionById(m)!.complication!.choices.some(x => x.id === c), k).toBe(true); for (const a of missionById(m)!.approaches) expect(`${act}/${wayActVariant(missionById(m)!, a.id, act)}`, k).toBe(v) }
    // … and it is asked where he ends, not beside the friend he ran with
    for (const id of ['half-a-loaf', 'wrong-shirt']) { const m = missionById(id)!; expect([m.turnAfterGame, m.turnAtEnd, m.converge.do], id).toEqual([true, true, 'reach']); expect(m.hour, id).toBeGreaterThan(16 * 60) }
    // the other answer goes home with no second game
    for (const k of ['half-a-loaf/all-of-it', 'wrong-shirt/run-ahead']) { const [m, c] = k.split('/') as [string, string]; expect(turnAct(m, `story:answer:${c}`)).toBeNull() }
    expect(turnAct('the-steps', 'story:answer:lift-them')).toBeNull(); expect(STORY_WORDS['story.m.nobody-went-home.c' as never] as string).toMatch(/the little one isn’t there/)
  })
  it('it is asked after the last whistle, never on the road there, and never of one who was taken out', () => {
    const id = 'nobody-went-home', m = missionById(id)!, st = {...newLife(), age: m.age, open: {id, approach: 'the-fence'}}, play = (flags: Record<string, string> = {}) => ({...newPlay({...st, flags}), plan: `${id}/the-fence`}), run = (step: number) => ({job: 'active', sim: {step}, level: {hood: {jobs: [{from: 0, steps: 2}]}}}) as unknown as HoodRun
    expect(m.turnAtWhistle).toBe(true); for (const step of [0, 1, 2]) expect(wantsComplication(run(step), play())).toBeNull()
    expect(owesTurn(play())?.id).toBe(id); expect(owesTurn({...play(), choice: 'lift-them'})).toBeNull(); expect(owesTurn({...play(), asked: true})).toBeNull(); expect(owesTurn(play({[FLARE_OUT]: id}))).toBeNull()
    // a night the archive has no row for has its whistle too; away from the stand, or gone before the end, there is nobody to lose there
    const owed = owesTurn(play()), at = (place: 'barrier' | 'radio' | null, end: 'full-time' | 'left' | null) => turnNow(owed, {place, end})
    expect(at('barrier', 'full-time')).toBe('ask'); expect(at('barrier', null)).toBe('match'); expect(at('barrier', 'left')).toBeNull()
    for (const end of ['full-time', null] as const) { expect(at('radio', end)).toBeNull(); expect(at(null, end)).toBeNull() }
    expect(turnNow(null, {place: 'barrier', end: null})).toBeNull(); expect(turnNow(missionById('hta-the-roof')!, {place: null, end: 'left'})).toBe('ask')
    // nobody asked him: nobody answers for him
    expect(resolve(st).state.flags[`story:met:${id}`]).toBeUndefined(); expect(resolve(st, 'lift-them').state.flags[`story:met:${id}`]).toBe('lift-them')
    expect(wayActVariant(m, 'the-fence', 'eye-level' as never)).toBe('late'); expect(wayActVariant(m, 'the-fence', wayAct(m, 'the-fence')!.act)).not.toBe('late')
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
      if (!due.length) { if (turnInMatch(m) !== null) continue /* a moment of the match asks it, in the stand (story/lived.ts) */
        if (!((m.turnAtWhistle || m.turnAtEnd) && owesTurn(play)?.id === m.id)) lost.push(id) } else if (!m.turnAfterGame && !m.turnAtWhistle && ((due[0]! <= game && game + 1 < steps) || due[0]! < steps - (TURN_ON_THE_WAY.has(m.id) || TURN_ON_THE_WAY.has(id) ? 2 : 1))) early.push(id)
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

describe('a game says its way’s line', () => {
  it('nobody who watches a match is handed a shirt rail or a microphone, and nobody who goes alone walks with a friend', () => {
    const on = (m: string, a: string) => wayAct(missionById(m)!, a)?.act
    for (const [m, a] of [['md05-kickoff', 'pitch'], ['md06-run', 'zone'], ['md13-board', 'number'], ['md12-back', 'gap'], ['md06-run', 'track'], ['md03-warmup', 'runner'], ['md09-argument', 'hear'], ['md13-board', 'unknown'], ['md07-flag', 'shift'], ['md11-halftime', 'stay'], ['m23-eye-level', 'rail'], ['local-hta', 'near']] as const) expect(['spot-the-shirt', 'touchline-mic'], `${m}/${a}`).not.toContain(on(m, a))
    expect(on('m20-barrys-step', 'front')).toBe('four-sightlines')
    // and a way that is only watching is played standing in the end, never at a table or on a pitch of its own
    for (const k of ['md05-kickoff/pitch', 'md06-run/zone', 'md08-goal/steady', 'md12-back/gap']) expect(CHALLENGES[k]?.kind, k).toBe('play')
  })
})
