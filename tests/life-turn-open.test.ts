import {readFileSync} from 'node:fs'
import {describe, expect, it, vi} from 'vitest'
vi.mock('server-only', () => ({}))
import {cityLevel} from '@/lib/life/hood/district/level'
import {filmSees, type FilmWorld} from '@/lib/life/hood/film'
import {hoodLevel} from '@/lib/life/hood/level'
import {missionById} from '@/lib/life/hood/story/director'
import {STREET_TURN_IDS, TURN_FILMS, TURN_HOME, turnRoom, type StreetTurnId} from '@/lib/life/hood/turns'
import {openGround} from '@/lib/life/rush/sim'

/** rule life-the-turn-is-seen: out of doors a turn and all of its answers are played where nothing of the street stands before the lens */
describe('LIFE · a turn is played in the open (film.ts → filmSees)', () => {
  for (const id of ['hapoel-tel-aviv', 'panathinaikos']) it(`${id}: by the one who asks and at the place itself, within three steps`, () => {
    const L = cityLevel(hoodLevel({id, skin: {} as never, cast: {}, given: {}, nights: {}, things: null, born: 1979} as never, 1), JSON.parse(readFileSync(`public/life/city/${id}.json`, 'utf8')) as never, 1), open = (x: number, z: number) => openGround(L, x, z)
    let n = 0
    for (const [m, film] of Object.entries(TURN_FILMS)) { if (!STREET_TURN_IDS.includes(film as StreetTurnId) || TURN_HOME.includes(film as StreetTurnId)) continue
      const mm = missionById(m)!, by = L.hood!.people.find(q => q.id === mm.giver), at = L.hood!.places.find(q => q.id === mm.place)
      for (const here of [by && {x: by.x + 0.2, z: by.z + 1.6}, at && {x: at.x, z: at.z}]) { if (!here || !open(here.x, here.z)) continue
        const near = [here, ...[1.2, 2.2, 3.2].flatMap(r => [0, 1, 2, 3, 4, 5, 6, 7].map(k => ({x: here.x + r * Math.cos(k * Math.PI / 4), z: here.z + r * Math.sin(k * Math.PI / 4)})))]
        const world = (q: {x: number; z: number}, r: {at: {x: number; z: number}; toward: {x: number; z: number}}): FilmWorld => ({hero: q, who: r.at, toward: r.toward, won: {thing: null, up: false, mood: 'warm', pals: 0, first: null, line: '', tall: 1.3, v: 0}, tall: true, small: true})
        expect(near.some(q => open(q.x, q.z) && turnRoom(film as StreetTurnId, q, 0, open, true, r => filmSees(film as StreetTurnId, world(q, r), open))), `${m} (${film})`).toBe(true); n++ } }
    expect(n).toBeGreaterThan(40)
  }, 60000)
})
