/**
 * LIFE · the GOLD production bible: all 448 source ids are played, and the 34 new modules (MD01–MD24, UL01–UL10) keep the
 * bible's binding lines — elective, honest witness, exact custody, an ultras route that rewards nobody for harm.
 */
import {describe, expect, it} from 'vitest'
import {BIBLE_IDS, SEQUENCES, coverage, missionFor} from '@/lib/life/hood/gold/coverage'
import {MODULES, MODULE_BY_SOURCE, UL_RECORD} from '@/lib/life/hood/story/script'
import {MODULE_WORDS} from '@/lib/life/hood/story/script/words-modules'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {CHALLENGES} from '@/lib/life/hood/story/challenge/table'
import {failOf} from '@/lib/life/hood/story/miss'
import {QUESTS} from '@/lib/life/hood/story/tracks'
import {CAST_WHO} from '@/lib/life/hood/cast'
import {applyEffects, holds, missionById, newLife} from '@/lib/life/hood/story/director'
import type {Effect} from '@/lib/life/hood/story/types'

const PERSONS = ['dad', 'mate', 'kiosk', 'neighbour'], PLACES = ['home', 'kiosk', 'corner', 'school', 'pitch', 'ground']
const NAMES = /Olympiacos|Petah|AEK|Panathinaikos|Atalanta|Celtic|Pauli|Partizan|Fenerbah|Raja|Zrinjski|Hapoel|Pogi|Kobi|Rachel|Rafi|Ofir|Batya|Barry|Amit|Melamed|Shani/i
const flagsOf = (fx: readonly Effect[]) => fx.flatMap(e => 'flag' in e ? [e.flag] : [])

describe('GOLD coverage', () => {
  it('the bible lists 448 ids: 414 source missions and 34 modules', () => {
    expect(BIBLE_IDS).toHaveLength(448)
    expect(BIBLE_IDS.filter(b => b.kind === 'module')).toHaveLength(34)
    expect(new Set(BIBLE_IDS.map(b => b.id)).size).toBe(448)
  })
  it('every bible id is played by a mission of the game', () => {
    const c = coverage()
    expect(c.missing, c.missing.join(', ')).toEqual([])
    expect(c.played).toBe(448)
  })
  it('every module id maps to exactly one module chapter', () => {
    for (let i = 1; i <= 24; i++) { const id = `MD${String(i).padStart(2, '0')}`; expect(MODULE_BY_SOURCE[id], id).toBeTruthy(); expect(missionFor(id)).toBe(MODULE_BY_SOURCE[id]) }
    for (let i = 1; i <= 10; i++) { const id = `UL${String(i).padStart(2, '0')}`; expect(MODULE_BY_SOURCE[id], id).toBeTruthy() }
    expect(MODULES).toHaveLength(34)
  })
})

describe('GOLD authored sequences', () => {
  it('G01–G14 are each played by real missions', () => {
    for (let i = 1; i <= 14; i++) { const g = `G${String(i).padStart(2, '0')}`; expect(SEQUENCES[g]?.length, g).toBeGreaterThan(0); for (const id of SEQUENCES[g]!) expect(missionById(id), `${g} → ${id}`).toBeTruthy() }
  })
})

