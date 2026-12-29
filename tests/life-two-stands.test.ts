/** LIFE · the two routes in: each stand its own gate, settled in the street, never a menu in the tunnel (rules life-stand-gates, life-gate-numbers) */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'
import {screenLines, holes} from '@/lib/life/hood/i18n/lines'
import {gateOnArrive, gateOnRoute, gateWords, halfTicket} from '@/lib/life/hood/cinema/gate'
import {gateCut} from '@/lib/life/hood/cinema/plan'
import {cityLevel} from '@/lib/life/hood/district/level'
import {atStreetGate, districtGates, doorGates, gateLanding} from '@/lib/life/hood/district/standGates'
import {hoodLevel, type HoodClub} from '@/lib/life/hood/level'
import {inStand, inTunnel, standHeight} from '@/lib/life/hood/places/stand'
import {WAY} from '@/lib/life/hood/places/wayIn'
import {openGround} from '@/lib/life/rush/sim'
import {endNameKey} from '@/lib/life/hood/standRoute'
import {HOOD_WORDS, hoodWord} from '@/lib/life/hood/words'
import {setScreenLang} from '@/lib/life/hood/lang'
import {CLUB_GATES} from '@/lib/life/hood/cinema/gate'
import {ROUTE_LAST, routeCallback, routeFlags, routeFor, routeOfMission, STAND_CAMERA, standAtGate, standRoute, turnBack, type StandRoute} from '@/lib/life/hood/standRoute'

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
    // each gate its own beat
    expect(dad.phase).toBe('dad-side'); expect(lads.phase).toBe('friends-side')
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
  for (const id of ['hapoel-tel-aviv', 'panathinaikos']) it(`${id}: the match cut lands just inside the gate, the turnstile and the stairs ahead`, () => {
    const raw = JSON.parse(readFileSync(`public/life/city/${id}.json`, 'utf8'))
    const l = cityLevel(hoodLevel({id, cast: {}, skin: {}} as unknown as HoodClub, 1), raw, 1), h = l.hood!, sp = h.stand!
    const c = gateLanding(sp)
    expect(inTunnel(sp, c.x, c.z)).toBe(true); expect(openGround(l, c.x, c.z)).toBe(true)
    // short of the turnstile, at the street's height, looking up the stairs
    expect(sp.wallZ - c.z).toBeLessThan(WAY.t0); expect(standHeight(sp, c.x, c.z)).toBe(0); expect(c.heading).toBe(Math.PI)
    // still inside the ground's own place, so the night's arrival plays as before
    const gp = h.places.find(p => p.id === 'ground')!; expect(Math.hypot(c.x - gp.x, c.z - gp.z)).toBeLessThan(gp.r)
    const dg = doorGates(districtGates(h.city!.district), h.city!.district.rooms.find(r => r.id === 'ground')!.door)
    if (id === 'hapoel-tel-aviv') {
      // Bloomfield (#876): the door is the real Gate 5 at the north end; Gate 7, the family stand, is the other way in
      expect(dg.door).toBe('ultras'); expect(dg.other?.stand).toBe('family')
      expect(inStand(sp, dg.other!.gate.x, dg.other!.gate.z)).toBe(false)
      expect(atStreetGate(dg.other!.gate, dg.other!.gate.x, dg.other!.gate.z)).toBe(true); expect(atStreetGate(dg.other!.gate, dg.other!.gate.x + 40, dg.other!.gate.z)).toBe(false)
    } else {
      // Leoforos: neither gate is the door, so the door takes the night's stand as the street and the story settled it
      expect(dg.other).toBeNull()
    }
  })
})

