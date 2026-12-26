import {storyLook} from '@/lib/life/rush-render/human/storyLook'
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {lookFor, ROLE_OF, type LookPick} from '@/lib/life/hood/looks'
import {bannedColour, clubCloth} from '@/lib/life/rush-render/colour'

const INDEX = (JSON.parse(readFileSync('public/life/assets/manifest.json', 'utf8')) as {looks: {index: LookPick[]}}).looks.index

describe('LIFE · who wears what (lib/life/hood/looks.ts, the manifest the asset pipeline publishes)', () => {
  it('gives the story\'s own people to every club: the same face, hair and body (owner, 25.12.2026, rule life-one-face-every-club)', () => {
    for (const club of ['hapoel-tel-aviv', 'olympiacos', 'panathinaikos', 'celtic', 'zrinjski-mostar']) for (const decade of ['70s', '80s', '90s', '00s', '20s', null]) {
      expect(lookFor(INDEX, {role: 'father', club, decade})?.asset).toBe('look-hta-kobi')
      expect(lookFor(INDEX, {role: 'mother', club, decade})?.asset).toBe('look-hta-rachel')
      expect(lookFor(INDEX, {role: 'kiosk', club, decade})?.asset).toBe('look-hta-kiosk')
      expect(lookFor(INDEX, {role: 'friend', club, decade})?.asset).toBe('look-hta-ofir')
      expect(lookFor(INDEX, {role: 'neighbour', club, decade})?.asset).toBe('look-hta-neighbour')
      for (const age of [6, 8, 9, 12, 15, 18, 32]) expect(lookFor(INDEX, {role: 'hero', club, decade, age})?.asset).toBe(lookFor(INDEX, {role: 'hero', club: 'hapoel-tel-aviv', decade: '80s', age})?.asset)
    }
  })
  it('gives the club\'s colour to what was drawn in red, and never a colour the club does not show', () => {
    const pao = {p: '#00693c', no: (c: string) => bannedColour(c, {rivals: ['red'], policy: []})}
    for (const red of ['#c41e2a', '#902631', '#702538', '#c8102e', '#ae2733', '#86212c', '#92413d', '#9b3336']) {
      const got = clubCloth(red, pao.p, pao.no), n = parseInt(got.slice(1), 16)
      expect(pao.no(got), `${red} → ${got}`).toBe(false); expect(n >> 8 & 255, `${red} → ${got}`).toBeGreaterThan(n >> 16)
      expect(clubCloth(red, '#c8102e', () => false)).toBe(red)
    }
    for (const plain of ['#f1e4ce', '#253851', '#b8c5cb']) expect(clubCloth(plain, pao.p, pao.no)).toBe(plain)
    // white-and-black clubs: grey to white, never red
    expect(bannedColour(clubCloth('#c41e2a', '#111111', () => false), {rivals: ['red'], policy: []})).toBe(false)
  })
  it('lets the boy wear the look of his own age, never an older boy\'s when a younger one fits', () => {
    for (const [age, look] of [[6, 'look-hta-pogi-6'], [7, 'look-hta-pogi-6'], [8, 'look-hta-pogi-8'], [9, 'look-hta-pogi-8'], [12, 'look-hta-pogi-12'], [16, 'look-hta-pogi-15']] as const)
      expect(lookFor(INDEX, {role: 'hero', club: 'olympiacos', decade: '80s', age})?.asset).toBe(look)
  })
  it('still takes a role\'s archetype, in his decade\'s clothes, where none of ours holds it', () => {
    const plain = INDEX.filter(r => r.family === 'universal')
    expect(lookFor(plain, {role: 'father', club: 'olympiacos', decade: '90s'})?.asset).toBe('look-father-90s')
    expect(lookFor(plain, {role: 'father', club: 'celtic', decade: '20s'})?.asset).toBe('look-father-20s')
    expect(lookFor(plain, {role: 'father', club: 'celtic', decade: '70s'})?.decade).toBe('80s')
    expect(lookFor(plain, {role: 'hero', club: 'olympiacos', decade: '00s', age: 13})?.asset).toBe('look-hero-12-00s')
  })
  it('knows every person of the hood, and changes nobody it has no look for', () => {
    for (const id of ['dad', 'mate', 'kiosk', 'neighbour']) expect(lookFor(INDEX, {role: ROLE_OF[id]!, club: 'olympiacos', decade: '80s'}), id).not.toBeNull()
    expect(lookFor([], {role: 'father', club: 'olympiacos', decade: '80s'})).toBeNull()
    expect(ROLE_OF.stranger).toBeUndefined()
  })
  it('names only files the pipeline built', () => {
    for (const r of INDEX) expect(() => readFileSync(`public/life/assets/cast/${r.asset}.glb`), r.asset).not.toThrow()
  })
})

/** Law life-one-face-every-club: no place that makes the story's people may leave them without their own face and hair. */
describe('LIFE · his own face in every place he is seen', () => {
  for (const [file, what] of [['stage.ts', 'every street, at every club'], ['cine/cine.ts', 'every film']] as const) it(what, () => {
    const made = readFileSync(`lib/life/rush-render/${file}`, 'utf8').match(/createTroupe\(\{[^\n]*/g) ?? []
    expect(made.length).toBeGreaterThan(0); for (const m of made) expect(m).toContain('ownFaces: true')
  })
  it('the hero and Ofir keep it in the films when they are grown', () => {
    const film = readFileSync('lib/life/rush-render/cine/cine.ts', 'utf8'); expect(film).toContain("row.role === 'hero' ? 'hero' :"); expect(film).toContain("storyLook('mate', row.age")
    for (const age of [14, 23, 60]) expect(storyLook('mate', age, 'olympiacos', [])?.asset).toBe(age < 19 ? 'look-hta-ofir-teen' : 'look-hta-ofir-adult')
  })
})
