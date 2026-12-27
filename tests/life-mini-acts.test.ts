import {describe, expect, it} from 'vitest'
import {IN_WORLD} from '@/lib/life/hood/acts3d'
import {actDone, actInput, actResult, actStep, actTap, actTier, newAct, type ActState} from '@/lib/life/hood/acts/acts'
import {MINI_ACTS} from '@/lib/life/hood/acts/mini-ids'
import {extraDef, variants} from '@/lib/life/hood/acts/registry'
import {ARC_ACTS} from '@/lib/life/hood/acts/arc-ids'
import {BIBLE_ACTS} from '@/lib/life/hood/acts/bible-ids'
import {CARD_ACTS} from '@/lib/life/hood/acts/card-ids'
import {PATH_ACTS} from '@/lib/life/hood/acts/path-ids'
import '@/lib/life/hood/acts/scenes/variants'
import {demoOf} from '@/lib/life/hood/acts/demos'
import {storyLineOf} from '@/lib/life/hood/acts/shell'
import {STREET, judge, keeperAt, strike, type Street} from '@/lib/life/hood/acts/scenes/street-football'
import {RAIL, cardAt, pairsOf, type Rail} from '@/lib/life/hood/acts/scenes/shirt-memory'
import {FARE, paidOf, type Fare} from '@/lib/life/hood/acts/scenes/bus-fare'
import {HANDS_WORDS} from '@/lib/life/hood/story/script/words-hands'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {AFTER} from '@/lib/life/hood/story/remember'
import {wayAct} from '@/lib/life/hood/story/way-acts'
import {missionById} from '@/lib/life/hood/story/director'
import {guide} from '@/lib/life/hood/acts/touchGuide'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'

/** Wave 4, item 12: the story's own mini-games, each opened where the story calls for it */
const at = (x: number, y: number) => ({x, y})
const swipe = (s: ActState, a: {x: number; y: number}, b: {x: number; y: number}) => { actInput(s, {k: 'down', p: a, t: 0}); actInput(s, {k: 'move', p: b, t: 60}); return actInput(s, {k: 'up', p: b, t: 120}) }
const touch = (s: ActState, p: {x: number; y: number}) => { actInput(s, {k: 'down', p, t: 0}); return actInput(s, {k: 'up', p, t: 40}) }
const tapThrough = (s: ActState) => { for (let i = 0; i < 2400 && !actDone(s); i++) { if (i % 8 === 0) actTap(s); actStep(s, 0.05) } return s }

/** the first eight, that are in acts.ts itself */
const HAND = ['radio-dial', 'drawer-pull', 'coin-count', 'packet-open', 'spot-the-shirt', 'find-my-people', 'pocket-check', 'three-yeses'] as const
describe('the tap way of every close-up', () => {
  it('gets there however quickly or slowly it is tapped (26.12.2026: a fast hand turned the drum back, and the encore could not be passed)', () => {
    const ids = [...[...HAND, ...ARC_ACTS, ...BIBLE_ACTS, ...CARD_ACTS, ...PATH_ACTS, ...MINI_ACTS].filter(id => !IN_WORLD.includes(id as never)).map(id => [id, undefined] as const), ...variants().map(d => [d.id, d.v] as const)], bad: string[] = []
    for (const [id, v] of ids) for (const every of [0.1, 0.25, 0.42, 0.8]) for (const seed of [3, 9]) {
      const s = newAct(id as never, {seed, v, level: 1}); let next = 0.3, t = 0
      for (; t < 120 && !actDone(s); t += 1 / 30) { if (t >= next) { actTap(s); next = t + every } actStep(s, 1 / 30) }
      if (!actDone(s) || actTier(s) === 'missed') bad.push(`${id}${v ? '#' + v : ''} every ${every}`)
    }
    expect(bad).toEqual([])
  })
})