describe('Gate 7 fires once', () => {
  it('one street-gate trigger, and it feeds the per-night route lock', () => {
    const host = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
    expect(host.match(/atStreetGate\(/g)?.length).toBe(1)
    expect(host).not.toMatch(/enterByGate|streetGates|otherGate/)
    // the trigger keeps every guard #876 gave it: playing, no film, not on the bus or driving, the ground open, once a night
    const trig = host.slice(host.indexOf('if (extraGate && scr'), host.indexOf('enterRoute(extraGate.stand, night)') + 40)
    for (const g of ["scr === 'playing'", '!filmRef.current', '!busRef.current', '!carRef.current?.driving', '!groundShut()', '!gateNights.current.has(night)', 'sim.t - gateCutAt.current > 5', 'atStreetGate(extraGate', 'gateNights.current.add(night)']) expect(trig).toContain(g)
    // the playable door is shut in the shut years too, and the run resets the once-a-night record
    expect(host).toMatch(/else if \((?:!upRef[^\n]*? && )?scr === 'playing' && !filmRef\.current && !groundShut\(\) && sim\.z < sp\.wallZ && inTunnel/)
    expect(host).toMatch(/gateCutAt\.current = -1e9; gateNights\.current\.clear\(\)/)
  })
})

describe('review of #867: the scripted gate, a fresh run, and a gate that is not his', () => {
  const host = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
  const body = host.slice(host.indexOf('const enterRoute = '), host.indexOf('// the match cut: from the gate'))
  it('a scripted gate mission keeps its own beat: the route plays none over it and never marks it played', () => {
    expect(body).toMatch(/if \(mission && GATE_MISSIONS\.includes\(mission\)\) cue\(r\.cue\)/)
    expect(body).not.toContain('gateRef.current.add')
    // the landing is inside the ground's place, so its arrival plays the scripted beat (the-way-in's stub, half ticket)
    // (only the ground's own arrival opens it, at once or when what is asked inside has been answered; and once a night)
    expect(host).toMatch(/if \(e\.id === 'ground'\) \{[^\n]*\n[^\n]*gateWaits\.current = om\.id; else atGateRef\.current\(\)/)
    expect(host).toMatch(/const atGate = useCallback\([\s\S]{0,2400}?om && !gateRef\.current\.has\(om\.id\)[\s\S]{0,500}?gateRef\.current\.add\(om\.id\)/)
    expect(host.match(/atGateRef\.current\(\)/g)).toHaveLength(2)
    expect(gateOnArrive('the-way-in', {club: 'hapoel-tel-aviv', approach: 'with-dad', choice: 'squeeze', flags: {}, witness: null})).toMatchObject({phase: 'in', half: true})
    expect(gateOnArrive('hta-two-gates', {club: 'hapoel-tel-aviv', approach: 'dads-gate', choice: null, flags: {'story:lost-half-ticket': true}, witness: null})).toMatchObject({half: true, gate: '7'})
  })
  it('every other night carries his half ticket into its stand gate', () => {
    expect(body).toMatch(/gateOnRoute\(club\.id, stand, night, r\.cue, halfTicket\(/)
    expect(gateOnRoute('hapoel-tel-aviv', 'family', 'n', 'clap', true).half).toBe(true)
    expect(gateOnRoute('hapoel-tel-aviv', 'family', 'n').half).toBe(false)
    expect(halfTicket({choice: null, flags: {'story:lost-half-ticket': true}})).toBe(true)
  })
  it('a fresh run clears the route lock, its tag and the stand', () => {
    const fr = host.slice(host.indexOf('const freshRun = useCallback'), host.indexOf('const loadSave = useCallback'))
    expect(fr).toContain('routeRef.current = null; setRouteNow(null)'); expect(fr).toContain("standMode.current = 'family'")
    expect(fr).toContain('gateCutAt.current = -1e9; gateNights.current.clear()')
  })
  it('a child at Gate 5 is turned back toward Gate 7, never let in and called Gate 7', () => {
    expect(turnBack('hapoel-tel-aviv', 'ultras', {age: 11})).toEqual({stand: 'family', key: 'hood.route.turnback.family.n', gate: '7'})
    expect(turnBack('hapoel-tel-aviv', 'ultras', {age: 19})).toBeNull()
    expect(turnBack('hapoel-tel-aviv', 'family', {age: 11})).toBeNull()
    expect(turnBack('hapoel-tel-aviv', 'ultras', {age: 20, mission: 'hta-two-gates', approach: 'dads-gate'})).toMatchObject({stand: 'family', gate: '7'})
    expect(turnBack('hapoel-tel-aviv', 'family', {age: 20, mission: 'hta-two-gates', approach: 'friends-gate'})).toEqual({stand: 'ultras', key: 'hood.route.turnback.ultras.n', gate: '5'})
    expect(turnBack('panathinaikos', 'ultras', {age: 9})).toEqual({stand: 'family', key: 'hood.route.turnback.family', gate: null})
    // both ways in check it before letting him in; the door pushes him back to the street side
    expect(host.match(/turnBack\(club\.id, /g)?.length).toBe(2)
    expect(host).toMatch(/if \(tb\) \{ sim\.z = sp\.wallZ \+ 1\.5;[^\n]*sendBack\(tb\) \}/)
    expect(host).toMatch(/else if \((?:!upRef[^\n]*? && )?scr === 'playing' && !filmRef\.current && !groundShut\(\) && sim\.z < sp\.wallZ && inTunnel/)
    for (const lang of ['en', 'he', 'el'] as const) for (const k of ['hood.route.turnback.family', 'hood.route.turnback.family.n', 'hood.route.turnback.ultras', 'hood.route.turnback.ultras.n']) {
      const t = lang === 'en' ? HOOD_WORDS[k] : ((lang === 'he' ? he : el) as Record<string, string>)[k]
      expect(t, `${lang} ${k}`).toBeTruthy(); expect(t!.replace('{gate}', ''), `${lang} ${k}`).not.toMatch(/\d/)
      expect(t!.includes('{gate}')).toBe(k.endsWith('.n'))
    }
  })
})

describe('no gate choice in the tunnel', () => {
  const host = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8'), bars = readFileSync('components/clubs/life/hood/StandBars.tsx', 'utf8')
  it('the concourse keeps meet, look and enter, and offers no stand', () => {
    const conc = bars.slice(bars.indexOf('export function ConcourseBar'))
    for (const k of ['hood-concourse-look', 'hood-concourse-meet', 'hood-concourse-enter']) expect(conc).toContain(k)
    for (const bad of ['onGate', 'hood-gate-', 'endName', 'Choose a stand', 'Family · Sideline', 'Ultras']) expect(conc, bad).not.toContain(bad)
  })
  it('the host passes no gate to the concourse and keeps no tunnel choice', () => {
    const tunnel = host.slice(host.indexOf("standZone === 'tunnel'"), host.indexOf("standZone === 'tunnel'") + 1600)
    for (const bad of ['onGate', 'gateChoice', 'endName=', "'Gate 13'", "'Gate 5'", "'Behind goal'"]) { expect(tunnel, bad).not.toContain(bad); expect(host, bad).not.toContain(bad) }
    // the stand is fixed at the gate he walks through, in the street
    expect(host).toContain('enterRoute(')
    // a scripted mission keeps its own gate (and its film) at the ground: no second film at either gate
    expect(host).toMatch(/if \(mission && GATE_MISSIONS\.includes\(mission\)\) cue\(r\.cue\)/)
    // no crowd: the route, its tag and its sound are cleared
    expect(host).toContain('else if (routeRef.current) { routeRef.current = null; setRouteNow(null) }')
  })
})
