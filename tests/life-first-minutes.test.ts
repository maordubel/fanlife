import {describe, expect, it} from 'vitest'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'
import {HOOD_WORDS} from '@/lib/life/hood/words'
import {CALLS, callKeys, callsNow, chip, CHIP, MEET, meetFlag} from '@/lib/life/hood/meet'
import {FIRST, HOOKS} from '@/lib/life/hood/speech/staged-first'
import {STAGED} from '@/lib/life/hood/speech/staged'
import {nextMissions} from '@/lib/life/hood/story/director'
import {missionById} from '@/lib/life/hood/story'
import {startAt} from '@/lib/life/hood/story/play'
import {fits} from '@/lib/life/hood/speech/speech'

const people = [{id: 'mate', x: 0, z: 10}, {id: 'kiosk', x: 30, z: 0}, {id: 'dad', x: 1, z: 1}]
describe('LIFE · the first minutes are directed (rule life-first-minutes)', () => {
  it('every line of the first chapters is played in beats, face to face', () => {
    for (const club of ['hapoel-tel-aviv', 'panathinaikos']) {
      let s = startAt(club); const seen: string[] = []
      for (let i = 0; i < 11; i++) { const m = nextMissions(s)[0]!.mission; seen.push(m.id)
        expect(STAGED[`story.m.${m.id}.offer`], m.id).toBeTruthy()
        s = {...s, done: [...s.done, m.id], open: null, age: Math.max(s.age, m.age), flags: {...s.flags, [`story:done:${m.id}`]: true}} }
      expect(seen).toEqual(['one-ticket', 'first-noise', 'the-street-empties', 'open-radio', 'open-wall', 'half-a-loaf', 'm01-frequency', 'm02-left-foot', 'six-short', 'f01-drawer', 'f02-colour'])
    }
  })
  it('each meeting leaves a question, on its very last beat, for a chapter that is there', () => {
    const last = new Set(Object.values(FIRST).map(bs => bs[bs.length - 1]!.key))
    for (const [key, next] of Object.entries(HOOKS)) { expect(last.has(key), key).toBe(true); expect(missionById(next), next).toBeTruthy() }
  })
  it('he is called on his way, once, by whoever this chapter is about', () => {
    const o = {mission: 'first-noise', me: {x: 0, z: 0}, people, flags: {}, busy: false}
    expect(callsNow(o)).toEqual({who: 'mate', key: 'hood.meet.first-noise.mate', flag: 'meet:first-noise:mate'})
    expect(callsNow({...o, flags: {[meetFlag('first-noise', 'mate')]: true}})).toBeNull()
    // “For the radio? Quick!” is about an errand he has been sent on, not one nobody has told him of (30.12.2026)
    expect(callsNow({...o, taken: false})).toBeNull(); expect(callsNow({...o, taken: true})).not.toBeNull(); expect(callsNow({...o, mission: 'open-wall', taken: false})).not.toBeNull()
    expect(callsNow({...o, busy: true})).toBeNull(); expect(callsNow({...o, mission: 'derby'})).toBeNull()
    expect(callsNow({...o, me: {x: 0, z: 10 - MEET.near + 0.1}})).toBeNull()   // beside him the talk is already there
    expect(callsNow({...o, people: [{id: 'mate', x: 0, z: 10, from: {}}]})).toBeNull()   // he is walking over himself
  })
  it('every call is a chapter of the story, has its words in three languages and fits over a head', () => {
    for (const m of Object.keys(CALLS)) expect(missionById(m), m).toBeTruthy()
    for (const k of callKeys()) for (const t of [HOOD_WORDS, he, el] as Record<string, string>[]) { expect(t[k], k).toBeTruthy(); expect(fits(t[k]!), `${k}: ${t[k]}`).toBe(true) }
    expect(Object.keys(HOOD_WORDS).filter(k => k.startsWith('hood.meet.')).sort()).toEqual(callKeys().sort())
  })
  it('the ball goes up only after the foot has met it and never into the ground', () => {
    for (let t = 0; t < CHIP.every * 2; t += 0.02) { const c = chip(t); expect(c.y).toBeGreaterThan(0.1); expect(c.y).toBeLessThan(1.5) }
    expect(chip(CHIP.hit - 0.01).y).toBeCloseTo(0.11); expect(chip(CHIP.hit + CHIP.up / 2).y).toBeGreaterThan(1.2)
  })
})