describe('GOLD modules', () => {
  for (const c of MODULES) it(`${c.id}: elective, staged in the street, words for every key`, () => {
    const m = missionById(c.id)!
    expect(m, c.id).toBeTruthy()
    expect(m.kind).toBe('side')
    expect(CAST_WHO).toContain(c.giver[0]); expect(PERSONS).toContain(c.giver[1])
    expect(m.approaches.filter(a => !a.needs).length, 'two ways always open').toBeGreaterThanOrEqual(2)
    expect(m.approaches.length).toBeLessThanOrEqual(4)
    expect(m.complication!.choices.length).toBeGreaterThanOrEqual(2)
    for (const a of m.approaches) for (const st of [...a.steps, m.converge]) { if (st.do === 'talk') expect(PERSONS).toContain(st.who); else expect(PLACES).toContain(st.at) }
    for (const v of c.verbs) expect(QUESTS).toContain(v)
    const f = failOf(m)
    expect(f.kind, 'no MISSED IT: no module stands on a dated archive night').not.toBe('missed-moment')
    if (f.kind === 'soft') expect(m.approaches.some(a => !!CHALLENGES[`${m.id}/${a.id}`]), 'a soft fail has a way that can slip').toBe(true)
    const keys = [`story.m.${m.id}.title`, `story.m.${m.id}.offer`, `story.m.${m.id}.again`, `story.m.${m.id}.done`, `story.m.${m.id}.c`, `story.m.${m.id}.aftermath`,
      ...m.approaches.map(a => `story.m.${m.id}.a.${a.id}`), ...m.complication!.choices.map(x => `story.m.${m.id}.c.${x.id}`),
      ...(m.close ? [`story.m.${m.id}.z`, ...m.close.choices.map(x => `story.m.${m.id}.z.${x.id}`)] : []),
      ...[...m.approaches.flatMap(a => a.steps), m.converge].flatMap(st => st.do === 'talk' ? [st.say] : []),
      ...[...m.aftermath, ...(m.close?.choices ?? []).flatMap(x => x.effects), ...m.complication!.choices.flatMap(x => x.effects), ...m.approaches.flatMap(a => a.effects)].flatMap(e => 'keep' in e ? [`story.keep.${e.keep}`] : 'flag' in e && /^promise:/.test(e.flag) ? [`story.promise.${e.flag.slice(8)}`] : 'flag' in e && /^owner:/.test(e.flag) ? [`story.keep.${e.flag.slice(6)}`] : [])]
    if (f.kind !== 'none') keys.push(f.words, f.hint!)
    for (const k of keys) expect(k in STORY_WORDS, k).toBe(true)
  })

  it('words are ours: short, no year, no score, no club, no cast name', () => {
    for (const [k, v] of Object.entries(MODULE_WORDS)) {
      expect(v, k).not.toMatch(/\b(19|20)\d\d\b/); expect(v, k).not.toMatch(/\b\d+\s*[-–]\s*\d+\b/); expect(v, k).not.toMatch(NAMES); expect(v.length, k).toBeLessThanOrEqual(170)
    }
  })

  it('a witness is written only by a way that was there: leaving early or being told never says "saw"', () => {
    for (const id of ['md12-back', 'md07-flag', 'md15-last-stretch']) {
      const m = missionById(id)!
      for (const a of m.approaches) {
        const f = flagsOf(a.effects)
        if (f.some(x => x.endsWith(':second-hand'))) expect(f.some(x => /:saw$/.test(x)), `${id}/${a.id}`).toBe(false)
      }
      expect(m.approaches.some(a => flagsOf(a.effects).some(x => x.endsWith(':second-hand'))), id).toBe(true)
    }
  })

  it('the matchday modules are lived at the ground on matchday, the local game on the pitch, in the screenplay’s order', () => {
    for (const c of MODULES.filter(x => /^md(0[1-9]|1[0-8])-/.test(x.id))) { expect(c.place, c.id).toBe('ground'); expect(c.day, c.id).toBe('matchday') }
    for (const c of MODULES.filter(x => /^md2[0-4]-/.test(x.id))) expect(c.place, c.id).toBe('pitch')
    const byId = new Map(MODULES.map(c => [c.id, c]))
    for (const c of MODULES) if (c.after && byId.has(c.after)) expect(c.age, c.id).toBeGreaterThanOrEqual(byId.get(c.after)!.age)
    expect(byId.get('md01-turnstile')!.after).toBe('the-way-in') // the first time in comes first
  })

  it('custody is exact: the team shirt is kept only if he asked and was told yes', () => {
    const m = missionById('md24-shirt-after')!
    const keep = m.complication!.choices.find(x => x.id === 'keep')!
    const returned = applyEffects(newLife(), [...m.approaches.find(a => a.id === 'return')!.effects, ...keep.effects]).state
    expect(returned.keeps).not.toContain('team-shirt')
    const asked = applyEffects(newLife(), [...m.approaches.find(a => a.id === 'ask')!.effects, ...keep.effects]).state
    expect(asked.keeps).toContain('team-shirt')
  })

  it('the ultras route rewards nobody for harm: no money, no keep, no rep on an involved way', () => {
    for (const c of MODULES.filter(x => x.id.startsWith('ul'))) {
      const m = missionById(c.id)!
      for (const a of m.approaches) if (flagsOf(a.effects).includes(UL_RECORD)) {
        for (const e of a.effects) { expect('money' in e, `${c.id}/${a.id}`).toBe(false); expect('keep' in e, `${c.id}/${a.id}`).toBe(false); expect('rep' in e && (e as {rep: number}).rep > 0, `${c.id}/${a.id}`).toBe(false) }
      }
    }
  })

  it('the old story comes back only to a man who has one; the gate turns him away only then', () => {
    const ul10 = missionById('ul10-interview')!
    const clean = {...newLife(), age: 32, flags: {'story:done:ul09-split': true}}
    expect(holds(clean, ul10.needs)).toBe(false)
    expect(holds({...clean, flags: {...clean.flags, [UL_RECORD]: 'wall'}}, ul10.needs)).toBe(true)
    const gate = missionById('ul06-gate')!
    const open = (s: typeof clean) => gate.approaches.filter(a => holds(s, a.needs)).map(a => a.id)
    expect(open(clean)).toContain('in'); expect(open(clean)).not.toContain('review')
    const rec = {...clean, flags: {...clean.flags, [UL_RECORD]: 'shove'}}
    expect(open(rec)).toContain('review'); expect(open(rec)).not.toContain('in')
  })
})
