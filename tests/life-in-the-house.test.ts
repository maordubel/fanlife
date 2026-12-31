import {readFileSync} from 'node:fs'
import {describe, expect, it, vi} from 'vitest'
vi.mock('server-only', () => ({}))
import {bringTo, comesStep, COMES, letGo, setOff, type Comes} from '@/lib/life/hood/district/comes'
import {byTheRadio, calledBack, goesIn, HOUSE, houseScene, OF_THE_FLAT, ownDoor, yesInside} from '@/lib/life/hood/district/indoors'
import {nearHand} from '@/lib/life/hood/castPlace'
import {oneRadioAt} from '@/lib/life/rush-render/look/home'
import {cityLevel} from '@/lib/life/hood/district/level'
import {atHome, isFamily} from '@/lib/life/hood/family-turns'
import {filmSees, nobodyElse, saysHour, type FilmWorld} from '@/lib/life/hood/film'
import {hoodLevel} from '@/lib/life/hood/level'
import {openLook} from '@/lib/life/hood/opening'
import {GIRTH, homePlan, radioIn, roomAt, roomToStand} from '@/lib/life/hood/places/home'
import {free as dogMay, newPets, petsStep} from '@/lib/life/hood/petMind'
import {openBottle} from '@/lib/life/rush-render/look/openBottle'
import {stroke} from '@/lib/life/rush-render/look/peeling'
import * as THREE from 'three'
import {startHood} from '@/lib/life/hood/run'
import {MISSIONS} from '@/lib/life/hood/story/director'
import {TURN_FILMS, TURN_HOME, turnRoom, type StreetTurnId} from '@/lib/life/hood/turns'
import {wonRoom} from '@/lib/life/hood/triumph'
import {openGround} from '@/lib/life/rush/sim'

