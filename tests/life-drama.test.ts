/**
 * LIFE · the hood — the RESTORATION (story/drama, GOLD EXTRA 17.12.2026): THE WORKER's people and conversations back in
 * the open neighbourhood. Every drama is sourced, playable, worded, leaves two ways open, keeps its giver in his years,
 * never claims a night he did not live, and THE WORKER's own adult screenplay stays on THE WORKER's club.
 */
import {IN_WORLD} from '@/lib/life/hood/acts3d'
import {describe, expect, it} from 'vitest'
import {DRAMAS, condOk, dramaChoose, dramaFor, dramaKeys, dramaScript, dramaStay, openChoices, dramaFlag} from '@/lib/life/hood/story/drama'
import {RESTORE} from '@/lib/life/hood/story/drama/restore'
import {ARCS_YOUNG} from '@/lib/life/hood/story/drama/arcs-young'
import {ARCS_GROWN} from '@/lib/life/hood/story/drama/arcs-grown'
import {WORKER_ADULT} from '@/lib/life/hood/story/drama/worker-adult'
import {WORKER_NIGHT_SCENES} from '@/lib/life/hood/story/drama'
import {CAST_BOOK, castEntry} from '@/lib/life/hood/castBook'
import {ACTS} from '@/lib/life/hood/story/script/types'
import {BRIDGE_IDS} from '@/lib/life/hood/film'
import {hoodWord} from '@/lib/life/hood/words'
import {storyWord} from '@/lib/life/hood/story/words'
import {applyEffects, newLife} from '@/lib/life/hood/story/director'
import {LIFE_MISSIONS} from '@/lib/life/hood/story/stages'

const STREET = ['dad', 'mate', 'kiosk', 'neighbour']
const st = (o: Partial<ReturnType<typeof newLife>> = {}) => ({...newLife(), ...o})

describe('every drama', () => {
  it('has a unique id', () => { expect(new Set(DRAMAS.map(d => d.id)).size).toBe(DRAMAS.length) })
  for (const d of DRAMAS) it(`${d.id}: sourced, given by somebody who is there, worded, two ways open`, () => {
    expect(d.origin.length).toBeGreaterThan(0)
    expect(d.from).toBeLessThanOrEqual(d.to); expect(d.from).toBeGreaterThanOrEqual(6); expect(d.to).toBeLessThanOrEqual(48)
    const c = castEntry(d.who)
    expect(STREET.includes(d.who) || d.who === 'home' || !!c, d.who).toBe(true)
    // a person of the cast book gives a drama only in his own years
    if (c) { expect(d.from, `${d.id} from`).toBeGreaterThanOrEqual(c.from); expect(d.to, `${d.id} to`).toBeLessThanOrEqual(c.to) }
    expect(d.choices.length).toBeGreaterThanOrEqual(2)
    // whatever he holds, two ways are always open (a choice he cannot afford is offered as its own short)
    expect(openChoices(d, st({money: 0, age: d.from})).length).toBeGreaterThanOrEqual(2)
    for (const ch of d.choices) {
      if (ch.act) expect([...ACTS, ...IN_WORLD] as readonly string[]).toContain(ch.act)
      if (ch.bridge) expect(BRIDGE_IDS).toContain(ch.bridge)
      expect(ch.note.length).toBeGreaterThan(2)
    }
    for (const k of dramaKeys(d)) expect(hoodWord(k), k).not.toBe(k)
    for (const ch of d.choices) for (const f of ch.fx ?? []) if ('keep' in f) expect(storyWord(`story.keep.${f.keep}`)).not.toBe(`story.keep.${f.keep}`)
    // a chapter's night, or (THE WORKER's scenes about one real night) the scene's own row in the club layer
    if (d.night) expect(LIFE_MISSIONS.some(m => m.id === d.night) || (WORKER_NIGHT_SCENES.includes(d.id) && d.night === d.id)).toBe(true)
  })
})

