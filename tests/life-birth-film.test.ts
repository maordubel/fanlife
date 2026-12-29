/**
 * LIFE · THE OPENING FILM (owner, 29.12.2026; lib/life/hood/birthFilm.ts, rush-render/birth.ts): one film for every club, each in its
 * own colours, town and ground. Held here: its length, that a line can be read, that two lines never lie on each other, and
 * that no club, year or name is written into it.
 */
import {existsSync, readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {BIRTH_SHOTS, BIRTH_TITLES, birthAt, birthBack, birthSetEnd, birthDark, birthLength, birthLight, birthScore, birthStart, birthTitles, birthWords} from '@/lib/life/hood/birthFilm'
import {landing, filmCues, filmFrame, filmLength, filmScoreAt, filmShots} from '@/lib/life/hood/film'
import {screenLines} from '@/lib/life/hood/i18n/lines'
import heBase from '@/lib/life/hood/i18n/he.json'
import elBase from '@/lib/life/hood/i18n/el.json'
import {OPEN_SPOTS, openSpot} from '@/lib/life/hood/opening'
import {BIRTH_CLUBS, birthFacts} from '@/lib/life/hood/birthClubs'
import {FILM_CARD} from '@/lib/life/rush-render/birthLive'
import {CARD} from '@/lib/life/rush-render/look/stream'
import {OPENING_TRACK} from '@/components/clubs/life/soundPrime'

const CLUBS = Object.keys(BIRTH_CLUBS)
describe('LIFE · the opening film', () => {
  it('is half a minute, every shot in its turn', () => {
    expect(birthLength()).toBeGreaterThan(24); expect(birthLength()).toBeLessThanOrEqual(35)
    for (const s of BIRTH_SHOTS) { const a = birthAt(birthStart(s.id) + 0.01); expect(a.id).toBe(s.id); expect(a.k).toBeLessThan(0.05) }
    expect(birthAt(birthLength() + 5).id).toBe(BIRTH_SHOTS.at(-1)!.id)
  })
  it('a line stands long enough to be read, and never on another one in the same place', () => {
    for (const x of BIRTH_TITLES) { expect(x.to - x.from, x.k).toBeGreaterThanOrEqual(1.1); expect(x.to, x.k).toBeLessThanOrEqual(birthLength()) }
    for (let t = 0; t < birthLength(); t += 0.05) { const at = birthTitles(t).map(x => x.as); expect(new Set(at).size, t.toFixed(2)).toBe(at.length) }
  })
  it('goes up from black and never back to it: it ends in the light, in the game', () => {
    expect(birthDark(0)).toBe(1); expect(birthDark(birthLength())).toBe(0); expect(birthLight(birthSetEnd())).toBe(1); expect(birthLight(birthLength())).toBe(0); expect(birthLight(birthStart('window'))).toBe(0); expect(birthDark(birthStart('walk') + 1)).toBe(0)
  })
  // the owner, 29.12.2026: "why a video file, and not an animation our own engine plays?"
  it('is played by the engine: no clip of it, and one line of facts is all a club gives it', () => {
    expect(existsSync('public/life/film/opening')).toBe(false); expect(existsSync('scripts/life/film/opening')).toBe(false)
    expect(readFileSync('components/clubs/life/hood/OpeningFilm.tsx', 'utf8')).not.toMatch(/<video|\.mp4|\.webm/)
    for (const c of CLUBS) { const f = birthFacts(c, '/crest.png', null)!; expect(f.p).toMatch(/^#[0-9a-f]{6}$/); expect(f.s).toMatch(/^#[0-9a-f]{6}$/); expect(f.name).toBeTruthy(); expect(f.born).toBeGreaterThan(1900) }
    expect(birthFacts('nobody', null, null)).toBeNull(); expect(birthFacts('constructor', null, null)).toBeNull()
  })
  it('gives the street its card back while the film is still on, and no phone holds more for it than for the street', () => {
    expect(birthBack()).toBeGreaterThan(birthStart('stand')); expect(birthSetEnd() - birthBack()).toBeGreaterThan(5)
    expect(FILM_CARD.tight).toBeLessThan(FILM_CARD.phone); expect(FILM_CARD.phone).toBeLessThanOrEqual(CARD.phone / 2 + 1048576)
  })
  it('is one film with its sound: the same length, the roar on the cut into the stand, the track the tap has woken', () => {
    expect(filmLength('opening')).toBeCloseTo(birthLength()); expect(filmCues('opening')).toEqual([{at: expect.closeTo(birthStart('stand')), cue: 'roar'}])
    expect(birthScore(1)!.track).toBe(OPENING_TRACK); expect(filmScoreAt('opening', birthStart('stand'))!.level).toBeGreaterThan(0.8); expect(birthScore(birthLength())).toBeNull()
  })
  // the owner, 29.12.2026: "an ending in a frame that goes straight on into the game, in the same frame"; "not on the door"
  it('its last picture is the first one he plays in: one lens from the roofs to his shoulder, and the last second is the game’s own', () => {
    const F = 0.7, w = {hero: {x: 10, z: 20}, who: {x: 10, z: 20}, toward: {x: 0, z: -500}, face: F, small: true, stay: true, tall: true}
    let shot = -1, was: ReturnType<typeof filmFrame> | null = null
    for (let t = birthSetEnd() + 0.02; t < birthLength(); t += 1 / 30) { const f = filmFrame('opening', t, w, shot); if (was) { expect(f.cam.y).toBeLessThanOrEqual(was.cam.y + 1e-6); expect(Math.hypot(f.cam.x - was.cam.x, f.cam.y - was.cam.y, f.cam.z - was.cam.z), t.toFixed(2)).toBeLessThan(0.75); expect(f.cast).toEqual([]) } else expect(f.cam.y).toBeGreaterThan(20); shot = f.shot; was = f }
    expect(was!.street).toBe(true); expect(was!.hero.x).toBeCloseTo(10); expect(was!.hero.z).toBeCloseTo(20); expect(was!.hero.face).toBeCloseTo(F); expect(filmShots('opening').at(-1)!.dur).toBeGreaterThan(0.9)
  })
  // the first take went down through a block of flats and a water heater (29.12.2026): the whole way down is measured on the club's own street
  for (const club of CLUBS) it(`the lens comes down through clear air, and he runs in on open ground: ${club}`, async () => {
    const [{hoodLevel}, {cityLevel}, {openGround}] = await Promise.all([import('@/lib/life/hood/level'), import('@/lib/life/hood/district/level'), import('@/lib/life/rush/sim')])
    const l = cityLevel(hoodLevel({id: club, skin: {} as never, cast: {}, given: {}, nights: {}, things: null, born: 1978} as never, 1), JSON.parse(readFileSync(`public/life/city/${club}.json`, 'utf8')), 1), s = OPEN_SPOTS[club]!, trees = l.hood!.city!.district.trees ?? []
    expect(openSpot(club, (x, z) => openGround(l, x, z))).toBe(s)
    for (let k = 0; k <= 1.0001; k += 0.05) { const c = landing({H: s, F: s.heading, small: true, fly: s.fly}, k), m = c.y < 4 ? 0.4 : 1.2
      for (let a = 0; a < 8; a++) expect(openGround(l, c.x + Math.sin(a * Math.PI / 4) * m, c.z + Math.cos(a * Math.PI / 4) * m), `${club} ${k.toFixed(2)}`).toBe(true)
      if (c.y < 10) for (const t of trees) expect(Math.hypot(t.x - c.x, t.z - c.z), `${club} tree ${k.toFixed(2)}`).toBeGreaterThan(c.y < 3 ? 1.6 : 2.9) }
    for (let b = 0; b <= 9; b++) expect(openGround(l, s.x - Math.sin(s.heading) * b, s.z - Math.cos(s.heading) * b), `${club} run ${b}`).toBe(true)
  }, 60_000)
  it('every club that has the film has an open place to start in', () => { for (const c of CLUBS) { expect(OPEN_SPOTS[c], c).toBeDefined(); expect(openSpot(c, () => true)).toBe(OPEN_SPOTS[c]); expect(openSpot(c, () => false)).toBeNull() } })
  it('says every line in the three languages, with the names of this life and nothing left open', () => {
    const says = (t: Record<string, string>) => (k: string, v: Record<string, string> = {}) => (t[k] ?? k).replace(/\{(\w+)\}/g, (m, n: string) => v[n] ?? m)
    for (const t of [screenLines(), heBase as Record<string, string>, elBase as Record<string, string>]) for (const club of [...CLUBS, 'celtic']) {
      const o = birthWords({club, clubName: 'CLUB', town: 'TOWN', hero: 'HERO', dad: 'DAD', mum: 'MUM', born: 1000, w: says(t)})
      for (const x of BIRTH_TITLES) { expect(o[x.k], x.k).toBeTruthy(); expect(o[x.k], x.k).not.toMatch(/[{}]|hood\./) }
      expect(o.five).toBe('1005'); expect(o.family).toMatch(/DAD.*MUM/); expect(o.arrived).toContain('HERO'); if (club === 'celtic') { expect(o.club).toBe('CLUB'); expect(o.place).toBe('TOWN') }
    }
  })
  it('names no person, no year and no words of its own: they come from the club', () => {
    for (const f of ['lib/life/hood/birthFilm.ts', 'lib/life/rush-render/birth.ts', 'components/clubs/life/hood/BirthGlass.tsx']) {
      const code = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '')
      expect(code, f).not.toMatch(/[\u0590-\u05ff\u0370-\u03ff]/); expect(code, f).not.toMatch(/\b(19[4-9]\d|20[0-3]\d)\b/); expect(code, f).not.toMatch(/Kobi|Rachel|Pogi/)
    }
  })
})
