/**
 * LIFE · the end's big nights (mini-games wave 2, owner 23.12.2026; rule life-mini-games-hand §9, 12, 13): the alleys, their
 * storeroom, the bikes and the market, the walk up, three in the morning. Who asks and when, that nobody can be stuck,
 * that playing well beats tapping, and that nothing dangerous is ever a boy's.
 */
import {describe, expect, it} from 'vitest'
import {ALLEY_RUN, SNEAK_DEF, STOREROOM, brought, sneakStart, sneakStep, sneakTap, type SneakS} from '@/lib/life/hood/acts3d/sneak'
import {CONVOY_DEF, arrived, convoyInput, convoyStart, convoyStep, convoyTap, couldCome} from '@/lib/life/hood/acts3d/convoy'
import {FIRE_AGE, MARCH_DEF, WALK, marchStart, marchStep, marchTap, strike, walking, type MarchS} from '@/lib/life/hood/acts3d/march'
import {WAKE_DEF, wakeStart, wakeStep, wakeTap} from '@/lib/life/hood/acts3d/wake'
import {ACT_FROM, ULTRAS, QUIET, ULTRA_JOBS, broughtTo, ultraAsk, ultraDone, ultraEffects, ultraOf, ultraV, ultraYes, ultraNo, withUltra, type UltraJob} from '@/lib/life/hood/story/ultras'
import {STANDING, TIRED_OF_ASKING} from '@/lib/life/hood/story/call'
import {afterLines} from '@/lib/life/hood/story/remember'
import {applyEffects} from '@/lib/life/hood/story/director'
import {newLife} from '@/lib/life/hood/story/director'
import {storyOrder} from '@/lib/life/hood/story/story-order'
import {wayAct} from '@/lib/life/hood/story/way-acts'
import {HOOD_WORDS} from '@/lib/life/hood/words'
import {storyWord} from '@/lib/life/hood/story/words'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'

const PILOTS = ['hapoel-tel-aviv', 'panathinaikos'], DT = 1 / 30, SEEDS = [1, 2, 3, 5, 8, 13]
const at = (age: number) => ({...newLife(), age}), asked = (club: string, flags = {}) => storyOrder(club).flatMap(m => m.approaches.flatMap(a => { const job = ultraAsk({id: m.id, way: a.id, giver: m.giver, state: {...at(m.age), flags}, flares: true}); return job ? [{job, age: m.age, giver: m.giver, plan: `${m.id}/${a.id}`}] : [] }))
/** every act here ends by itself, whoever plays it and however */
function ends<T extends {done: boolean; t: number}>(s: T, step: (s: T, dt: number) => unknown, each?: (s: T, i: number) => void, max = 420): T { for (let i = 0; !s.done && i < max / DT; i++) { each?.(s, i); step(s, DT) } expect(s.done).toBe(true); return s }

