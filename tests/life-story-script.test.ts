/**
 * LIFE · the screenplay's shared chapters (OPEN, F01–F12) and the eight early biographies (rules life-story-watch,
 * life-missed-it-and-retry). Every chapter is a mission of the hood's loop: a giver, at least two ways always open, a
 * complication, the last word, one last step, a fail kind; words for every key; promise and ownership flags that the
 * indicators say; every path converges; no date or score anywhere (a date reaches the story only through the archive).
 */
import {FIRST_DAY} from '@/lib/life/hood/story/first-day'
import {describe, expect, it} from 'vitest'
import {CHAPTERS, SCRIPT_MISSIONS, BIOS, BIO_MISSIONS, actAfterSay, biosOf, leaningsOf, opensOf, bioMissionId, ACTS} from '@/lib/life/hood/story/script'
import {SCRIPT_WORDS} from '@/lib/life/hood/story/script/words'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {failOf} from '@/lib/life/hood/story/miss'
import {accept, applyEffects, missionById, newLife, nextMissions, resolve, endDay} from '@/lib/life/hood/story/director'
import {startAt} from '@/lib/life/hood/story/play'
import {indicatorsFor} from '@/lib/life/hood/story/indicators'
import {plugAct} from '@/lib/life/hood/acts3d/plugs'
import {QUESTS} from '@/lib/life/hood/story/tracks'
import {CAST_WHO} from '@/lib/life/hood/cast'
import {remembered} from '@/lib/life/hood/story/remember'
import type {StoryState} from '@/lib/life/hood/story/types'

const PERSONS = ['dad', 'mate', 'kiosk', 'neighbour'], PLACES = ['home', 'kiosk', 'corner', 'school', 'pitch', 'ground']
const CLUB = /Olympiacos|Petah|AEK|Panathinaikos|Atalanta|Celtic|Pauli|Partizan|Fenerbah|Raja|Zrinjski|Hapoel|Pogi|Kobi|Rachel/i

