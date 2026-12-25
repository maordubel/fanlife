/**
 * LIFE · the end's big nights (mini-games wave 2, owner 23.12.2026; rule life-mini-games-hand §9, 12, 13): the alleys, their
 * storeroom, the bikes and the market, the walk up, three in the morning. Who asks and when, that nobody can be stuck,
 * that playing well beats tapping, and that nothing dangerous is ever a boy's.
 */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {ALLEY_RUN, RAID_SLIP, SNEAK, SNEAK_DEF, STOREROOM, brought, sneakStart, sneakStep, sneakTap, type SneakS} from '@/lib/life/hood/acts3d/sneak'
import {CONVOY_DEF, arrived, convoyInput, convoyStart, convoyStep, convoyTap, couldCome} from '@/lib/life/hood/acts3d/convoy'
import {alone, FIRE_AGE, MARCH_DEF, WALK, marchStart, marchStep, marchTap, strike, walking, type MarchS} from '@/lib/life/hood/acts3d/march'
import {WAKE_DEF, wakeStart, wakeStep, wakeTap} from '@/lib/life/hood/acts3d/wake'
import {ACT_FROM, ULTRAS, QUIET, ULTRA_JOBS, broughtTo, ultraAsk, ultraDone, ultraEffects, ultraFirst, ultraOf, ultraV, ultraYes, ultraNo, withUltra, type UltraJob} from '@/lib/life/hood/story/ultras'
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
    // (and only whoever walked out on the square is asked about three boys at a gate)
    const later = {max: {'crew:day:care': true}, line: {'square:walked': true}} as const, met = [...asked(club), ...(['max', 'line'] as const).flatMap(j => asked(club, later[j]).filter(x => x.job === j))]; for (const j of ['max', 'line']) expect(asked(club).some(x => x.job === j), j).toBe(false); expect(new Set(met.map(x => x.job))).toEqual(new Set(ULTRA_JOBS))
    for (const x of met) { expect(x.giver, x.plan).toBe(ULTRAS[x.job].who); if (['pyro', 'convoy', 'market', 'eve', 'square'].includes(x.job)) expect(x.age, x.plan).toBeGreaterThanOrEqual(18); if (x.job === 'dad') expect(x.age).toBeLessThan(13) }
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
    expect(ACT_FROM).toEqual({'storeroom-raid': 18, 'convoy-ride': 18, 'derby-eve': 18, 'two-minutes': 18}); expect(ULTRAS.pyro.ages[0]).toBeGreaterThanOrEqual(18)
  })
  it('the square is a price and never a prize: no standing, no money, one thing said years later whatever he did', () => {
    const s = at(27), no = applyEffects(s, ultraEffects({job: 'square', mission: 'r-ter-s2', yes: false, state: s})).state
    expect(no.flags['square:stayed']).toBe(true); expect(no.flags[STANDING]).toBeUndefined(); for (const tier of ['clean', 'scrappy', 'missed']) for (const job of ['square', 'line'] as const) for (const f of ultraDone({job, tier, state: s}).fx) expect(Object.keys(f)).toEqual(['bond', 'n'])
    for (const flags of [{'script:two-minutes:end': 'home', 'square:listed': false}, {'script:two-minutes:end': 'broke', 'square:listed': true}, {'square:stayed': true}]) expect(afterLines({...newLife(), flags: flags as never}, 'r-ter-s3').filter(k => k.includes('.square.'))).toHaveLength(1)
  })
  it('what he brought is on his end, and people speak of it years later at both clubs', () => {
    expect(broughtTo({})).toBe(0); expect(broughtTo({'ultras:gear': 2})).toBe(2); expect(broughtTo({'ultras:gear': 3, 'ultras:march': 30, 'ultras:convoy': 9})).toBe(5)
    for (const [mission, flags, key] of [['the-only-bus', {'ultras:gear': 2}, 'gear'], ['no-reserved-place', {'ultras:friend': 1}, 'friend'], ['dads-last-away', {'crew:day:convoy': true}, 'convoy'], ['their-first', {'crew:day:eve': true}, 'eve'], ['the-calendar', {'act:storeroom-raid:how': 'quiet'}, 'raid.quiet'], ['the-calendar', {'act:storeroom-raid:how': 'chased'}, 'raid.chased'],
      ['r-ter-s3', {'square:walked': true, 'script:two-minutes:end': 'home', 'square:listed': false}, 'square.home'], ['r-ter-s3', {'square:walked': true, 'script:two-minutes:end': 'broke', 'square:listed': true}, 'square.listed'], ['r-ter-s3', {'square:stayed': true}, 'square.stayed'], ['f27-favour', {'square:line': true}, 'square.line']] as const) {
      const k = `story.mem.ultra.${key}`; expect(storyWord(k)).not.toBe(k); expect(afterLines({...newLife(), flags: flags as never}, mission)).toContain(k); expect(afterLines(newLife(), mission)).not.toContain(k)
      for (const club of PILOTS) expect(storyOrder(club).some(m => m.id === mission), `${club} ${mission}`).toBe(true) }
  })
})

