/** LIFE · the two routes in: each stand its own gate, settled in the street, never a menu in the tunnel (rules life-stand-gates, life-gate-numbers) */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'
import {screenLines, holes} from '@/lib/life/hood/i18n/lines'
import {gateOnRoute, gateWords} from '@/lib/life/hood/cinema/gate'
import {gateCut} from '@/lib/life/hood/cinema/plan'
import {reelGate} from '@/lib/life/hood/cinema/reels'
import {cityLevel} from '@/lib/life/hood/district/level'
import {districtGates} from '@/lib/life/hood/district/standGates'
import {hoodLevel, type HoodClub} from '@/lib/life/hood/level'
import {inStand, inTunnel, onWalkway} from '@/lib/life/hood/places/stand'
import {openGround} from '@/lib/life/rush/sim'
import {endNameKey} from '@/lib/life/hood/standRoute'
import {hoodWord} from '@/lib/life/hood/words'
import {setScreenLang} from '@/lib/life/hood/lang'
import {CLUB_GATES} from '@/lib/life/hood/cinema/gate'
import {atGate, cutInto, ROUTE_LAST, routeCallback, routeFlags, routeFor, routeOfMission, STAND_CAMERA, standAtGate, standRoute, streetGates, type StandRoute} from '@/lib/life/hood/standRoute'

const en = screenLines()
const keysOf = (r: StandRoute) => [r.label, r.after, r.callback]

describe('the two routes reach two different stands', () => {
  it('Hapoel: Dad through Gate 7 to the long side; the lads through Gate 5 behind the goal', () => {
    const dad = standRoute('hapoel-tel-aviv', routeFor({age: 9, withDad: true})), lads = standRoute('hapoel-tel-aviv', routeFor({age: 17, withDad: false, withMates: true}))
    expect([dad.stand, dad.zone, dad.gate]).toEqual(['family', 'touchline', '7'])
    expect([lads.stand, lads.zone, lads.gate]).toEqual(['ultras', 'behind-goal', '5'])
    // the first frame: the stand's dressing (standMode) and the camera's lift over the rows
    expect(dad.lift).toBe(STAND_CAMERA.family); expect(lads.lift).toBe(STAND_CAMERA.ultras); expect(dad.lift).not.toBe(lads.lift)
    // the sound: the long side claps; the end sings (the owner's terrace recording, Hapoel's ground)
    expect([dad.bed, dad.cue]).toEqual(['crowd-claps', 'clap']); expect(lads.cue).toBe('sing'); expect(lads.bed).not.toBe(dad.bed)
    // what follows the match: the aftermath line and the callback the next home night
    expect(dad.after).not.toBe(lads.after); expect(dad.callback).not.toBe(lads.callback)
    // each gate its own beat and its own entry film
    expect(dad.phase).toBe('dad-side'); expect(lads.phase).toBe('friends-side')
    expect(reelGate({phase: dad.phase, mission: 'x'})).toBe(dad.film); expect(reelGate({phase: lads.phase, mission: 'x'})).toBe(lads.film); expect(dad.film).not.toBe(lads.film)
    const man = JSON.parse(readFileSync('public/life/reels/manifest.json', 'utf8')) as Record<string, {ms: number}>
    for (const f of [dad.film, lads.film]) { expect(man[f]?.ms, f).toBeGreaterThan(0); expect(readFileSync(`public/life/reels/${f}.v.mp4`).length, f).toBeGreaterThan(1000) }
  })
  it('Panathinaikos: the family side unnumbered, Gate 13 at the end, and no borrowed Hapoel song', () => {
    const fam = standRoute('panathinaikos', 'family'), end = standRoute('panathinaikos', 'ultras')
    expect(fam.gate).toBeNull(); expect(fam.label).toBe('hood.route.label.family')
    expect(end.gate).toBe('13'); expect(end.label).toBe('hood.route.label.ultras.n')
    expect(end.cue).not.toBe('sing')
  })
  it('every other club: an unnumbered family side and an end by its sourced name, never a guessed number', () => {
    const fam = standRoute('celtic', 'family'), end = standRoute('celtic', 'ultras', {endName: 'the Jungle'}), bare = standRoute('celtic', 'ultras')
    expect([fam.gate, end.gate]).toEqual([null, null])
    expect(end.label).toBe('hood.route.label.ultras.end'); expect(bare.label).toBe('hood.route.label.ultras')
  })
  it('the story settles the stand before the gate: the first time in is the family stand; the two gates follow his approach', () => {
    expect(routeFor({age: 17, withDad: false, mission: 'the-way-in'})).toBe('family')
    expect(routeFor({age: 19, withDad: false, mission: 'hta-two-gates', approach: 'dads-gate'})).toBe('family')
    expect(routeFor({age: 19, withDad: true, mission: 'hta-two-gates', approach: 'friends-gate'})).toBe('ultras')
    // the gate he really walks through decides otherwise; a child going through the end's gate still stands with the families
    expect(standAtGate('ultras', {age: 20})).toBe('ultras'); expect(standAtGate('ultras', {age: 11})).toBe('family')
    expect(standAtGate('ultras', {age: 20, mission: 'hta-two-gates', approach: 'dads-gate'})).toBe('family')
  })
  it('the gate beat carries the club number and the stand cry; the words exist for both stands', () => {
    const g7 = gateOnRoute('hapoel-tel-aviv', 'family', 'm', 'clap'), g5 = gateOnRoute('hapoel-tel-aviv', 'ultras', 'm', 'sing'), g13 = gateOnRoute('panathinaikos', 'ultras', 'm', 'build')
    expect([g7.gate, g5.gate, g13.gate]).toEqual(['7', '5', '13'])
    expect(gateCut(g13)).toMatchObject({k: 'gate', phase: 'friends-side', gate: '13', cry: 'build'})
    for (const g of [g7, g5]) for (const k of Object.values(gateWords(g.phase, false, g.gate))) expect(en[k], k).toBeDefined()
  })
  it('the night leaves its stand for the aftermath and the next home night calls it back', () => {
    const f = routeFlags('ultras', 'w3d6', 'hta-derby')
    expect(f[ROUTE_LAST]).toBe('ultras'); expect(routeOfMission(f, 'hta-derby')).toBe('ultras')
    expect(routeCallback(f, 'w3d6')).toBeNull()        // that night is already in
    expect(routeCallback(f, 'w4d6')).toBe('ultras')    // the next one remembers it
    expect(routeCallback({}, 'w4d6')).toBeNull()
  })
  it('every new line is in en, he and el with the same placeholders', () => {
    const lines = [...new Set([...(['hapoel-tel-aviv', 'panathinaikos', 'celtic'] as const).flatMap(c => (['family', 'ultras'] as const).flatMap(s => keysOf(standRoute(c, s, {endName: 'x'})).concat(keysOf(standRoute(c, s)))))])]
    expect(lines.length).toBeGreaterThanOrEqual(11)
    for (const k of lines) {
      expect(en[k], `en:${k}`).toBeTruthy()
      for (const [n, t] of [['he', he], ['el', el]] as const) { const v = (t as Record<string, string>)[k]; expect(v, `${n}:${k}`).toBeTruthy(); expect(holes(v!), `${n}:${k}`).toEqual(holes(en[k]!)) }
      // a number reaches the words only through {gate}
      expect(/\d/.test(en[k]!), k).toBe(false)
    }
  })
})