describe('the shared chapters', () => {
  it('play OPEN.02–04 and every scene of F01–F12, in order of age', () => {
    const scenes = CHAPTERS.flatMap(c => c.scenes)
    for (const id of ['OPEN.02', 'OPEN.03', 'OPEN.04']) expect(scenes).toContain(id)
    for (let f = 1; f <= 12; f++) for (const k of [1, 2, 3]) expect(scenes, `F${f}-S${k}`).toContain(`F${String(f).padStart(2, '0')}-S${k}`)
    for (let i = 1; i < CHAPTERS.length; i++) expect(CHAPTERS[i]!.age).toBeGreaterThanOrEqual(CHAPTERS[i - 1]!.age)
  })

  for (const c of CHAPTERS) it(`${c.id}: a giver, two open ways, a complication, the last word, a fail kind, all in the street`, () => {
    const m = missionById(c.id)!
    expect(m.shared).toEqual(c.scenes)
    expect(CAST_WHO).toContain(c.giver[0]); expect(PERSONS).toContain(c.giver[1]); expect(m.giver).toBe(c.giver[1])
    expect(m.approaches.filter(a => !a.needs).length).toBeGreaterThanOrEqual(2)
    expect(m.approaches.length).toBeLessThanOrEqual(4)
    expect(m.complication!.choices.length).toBeGreaterThanOrEqual(2)
    if (c.scenes.some(s => s.startsWith('F'))) { expect(m.close?.choices.length).toBeGreaterThanOrEqual(2); expect(CAST_WHO).toContain(c.close!.who) }
    expect(['missed-moment', 'soft', 'none']).toContain(failOf(m).kind)
    // a match moment only where he stands at the ground for the night itself
    if (c.fail === 'missed-moment') expect(c.place).toBe('ground')
    for (const a of m.approaches) for (const st of [...a.steps, m.converge]) { if (st.do === 'talk') expect(PERSONS).toContain(st.who); else expect(PLACES).toContain(st.at) }
    for (const v of c.verbs) expect(QUESTS).toContain(v)
    expect(['slow', 'fast']).toContain(c.mood)
    // what stays: the Box, or flags a later chapter reads
    expect(m.aftermath.length + (m.close?.choices.length ?? 0)).toBeGreaterThan(0)
  })

  it('words for every key, short, with no year, score, club or real name', () => {
    for (const m of SCRIPT_MISSIONS) {
      const keys = [`story.m.${m.id}.title`, `story.m.${m.id}.offer`, `story.m.${m.id}.again`, `story.m.${m.id}.done`, `story.m.${m.id}.c`, `story.m.${m.id}.aftermath`,
        ...m.approaches.map(a => `story.m.${m.id}.a.${a.id}`), ...m.complication!.choices.map(c => `story.m.${m.id}.c.${c.id}`),
        ...(m.close ? [`story.m.${m.id}.z`, ...m.close.choices.map(c => `story.m.${m.id}.z.${c.id}`)] : []),
        ...[...m.approaches.flatMap(a => a.steps), m.converge].flatMap(s => s.do === 'talk' ? [s.say] : []),
        ...[...m.aftermath, ...(m.close?.choices ?? []).flatMap(c => c.effects), ...m.complication!.choices.flatMap(c => c.effects)].flatMap(e => 'keep' in e ? [`story.keep.${e.keep}`] : 'flag' in e && /^promise:/.test(e.flag) ? [`story.promise.${e.flag.slice(8)}`] : 'flag' in e && /^owner:/.test(e.flag) ? [`story.keep.${e.flag.slice(6)}`] : [])]
      const f = failOf(m); if (f.kind !== 'none') keys.push(f.words, f.hint!)
      for (const k of keys) expect(k in STORY_WORDS, k).toBe(true)
    }
    for (const [k, v] of Object.entries(SCRIPT_WORDS)) {
      expect(v, k).not.toMatch(/\b(19|20)\d\d\b/); expect(v, k).not.toMatch(/\b\d+\s*[-–]\s*\d+\b/); expect(v, k).not.toMatch(CLUB); expect(v.length, k).toBeLessThanOrEqual(170)
    }
  })

  it('opens for every life, every club, in order: the drawer only after the wall, the next only after the one before', () => {
    expect(nextMissions(newLife()).map(o => o.mission.id)).toEqual(['one-ticket'])
    const life = {...newLife(), done: [...FIRST_DAY], flags: Object.fromEntries(FIRST_DAY.map(id => [`story:done:${id}`, true]))}
    expect(nextMissions(life).some(o => o.mission.id === 'open-wall')).toBe(true)
    expect(nextMissions(life).some(o => o.mission.id === 'f01-drawer')).toBe(false)
    // first among the small jobs
    const sides = nextMissions(life).filter(o => o.why === 'side')
    expect(sides[0]!.mission.shared).toBeTruthy()
    for (const id of ['f01-drawer', 'f06-envelope', 'f09-place', 'f12-face']) {
      const s = startAt('celtic', id)
      expect(nextMissions(s).some(o => o.mission.id === id), id).toBe(true)
    }
  })

  it('the last word lands promises and ownership the indicators say ("Promise recorded", "… is his now")', () => {
    const m = missionById('f01-drawer')!, s0 = newLife()
    const made = applyEffects(s0, m.close!.choices.find(c => c.id === 'tomorrow')!.effects).state
    const ind = indicatorsFor(s0, made, m.id)
    expect(ind.some(i => i.kind === 'promise' && i.key === 'hood.ind.promise.made')).toBe(true)
    // kept in the next chapter's aftermath, only when it was made
    const f2 = missionById('f02-colour')!
    const kept = applyEffects(made, f2.aftermath).state
    expect(kept.flags['promise:show-again']).toBe('kept')
    expect(applyEffects(s0, f2.aftermath).state.flags['promise:show-again']).toBeUndefined()
    const f6 = missionById('f06-envelope')!
    const given = applyEffects(s0, f6.close!.choices.find(c => c.id === 'double')!.effects).state
    expect(indicatorsFor(s0, given, f6.id).some(i => i.kind === 'owner' && i.vars.who === 'mate')).toBe(true)
  })

  it('every path converges: random lives through every chapter always end it and are offered the next', () => {
    for (let seed = 1; seed <= 12; seed++) {
      let s: StoryState = newLife(), r = seed
      const rnd = (n: number) => { r = (r * 1103515245 + 12345) % 2147483648; return r % n }
      for (let i = 0; i < 400 && !s.done.includes('f12-face'); i++) {
        const offers = nextMissions(s)
        expect(offers.length).toBeGreaterThan(0)
        const o = offers.find(x => x.mission.shared) ?? offers.find(x => x.why === 'main') ?? offers.find(x => x.why !== 'standing')
        if (!o) { s = endDay(s).state; continue }
        const a = o.approaches[rnd(o.approaches.length)]!
        s = accept(s, o.mission.id, a.id)
        const m = o.mission
        if (m.close) s = applyEffects(s, m.close.choices[rnd(m.close.choices.length)]!.effects).state
        s = resolve(s, m.complication?.choices[rnd(m.complication.choices.length)]!.id).state
      }
      expect(s.done, `seed ${seed}`).toContain('f12-face')
      for (const c of CHAPTERS) expect(s.done, `${seed} ${c.id}`).toContain(c.id)
    }
  })

  it('said back later: what he did at seven changes a line at nine and at sixteen', () => {
    const s = {flags: {'script:F01:place': 'kept'}, keeps: []}
    expect(remembered(s, 'story.m.f02-colour.offer')).toBe('story.m.f02-colour.offer.kept')
    expect(remembered(s, 'story.m.f09-place.offer')).toBe('story.m.f09-place.offer.kept')
    expect('story.m.f09-place.offer.kept' in STORY_WORDS).toBe(true)
  })

  it('every act a chapter opens is a known act, opened by one of its own step lines', () => {
    for (const c of CHAPTERS) for (const [say, act] of Object.entries(c.acts ?? {})) {
      expect(ACTS.includes(act) || !!plugAct(act), act).toBe(true)
      expect(actAfterSay(say)).toBe(act)
      expect(c.ways.some(w => w.steps.some(st => st.do === 'talk' && st.say === say)), say).toBe(true)
    }
    expect(actAfterSay('story.s.nothing')).toBeNull()
  })
})

