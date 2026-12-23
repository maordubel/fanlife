import {describe, expect, it} from 'vitest'
import {readFileSync} from 'node:fs'
import {storyOrder} from '@/lib/life/hood/story/story-order'
import {wayAct} from '@/lib/life/hood/story/way-acts'
import {isSprayWall, wallDue, TEEN_WALL} from '@/lib/life/hood/story/tracks/wall'
import {afterLines} from '@/lib/life/hood/story/remember'
import {CREW_GAMES, CREW_FITS, PARK_SHIFT, askKey, crewOffers, type CrewGame} from '@/lib/life/hood/story/crew-offers'
import {ALL_ROOMS} from '@/lib/life/hood/places/venue'
import {HOOD_WORDS} from '@/lib/life/hood/words'
import {ARC_WORDS} from '@/lib/life/hood/story/arc-words'
import {newLife} from '@/lib/life/hood/story/director'

const PILOTS = ['hapoel-tel-aviv', 'panathinaikos']
type Met = {game: CrewGame; plan: string; age: number; place: string}
/** every game the crew offers along one pilot's whole life, exactly as the street asks (HoodHost: mission, way, act, place, age) */
const life = (club: string): Met[] => storyOrder(club).flatMap(m => m.approaches.flatMap(a =>
  crewOffers({id: m.id, way: a.id, place: m.place, act: wayAct(m, a.id)?.act ?? null, age: m.age, quiz: true}).map(game => ({game, plan: `${m.id}/${a.id}`, age: m.age, place: m.place}))))

describe('LIFE · what the crew asks of him (mini-games wave 0)', () => {
  for (const club of PILOTS) {
    it(`${club}: every game is met somewhere in the real story`, () => {
      const met = new Set(life(club).map(x => x.game))
      expect(CREW_GAMES.filter(g => !met.has(g))).toEqual(['care'])
    })
    it(`${club}: an offer is true to his age and to the place`, () => {
      for (const x of life(club)) {
        expect(x.age, x.plan).toBeGreaterThanOrEqual(CREW_FITS[x.game].ages[0])
        if (x.game === 'march') expect(['ground', 'corner'], x.plan).toContain(x.place)
        if (x.game === 'drum' || x.game === 'quiz') expect(x.place, x.plan).toBe('ground')
        if (x.game === 'convoy') expect(x.age, x.plan).toBeGreaterThanOrEqual(18)
      }
    })
    it(`${club}: the corner wall is sprayed in his life, from the mission itself`, () => {
      const m = storyOrder(club).find(x => x.id === TEEN_WALL)!
      expect(m).toBeDefined(); expect(wallDue({place: 'corner', open: m.id, flags: {}})).toBe(true); expect(wallDue({place: 'corner', open: m.id, flags: {'spray:the-wall': 'clean'}})).toBe(false); expect(isSprayWall(m.id)).toBe(true); expect(m.place).toBe('corner')
      expect(storyOrder(club).filter(x => isSprayWall(x.id)).length).toBeGreaterThan(0)
    })
  }
  it('a little boy beside his father is asked for nothing that is not his age', () => {
    for (const [id, way, act] of [['md01-turnstile', 'help', 'find-my-people'], ['md18-way-out', 'friends', 'four-journeys'], ['first-noise', 'next-door', 'terrace-echo']])
      expect(crewOffers({id: id!, way: way!, place: 'ground', act: act!, age: 8, quiz: false})).toEqual([])
  })
  it('keeps the refused ride a walk, and the kitchen without a drum', () => {
    expect(crewOffers({id: 'the-only-bus', way: 'refuse', place: 'ground', act: 'platform-run', age: 17})).toEqual([])
    expect(crewOffers({id: 'x', way: 'y', place: 'home', act: 'terrace-echo', age: 30})).toEqual([])
  })
  it('three walls that are not the sprayed one keep games of their own', () => {
    for (const id of ['open-wall', 'm11-wall', 'home-red-wall']) expect(isSprayWall(id), id).toBe(false)
    for (const club of PILOTS) for (const [id, way] of [['open-wall', 'watch'], ['m11-wall', 'cool'], ['home-red-wall', 'ask-first']]) {
      const m = storyOrder(club).find(x => x.id === id)
      if (m) expect(wayAct(m, way!)?.act, `${club} ${id}/${way}`).toBeDefined()
    }
  })
  it('somebody asks in words, and what he did comes back years later at both clubs', () => {
    for (const g of CREW_GAMES) { expect(HOOD_WORDS[askKey(g)], g).toMatch(/^“/); expect(HOOD_WORDS[`hood.crew.game.${g}.hook`], g).toBeTruthy() }
    const s = newLife()
    for (const [mission, flag, key] of [['their-banner', 'crew:wall', 'wall'], ['stand-through-it', 'crew:day:march', 'march'], ['the-end', 'crew:day:ties', 'banner'], ['dads-cupboard', 'crew:day:trade', 'trade'],
      ['nobody-went-home', 'crew:day:drum', 'drum'], ['the-way-home', 'crew:day:care', 'care'], ['the-vote', 'crew:day:print', 'print']] as const) {
      expect(ARC_WORDS[`story.mem.crew.${key}`]).toBeTruthy()
      expect(afterLines({...s, flags: {[flag]: true}}, mission)).toContain(`story.mem.crew.${key}`)
      expect(afterLines({...s, flags: {}}, mission)).not.toContain(`story.mem.crew.${key}`)
      for (const club of PILOTS) expect(storyOrder(club).some(m => m.id === mission), `${club} ${mission}`).toBe(true)
    }
  })
  it('the shelter shift is asked for at the volunteers’ own bench, which is in the square', () => {
    expect(ALL_ROOMS.flatMap(r => r.props.map(x => x.id))).toContain(PARK_SHIFT.spot)
    const host = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
    expect(host).toContain('setCrewGame({game: PARK_SHIFT.game')
    expect(host).toContain("k.startsWith('crew:')")
  })
})