describe('a number on a route label comes from CLUB_GATES alone (rule life-gate-numbers)', () => {
  const CLUBS = ['hapoel-tel-aviv', 'aek-athens', 'panathinaikos', 'olympiacos', 'celtic', 'zrinjski-mostar', 'partizan-belgrade', 'atalanta', 'st-pauli', 'fenerbahce', 'raja-casablanca', 'hapoel-petah-tikva']
  it('in every language, every year, both stands: no digit but the recorded gate', () => {
    try {
      for (const [lang, table] of [['en', {}], ['he', he], ['el', el]] as const) {
        setScreenLang(lang, table as Record<string, string>)
        for (const club of CLUBS) for (let year = 1960; year <= 2026; year += 2) {
          const k = endNameKey(club, year), endName = k ? hoodWord(k) : null
          for (const stand of ['family', 'ultras'] as const) {
            const r = standRoute(club, stand, {endName}), allowed = CLUB_GATES[club]?.[stand] ?? ''
            for (const key of [r.label, r.after, r.callback]) {
              const text = hoodWord(key, {gate: r.gate ?? '', end: endName ?? ''})
              expect(text.replace(/\d+/g, d => (d === allowed ? '' : d)), `${lang} ${club} ${year} ${stand} ${key}: ${text}`).not.toMatch(/\d/)
            }
          }
        }
      }
    } finally { setScreenLang('en', {}) }
  })
  it('AEK and Olympiacos keep their ends unnumbered until the owner records them; a named end is said in his language', () => {
    expect(endNameKey('aek-athens', 1990)).toBeNull(); expect(endNameKey('olympiacos', 2000)).toBeNull()
    expect(endNameKey('celtic', 1980)).toBe('city.stand.jungle')
    expect(endNameKey('zrinjski-mostar', 2000)).toBeNull()   // an English-only phrase is not lent to he/el
  })
})

