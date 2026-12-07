/**
 * LIFE · round 3, group chapters2: the shared chapters F13–F32 and LAST (the last away day with Dad), the five new acts,
 * the biographies' acts and the names ownership can say. Every chapter is a mission of the loop; every life ends at LAST.
 */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {CHAPTERS_LATE, dadInStreet, actAfterSay, ACTS, BIOS, bioMissionId} from '@/lib/life/hood/story/script'
import {BIO_ACTS} from '@/lib/life/hood/story/script/bio'
import {LATE_WORDS} from '@/lib/life/hood/story/script/words-late'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {hoodWord} from '@/lib/life/hood/words'
import {failOf} from '@/lib/life/hood/story/miss'
import {CHALLENGES} from '@/lib/life/hood/story/challenge/table'
import {accept, applyEffects, endDay, missionById, newLife, nextMissions, resolve} from '@/lib/life/hood/story/director'
import {startAt} from '@/lib/life/hood/story/play'
import {indicatorsFor} from '@/lib/life/hood/story/indicators'
import {QUESTS} from '@/lib/life/hood/story/tracks'
import {CAST_WHO} from '@/lib/life/hood/cast'
import {actDone, actInput, actResult, actStep, actTap, actWords, actMeter, newAct, type ActState} from '@/lib/life/hood/acts/acts'
import {extraIds} from '@/lib/life/hood/acts/registry'
import {SPOT, WALL, CROWD} from '@/lib/life/hood/acts/chapters2'
import type {StoryState} from '@/lib/life/hood/story/types'

const PERSONS = ['dad', 'mate', 'kiosk', 'neighbour'], PLACES = ['home', 'kiosk', 'corner', 'school', 'pitch', 'ground']
const NAMES = /Olympiacos|Petah|AEK|Panathinaikos|Atalanta|Celtic|Pauli|Partizan|Fenerbah|Raja|Zrinjski|Hapoel|Pogi|Kobi|Rachel|Rafi|Ofir|Batya/i
const NEW_ACTS = ['spot-the-shirt', 'shirt-rescue', 'banner-crew', 'penalty-wall', 'find-my-people'] as const