describe('LIFE · the big nights played', () => {
  it('the alleys and the storeroom: the tap way always comes home, and every friend with him (nobody is ever stuck)', () => {
    for (const seed of SEEDS) for (const v of ['gear', 'pyro', 'friend']) { const s = ends(sneakStart({act: ALLEY_RUN, seed, v}), sneakStep, (x, i) => { if (i % 15 === 0) sneakTap(x) }); expect(brought(s), `${v} ${seed}`).toBe(s.pals.length); expect(SNEAK_DEF.stars(s)).toBe(2) }
    for (const seed of SEEDS) { const s = ends(sneakStart({act: STOREROOM, seed}), sneakStep, (x, i) => { if (i % 15 === 0) sneakTap(x) }); expect(['quiet', 'chased']).toContain(SNEAK_DEF.result(s).flags['act:storeroom-raid:how']) }
  })
  it('being seen is each job’s own event: the alleys cut back, the steward walks him out of it, the storeroom runs after him (court 12)', () => {
    // he stands in the first torch and does not move
    const seen = (o: Parameters<typeof sneakStart>[0]) => { const s = sneakStart(o), says = new Set<string>(); const w = s.watch[0]!; if (s.phase === 'doors') s.phase = 'sneak'; for (let i = 0; i < 90 && !s.seen; i++) { w.route = [{u: 0, v: 9, s: 99, face: Math.PI}]; w.i = 0; w.at = {u: 0, v: 9}; w.face = Math.PI; w.to = null; s.blocks = []; s.at = {u: 0, v: 6.5}; sneakStep(s, DT) } expect(s.seen).toBe(1); const then = s.phase; for (let i = 0; i < 60; i++) { sneakStep(s, DT); const q = SNEAK_DEF.say!(s); if (q) says.add(q.key) } return {s, then, says} }
    for (const v of ['gear', 'pyro', 'friend']) { const {s, then} = seen({act: ALLEY_RUN, seed: 2, v}); expect(then).toBe('seen'); expect(s.phase, v).toBe('sneak'); expect(s.at).toEqual(s.safe[0]) }
    const slip = seen({act: RAID_SLIP, seed: 2}); expect(slip.says).toContain('story.act3d.sneak.say.walk'); expect(slip.s.at.v).toBeGreaterThan(6); ends(slip.s, sneakStep); expect(SNEAK_DEF.result(slip.s).flags['script:F09:raid']).toBe('caught')
    expect(seen({act: STOREROOM, seed: 2}).then).toBe('chase')
    // nobody saw him and he never went: that is not being caught
    expect(SNEAK_DEF.result(ends(sneakStart({act: RAID_SLIP, seed: 2}), sneakStep)).flags['script:F09:raid']).toBe('refused')
  })
  it('the boxes go gear’s own way, and the bag clinks when he doubles his pace (court 42)', () => {
    const gear = sneakStart({act: ALLEY_RUN, seed: 4, v: 'gear'}), pyro = sneakStart({act: ALLEY_RUN, seed: 4, v: 'pyro'}); expect(pyro.blocks).toEqual(gear.blocks); expect(pyro.watch.map(w => w.route)).toEqual(gear.watch.map(w => w.route))
    const run = (v: string, far: number) => { const s = sneakStart({act: ALLEY_RUN, seed: 4, v}); let loud = 0; for (let i = 0; i < 60; i++) { s.pull = {u: 0, v: far}; sneakStep(s, DT); loud = Math.max(loud, ...s.rings.map(r => r.r)) } return {s, loud} }
    const fast = run('pyro', 6), slow = run('pyro', 2); expect(fast.s.clink).toBeGreaterThan(0); expect(fast.loud).toBe(SNEAK.clinkR); expect(SNEAK_DEF.say!(fast.s)).toEqual({key: 'story.act3d.sneak.say.clink', who: 'mate'}); expect(slow.s.clink).toBeLessThan(0)
    expect(run('gear', 6).loud).toBeLessThan(SNEAK.clinkR); expect(SNEAK_DEF.scene(pyro)).toMatchObject({loot: [{k: 'bag'}, {k: 'box'}, {k: 'box'}]})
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
    // half way his father stops to listen: eight claps of his own, and on the ninth they come back in on his beat (the court, 18)
    const s = marchStart({seed: 4, v: 'dad'}), hand = () => MARCH_DEF.cast(s)[0]!.pose.reachL; let drums = 0
    while (!s.solo) marchStep(s, DT); expect(s.along).toBeGreaterThan(s.len / 2 - 0.1); expect(alone(s)).toBe(true); expect(hand()).toBeUndefined(); expect(MARCH_DEF.say!(s)).toEqual({key: 'story.act3d.march.say.listen', who: 'dad'})
    for (let n = 1; n <= 9; n++) { expect(alone(s)).toBe(true); strike(s); if (n < 9) for (let i = 0; i < 24; i++) drums += marchStep(s, DT).filter(e => e === 'drum').length }
    expect(drums).toBe(0); expect(alone(s)).toBe(false); expect(hand()).toBeTruthy(); expect(s.drumT - s.t).toBeCloseTo(WALK.dadBeat, 5); expect(s.misses).toBe(0)
    // and if the boy stops too, his father begins again
    const q = marchStart({seed: 4, v: 'dad'}); while (!q.solo) marchStep(q, DT); for (let t = 0; t < WALK.wait + 0.2; t += DT) marchStep(q, DT); expect(alone(q)).toBe(false); expect(q.over).toBe(0)
  })
  it('three in the morning ends by itself, with a hotel awake for whoever plays', () => { for (const seed of SEEDS) { const s = ends(wakeStart({seed}), wakeStep, (x, i) => { if (i % 15 === 0) wakeTap(x) }); expect(WAKE_DEF.stars(s)).toBeGreaterThanOrEqual(1); expect(Object.keys(WAKE_DEF.result(s).flags)).toContain('act:derby-eve:hotel') } })
  it('whoever gave him the way asks by himself, once in a life, and never for the game he has just played', () => {
    const at = {id: 'r-ter-s2', way: 'the-cans', giver: 'neighbour', flares: true}, st = {...newLife(), age: 27}
    expect(ultraFirst({...at, state: st, recent: []})).toBe('square')
    expect(ultraFirst({...at, state: st, recent: [ULTRAS.square.act]})).toBeNull()
    for (const yes of [true, false]) { const after = applyEffects(st, ultraEffects({job: 'square', mission: 'elsewhere', yes, state: st})).state
      expect(ultraFirst({...at, state: after, recent: []})).toBeNull(); expect(ultraAsk({...at, state: after})).toBe('square') }
    const host = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8'); expect(host).toContain('ultraFirst({id: mid'); expect(host).toContain('openScript(ultraTalk(j))')
  })
})