describe('the restored people', () => {
  it('the elder at the gate meets him first at the gate, and is memory after twenty-two', () => {
    expect(dramaFor({who: 'barry', club: 'olympiacos', state: st({age: 8})})?.id).toBe('gx-bar-01')
    expect(castEntry('barry')!.to).toBe(22)
    expect(DRAMAS.filter(d => d.who === 'barry').every(d => d.to <= 22)).toBe(true)
  })
  it('the man with the bus list has a body, a local name, and is memory after twenty-two', () => {
    const o = castEntry('organiser')!
    expect(o.to).toBe(22); expect(o.at).toBe('station')
    expect(dramaFor({who: 'organiser', club: 'panathinaikos', state: st({age: 15})})?.id).toBe('gx-mic-01')
  })
  it('the record keeper reaches the closed entrance at twenty-eight', () => {
    expect(castEntry('soko')!.to).toBeGreaterThanOrEqual(28)
    expect(DRAMAS.find(d => d.id === 'gx-sok-04')!.to).toBe(28)
  })
  it('amit and efi stay for a life, as THE WORKER has them', () => { expect(castEntry('amit')!.to).toBe(48); expect(castEntry('efi')!.to).toBe(48) })
  it('no money is never the same as paying: the short bus is radio, not a seat', () => {
    const d = DRAMAS.find(x => x.id === 'gx-mic-01')!, poor = st({age: 15, money: 0}), rich = st({age: 15, money: 9})
    expect(openChoices(d, poor).find(x => x.c.id === 'pay')!.short).toBe(true)
    const a = dramaChoose(d, 'pay', true, poor)!, b = dramaChoose(d, 'pay', false, rich)!
    expect(a.fx.some(f => 'money' in f)).toBe(false); expect(b.fx.some(f => 'money' in f && f.money < 0)).toBe(true)
    expect(a.fx.some(f => 'flag' in f && f.flag === 'pres:gx-mic-01' && f.v === 'inside')).toBe(false)
  })
  it('a drama is lived once, and the person greets him after with what stayed', () => {
    const d = DRAMAS.find(x => x.id === 'gx-bar-01')!, s0 = st({age: 8}), o = dramaChoose(d, 'nobody', false, s0)!
    const s1 = applyEffects(s0, o.fx).state
    expect(s1.flags[dramaFlag('gx-bar-01')]).toBe('nobody')
    expect(dramaFor({who: 'barry', club: 'celtic', state: s1, any: true})?.id ?? null).not.toBe('gx-bar-01')
    expect(dramaStay('barry', s1.flags)).toBe('dr.gx-bar-01.c.nobody.stay')
  })
  it('one drama a person a week', () => {
    const d = DRAMAS.find(x => x.id === 'gx-bar-01')!, s0 = st({age: 8, week: 3}), s1 = applyEffects(s0, dramaChoose(d, 'dad', false, s0)!.fx).state
    expect(dramaFor({who: 'barry', club: 'celtic', state: {...s1, age: 12, flags: {...s1.flags}}})).toBeNull()
  })
})

describe('club by club', () => {
  it('THE WORKER’s adult screenplay is all there (114 scenes) and plays on THE WORKER’s club only', () => {
    expect(WORKER_ADULT).toHaveLength(114)
    expect(WORKER_ADULT.every(d => d.club === 'hapoel-tel-aviv')).toBe(true)
    expect(dramaFor({who: 'dad', club: 'olympiacos', state: st({age: 22})})).toBeNull()
    expect(dramaFor({who: 'rachel', club: 'hapoel-tel-aviv', state: st({age: 22, flags: {'scene:cb-rachel': 'keep-it'}})})?.id).toBe('w-b00'); expect(dramaFor({who: 'dad', club: 'hapoel-tel-aviv', state: st({age: 22})})?.id).toBe('w-b01')
  })
  it('the dramas written for every club name no club, no place and no person of THE WORKER', () => {
    const banned = /Hapoel|Ussishkin|Bloomfield|Gate 7|Gate Seven|Michel|Barry|Soko|Pogi|Kobi|Rachel|Ofir|Tel Aviv|Jaffa|shekel/
    for (const d of [...RESTORE, ...ARCS_YOUNG, ...ARCS_GROWN]) for (const k of dramaKeys(d)) expect(hoodWord(k), `${d.id} ${k}`).not.toMatch(banned)
  })
  it('a life walked through: every person’s dramas open in order and each leaves its flag', () => {
    for (const club of ['hapoel-tel-aviv', 'panathinaikos']) {
      let s = st({money: 3})
      const people = [...new Set(DRAMAS.map(d => d.who))]
      let lived = 0
      for (let age = 6; age <= 48; age++) {
        s = {...s, age, week: age * 52, money: s.money + 2}
        for (const who of people) {
          // the cast book's own meeting first (scene:cb-<id>), as the street plays it
          if (castEntry(who) && !s.flags[`scene:cb-${who}`] && !DRAMAS.some(d => d.who === who && d.first)) s = {...s, flags: {...s.flags, [`scene:cb-${who}`]: castEntry(who)!.picks[0]!.id}}
          const d = dramaFor({who, club, state: s, any: true}); if (!d) continue
          expect(condOk(s, d.needs)).toBe(true)
          const sc = dramaScript(d, s); expect(sc.nodes[sc.start]).toBeTruthy()
          const ch = openChoices(d, s)[0]!, o = dramaChoose(d, ch.c.id, ch.short, s)!
          s = applyEffects(s, o.fx).state; lived++
          expect(s.flags[dramaFlag(d.id)]).toBeTruthy()
        }
      }
      expect(lived, club).toBeGreaterThan(club === 'hapoel-tel-aviv' ? 120 : 40)
    }
  })
  it('the cast book holds the organiser with every club’s local name', () => { expect(CAST_BOOK.some(c => c.id === 'organiser')).toBe(true) })
})