describe('F13–F32 and LAST', () => {
  it('play every scene of F13–F32 (F17’s lay-by too) and LAST.01–04, in order of age, never past sixty', () => {
    const scenes = CHAPTERS_LATE.flatMap(c => c.scenes)
    for (let f = 13; f <= 32; f++) for (const k of [1, 2, 3]) expect(scenes, `F${f}-S${k}`).toContain(`F${f}-S${k}`)
    expect(scenes).toContain('F17-S4')
    for (const id of ['LAST.01', 'LAST.02', 'LAST.03', 'LAST.04']) expect(scenes).toContain(id)
    for (let i = 1; i < CHAPTERS_LATE.length; i++) expect(CHAPTERS_LATE[i]!.age).toBeGreaterThanOrEqual(CHAPTERS_LATE[i - 1]!.age)
    for (const c of CHAPTERS_LATE) expect(c.age, c.id).toBeLessThanOrEqual(60)
    expect(CHAPTERS_LATE[0]!.after).toBe('f12-face')
  })

  for (const c of CHAPTERS_LATE) it(`${c.id}: a giver, two open ways, a complication, the last word, a fail kind, all in the street`, () => {
    const m = missionById(c.id)!
    expect(m.shared).toEqual(c.scenes)
    expect(CAST_WHO).toContain(c.giver[0]); expect(PERSONS).toContain(c.giver[1])
    expect(m.approaches.filter(a => !a.needs).length).toBeGreaterThanOrEqual(2)
    expect(m.approaches.length).toBeLessThanOrEqual(4)
    expect(m.complication!.choices.length).toBeGreaterThanOrEqual(2)
    expect(m.close!.choices.length).toBeGreaterThanOrEqual(2); expect(CAST_WHO).toContain(c.close!.who)
    const f = failOf(m)
    expect(['soft', 'none']).toContain(f.kind) // no MISSED IT: none of these stands on a dated archive night
    if (f.kind === 'soft') expect(m.approaches.some(a => { const ch = CHALLENGES[`${m.id}/${a.id}`]; return !!ch && ['sneak', 'carry', 'promise'].includes(ch.kind) }), c.id).toBe(true)
    // past childhood nothing runs on a clock
    for (const a of m.approaches) { const ch = CHALLENGES[`${m.id}/${a.id}`]; if (ch) expect(ch.kind, `${c.id}/${a.id}`).not.toBe('timed') }
    for (const a of m.approaches) for (const st of [...a.steps, m.converge]) { if (st.do === 'talk') expect(PERSONS).toContain(st.who); else expect(PLACES).toContain(st.at) }
    for (const v of c.verbs) expect(QUESTS).toContain(v)
    // after the empty seat only LAST is Dad's to give
    if (c.age >= 40 && !c.id.startsWith('last-')) for (const a of m.approaches) for (const st of [...a.steps, m.converge]) expect(st.do === 'talk' ? st.who : 'x', c.id).not.toBe('dad')
  })

  it('words for every key, short, with no year, score, club or real name', () => {
    for (const c of CHAPTERS_LATE) {
      const m = missionById(c.id)!
      const keys = [`story.m.${m.id}.title`, `story.m.${m.id}.offer`, `story.m.${m.id}.again`, `story.m.${m.id}.done`, `story.m.${m.id}.c`, `story.m.${m.id}.aftermath`, `story.m.${m.id}.z`,
        ...m.approaches.map(a => `story.m.${m.id}.a.${a.id}`), ...m.complication!.choices.map(x => `story.m.${m.id}.c.${x.id}`), ...m.close!.choices.map(x => `story.m.${m.id}.z.${x.id}`),
        ...[...m.approaches.flatMap(a => a.steps), m.converge].flatMap(s => s.do === 'talk' ? [s.say] : []),
        ...[...m.aftermath, ...m.close!.choices.flatMap(x => x.effects), ...m.complication!.choices.flatMap(x => x.effects), ...m.approaches.flatMap(a => a.effects)].flatMap(e => 'keep' in e ? [`story.keep.${e.keep}`] : 'flag' in e && /^promise:/.test(e.flag) ? [`story.promise.${e.flag.slice(8)}`] : 'flag' in e && /^owner:/.test(e.flag) ? [`story.keep.${e.flag.slice(6)}`] : [])]
      const f = failOf(m); if (f.kind !== 'none') keys.push(f.words, f.hint!)
      for (const k of keys) expect(k in STORY_WORDS, k).toBe(true)
    }
    for (const [k, v] of Object.entries(LATE_WORDS)) { expect(v, k).not.toMatch(/\b(19|20)\d\d\b/); expect(v, k).not.toMatch(/\b\d+\s*[-–]\s*\d+\b/); expect(v, k).not.toMatch(NAMES); expect(v.length, k).toBeLessThanOrEqual(170) }
  })

  it('ownership names the right person: the street’s own, or a role the indicator can say (Amit, Efi, the boy at the bus stop)', () => {
    for (const who of ['amit', 'efi', 'holder', 'child', 'partner', 'mum', 'elder']) expect(hoodWord(`hood.who.${who}`), who).not.toBe(`hood.who.${who}`)
    const m = missionById('f07-holder')!, s0 = newLife()
    const lent = applyEffects(s0, m.complication!.choices.find(c => c.id === 'dear')!.effects).state
    expect(indicatorsFor(s0, lent, m.id).some(i => i.kind === 'owner' && i.vars.who === 'holder')).toBe(true)
    const l = missionById('last-away')!
    const given = applyEffects(s0, l.close!.choices.find(c => c.id === 'give-ticket')!.effects).state
    expect(indicatorsFor(s0, given, l.id).some(i => i.kind === 'owner' && i.vars.who === 'dad')).toBe(true)
  })

  it('Dad: in the street before the empty seat, gone after it, and back for the last away day only', () => {
    expect(dadInStreet({})).toBe(true)
    expect(dadInStreet({'story:empty-seat': true})).toBe(false)
    expect(dadInStreet({'story:empty-seat': true, 'story:done:f32-road': true})).toBe(true)
    expect(dadInStreet({'story:empty-seat': true, 'story:done:f32-road': true, 'story:done:last-away': true})).toBe(false)
  })

  it('every life ends at the last away day: seeded random lives walk six to sixty, through F13–F32, into LAST', () => {
    for (let seed = 1; seed <= 6; seed++) {
      let s: StoryState = newLife(), r = seed * 7919
      const rnd = (n: number) => { r = (Math.imul(r, 1103515245) + 12345) >>> 0; return (r >>> 8) % n }
      for (let i = 0; i < 4000 && !s.done.includes('last-away'); i++) {
        const offers = nextMissions(s)
        expect(offers.length).toBeGreaterThan(0)
        const o = offers.find(x => x.mission.shared) ?? offers.find(x => x.why === 'main') ?? offers.find(x => x.why !== 'standing')
        if (!o) { s = endDay(s).state; continue }
        s = accept(s, o.mission.id, o.approaches[rnd(o.approaches.length)]!.id)
        if (o.mission.close) s = applyEffects(s, o.mission.close.choices[rnd(o.mission.close.choices.length)]!.effects).state
        s = resolve(s, o.mission.complication?.choices[rnd(o.mission.complication.choices.length)]!.id).state
      }
      for (const c of CHAPTERS_LATE) expect(s.done, `${seed} ${c.id}`).toContain(c.id)
      expect(s.flags['story:last-away-with-dad']).toBe(true)
      expect(s.keeps).toContain('the-last-away')
      expect(s.flags['promise:the-last-away']).toBe('kept')
    }
  })

  it('the stand can start at any late chapter on any club', () => {
    for (const [club, id] of [['celtic', 'f13-wage'], ['olympiacos', 'f22-left'], ['hapoel-tel-aviv', 'f30-tickets'], ['st-pauli', 'last-away']] as const) {
      const s = startAt(club, id)
      expect(nextMissions(s).some(o => o.mission.id === id), `${club} ${id}`).toBe(true)
    }
  })
})