describe('the mini-games are registered, worded in three languages and opened by the story', () => {
  it('every one registers, its tap way ends it with a story line, its words exist in en, he and el', () => {
    for (const id of MINI_ACTS) {
      expect(extraDef(id), id).not.toBeNull()
      expect(guide[id], id).toBeTruthy()
      for (const k of ['title', 'tap', 'meter', 'scene', 'do']) {
        const key = `story.act.${id}.${k}`
        expect(HANDS_WORDS[key], key).toBeTruthy(); expect((he as Record<string, string>)[key], `he ${key}`).toBeTruthy(); expect((el as Record<string, string>)[key], `el ${key}`).toBeTruthy()
      }
      expect(HANDS_WORDS[`story.act.${id}.do`]!.split(/\s+/).length, id).toBeLessThanOrEqual(6)
      for (const k of Object.keys(HANDS_WORDS).filter(q => q.startsWith(`story.act.${id}.`))) { expect((he as Record<string, string>)[k], `he ${k}`).toBeTruthy(); expect((el as Record<string, string>)[k], `el ${k}`).toBeTruthy() }
      const s = tapThrough(newAct(id as never, {seed: 3}))
      expect(actDone(s), id).toBe(true)
      expect(storyLineOf(id, actResult(s)).startsWith(`story.act.${id}.story.`), `${id} ${JSON.stringify(actResult(s).flags)}`).toBe(true)
      const w = extraDef(id)!.words(s as never); expect(w.goal in STORY_WORDS, w.goal).toBe(true); expect(w.hint in STORY_WORDS, w.hint).toBe(true)
      const d = demoOf(newAct(id as never, {seed: 424242}))
      expect(d?.length, id).toBeGreaterThan(0); for (const k of d!) expect(k.at + k.dur, id).toBeLessThan(2.6)
    }
    for (const a of AFTER.filter(x => x.key.startsWith('story.mem.act.street') || x.key.startsWith('story.mem.act.rail') || x.key.startsWith('story.mem.act.fare'))) { expect(a.key in STORY_WORDS, a.key).toBe(true); expect((he as Record<string, string>)[a.key], a.key).toBeTruthy() }
  })
  it('the story opens each one where it belongs', () => {
    const lost = missionById('lost-ball')!, kick = missionById('kickabout')!, bus = missionById('the-only-bus')!, rail = missionById('dads-cupboard')!
    // the ball found behind the bins, then the game (the walk to the pitch before it is cut by the pace pass, 20.12.2026)
    expect(wayAct(lost, 'search')).toEqual({act: 'street-football', at: 0})
    expect(lost.approaches.find(a => a.id === 'search')!.steps[0]).toMatchObject({do: 'collect', at: 'corner'})
    expect(wayAct(lost, 'ask')?.act).toBe('street-football')
    // one short at the pitch: at the pitch, not at the school gate on the way
    expect(wayAct(kick, 'play')).toEqual({act: 'street-football', at: 0})
    expect(wayAct(kick, 'bring-all')).toEqual({act: 'street-football', at: 0})
    expect(kick.approaches.find(a => a.id === 'bring-all')!.steps[0]).toMatchObject({do: 'reach', at: 'pitch'})
    // he is on their bus, at the back, saying nothing: the face has to say it too (it was the coins for the fare)
    expect(wayAct(bus, 'board')?.act).toBe('straight-face'); expect(wayAct(bus, 'refuse')?.act).toBe('platform-run')
    expect(wayAct(rail, 'his-shirts')?.act).toBe('shirt-memory'); expect(wayAct(rail, 'his-stubs')?.act).toBe('drawer-pull')
  })
})

