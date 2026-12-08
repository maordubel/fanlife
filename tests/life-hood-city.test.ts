import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {CORE_CLUB_IDS} from '@/lib/clubs/resolver'
import {CITY_PROFILES, approach, bearingKm, cityOf, groundAt, landmarkState, relBearing} from '@/lib/life/hood/city'
import {frameOf, horizonOf} from '@/lib/life/hood/city/frame'
import {drawing} from '@/lib/life/hood/city/glyphs'
import {CITY_BEATS, cityBeat} from '@/lib/life/hood/city/beats'
import {GLYPHS} from '@/lib/life/hood/city/types'
import {HOOD_WORDS} from '@/lib/life/hood/words'
import {MISSIONS} from '@/lib/life/hood/story/director'
import {HORIZON_TONE, horizonBudget, horizonR} from '@/lib/life/rush-render/look/horizon'
import {isYellowHex} from '@/lib/isYellow'
import {cityAir} from '@/lib/life/hood/soundScene'

const YEARS = [1975, 1985, 1995, 2005, 2015, 2025]
const district = {x0: -104, x1: 104, z0: -402, z1: 50}, anchor = {x: 0, z: -379.5}
const between = (b: number, lo: number, hi: number) => lo <= hi ? b >= lo && b <= hi : b >= lo || b <= hi

