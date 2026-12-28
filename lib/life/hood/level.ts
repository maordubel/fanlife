/**
 * LIFE · the hood — the open neighbourhood, built as a RUSH `Level` with no clock.
 *
 * One continuous street plan, the same for every club and different on every seed (the side streets move):
 *   · the HOME block at the top of the main street (the front door; Dad on the step);
 *   · the MAIN STREET running 330 m to the ground's gate, three crossings with traffic;
 *   · the KIOSK on the first crossing's near corner, the MATE on the second crossing's far corner;
 *   · the SCHOOL in the first side street (its yard, its corridor and one classroom: `places/school.ts`), the small PITCH at the end of the second side street;
 *   · the GROUND at the end of the road, the way RUSH's street already draws it.
 * The walkable world is the union of rects (`areas`); every mover is a function of time (`level.ts`). Club-agnostic:
 * the club arrives as its skin and its cast (first names only where the pack has them). No fact, date or score here.
 */
import {homePlan, homeSetTown} from './places/home'
import {CLUB_TOWN} from '@/lib/life/flowArtSpec'
import {schoolPlan, yardChildren} from './places/school'
import {onLinesDoes} from './courtFolk'
import {courtPlan} from './places/court'
import {hallPlan} from './places/hall'
import {shopPlan, shopSites} from './places/shop'
import {VENUES, solidThings, venuePlan, venueSites, type VenueId, type VenuePlan} from './places/venue'
import {fixtures} from './places/fixtures'
import {frontRows, standFloor, standPlan, walkwayCrowd} from './places/stand'
import {wayPeople} from './places/wayIn'
import {look, rng, type Car, type Level, type Look, type Pickup, type Stander, type Step, type Walker} from '@/lib/life/rush/level'
import {knownLook} from '@/lib/life/rush/call'
import type {MissionSpec} from '@/lib/life/rush/spec'
import {bannedColour} from '@/lib/life/rush-render/colour'
import type {ArchiveRef, CastMember} from '@/lib/life/universal/types'
import type {VoxelSkin} from '@/lib/life/universal/skin'
import type {HoodMeta, HoodPerson, PersonId} from './types'
import {CAST_OF_PERSON, castName, packNamesOf} from './cast'
import {hoodWord} from './words'
import {CAST_BOOK, castEntry} from './castBook'
import {castSpots, type CastAreas} from './castPlace'
import {HOME} from './places/home'
import {VENUE} from './places/venue'

/** what the hood needs of a club: its skin and its cast (roles with names where the pack has them) */
export type HoodClub = {id: string; /** the first leg under a chapter's night, by mission (story/night.ts → storyLegs) */ legs?: Readonly<Record<string, import('@/lib/life/universal/types').ArchiveRef>>; /** the club's own crest, home shirts by season and album stickers (`lib/clubs/life/things.ts`); absent on a stand that does not load them */ things?: import('./things').HoodThings; skin: VoxelSkin; cast: Readonly<Record<string, Pick<CastMember, 'name' | 'role' | 'look'>>>; /** the names the pack gives its people, Mum and Dad included (`LifePack.given`): how the street names the father */ given?: Readonly<Record<string, string>>; /** the archive nights the Fitter dated, by chapter (`storyNights`); absent: every chapter is personal */ nights?: Readonly<Record<string, ArchiveRef>>; /** the club's own city as its pack records it (Tel Aviv pictures only for Tel Aviv) */ town?: string | null; /** the life's birth year (`LIFE_TIMELINE`), when the club has one: the street is dressed for the boy's years */ born?: number | null; /** the country the pack records, for the era's money */ country?: string | null}

export const HOOD = {length: 330, half: 7, walk: 11, side: 62, sideW: 7, age: 11, talk: 2.2} as const
/** the universal cast role each person is, and how it looks to the sim */
const ROLE: Record<PersonId, string> = {dad: 'dad', mate: 'friend', kiosk: 'kiosk', neighbour: 'neighbour'}

export function hoodSpec(clubId: string, seed: number, time: 'day' | 'night' | 'dusk' = 'dusk'): MissionSpec {
  return {template: 'hood', verb: 'run', camera: 'chase', route: 'main', seed, skin: clubId, age: HOOD.age, time, weather: 'clear', clock: 1, hazards: ['traffic', 'crowd'], difficulty: 1, mandatory: false, anchor: null, title: 'The hood', brief: ''}
}