describe('street football: shoot where he is going', () => {
  it('the swipe is the strike; Ofir saves what reaches him, the bins clang, wide is wide, soft rolls to him', () => {
    expect(strike(at(0.5, 0.8), at(0.5, 0.9))).toBeNull()
    expect(strike(at(0.5, 0.8), at(0.5, 0.5))!.x).toBeCloseTo(0.5)
    const s = newAct('street-football' as never, {seed: 2}) as unknown as Street
    const t = 3, k = keeperAt(s, t)
    expect(judge(s, k, 0.4, t)).toBe('saved')
    expect(judge(s, k > 0.5 ? STREET.postL + 0.01 : STREET.postR - 0.01, 0.4, t)).toBe('goal')
    expect(judge(s, STREET.postL - 0.02, 0.4, t)).toBe('post')
    expect(judge(s, 0.05, 0.4, t)).toBe('wide')
    expect(judge(s, 0.5, 0.05, t)).toBe('weak')
  })
  it('five balls; three in is clean and won, none in is missed and lost; the last ball is next goal wins', () => {
    const play = (aim: (s: Street) => number) => {
      const s = newAct('street-football' as never, {seed: 5}) as unknown as Street
      for (let i = 0; i < 2000 && !actDone(s as never); i++) {
        if (!s.ball && s.t >= s.next) { const tx = aim(s), dy = -0.3, dx = (tx - STREET.ball.x) * (-dy) / (STREET.ball.y - STREET.line); swipe(s as never, at(0.5, 0.8), at(0.5 + dx, 0.8 + dy)) }
        actStep(s as never, 0.02)
      }
      return s
    }
    const won = play(s => (keeperAt(s, s.t + STREET.flyS) > 0.5 ? STREET.postL + 0.03 : STREET.postR - 0.03))
    expect(won.shots).toHaveLength(STREET.balls); expect(won.shots.filter(k => k === 'goal').length).toBeGreaterThanOrEqual(STREET.need)
    expect(actResult(won as never)).toMatchObject({grade: 'clean', flags: {'script:KID:street': 'won'}}); expect(actTier(won as never)).toBe('clean')
    const lost = play(s => keeperAt(s, s.t + STREET.flyS))
    expect(lost.shots.every(k => k === 'saved')).toBe(true)
    expect(actResult(lost as never).flags['script:KID:street']).toBe('lost'); expect(actTier(lost as never)).toBe('missed')
    expect(lost.bk?.key).toBe('story.act.street-football.bark.saved')
  })
  it('the same seed, the same street; a harder life has a quicker keeper', () => {
    expect(JSON.stringify(newAct('street-football' as never, {seed: 9}))).toBe(JSON.stringify(newAct('street-football' as never, {seed: 9})))
    expect((newAct('street-football' as never, {seed: 9, level: 2}) as unknown as Street).speed).toBeGreaterThan((newAct('street-football' as never, {seed: 9}) as unknown as Street).speed)
  })
})