describe('LIFE · the city (lib/life/hood/city): every core club lives in its real city', () => {
  it('every core club has a city profile, and every fact in it carries a source and a confidence', () => {
    for (const id of CORE_CLUB_IDS) {
      const p = cityOf(id); expect(p, id).not.toBeNull()
      const facts = [p!.home, ...p!.grounds, ...p!.grounds.flatMap(g => g.stands), ...p!.water, ...p!.features, ...p!.landmarks]
      for (const f of facts) { expect(f.sources.length, `${id}: ${JSON.stringify(f).slice(0, 60)}`).toBeGreaterThan(0); expect([1, 2, 3]).toContain(f.confidence); for (const s of f.sources) expect(s.url).toMatch(/^(https:\/\/|club-packs\/)/) }
      expect(p!.landmarks.length, id).toBeGreaterThanOrEqual(3)
      expect(p!.landmarks.filter(l => l.horizon).length, id).toBeGreaterThanOrEqual(1)
      expect(p!.landmarks.filter(l => l.hero && l.horizon).length, `${id}: one sign of the city`).toBe(1)
      // everything stands in the city round the ground: nothing is further than the horizon of a city (25 km)
      for (const l of p!.landmarks) expect(bearingKm(groundAt(p!, 2000).at, l.at).km, `${id}: ${l.id}`).toBeLessThan(25)
      expect(new Set(p!.landmarks.map(l => l.id)).size).toBe(p!.landmarks.length)
    }
  })

  it('the well-known relations hold: each landmark sits at its real bearing from its ground', () => {
    const at = (club: string, id: string, year = 2010) => { const p = CITY_PROFILES[club]!; return bearingKm(groundAt(p, year).at, p.landmarks.find(l => l.id === id)!.at).bearing }
    expect(between(at('hapoel-tel-aviv', 'jaffa-clock'), 280, 320)).toBe(true)            // the clock tower WNW of Bloomfield
    expect(CITY_PROFILES['hapoel-tel-aviv']!.water[0]!.kind === 'sea' && between((CITY_PROFILES['hapoel-tel-aviv']!.water[0] as {toward: number}).toward, 250, 290)).toBe(true) // the sea west
    expect(between(at('aek-athens', 'acropolis', 1995), 170, 200)).toBe(true)              // the Acropolis south of Nea Filadelfeia
    expect(between(at('panathinaikos', 'lycabettus'), 215, 255)).toBe(true)               // Lycabettus WSW of Leoforos
    expect(between(at('olympiacos', 'piraeus-ferries'), 240, 280)).toBe(true)             // the port west of Karaiskakis
    expect(between(at('zrinjski-mostar', 'stari-most'), 100, 140)).toBe(true)             // the Old Bridge SE of Bijeli Brijeg
    expect(between(at('celtic', 'barras'), 270, 300)).toBe(true)                          // the Barras west of Celtic Park
    expect(between(at('st-pauli', 'feldstrasse-bunker'), 15, 75)).toBe(true)              // the bunker NE of the Millerntor
    expect(between(at('partizan-belgrade', 'kalemegdan'), 330, 20)).toBe(true)            // the fortress north of the stadium
    expect(between(at('fenerbahce', 'historic-peninsula'), 280, 315)).toBe(true)          // the old city across the water, NW
  })

  it('the street runs the real way to the ground of its year, and the ground is the archive\'s for that era', () => {
    const tlv = CITY_PROFILES['hapoel-tel-aviv']!
    expect(groundAt(tlv, 1958).id).toBe('basa'); expect(groundAt(tlv, 1990).id).toBe('bloomfield')
    expect(between(approach(tlv, 1990), 240, 300)).toBe(true)   // from Shapira the ground lies west
    const aek = CITY_PROFILES['aek-athens']!
    expect(groundAt(aek, 1995).id).toBe('nikos-goumas'); expect(groundAt(aek, 2010).id).toBe('oaka'); expect(groundAt(aek, 2024).id).toBe('agia-sophia')
    for (const p of Object.values(CITY_PROFILES)) for (const y of YEARS) expect(approach(p, y), p.club).toBeCloseTo(bearingKm(p.home.at, groundAt(p, y).at).bearing, 6)
  })

  it('the map and the horizon put every landmark at the same street-relative bearing', () => {
    for (const p of Object.values(CITY_PROFILES)) for (const y of YEARS) {
      const f = frameOf(p, y, district, anchor), h = horizonOf(p, y), appr = approach(p, y)
      for (const l of h.landmarks) {
        const real = relBearing(bearingKm(groundAt(p, y).at, p.landmarks.find(q => q.id === l.id)!.at).bearing, appr)
        expect(l.rel, `${p.club} ${y} ${l.id}`).toBeCloseTo(real, 6)
        // shown on the street drawn into its nearest open view (the city's sign further): on the same side, never more than 32° off
        expect(Math.abs(l.view - l.rel), `${p.club} ${l.id} view`).toBeLessThanOrEqual(31.5 + 1e-9)
        if (Math.abs(l.rel) > 1 && Math.abs(l.rel) < 179) expect(Math.sign(l.view)).toBe(Math.sign(l.rel))
        const m = f.landmarks.find(q => q.id === l.id)!
        expect(m.rel).toBeCloseTo(real, 6)
        // on the map: drawn outside the district, never on its streets
        expect(m.x < district.x0 || m.x > district.x1 || m.z < district.z0 || m.z > district.z1, `${p.club} ${l.id} on the district`).toBe(true)
        // unless pulled to the shore or a river, it stands where its bearing points from the ground
        const snapped = ['ferry', 'cranes', 'lighthouse', 'hammerhead', 'archBridge', 'promenade'].includes(l.glyph) || (f.sea && ((m.x - anchor.x) * f.sea.n.x + (m.z - anchor.z) * f.sea.n.z) >= f.sea.d - 13)
        if (!snapped) { const drawn = Math.atan2(m.x - anchor.x, -(m.z - anchor.z)) * 180 / Math.PI; expect(Math.abs(((drawn - real + 540) % 360) - 180), `${p.club} ${l.id}`).toBeLessThan(1) }
      }
      // the sea's shore and the rivers never cross the district
      if (f.sea) for (const [x, z] of [[district.x0, district.z0], [district.x1, district.z0], [district.x0, district.z1], [district.x1, district.z1]] as const) expect((x - anchor.x) * f.sea.n.x + (z - anchor.z) * f.sea.n.z).toBeLessThan(f.sea.d)
      for (const r of f.rivers) for (const [x, z] of [[district.x0, district.z0], [district.x1, district.z0], [district.x0, district.z1], [district.x1, district.z1]] as const) expect(Math.abs((x - r.p.x) * -r.dir.z + (z - r.p.z) * r.dir.x)).toBeGreaterThan(r.w / 2)
    }
  })

  it('a landmark looks its decade: Shalom Tower from 1965, the Old Bridge down 1993–2003 and back in 2004, the Avala tower gone 1999–2005', () => {
    const lm = (club: string, id: string) => CITY_PROFILES[club]!.landmarks.find(l => l.id === id)!
    expect(landmarkState(lm('hapoel-tel-aviv', 'shalom-tower'), 1960)).toBe('gone'); expect(landmarkState(lm('hapoel-tel-aviv', 'shalom-tower'), 1980)).toBe('standing')
    expect(landmarkState(lm('hapoel-tel-aviv', 'azrieli'), 1990)).toBe('gone'); expect(landmarkState(lm('hapoel-tel-aviv', 'azrieli'), 2005)).toBe('standing')
    expect(landmarkState(lm('zrinjski-mostar', 'stari-most'), 1990)).toBe('standing'); expect(landmarkState(lm('zrinjski-mostar', 'stari-most'), 1995)).toBe('ruin')
    expect(landmarkState(lm('zrinjski-mostar', 'stari-most'), 2002)).toBe('rising'); expect(landmarkState(lm('zrinjski-mostar', 'stari-most'), 2010)).toBe('standing')
    expect(landmarkState(lm('partizan-belgrade', 'avala-tower'), 2001)).toBe('ruin'); expect(landmarkState(lm('st-pauli', 'elbphilharmonie'), 2000)).toBe('gone')
    expect(landmarkState(lm('zrinjski-mostar', 'hum-cross'), 1990)).toBe('gone')
  })

  it('every landmark kind has a drawing in every state, and every word the map and the street say is in the words', () => {
    for (const g of GLYPHS) for (const s of ['standing', 'rising', 'ruin'] as const) { const d = drawing(g, s)!; expect(d.parts.length, `${g} ${s}`).toBeGreaterThan(0); expect(d.h).toBeGreaterThan(0) }
    const need = (k: string) => expect(HOOD_WORDS[k], k).toBeTruthy()
    for (const p of Object.values(CITY_PROFILES)) {
      need(`city.town.${p.city}`); need(`city.place.${p.district}`); need(`city.place.${p.home.id}`)
      for (const g of p.grounds) { need(`city.ground.${g.id}`); for (const s of g.stands) need(`city.stand.${s.id}`) }
      for (const w of p.water) need(`city.water.${w.id}`)
      for (const f of p.features) need(`city.feat.${f.id}`)
      for (const l of p.landmarks) { need(`city.lm.${l.id}`); for (const y of YEARS) { const s = landmarkState(l, y); if (s !== 'gone') need(`city.lm.${l.id}.${s}`) } }
    }
    for (const b of CITY_BEATS) need(b.line)
  })

  it('story ↔ city: the places the story names point at the city, through data', () => {
    expect(cityBeat('zrinjski-mostar', 'zri-through-the-window')?.landmark).toBe('stari-most')
    expect(cityBeat('olympiacos', 'away-abroad')?.landmark).toBe('piraeus-ferries')
    expect(cityBeat('celtic', 'zri-through-the-window')).toBeNull()
    expect(cityBeat('hapoel-tel-aviv', 'anything', 'ground')).toEqual({landmark: null, ground: true, line: 'city.beat.ground'})
    const ids = new Set(MISSIONS.map(m => m.id))
    for (const b of CITY_BEATS) expect(b.mission.endsWith('*') ? MISSIONS.some(m => m.id.startsWith(b.mission.slice(0, -1))) : ids.has(b.mission), b.mission).toBe(true)
    // nothing in the components names a club or a mission of the city
    for (const f of ['components/clubs/life/hood/MapCity.tsx', 'components/clubs/life/hood/MapScreen.tsx', 'lib/life/rush-render/look/horizon.ts']) expect(readFileSync(f, 'utf8')).not.toMatch(/'(hapoel-tel-aviv|olympiacos|zrinjski-mostar|stari-most|zri-through-the-window)'/)
  })

  it('no yellow: the horizon palette and the map\'s city tokens', () => {
    for (const [k, v] of Object.entries(HORIZON_TONE)) expect(isYellowHex(v), k).toBe(false)
    const css = readFileSync('app/globals.css', 'utf8')
    const block = css.slice(css.indexOf('/* the real city round the district'), css.indexOf('--life-map-label'))
    for (const m of block.matchAll(/--life-map-[a-z-]+:\s*(#[0-9a-f]{6})/gi)) expect(isYellowHex(m[1]!), m[0]).toBe(false)
  })

  it('the horizon stays inside the phone budget: two draws and a few thousand triangles, at a real distance', () => {
    for (const p of Object.values(CITY_PROFILES)) for (const y of YEARS) { const b = horizonBudget(p.club, y)!; expect(b.draws).toBeLessThanOrEqual(2); expect(b.triangles, p.club).toBeLessThan(6000) }
    expect(horizonR(0.5)).toBeLessThan(horizonR(10)); expect(horizonR(30)).toBeLessThan(1600)
  })

  it('the city sounds: the sea where there is one, a tram only in its years', () => {
    expect(cityAir({club: 'olympiacos', year: 1990, clock: 18 * 60, covered: false}).bed).toBe('sea')
    expect(cityAir({club: 'olympiacos', year: 1990, clock: 18 * 60, covered: false}).calls).not.toContain('tram')
    expect(cityAir({club: 'olympiacos', year: 2010, clock: 18 * 60, covered: false}).calls).toContain('tram')
    expect(cityAir({club: 'zrinjski-mostar', year: 2010, clock: 18 * 60, covered: false}).bed).toBe('river')
    expect(cityAir({club: 'no-such-club', year: 2010, clock: 18 * 60, covered: false}).bed).toBeNull()
  })
})