const drag = (s: ActState, from: {x: number; y: number}, to: {x: number; y: number}, ms = 400, t0 = 0) => { actInput(s, {k: 'down', p: from, t: t0}); for (let i = 1; i <= 8; i++) actInput(s, {k: 'move', p: {x: from.x + (to.x - from.x) * i / 8, y: from.y + (to.y - from.y) * i / 8}, t: t0 + ms * i / 8}); return actInput(s, {k: 'up', p: to, t: t0 + ms}) }
const run = (s: ActState, sec: number) => { for (let i = 0; i < sec * 20; i++) actStep(s, 0.05) }

describe('the five new acts', () => {
  it('are registered, known to the story, and the tap way finishes each inside a minute with a kept result', () => {
    for (const id of NEW_ACTS) {
      expect(extraIds()).toContain(id); expect(ACTS).toContain(id)
      const s = newAct(id, {seed: 5})
      for (let i = 0; i < 1200 && !actDone(s); i++) { if (i % 10 === 0) actTap(s, {x: 0.5, y: 0.3}); actStep(s, 0.05) }
      expect(actDone(s), id).toBe(true)
      const r = actResult(s)
      expect(['clean', 'part']).toContain(r.grade)
      for (const k of Object.keys(r.flags)) expect(k).toMatch(/^script:/)
      expect(actMeter(s)).toBeGreaterThanOrEqual(0)
    }
  })

  it('spot the shirt: the loupe over each shirt, then a tap on the real one; a copy differs in exactly one detail', () => {
    const s = newAct('spot-the-shirt', {seed: 3}) as ActState & {shirts: {stripes: number; collar: string; badge: string}[]; real: number; found: boolean}
    const real = s.shirts[s.real]!
    for (const [i, sh] of s.shirts.entries()) if (i !== s.real) expect([sh.stripes !== real.stripes, sh.collar !== real.collar, sh.badge !== real.badge].filter(Boolean).length).toBe(1)
    for (const x of SPOT.x) { actInput(s, {k: 'down', p: {x, y: SPOT.y}, t: 0}); run(s, 0.8); actInput(s, {k: 'up', p: {x, y: SPOT.y}, t: 900}) }
    expect(s.looked.every(v => v > 0.6)).toBe(true)
    expect(s.done).toBe(false)
    actInput(s, {k: 'down', p: {x: SPOT.x[s.real]!, y: SPOT.y}, t: 0}); actInput(s, {k: 'up', p: {x: SPOT.x[s.real]!, y: SPOT.y}, t: 50})
    expect(s.found).toBe(true); expect(actResult(s)).toMatchObject({grade: 'clean', flags: {'script:kit:spotted': 'real'}})
  })

  it('shirt rescue: a gentle rub keeps the print, a hard one fades it; three folds finish it', () => {
    const gentle = newAct('shirt-rescue', {seed: 1}) as ActState & {print: number; phase: string}
    for (let k = 0; k < 12 && gentle.phase === 'scrub'; k++) drag(gentle, {x: 0.4, y: 0.5}, {x: 0.6, y: 0.5}, 900, k * 1000)
    expect(gentle.phase).toBe('fold'); expect(gentle.print).toBe(1)
    for (let k = 0; k < 3; k++) drag(gentle, {x: 0.2, y: 0.5}, {x: 0.7, y: 0.5})
    expect(actResult(gentle)).toMatchObject({grade: 'clean', flags: {'script:shirt:rescued': 'saved'}})
    const hard = newAct('shirt-rescue', {seed: 1}) as ActState & {print: number; phase: string}
    for (let k = 0; k < 12 && hard.phase === 'scrub'; k++) drag(hard, {x: 0.4, y: 0.5}, {x: 0.6, y: 0.5}, 40, k * 1000)
    expect(hard.print).toBeLessThan(0.8)
  })

  it('banner crew: a lift off the beat bounces, on the beat it goes up; holding level fills the meter', () => {
    const s = newAct('banner-crew', {seed: 2}) as ActState & {lifted: boolean; tilt: number; level: number}
    s.t = 1.2; drag(s, {x: 0.5, y: 0.8}, {x: 0.5, y: 0.5}); expect(s.lifted).toBe(false)
    s.t = 2.4; drag(s, {x: 0.5, y: 0.8}, {x: 0.5, y: 0.5}); expect(s.lifted).toBe(true)
    for (let i = 0; i < 600 && !s.done; i++) { actStep(s, 0.05); s.tilt = s.tilt * 0.2 } // a steady hand keeps leaning against the wind
    expect(actResult(s).grade).toBe('clean')
  })

  it('penalty wall: in the power band the ball goes where he aims; too hard sails high', () => {
    const s = newAct('penalty-wall', {seed: 4}) as ActState & {targets: {x: number; y: number}[]; hit: boolean[]; charge: number}
    const t = s.targets[0]!
    actInput(s, {k: 'down', p: t, t: 0}); s.charge = 0.7; actInput(s, {k: 'up', p: t, t: 10})
    expect(s.hit[0]).toBe(true)
    const t2 = s.targets[1]!
    actInput(s, {k: 'down', p: t2, t: 0}); s.charge = 1; actInput(s, {k: 'up', p: t2, t: 10})
    expect(s.hit[1]).toBe(false)
    expect(WALL.sweet[0]).toBeLessThan(WALL.sweet[1])
  })

  it('find my people: pan across the crowd and tap him; a tap on a stranger is a miss', () => {
    const s = newAct('find-my-people', {seed: 6}) as ActState & {who: {x: number; y: number}; view: number; found: boolean; misses: number}
    s.view = Math.min(CROWD.width - 1, Math.max(0, s.who.x - 0.5))
    actInput(s, {k: 'down', p: {x: 0.02, y: 0.95}, t: 0}); actInput(s, {k: 'up', p: {x: 0.02, y: 0.95}, t: 10})
    expect(s.misses).toBe(1)
    const p = {x: s.who.x - s.view, y: s.who.y}
    actInput(s, {k: 'down', p, t: 0}); actInput(s, {k: 'up', p, t: 10})
    expect(s.found).toBe(true)
  })

  it('the same seed, the same act; every word exists; no colour literal in the acts', () => {
    for (const id of NEW_ACTS) {
      expect(JSON.stringify(newAct(id, {seed: 9}))).toBe(JSON.stringify(newAct(id, {seed: 9})))
      for (const k of ['title', 'how', 'tap', 'meter', 'scene']) expect(`story.act.${id}.${k}` in STORY_WORDS, `${id}.${k}`).toBe(true)
      const w = actWords(newAct(id, {seed: 1})); expect(w.goal in STORY_WORDS, w.goal).toBe(true); expect(w.hint in STORY_WORDS, w.hint).toBe(true)
    }
    for (const k of ['story.act.shirt-rescue.goal.fold', 'story.act.shirt-rescue.hint.fold', 'story.act.banner-crew.goal.hold', 'story.act.banner-crew.hint.hold', 'story.act.spot-the-shirt.goal.look', 'story.act.penalty-wall.goal.power', 'story.act.find-my-people.goal.wave']) expect(k in STORY_WORDS, k).toBe(true)
    const src = readFileSync('lib/life/hood/acts/chapters2.ts', 'utf8')
    expect(src).not.toMatch(/#[0-9a-f]{3,8}\b/i); expect(src).not.toMatch(/rgba?\(/)
  })

  it('every biography’s small job opens a real act from its own step line', () => {
    for (const b of BIOS) {
      const m = missionById(bioMissionId(b.id))!
      const says = m.approaches.flatMap(a => a.steps).flatMap(s => s.do === 'talk' ? [s.say] : [])
      expect(says.some(k => actAfterSay(k)), b.id).toBe(true)
    }
    for (const a of Object.values(BIO_ACTS)) expect(ACTS).toContain(a)
  })

  it('every late act a chapter opens is a known act opened by one of its own step lines', () => {
    for (const c of CHAPTERS_LATE) for (const [say, act] of Object.entries(c.acts ?? {})) {
      expect(ACTS).toContain(act); expect(actAfterSay(say)).toBe(act)
      expect(c.ways.some(w => w.steps.some(st => st.do === 'talk' && st.say === say)), say).toBe(true)
    }
  })
})