describe('shirt memory: the rail of Dad’s shirts', () => {
  const twinOf = (s: Rail, k: number) => s.cards.findIndex((c, j) => j !== k && c.cut === s.cards[k]!.cut && c.home === s.cards[k]!.home)
  it('six pairs, face up for the look, then down; a pair stays, two that differ fold back', () => {
    const s = newAct('shirt-memory' as never, {seed: 4}) as unknown as Rail
    expect(s.cards).toHaveLength(RAIL.pairs * 2); expect(s.cards.every(c => c.up)).toBe(true)
    touch(s as never, cardAt(0)); expect(s.open).toEqual([])
    actStep(s as never, RAIL.lookS + 0.05); expect(s.cards.every(c => !c.up)).toBe(true)
    const j = twinOf(s, 0)
    touch(s as never, cardAt(0)); touch(s as never, cardAt(j))
    expect(pairsOf(s)).toBe(1)
    const a = s.cards.findIndex(c => !c.won), b = s.cards.findIndex((c, k) => !c.won && k !== a && k !== twinOf(s, a))
    touch(s as never, cardAt(a)); touch(s as never, cardAt(b))
    expect(s.misses).toBe(1); actStep(s as never, RAIL.foldS + 0.05); expect(s.cards[a]!.up).toBe(false)
  })
  it('the whole rail with few misses is clean; the tap way remembers for you', () => {
    const s = newAct('shirt-memory' as never, {seed: 8}) as unknown as Rail
    actStep(s as never, RAIL.lookS + 0.05)
    for (let k = 0; k < s.cards.length; k++) if (!s.cards[k]!.won) { touch(s as never, cardAt(k)); touch(s as never, cardAt(twinOf(s, k))) }
    expect(actDone(s as never)).toBe(true)
    expect(actResult(s as never)).toMatchObject({grade: 'clean', flags: {'script:LATE:rail': 'whole', 'script:LATE:rail-misses': 0}})
    const t = tapThrough(newAct('shirt-memory' as never, {seed: 8, level: 1})) as unknown as Rail
    expect(pairsOf(t)).toBe(RAIL.pairs); expect(t.misses).toBeLessThanOrEqual(RAIL.pairs)
  })
  it('time up with half the rail is scrappy', () => {
    const s = newAct('shirt-memory' as never, {seed: 8}) as unknown as Rail
    actStep(s as never, RAIL.lookS + 0.05)
    let n = 0
    for (let k = 0; k < s.cards.length && n < 3; k++) if (!s.cards[k]!.won) { touch(s as never, cardAt(k)); touch(s as never, cardAt(twinOf(s, k))); n++ }
    for (let i = 0; i < 2000 && !actDone(s as never); i++) actStep(s as never, 0.05)
    expect(actResult(s as never).flags['script:LATE:rail']).toBe('most'); expect(actTier(s as never)).toBe('scrappy')
  })
})

describe('bus fare: exact, before the doors', () => {
  const drag = (s: Fare, id: number, to = FARE.tray) => { const c = s.coins[id]!; actInput(s as never, {k: 'down', p: c.p, t: 0}); actInput(s as never, {k: 'move', p: to, t: 50}); return actInput(s as never, {k: 'up', p: to, t: 100}) }
  it('the washer and a coin too many come back; the exact fare puts you on in good time', () => {
    const s = newAct('bus-fare' as never, {seed: 6, level: 1}) as unknown as Fare
    const washer = s.coins.find(c => c.washer)!
    drag(s, washer.id); expect(washer.paid).toBe(false); expect(s.back).toBe(1)
    const fives = s.coins.filter(c => c.v === 5)
    drag(s, fives[0]!.id); drag(s, fives[1]!.id)
    expect(paidOf(s)).toBe(5); expect(fives[1]!.paid).toBe(false); expect(s.bk?.key).toBe('story.act.bus-fare.bark.no-change')
    for (const v of [2, 2, 1, 1, 1]) { if (actDone(s as never)) break; const need = s.fare - paidOf(s); const c = s.coins.find(q => !q.paid && !q.washer && q.v === v && q.v <= need); if (c) drag(s, c.id) }
    expect(paidOf(s)).toBe(s.fare); expect(actDone(s as never)).toBe(true)
    expect(actResult(s as never).flags['script:BUS:fare']).toBe('on-time')
    expect(actTier(s as never)).toBe('scrappy') // two came back: on, not clean
  })
  it('the tap way pays exactly; the doors closing is missed, and the story still goes on', () => {
    const s = tapThrough(newAct('bus-fare' as never, {seed: 2})) as unknown as Fare
    expect(paidOf(s)).toBe(s.fare); expect(actResult(s as never)).toMatchObject({grade: 'clean', flags: {'script:BUS:fare': 'on-time'}})
    const late = newAct('bus-fare' as never, {seed: 2}) as unknown as Fare
    for (let i = 0; i < 2000 && !actDone(late as never); i++) actStep(late as never, 0.05)
    expect(actResult(late as never).flags['script:BUS:fare']).toBe('missed'); expect(actTier(late as never)).toBe('missed')
    expect(storyLineOf('bus-fare', actResult(late as never))).toBe('story.act.bus-fare.story.missed')
  })
})