describe('LIFE · the end asks him', () => {
  for (const club of PILOTS) it(`${club}: every night is met in his life, at his age, from the one who gave the mission`, () => {
    // (the old dog is met again only by whoever met him once)
    const met = [...asked(club), ...asked(club, {'crew:day:care': true}).filter(x => x.job === 'max')]; expect(asked(club).some(x => x.job === 'max')).toBe(false); expect(new Set(met.map(x => x.job))).toEqual(new Set(ULTRA_JOBS))
    for (const x of met) { expect(x.giver, x.plan).toBe(ULTRAS[x.job].who); if (['pyro', 'convoy', 'market', 'eve'].includes(x.job)) expect(x.age, x.plan).toBeGreaterThanOrEqual(18); if (x.job === 'dad') expect(x.age).toBeLessThan(13) }
    const raid = storyOrder(club).find(m => m.id === 'their-banner')!; expect(wayAct(raid, 'the-storeroom')?.act).toBe(STOREROOM); expect(raid.age).toBeGreaterThanOrEqual(18)
    for (const w of ['the-decoy', 'the-long-way']) expect(wayAct(raid, w)?.act).not.toBe(STOREROOM)
  })
  it('once a mission; not where flares are not burned; not after three times no', () => {
    const o = {id: 'bus-saturday', way: 'deliver', giver: 'mate', state: at(23), flares: true}
    expect(ultraAsk(o)).toBe('pyro'); expect(ultraAsk({...o, flares: false})).toBeNull(); expect(ultraAsk({...o, giver: 'dad'})).toBeNull(); expect(ultraAsk({...o, state: at(17)})).toBeNull()
    for (const yes of [true, false]) expect(ultraAsk({...o, state: applyEffects(o.state, ultraEffects({job: 'pyro', mission: o.id, yes, state: o.state})).state})).toBeNull()
    expect(ultraAsk({...o, state: {...o.state, flags: {'call-no:mate': TIRED_OF_ASKING}}})).toBeNull()
  })
  it('both answers go on: a no costs him with the one who asked and the talk continues; a yes done well is standing', () => {
    const s = at(20), bare = {who: 'mate' as const, start: 'x', nodes: {x: {id: 'x', who: 'mate' as const, line: 'k'}}}
    for (const j of ULTRA_JOBS) {
      expect(ultraOf(ultraYes(j))).toEqual({job: j, yes: true}); expect(ultraOf(ultraNo(j))).toEqual({job: j, yes: false})
      const t = withUltra(bare, j); expect(t.nodes[t.nodes.ultra!.choices![1]!.to!]!.next).toBe('x')
      for (const w of ['ask', 'yes', 'no', 'left', 'good', 'poor']) { const k = `hood.ultra.${j}.${w}`; expect(HOOD_WORDS[k], k).toBeTruthy(); expect((he as Record<string, string>)[k], k).toMatch(/[א-ת]/); expect((el as Record<string, string>)[k], k).toMatch(/[α-ω]/) }
      expect(HOOD_WORDS[`hood.ultra.${j}.ask`]!.split(/\s+/).length, j).toBeLessThanOrEqual(8)
      const no = applyEffects(s, ultraEffects({job: j, mission: 'm', yes: false, state: s})).state, who = ULTRAS[j].who
      if (j === 'dad' || who === 'neighbour') expect(no.flags[`call-no:${who}`]).toBeUndefined(); else expect(no.flags[`call-no:${who}`]).toBe(1)
      const good = ultraDone({job: j, tier: 'clean', state: s}); expect(good.fx).toContainEqual({bond: who, n: 1}); expect(good.fx.some(f => 'flag' in f && f.flag === STANDING)).toBe(!QUIET.includes(j)); expect(ultraDone({job: j, tier: 'missed', state: s}).fx).toEqual([])
    }
    expect(ultraOf('hood:ultra:yes:nothing')).toBeNull()
  })
  it('the walk up is lit by a grown man only, where they are lit; the raid, the bikes and the hotel are never a boy\'s', () => {
    expect(ultraV('march', FIRE_AGE, true)).toBe('fire'); expect(ultraV('march', FIRE_AGE - 1, true)).toBe('crew'); expect(ultraV('march', 30, false)).toBe('crew'); expect(ultraV('dad', 8, true)).toBe('dad')
    expect(ACT_FROM).toEqual({'storeroom-raid': 18, 'convoy-ride': 18, 'derby-eve': 18}); expect(ULTRAS.pyro.ages[0]).toBeGreaterThanOrEqual(18)
  })
  it('what he brought is on his end, and people speak of it years later at both clubs', () => {
    expect(broughtTo({})).toBe(0); expect(broughtTo({'ultras:gear': 2})).toBe(2); expect(broughtTo({'ultras:gear': 3, 'ultras:march': 30, 'ultras:convoy': 9})).toBe(5)
    for (const [mission, flags, key] of [['the-only-bus', {'ultras:gear': 2}, 'gear'], ['no-reserved-place', {'ultras:friend': 1}, 'friend'], ['dads-last-away', {'crew:day:convoy': true}, 'convoy'], ['their-first', {'crew:day:eve': true}, 'eve'], ['the-calendar', {'act:storeroom-raid:how': 'quiet'}, 'raid.quiet'], ['the-calendar', {'act:storeroom-raid:how': 'chased'}, 'raid.chased']] as const) {
      const k = `story.mem.ultra.${key}`; expect(storyWord(k)).not.toBe(k); expect(afterLines({...newLife(), flags: flags as never}, mission)).toContain(k); expect(afterLines(newLife(), mission)).not.toContain(k)
      for (const club of PILOTS) expect(storyOrder(club).some(m => m.id === mission), `${club} ${mission}`).toBe(true) }
  })
})