/** rule life-in-the-house: what happens in the house is seen in the house, though Dad calls him from his table on the pavement */
type P = {x: number; z: number}
const scenes = MISSIONS.filter(m => houseScene(m))
describe('LIFE · a scene of the house goes on in the house', () => {
  it('the first voice of a life is one of them, and the street is not', () => {
    expect(scenes.map(m => m.id)).toEqual(expect.arrayContaining(['open-radio', 'half-a-loaf', 'm01-frequency', 'f01-drawer', 'm05-gold']))
    expect(houseScene({id: 'open-wall', place: 'pitch', giver: 'mate'})).toBe(false)
  })
  it('a yes that is carried out with him is carried out inside; one that sends him out leaves him in the street', () => {
    const yes = scenes.flatMap(m => m.approaches.filter(a => yesInside(m, a.id)).map(a => `${m.id}/${a.id}`))
    expect(yes).toEqual(expect.arrayContaining(['open-radio/aerial', 'open-radio/sill', 'm01-frequency/dial', 'f01-drawer/pull', 'm05-gold/stash']))
    for (const out of ['half-a-loaf/the-yards', 'half-a-loaf/the-road', 'm01-frequency/yard', 'f01-drawer/play', 'the-news/at-the-ground']) expect(yes).not.toContain(out)
    expect(readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')).toContain('if (yesInside(a.mission, a.approach)) intoHouseRef.current(a.mission)')
  })
  for (const id of ['hapoel-tel-aviv', 'panathinaikos']) it(`${id}: from the pavement to the radio, every film of the house has its ground there, and whoever asked goes out by the door`, () => {
    const L = cityLevel(hoodLevel({id, skin: {} as never, cast: {}, given: {}, nights: {}, things: null, born: 1979} as never, 1), JSON.parse(readFileSync(`public/life/city/${id}.json`, 'utf8')) as never, 1), open = (x: number, z: number) => openGround(L, x, z)
    const home = L.hood!.home!, dad = L.hood!.people.find(q => q.id === 'dad')!, seat = {x: dad.x, z: dad.z}, spot = byTheRadio(home, open)!, set = radioIn(home), inside = (x: number, z: number) => roomAt(home, x, z) !== null
    expect(goesIn(scenes[0], home, seat)).toBe(true); expect(goesIn(scenes[0], home, spot.hero)).toBe(false); expect(goesIn(scenes[0], home, {x: seat.x, z: seat.z + HOUSE.near + 25})).toBe(false)
    expect(roomAt(home, spot.hero.x, spot.hero.z)).toBe('living'); expect(roomAt(home, spot.at.x, spot.at.z)).toBe('living')
    expect(Math.hypot(set.x - spot.hero.x, set.z - spot.hero.z)).toBeLessThan(2.6)
    expect(calledBack({id: 'open-radio', place: 'home', giver: 'dad'}, home, spot.hero, spot.at)).toBe(false)
    expect(calledBack({id: 'open-radio', place: 'home', giver: 'dad'}, home, spot.hero, seat)).toBe(true); expect(calledBack({id: 'open-radio', place: 'home', giver: 'dad'}, home, seat, spot.at)).toBe(false)
    // (what he has done there is seen there: the lens of a win has its room beside the two of them)
    expect(wonRoom(spot.hero, spot.at, 0, open)).not.toBeNull()
    // what is brought to his father at the table is taken at the table
    expect(goesIn({id: 'first-noise', place: 'home', giver: 'dad'}, home, seat)).toBe(false)
    const clear = (x: number, z: number) => open(x, z) && inside(x, z) && roomToStand(home, x, z)
    const near = [spot.hero, ...[1.2, 2.2, 3.2].flatMap(r => [0, 1, 2, 3, 4, 5, 6, 7].map(k => ({x: spot.hero.x + r * Math.cos(k * Math.PI / 4), z: spot.hero.z + r * Math.sin(k * Math.PI / 4)})))].filter(q => open(q.x, q.z) && inside(q.x, q.z))
    for (const m of scenes) { const film = TURN_FILMS[m.id] as StreetTurnId; expect(TURN_HOME.includes(film) || atHome(film, m.place), m.id).toBe(true)
      if (isFamily(film)) { const ground = (x: number, z: number) => open(x, z) && inside(x, z), world = (q: P, r: {at: P; toward: P}): FilmWorld => ({hero: q, who: r.at, toward: r.toward, won: {thing: null, up: false, mood: 'warm', pals: 0, first: null, line: '', tall: 1.3, v: 0}, tall: true, small: m.age < 12, absent: nobodyElse(film)})
        expect(near.some(q => turnRoom(film, q, spot.hero.heading, clear, true, r => filmSees(film, world(q, r), ground, inside)) || turnRoom(film, q, spot.hero.heading, ground, false, r => filmSees(film, world(q, r), ground, inside))), `${m.id} (${film})`).toBe(true); continue }
      expect(near.some(q => turnRoom(film, q, film === 'turn-wire' ? Math.atan2(set.x - q.x, set.z - q.z) : spot.hero.heading, clear, true) || turnRoom(film, q, spot.hero.heading, clear, false)), `${m.id} (${film})`).toBe(true) }
    // (he is there with him, he stays while they talk, and then he walks: out of the door, never through a wall)
    const run = startHood(L); run.sim.x = spot.hero.x; run.sim.z = spot.hero.z
    let c: Comes | null = bringTo(run, 'dad', spot.at, null); expect(c).not.toBeNull(); expect(Math.hypot(dad.x - spot.at.x, dad.z - spot.at.z)).toBeLessThan(0.01)
    for (let i = 0; i < 90; i++) c = comesStep(c!, run, 1 / 30, true).c
    expect(inside(dad.x, dad.z)).toBe(true)
    let last = {x: dad.x, z: dad.z}, t = 0, step = 0, by = Infinity
    for (; c && t < 60; t += 1 / 30) { c = comesStep(c, run, 1 / 30, false).c; if (c) { expect(open(dad.x, dad.z), `${dad.x} ${dad.z}`).toBe(true); step = Math.max(step, Math.hypot(dad.x - last.x, dad.z - last.z)); by = Math.min(by, Math.hypot(dad.x - home.door.x, dad.z - home.door.z)) } last = {x: dad.x, z: dad.z} }
    expect(t).toBeLessThan(40); expect(step).toBeLessThan(0.1); expect(by).toBeLessThan(0.9)
    expect(Math.hypot(dad.x - seat.x, dad.z - seat.z)).toBeLessThan(0.2)
  }, 60000)
  for (const id of ['hapoel-tel-aviv', 'panathinaikos']) it(`${id}: he is by the radio when the day has gone by, and his father comes in to him by the door`, () => {
    const L = cityLevel(hoodLevel({id, skin: {} as never, cast: {}, given: {}, nights: {}, things: null, born: 1979} as never, 1), JSON.parse(readFileSync(`public/life/city/${id}.json`, 'utf8')) as never, 1), home = L.hood!.home!, run = startHood(L), spot = byTheRadio(home, (x, z) => openGround(L, x, z))!, dad = L.hood!.people.find(q => q.id === 'dad')!
    run.sim.x = spot.hero.x; run.sim.z = spot.hero.z
    let c = setOff(run, 'dad'), here = false, t = 0, by = Infinity; expect(c).not.toBeNull()
    for (; c && !here && t < COMES.give; t += 1 / 30) { const n = comesStep(c, run, 1 / 30, true); c = n.c; here = n.here; by = Math.min(by, Math.hypot(dad.x - home.door.x, dad.z - home.door.z)) }
    expect(here).toBe(true); expect(by).toBeLessThan(0.9); expect(roomAt(home, dad.x, dad.z)).toBe('living'); letGo(c)
  })
  for (const id of ['hapoel-tel-aviv', 'panathinaikos']) it(`${id}: his mother at her counter comes round it to him, wherever he stands in the flat`, () => {
    const L = cityLevel(hoodLevel({id, skin: {} as never, cast: {}, given: {}, nights: {}, things: null, born: 1979} as never, 1), JSON.parse(readFileSync(`public/life/city/${id}.json`, 'utf8')) as never, 1), home = L.hood!.home!, run = startHood(L), mum = L.hood!.cast!.find(q => q.id === 'rachel')!, from = {x: mum.x, z: mum.z}
    expect(roomAt(home, from.x, from.z)).toBe('kitchen'); let tried = 0
    for (const room of ['living', 'hall', 'room'] as const) { const q = home.rooms[room]; for (let x = q.x0 + 0.6; x < q.x1; x += 1.3) for (let z = q.z0 + 0.6; z < q.z1; z += 1.3) {
      if (!openGround(L, x, z) || !roomToStand(home, x, z)) continue
      tried++; run.sim.x = x; run.sim.z = z; let c = setOff(run, 'rachel'), here = false, t = 0; expect(c, `${room} ${x} ${z}`).not.toBeNull()
      for (; c && !here && t < COMES.give; t += 1 / 30) { const n = comesStep(c, run, 1 / 30, true); c = n.c; here = n.here; expect(openGround(L, mum.x, mum.z)).toBe(true) }
      expect(here, `${room} ${x} ${z}`).toBe(true); letGo(c) } }
    expect(tried).toBeGreaterThan(8); expect(Math.hypot(mum.x - from.x, mum.z - from.z)).toBeLessThan(0.05)
  }, 60000)
  it('it is his own people who come in, about a thing of the house; the street calls from outside', () => {
    for (const id of ['open-radio', 'm01-frequency', 'f01-drawer']) expect(ownDoor(scenes.find(m => m.id === id)), id).toBe(true)
    expect(ownDoor(MISSIONS.find(m => m.id === 'open-wall'))).toBe(false); expect(readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')).toContain('!pl.plan && ownDoor(fm)')
  })
  it('a film that lands on an evening does not say morning', () => {
    expect(saysHour('hood.bridge.morning', 19 * 60 + 53)).toBeNull(); expect(saysHour('hood.bridge.morning', 8 * 60)).toBe('hood.bridge.morning'); expect(saysHour('hood.bridge.morning', undefined)).toBe('hood.bridge.morning')
  })
  it('the photograph, the box and his cupboard are in there too, and all of them are his father’s to show', () => {
    for (const id of OF_THE_FLAT) expect(scenes.find(m => m.id === id), id).toBeTruthy()
    for (const m of scenes) expect(m.giver, m.id).toBe('dad')
  })
  it('he comes out of his door to an open street, never to a wall', () => {
    const wall = (x: number, z: number) => z < 2 // (the house over the way is two metres off)
    expect(openLook({x: 0, z: 0}, Math.PI, wall)).toBe(Math.PI)
    const a = openLook({x: 0, z: 0}, 0, wall); expect(Math.cos(a)).toBeLessThan(0.15)
    expect(readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')).toContain("if (byDad) return")
  })
  it('it goes in when its game is over or its turn has come, and not for what is said of it later', () => {
    const src = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
    expect(src).toContain('if (!film || isEnd(film)) intoHouse(m)'); expect(src).toContain('else if (m?.turnAfterGame) { intoHouseRef.current(m)')
  })
  it('while he is small the house has one radio, and it is furnished for the age he is', () => {
    expect(oneRadioAt(6, 1984)).toBe(true); expect(oneRadioAt(11, 1989)).toBe(false)
    expect(readFileSync('lib/life/rush-render/stage.ts', 'utf8')).toContain('age: o.heroAge ?? spec.age, scene, plan: level.hood.home')
  })
  it('whoever works at a table does not lie on it: what she holds comes up to her hands', () => {
    const o = {x: 0.05, y: 0.94, z: 0.45}, s = {x: 0.17, y: 1.48, z: 0}, was = Math.hypot(o.x - s.x, o.y - s.y, o.z - s.z); nearHand(o, s, 0.58)
    expect(was).toBeGreaterThan(0.65); expect(Math.hypot(o.x - s.x, o.y - s.y, o.z - s.z)).toBeLessThan(0.581); expect(o.y).toBeGreaterThan(0.94)
    const near = {x: 0.1, y: 1.2, z: 0.3}; nearHand(near, s, 0.58); expect(near).toEqual({x: 0.1, y: 1.2, z: 0.3})
  })
  it('nothing stands in the doorway of his room, and Dad\'s armchair is a thing he goes round (owner, 30.12.2026)', () => {
    const p = homePlan({x: -20, z: 40}, 18), xh = p.rooms.living.x1, chair = p.things.find(t => t.id === 'armchair')!
    for (const b of p.things.filter(t => !t.id.startsWith('wall'))) expect(b.x0 < xh - 1.1 && b.x1 > xh - 2.3 && b.z1 > p.door.z - 5.2 && b.z0 < p.door.z - 0.9, b.id).toBe(false)
    expect(roomToStand(p, (chair.x0 + chair.x1) / 2, (chair.z0 + chair.z1) / 2)).toBe(false); expect(roomToStand(p, xh - 1.7, p.door.z - 2.2)).toBe(true); expect(roomToStand(p, xh - 0.3, p.door.z)).toBe(true)
  })
  for (const id of ['hapoel-tel-aviv', 'panathinaikos']) it(`${id}: a body never stands in a wall of the flat, so through his eyes there is a wall (owner, 31.12.2026)`, () => {
    const L = cityLevel(hoodLevel({id, skin: {} as never, cast: {}, given: {}, nights: {}, things: null, born: 1979} as never, 1), JSON.parse(readFileSync(`public/life/city/${id}.json`, 'utf8')) as never, 1), R = L.hood!.home!.rooms
    const near = (x: number, z: number) => openGround(L, x, z)
    for (let x = R.living.x0; x < R.living.x1 - GIRTH; x += 0.2) { expect(near(x, R.kitchen.z1 - 0.1), `back ${x}`).toBe(false); expect(near(x, R.room.z0 + 0.1), `room ${x}`).toBe(false) }
    for (let z = R.room.z0; z < R.kitchen.z1; z += 0.2) expect(near(R.living.x0 + 0.1, z), `side ${z}`).toBe(false)
    for (let z = R.kitchen.z0; z < R.kitchen.z1; z += 0.2) expect(near(R.kitchen.x1 - 0.1, z), `kitchen ${z}`).toBe(false)
    // and every doorway is still a way
    const Z = L.hood!.home!.door.z; for (let x = R.hall.x0 - 0.5; x < R.hall.x1 + 0.4; x += 0.05) expect(near(x, Z), `hall ${x}`).toBe(true)
    for (let z = R.room.z1 - 0.6; z < R.room.z1 + 0.6; z += 0.05) expect(near(R.room.x1 - 1.7, z), `his door ${z}`).toBe(true)
  })
  it('the chairs are where they are drawn, and the dog goes round them', () => {
    const p = homePlan({x: -20, z: 40}, 18), chairs = p.things.filter(t => t.id.startsWith('chair-')); expect(chairs).toHaveLength(6)
    expect(readFileSync('lib/life/rush-render/look/home.ts', 'utf8')).toContain("b.id.startsWith('chair-')) continue")
    let s = newPets(p); const by = [{x: p.rooms.kitchen.x0 + 4.4, z: p.rooms.kitchen.z0 + 1.4}, {x: p.rooms.kitchen.x0 + 2, z: p.rooms.kitchen.z0 + 2.9}, {x: p.rooms.living.x0 + 4.8, z: p.door.z}]
    for (let t = 0; t < 120; t += 0.05) { s = petsStep(s, p, {...by[Math.floor(t / 40)]!, view: t}, 0.05); if (s.dog.mode !== 'lie') for (const c of chairs) expect(s.dog.x > c.x0 && s.dog.x < c.x1 && s.dog.z > c.z0 && s.dog.z < c.z1, `${c.id} at ${t.toFixed(1)}`).toBe(false) }
    expect(dogMay(p, {x: (chairs[3]!.x0 + chairs[3]!.x1) / 2, z: (chairs[3]!.z0 + chairs[3]!.z1) / 2})).toBe(false)
  })
  it('a bottle on a table is open, its cap beside it; and what she peels is in her hands', () => {
    const g = new THREE.CylinderGeometry(0.03, 0.03, 0.2325, 12, 12).translate(0, 0.11625, 0), m = new THREE.Mesh(g, new THREE.MeshStandardMaterial()), root = new THREE.Group(); root.add(m); openBottle(root, x => x)
    const P = m.geometry.getAttribute('position'); let top = 0, beside = 0; for (let i = 0; i < P.count; i++) { if (P.getX(i) < 0.031) top = Math.max(top, P.getY(i)); else beside = Math.max(beside, P.getY(i)) }
    expect(top).toBeLessThan(0.2151); expect(beside).toBeGreaterThan(0); expect(beside).toBeLessThan(0.03)
    let was = stroke(0).k; for (let t = 0; t < 6; t += 1 / 30) { const k = stroke(t).k; expect(Math.abs(k - was)).toBeLessThan(0.08); was = k }
  })
  it('a look that lost its glass to a talk is given back to the next finger', () => {
    const src = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8'); expect(src).toContain('steerFrame(lookHeld() ? null'); expect(src).toContain('{ if (lookHeld()) return; lookPtr.current =')
  })
})