describe('the eight early biographies', () => {
  it('eight beats, each opened only by its lean, recorded once with what it opens later', () => {
    expect(BIOS.map(b => b.code)).toEqual(['BIO-01', 'BIO-02', 'BIO-03', 'BIO-04', 'BIO-05', 'BIO-06', 'BIO-07', 'BIO-08'])
    for (const b of BIOS) {
      const id = bioMissionId(b.id), m = missionById(id)!
      expect(m.approaches.filter(a => !a.needs).length).toBeGreaterThanOrEqual(2)
      const life = {...newLife(), age: Math.max(6, b.age)}
      expect(nextMissions(life).some(o => o.mission.id === id), id).toBe(false)
      const leaning = {...life, flags: {[`bio:lean:${b.id}`]: true}}
      expect(leaningsOf(leaning)).toEqual([b.id])
      expect(nextMissions(leaning).some(o => o.mission.id === id), id).toBe(true)
      const lived = resolve(accept(leaning, id, m.approaches[0]!.id)).state
      expect(biosOf(lived)).toEqual([b.id]); expect(lived.flags[`bio:${b.id}`]).toBe(b.code)
      for (const o of b.opens) expect(lived.flags[`bio:opens:${o}`], o).toBe(true)
      expect(opensOf(lived)).toEqual([...new Set(b.opens)])
      expect(nextMissions(lived).some(o => o.mission.id === id)).toBe(false)
    }
    expect(BIO_MISSIONS.length).toBe(8)
  })

  it('the early choices lean a life: every biography is reachable from OPEN–F12', () => {
    const leans = new Set(CHAPTERS.flatMap(c => [...c.ways.flatMap(w => w.fx ?? []), ...c.turn.flatMap(t => t.fx ?? []), ...(c.close?.choices ?? []).flatMap(t => t.fx ?? [])]).flatMap(e => 'flag' in e && e.flag.startsWith('bio:lean:') ? [e.flag.slice(9)] : []))
    for (const b of BIOS) expect(leans, b.id).toContain(b.id)
  })
})