describe('LIFE · the big nights played', () => {
  it('the alleys and the storeroom: the tap way always comes home, and every friend with him (nobody is ever stuck)', () => {
    for (const seed of SEEDS) for (const v of ['gear', 'pyro', 'friend']) { const s = ends(sneakStart({act: ALLEY_RUN, seed, v}), sneakStep, (x, i) => { if (i % 15 === 0) sneakTap(x) }); expect(brought(s), `${v} ${seed}`).toBe(s.pals.length); expect(SNEAK_DEF.stars(s)).toBe(2) }
    for (const seed of SEEDS) { const s = ends(sneakStart({act: STOREROOM, seed}), sneakStep, (x, i) => { if (i % 15 === 0) sneakTap(x) }); expect(['quiet', 'chased']).toContain(SNEAK_DEF.result(s).flags['act:storeroom-raid:how']) }
  })
  it('one door shows it is theirs, and only one', () => { for (const seed of SEEDS) { const s = sneakStart({act: STOREROOM, seed}) as SneakS; expect(s.clue.filter(c => c === 'paint' || c === 'cloth')).toHaveLength(1); expect(['paint', 'cloth']).toContain(s.clue[s.right]) } })
  it('the bikes: led carelessly fewer arrive than led well', () => {
    let wild = 0, well = 0
    for (const seed of SEEDS) for (const v of [undefined, 'market']) {
      const a = ends(convoyStart({seed, v}), convoyStep, (s, i) => { if (i === 0) convoyInput(s, {k: 'down', p: {x: 0.5, y: 0.8}, aim: null} as never); if (i === 2) convoyInput(s, {k: 'move', p: {x: 0.5, y: 0.2}, aim: null} as never) }), b = ends(convoyStart({seed, v}), convoyStep, (s, i) => { if (i % 15 === 0) convoyTap(s) })
      wild += arrived(a) / couldCome(a); well += arrived(b) / couldCome(b); expect(Object.keys(CONVOY_DEF.result(b).flags)).toContain('act:convoy-ride:came') }
    expect(well).toBeGreaterThan(wild)
  })
  it('the walk up: his drum fills the street, a hurried hand does not; with his father there is no fire in it', () => {
    const beat = (gap: number, seed: number) => { let last = -9; return ends(marchStart({seed, v: 'crew'}), marchStep, s => { if (s.t - last > gap) { last = s.t; strike(s) } }) }
    let even = 0, hasty = 0; for (const seed of SEEDS) { even += beat(WALK.sweet, seed).most; hasty += beat(0.2, seed).most } expect(even).toBeGreaterThan(hasty)
    const dad = ends(marchStart({seed: 4, v: 'dad'}) as MarchS, marchStep, (s, i) => { if (i % 12 === 0) marchTap(s) }); expect(dad.lit).toBeNull(); expect(MARCH_DEF.scene(dad)).toMatchObject({k: 'march'}); expect(walking(dad)).toBeGreaterThan(10)
    expect(MARCH_DEF.result(dad).flags['crew:day:march']).toBeUndefined()
  })
  it('three in the morning ends by itself, with a hotel awake for whoever plays', () => { for (const seed of SEEDS) { const s = ends(wakeStart({seed}), wakeStep, (x, i) => { if (i % 15 === 0) wakeTap(x) }); expect(WAKE_DEF.stars(s)).toBeGreaterThanOrEqual(1); expect(Object.keys(WAKE_DEF.result(s).flags)).toContain('act:derby-eve:hotel') } })
})