/** a cast member as the level draws him: his own look, minus every colour the club's page may not print */
function personLook(club: HoodClub, id: PersonId, scarf: boolean): Look {
  const m = club.cast[ROLE[id]]
  const base: Look = {tone: 0, hair: 0, top: 0, pants: 0, kit: false, cap: false, scarf, beard: false, size: 1}
  if (!m) return base
  const k = knownLook(ROLE[id], m.look, HOOD.age)
  const hex = Object.fromEntries(Object.entries(k.hex).filter(([, h]) => h && !bannedColour(h, club.skin)))
  return {...base, kit: k.kit, cap: k.cap, scarf: scarf || k.scarf, beard: k.beard, size: k.tall ? 1.08 : 0.99, hex, grey: k.grey}
}

const STEP: Omit<Step, 'kind' | 'x' | 'z' | 'key' | 'say'> = {r: HOOD.talk, npc: null, cost: 0, hold: 0, group: 0, joins: false, leaves: false, reveals: false}

export function hoodLevel(club: HoodClub, seed: number): Level {
  const r = rng(seed ^ 2_654_435_761), jr = rng(seed + 7919)
  const {length: L, half, walk, side, sideW} = HOOD
  const gateZ = -L
  // the side streets move with the seed (their own stream): the same hood, a different corner every time
  const crossings = [-62, -134, -212].map(z => z + Math.round((jr() - 0.5) * 16))
  const [c1, c2] = crossings as [number, number, number]

  /* the fixtures */
  const door = {x: -walk + 0.4, z: 6.5}
  const kz = c1 + 10.5
  const kiosk = {x: -(walk - 1.1), z: kz}
  const school = {x: side - 30 + Math.round(jr() * 6), z: c1 - sideW}
  const pitch = {x: -side + 8, z: c2, w: 13, d: 12.4}

  /* the people (solid in the sim, drawn and named by the hood's own dressing) */
  const who = (id: PersonId, x: number, z: number, scarf = false): HoodPerson => {
    // THE WORKER's people (rule life-cast-is-the-workers): THE WORKER's names on its club, a local name on every other; Dad stays Dad
    const given = id === 'dad' ? null : castName(club.id, CAST_OF_PERSON[id], packNamesOf(club), hoodWord)
    return {id, name: given, role: ROLE[id], x, z, r: HOOD.talk, look: personLook(club, id, scarf)}
  }
  const people: HoodPerson[] = [who('dad', -walk + 1.9, door.z + 0.7), who('neighbour', walk - 2.1, 3.5), who('kiosk', -walk + 3.0, kz), who('mate', walk - 2.4, c2 + 9.2, true)]
  const at = (id: PersonId) => people.find(p => p.id === id)!

  /* the one job: Before kick-off. Batteries on the kiosk's counter, the scarf with the mate, then back to Dad. */
  const steps: Step[] = [
    {...STEP, kind: 'collect', x: kiosk.x + 2.8, z: kz, r: 1.1, key: 'hood.obj.batteries', say: null},
    {...STEP, kind: 'talk', x: at('mate').x, z: at('mate').z, key: 'hood.obj.scarf', say: 'hood.say.mate.scarf'},
    {...STEP, kind: 'talk', x: at('dad').x, z: at('dad').z, key: 'hood.obj.dad', say: 'hood.say.dad.thanks'},
  ]
  const pickups: Pickup[] = [{x: kiosk.x + 2.8, z: kz - 2.6, kind: 'battery', step: 0}, {x: kiosk.x + 2.8, z: kz + 2.6, kind: 'battery', step: 0}]

  /* traffic on every crossing, calm enough to read */
  const cars: Car[] = []
  crossings.forEach(z => { for (let k = 0; k < 2; k++) { const dir: 1 | -1 = k % 2 ? -1 : 1; cars.push({axis: 'x', lane: z + (dir === 1 ? -2.4 : 2.4), dir, v: 6.5 + r() * 4, p0: -60 + r() * 120, span: [-70, 70], len: 4.4, wid: 1.9, police: false, colour: Math.floor(r() * 6)}) } })

  /* people walking the main street, the corners, the school gate, the pitch, the knot at the ground */
  const walkers: Walker[] = []
  for (let i = 0; i < 44; i++) { const onWalk = r() < 0.65, sd = r() < 0.5 ? -1 : 1; walkers.push({x: onWalk ? sd * (half + 1 + r() * (walk - half - 1.8)) : (r() - 0.5) * (half * 2 - 2), z0: 10 - r() * (L - 10), v: 1.2 + r() * 1.3, span: [gateZ + 16, 16], look: look(r)}) }
  const standers: Stander[] = people.map(p => ({x: p.x, z: p.z, face: 0, look: p.look, role: 'fan', hidden: true}))
  // nobody stands at a person's elbow: a stranger 0.8 m from the man he came to talk to is a wall he is pinned against
  // when he walks on (playtest r5: the corner's fan beside Ofir). The stranger steps back along the pavement instead.
  const room = (x: number, z: number): number => people.some(p => Math.hypot(p.x - x, p.z - z) < 1.8) ? z + 2.4 : z
  const stand = (x: number, z: number, o: Partial<Look> = {}) => standers.push({x, z: room(x, z), face: r() * 6.28, look: look(r, {kit: r() < 0.85, scarf: r() < 0.7, ...o}), role: 'fan'})
  { const from = standers.length
    for (let i = 0; i < 26; i++) { const sd = r() < 0.5 ? -1 : 1; stand(sd * (1.7 + r() * 7.3), gateZ + 6 + r() * 9) }
    for (const s of standers.slice(from)) s.crew = 'gate' }
  for (const c of crossings) for (const sd of [-1, 1]) { stand(sd * (walk - 1.6), c + 8.6 + r()); if (r() < 0.6) stand(sd * (walk + 2 + r() * 12), c + (r() < 0.5 ? -4.6 : 4.6)) }
  for (let i = 0; i < 5; i++) stand(school.x - 3 + i * 1.5 + r() * 0.6, school.z + 1.6 + r() * 1.5, {size: 0.78, kit: true})
  // the court beside the second side street (places/court.ts): the children who are always on it are inside its lines (children, in a
  // child's body: at 0.92 the street drew them as grown men and women), and every other one keeps a ball (courtFolk.ts)
  const court = courtPlan(pitch, side, sideW)
  for (let i = 0; i < 4; i++) { stand(court.lines.x0 + 1 + r() * (court.lines.x1 - court.lines.x0 - 2), court.lines.z0 + 1 + r() * (court.lines.z1 - court.lines.z0 - 2), {size: 0.8, kit: true, scarf: false}); { const does = onLinesDoes(i); if (does) standers[standers.length - 1]!.idle = does } }

  /* inside the ground: the tunnel and the walkway at the top of the terrace, and the people along its barrier */
  const plan = standPlan(gateZ)
  for (const w of walkwayCrowd(plan, r)) standers.push({x: w.x, z: w.z, face: w.face, look: look(r, {kit: r() < 0.85, scarf: r() < 0.7}), role: 'fan', crew: 'terrace'})

  // the two rows he looks down on: short and tall, half of them in their own clothes, caps here and there (off the place itself, so the street's own draws stay where they were)
  for (const [i, w] of frontRows(plan, r).entries()) { const kit = r() < 0.9, scarf = r() < 0.6, k = (n: number) => ((i * 7 + n * 5) % 11) / 11
    standers.push({x: w.x, z: w.z, face: w.face, look: look(r, {kit: kit && k(1) < 0.6, scarf: scarf || k(2) < 0.4, cap: k(3) < 0.2, size: 0.86 + k(4) * 0.24}), role: 'fan', crew: 'terrace'}) }

  // on the way in (places/wayIn.ts): the man at the turnstile and whoever leans on the stairs (their own stream: nobody else moves)
  { const wr = rng(seed ^ 9_181_777); for (const w of wayPeople(plan)) standers.push({x: w.x, z: w.z, face: w.face, look: look(wr, w.steward ? {kit: false, scarf: false, cap: true, top: 1, size: 1.02} : {kit: wr() < 0.7, scarf: wr() < 0.8}), role: 'fan', crew: 'terrace'}) }

  const flat = homePlan(door, walk, homeSetTown(CLUB_TOWN[club.id]))
  // Every club shares the architecture. Only Tel Aviv can resolve the historic plates.
  const hall = hallPlan(crossings[2]!, sideW, side)

  /* the school behind its gate: the children in the yard at break (their own stream: nobody else on the street moves) */
  const yard = schoolPlan(school), yr = rng(seed ^ 6045697), yardFrom = standers.length
  for (const k of yardChildren(yard, yr)) standers.push({x: k.x, z: k.z, face: k.face, look: look(yr, {size: k.size, kit: yr() < 0.5, scarf: false, cap: false, beard: false}), role: 'fan', crew: 'yard'})
  const yardKids = standers.slice(yardFrom)

  /* the two shops on the street nearest the ground (places/shop.ts): the club's own and FAN LIFE's, walked into off the pavement */
  const site = shopSites(crossings, sideW, walk)
  const shops = {club: shopPlan('club', site.club.x0, site.club.frontZ, site.club.dir), fanlife: shopPlan('fanlife', site.fanlife.x0, site.fanlife.frontZ, site.fanlife.dir)}
  // a few people browsing in each, never in the doorway (the clerk is drawn by the shop itself)
  for (const sp of [shops.club, shops.fanlife]) standers.push({x: sp.clerk.x, z: sp.clerk.z, face: sp.clerk.face, look: look(r, {kit: sp.id === 'club', scarf: false, cap: false}), role: 'fan', work: sp.clerk.work})
  // the older fan at the heritage case, in both shops: grey, a period scarf and a coat, his hand on the glass (GOLD §19)
  for (const sp of [shops.club, shops.fanlife]) { const er = rng(seed ^ 0x51d3 ^ (sp.id === 'club' ? 1 : 2)); standers.push({x: sp.elder.x, z: sp.elder.z, face: sp.elder.face, look: {...look(er, {kit: false, scarf: true, cap: false, beard: er() < 0.5}), grey: true}, role: 'fan', work: {...sp.elder.work, kind: 'fold'}}) }
  for (const sp of [shops.club, shops.fanlife]) for (let i = 0; i < 3; i++) { const f = sp.rooms.floor, b = sp.browse?.[i]; standers.push({x: b?.x ?? f.x0 + 2.4 + i * 3.1, z: b?.z ?? (f.z0 + f.z1) / 2 + (i % 2 ? 1.6 : -1.4), face: ((spin: number) => b?.face ?? spin)(r() * 6.28), look: look(r, {kit: r() < 0.8, scarf: r() < 0.5}), role: 'fan'}) }

  /* the rest of the bible's neighbourhood (places/venue.ts): the cafe, the workshop, the ticket office, the club office, the
     press desk, the travel hub, his adult home, his business, the training ground and the quiet square, each on a side
     street, walked into; the bible's occupants in each */
  // (the hall keeps the side-street frontage it had before it turned its gable to the street: the places stand where they stood)
  const vsite = venueSites(crossings, sideW, walk, side, [yard.lot, court.lot, ...(hall ? [hall.lot] : []), shops.club.lot, shops.fanlife.lot])
  const venues: Partial<Record<VenueId, VenuePlan>> = {}
  for (const id of VENUES) { const s = vsite[id]; if (s) venues[id] = venuePlan(id, s.x0, s.frontZ, s.dir) }
  for (const vp of Object.values(venues)) for (const pp of vp!.people) standers.push({x: pp.x, z: pp.z, face: pp.face, look: look(r, {kit: r() < 0.4, scarf: r() < 0.3}), role: 'fan'})
  // the tattoo artist, by the bench (his own look, so nobody else on the street changes by a throw of the dice)
  { const t = venues.tattoo, r0 = t?.rooms[0]; if (t && r0) standers.push({x: r0.x0 + 3.95, z: t.frontZ + t.dir * 2.75, face: Math.atan2(-1, t.dir * 0.4), look: {tone: 0, hair: 0, top: 0, pants: 0, kit: false, cap: false, scarf: false, beard: true, size: 1.02, hex: {skin: '#c99a78', hair: '#231d1b', top: '#24272c', pants: '#2c3340'}}, role: 'fan'}) }

  /* the cast book's people (castBook.ts): each in his own place, his hands on his own thing, there in his own years */
  const vz = (id: VenueId) => venues[id]?.rooms.map(q => ({x0: q.x0, x1: q.x1, z0: q.z0, z1: q.z1})) ?? []
  const mateAt = at('mate'), pav = (cx: number, cz: number, sd: 1 | -1) => [{x0: sd > 0 ? half + 0.4 : -walk + 0.4, x1: sd > 0 ? walk - 0.4 : -half - 0.4, z0: cz - 7, z1: cz + 7}]
  const areas: CastAreas = {
    y: {kitchen: HOME.y, corner: 0.16, kiosk: 0.16, yard: 0.16, court: 0.04, barrier: 0, cafe: VENUE.y, workshop: VENUE.y, ticket: VENUE.y, office: VENUE.y, media: VENUE.y, station: VENUE.y, business: VENUE.y, training: VENUE.y, park: VENUE.y},
    zone: {kitchen: [flat.rooms.kitchen], corner: pav(mateAt.x, mateAt.z, mateAt.x > 0 ? 1 : -1), kiosk: pav(kiosk.x, kz, kiosk.x > 0 ? 1 : -1), yard: [yard.rooms.class], court: [court.lines], barrier: [plan.walkway],
      cafe: vz('cafe'), workshop: vz('workshop'), ticket: vz('ticket'), office: vz('office'), media: vz('media'), station: vz('station'), business: vz('business'), training: vz('training'), park: vz('park')},
    solid: [...flat.things, ...yard.things, ...court.walls, {x0: kiosk.x - 1.3, x1: kiosk.x + 1.3, z0: kz - 1.7, z1: kz + 1.7}, ...Object.values(venues).flatMap(vp => solidThings(vp!))],
    keepOut: [...people.map(p => ({x: p.x, z: p.z, r: 1.9})), {x: flat.door.x, z: flat.door.z, r: 1.6}, {x: 0, z: (plan.walkway.z0 + plan.walkway.z1) / 2, r: 2.4}, /* his own place at the rail, and whoever is beside him there: nobody of the book stands between them (job.ts → barrierSpot) */ {x: 0, z: plan.walkway.z0 + 1, r: 3.4},
      ...Object.values(venues).map(vp => ({x: vp!.door.x, z: vp!.frontZ + vp!.dir * 0.9, r: 1.35})), ...Object.values(venues).flatMap(vp => vp!.spots.map(sp => ({x: sp.x, z: sp.z, r: 0.55}))), ...standers.map(s => ({x: s.x, z: s.z, r: 0.75}))],
  }
  // a real person of a club's own story stands on that club only (castBook `club`)
  const castAt = castSpots(CAST_BOOK.filter(c => !c.club || c.club === club.id), areas)
  for (const cs of castAt) {
    const c = castEntry(cs.id)!
    const hex = Object.fromEntries(Object.entries({skin: c.look.skin, hair: c.look.hair, top: c.look.top, pants: c.look.pants}).filter(([, h]) => !(club.skin?.policy && bannedColour(h, club.skin))))
    standers.push({x: cs.x, z: cs.z, face: cs.face, look: {tone: 0, hair: 0, top: 0, pants: 0, kit: false, cap: !!c.look.cap, scarf: !!c.look.scarf, beard: !!c.look.beard, size: c.look.tall ? 1.06 : 0.98, hex, grey: !!c.look.grey}, role: 'fan',
      ...(cs.work ? {work: {x: cs.work.x, z: cs.work.z, y: cs.work.y, ...(cs.work.kind !== 'wait' ? {kind: cs.work.kind} : {})}} : {}), cast: {id: c.id, from: c.from, to: c.to, off: c.off}})
  }

  const meta: HoodMeta = {
    cast: castAt, bodies: standers.filter(s => s.cast),
    stand: plan, home: flat, yard, court, ...(hall ? {hall} : {}), shops, venues, fixtures: fixtures({home: flat, kiosk: {x: kiosk.x, z: kz}, corner: at('mate'), yard, court, bus: {x: walk - 2, z: c2 + 18}, ...(hall ? {hall} : {}), gateZ, stand: plan}), crews: standers.filter(s => s.crew), yardKids,
    people, door, kiosk, school, pitch, year: typeof club.born === 'number' ? club.born + HOOD.age - 2 : null,
    places: [
      {id: 'home', key: 'hood.place.home', x: door.x + 2, z: door.z, r: 14},
      {id: 'kiosk', key: 'hood.place.kiosk', x: kiosk.x, z: kz, r: 11},
      {id: 'corner', key: 'hood.place.corner', x: at('mate').x, z: at('mate').z, r: 11},
      {id: 'school', key: 'hood.place.school', x: school.x, z: school.z + 3, r: 11},
      {id: 'pitch', key: 'hood.place.pitch', x: pitch.x, z: pitch.z, r: 9},
      {id: 'ground', key: 'hood.place.ground', x: 0, z: gateZ + 12, r: 26},
      ...(hall ? [{id: 'hall' as const, key: 'hood.place.hall', x: hall.door.x, z: hall.frontZ + 3, r: 12}] : []),
      {id: 'club-store', key: 'hood.place.club-store', x: shops.club.door.x, z: shops.club.frontZ - 2, r: 10},
      {id: 'fanlife-store', key: 'hood.place.fanlife-store', x: shops.fanlife.door.x, z: shops.fanlife.frontZ - 2, r: 10},
      ...Object.values(venues).map(vp => ({id: vp!.id, key: `hood.place.${vp!.id}`, x: vp!.door.x, z: vp!.frontZ - vp!.dir * 2, r: 10})),
    ],
    jobs: [{id: 'before-kickoff', giver: 'dad', from: 0, steps: steps.length, titleKey: 'hood.job.before-kickoff', offerKey: 'hood.say.dad.offer', againKey: 'hood.say.dad.again', doneKey: 'hood.say.dad.done'}],
  }

  return {
    place: 'street', verb: 'run', seed, half, walk, start: {x: -5.5, z: 14.5}, goal: {x: 0, z: gateZ + 3, r: 3.5}, home: null,
    bounds: {x0: -side, x1: side, z0: plan.walkway.z0, z1: 20}, crossings, cars, walkers, standers, patrols: [], targets: [], throwers: [], checks: [], voice: [],
    // no clock: the sim's own clock is a number it never reaches
    realSeconds: 1e7, timeScale: 1, length: L + 14,
    areas: [{x0: -walk + 0.5, x1: walk - 0.5, z0: gateZ + 1, z1: 20}, ...standFloor(plan), ...flat.floor, ...yard.floor, court.floor, ...(hall?.floor ?? []), ...shops.club.floor, ...shops.fanlife.floor, ...Object.values(venues).flatMap(vp => vp!.floor), ...crossings.map(z => ({x0: -side, x1: side, z0: z - sideW, z1: z + sideW}))],
    steps, pickups, rings: [], noises: [], escort: null, side, kids: false, favours: [], surges: [], grip: 1, rooms: [],
    // the kiosk is a box on the pavement: nobody walks through it
    // the bus at its stop by the second crossing (rush-render/look/places.ts draws it by the street's year)
    blocks: [{x0: kiosk.x - 0.9, x1: kiosk.x + 0.9, z0: kz - 1.3, z1: kz + 1.3, kind: 'kiosk', h: 2.4}, {x0: half - 3.45, x1: half - 0.95, z0: c2 + 18 - 5.6, z1: c2 + 18 + 5.6, kind: 'bus', h: 3.1}, ...flat.things.map(b => ({x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, kind: 'home', h: b.h})), ...yard.things.map(b => ({x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, kind: 'school', h: b.h})), ...court.things.map(b => ({x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, kind: 'court', h: b.h})), ...(hall?.things ?? []).map(b => ({x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, kind: 'hall', h: b.h})), ...[shops.club, shops.fanlife].flatMap(sp => sp.things.map(b => ({x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, kind: 'shop', h: b.h}))), ...Object.values(venues).flatMap(vp => solidThings(vp!).map(b => ({x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, kind: 'venue', h: b.h})))],
    trips: [], pace: 0.9, searches: [], creaks: [], house: null, hood: meta,
  }
}