describe('the routes in the real street', () => {
  for (const id of ['hapoel-tel-aviv', 'panathinaikos']) it(`${id}: the match cut lands in the tunnel, a step from the walkway`, () => {
    const raw = JSON.parse(readFileSync(`public/life/city/${id}.json`, 'utf8'))
    const l = cityLevel(hoodLevel({id, cast: {}, skin: {}} as unknown as HoodClub, 1), raw, 1), h = l.hood!, sp = h.stand!
    const c = cutInto(sp)
    expect(inTunnel(sp, c.x, c.z)).toBe(true); expect(openGround(l, c.x, c.z)).toBe(true)
    expect(sp.walkway.z1 - c.z).toBeGreaterThan(-3.01); expect(onWalkway(sp, c.x, c.z - 3)).toBe(true)
    // still inside the ground's own place, so the night's arrival plays as before
    const gp = h.places.find(p => p.id === 'ground')!; expect(Math.hypot(c.x - gp.x, c.z - gp.z)).toBeLessThan(gp.r)
    const sg = streetGates(districtGates(h.city!.district), h.city!.district.rooms.find(r => r.id === 'ground')!.door, (x, z) => inStand(sp, x, z))
    const gs = districtGates(h.city!.district)!
    if (sg.door) {
      // the door is whichever real gate stands at it (data, not an assumption): the nearer of the two
      const d = h.city!.district.rooms.find(r => r.id === 'ground')!.door, far = (k: 'family' | 'ultras') => Math.hypot(gs[k].x - d.x, gs[k].z - d.z)
      expect(far(sg.door)).toBeLessThanOrEqual(far(sg.door === 'family' ? 'ultras' : 'family'))
    }
    if (sg.extra) {
      // the other gate, whichever stand it opens, is its own way in out in the street
      expect(sg.extra.stand).not.toBe(sg.door ?? 'family')
      expect(inStand(sp, sg.extra.x, sg.extra.z)).toBe(false)
      expect(atGate(sg.extra, sg.extra.x, sg.extra.z)).toBe(true); expect(atGate(sg.extra, sg.extra.x + 40, sg.extra.z)).toBe(false)
    }
    // Bloomfield has both ways in from the street (door and extra gate are different stands); Leoforos's extra gate
    // falls inside the ground, so the door takes the night's stand as the street settled it
    if (id === 'hapoel-tel-aviv') { expect(sg.door).not.toBeNull(); expect(sg.extra).not.toBeNull() }
    else expect(sg.extra).toBeNull()
  })
})

describe('streetGates reads which gate the door is from data', () => {
  const g = {family: {x: 0, z: 50, span: 40}, ultras: {x: 60, z: 0, span: 30}}, clear = () => false
  it('door at the family gate: the end is the extra way in', () => {
    const sg = streetGates(g, {x: 1, z: 49}, clear)
    expect(sg.door).toBe('family'); expect(sg.extra).toMatchObject({stand: 'ultras', x: 60, z: 0})
  })
  it('door at the end gate: the long side is the extra way in', () => {
    const sg = streetGates(g, {x: 59, z: 1}, clear)
    expect(sg.door).toBe('ultras'); expect(sg.extra).toMatchObject({stand: 'family', x: 0, z: 50})
  })
  it('an extra gate inside the stand is no way in; no gates, nothing', () => {
    expect(streetGates(g, {x: 59, z: 1}, () => true).extra).toBeNull()
    expect(streetGates(null, {x: 0, z: 0}, clear)).toEqual({door: null, extra: null})
  })
})

describe('no gate choice in the tunnel', () => {
  const host = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8'), bars = readFileSync('components/clubs/life/hood/StandBars.tsx', 'utf8')
  it('the concourse keeps meet, look and enter, and offers no stand', () => {
    const conc = bars.slice(bars.indexOf('export function ConcourseBar'), bars.indexOf('export function PitchBar'))
    for (const k of ['hood-concourse-look', 'hood-concourse-meet', 'hood-concourse-enter']) expect(conc).toContain(k)
    for (const bad of ['onGate', 'hood-gate-', 'endName', 'Choose a stand', 'Family · Sideline', 'Ultras']) expect(conc, bad).not.toContain(bad)
  })
  it('the host passes no gate to the concourse and keeps no tunnel choice', () => {
    const tunnel = host.slice(host.indexOf("standZone === 'tunnel'"), host.indexOf("standZone === 'tunnel'") + 1600)
    for (const bad of ['onGate', 'gateChoice', 'endName=', "'Gate 13'", "'Gate 5'", "'Behind goal'"]) { expect(tunnel, bad).not.toContain(bad); expect(host, bad).not.toContain(bad) }
    // the stand is fixed at the gate he walks through, in the street
    expect(host).toContain('enterRoute(')
    // a scripted mission that played its own gate (and its film) at the ground gets no second film at the door
    expect(host).toMatch(/if \(!\(mission && GATE_MISSIONS\.includes\(mission\) && gateRef\.current\.has\(mission\)\)\)/)
    // no crowd: the route, its tag and its sound are cleared
    expect(host).toContain('else if (routeRef.current) { routeRef.current = null; setRouteNow(null) }')
  })
})
