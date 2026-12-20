/**
 * LIFE · the city audit's first half: the layers of each pilot city exactly as the game holds them (after
 * `cityLevel`: centred on the ground's door, pavements fitted, footprints cleared from doors and shelters), plus the
 * game's own answer to "may he stand here" (`openGround`) on a half-metre grid. scripts/life/city/gis-audit.py reads the
 * file this writes. Run: node --import tsx scripts/life/city/gis-layers.ts <out.json>
 */
import {readFileSync, writeFileSync} from 'node:fs'
import {hoodLevel} from '@/lib/life/hood/level'
import {cityLevel} from '@/lib/life/hood/district/level'
import {BUS, beside, cumOf} from '@/lib/life/hood/district/bus'
import {onRoad} from '@/lib/life/hood/district/footprints'
import {openGround} from '@/lib/life/rush/sim'
import type {District} from '@/lib/life/hood/district/build'

const out = process.argv[2]
if (!out) throw new Error('usage: gis-layers.ts <out.json>')
const CELL = 0.5
const clubs: Record<string, unknown> = {}
for (const id of ['hapoel-tel-aviv', 'panathinaikos']) {
  const raw = JSON.parse(readFileSync(`public/life/city/${id}.json`, 'utf8')) as District
  const osm = JSON.parse(readFileSync(`content/life/city/${id}.osm.json`, 'utf8')) as {origin: [number, number]}
  const base = hoodLevel({id, skin: {} as never, cast: {}, given: {}, nights: {}, things: null, born: 1980} as never, 1)
  const L = cityLevel(base, raw, 1), H = L.hood!, D = H.city!.district
  const shift = -raw.rooms.find(r => r.id === 'ground')!.door.x
  // the doors the game walks him to: each room's interaction point, as the level holds it
  const doors: {id: string; kind: string; x: number; z: number; r: number}[] = []
  const push = (id: string, kind: string, p: {x: number; z: number; r?: number} | undefined | null) => { if (p) doors.push({id, kind, x: p.x, z: p.z, r: p.r ?? 2}) }
  push('home', 'level-door', H.home?.door)
  for (const [k, v] of Object.entries(H.venues ?? {})) push(k, 'level-door', v?.door)
  push('club-store', 'level-door', H.shops?.club.door); push('fanlife-store', 'level-door', H.shops?.fanlife.door)
  if (H.hall) push('hall', 'level-door', H.hall.door)
  for (const p of H.places) push(p.id, 'place', p)
  const bus = D.bus ? (() => { const cum = cumOf(D.bus!.line); return {line: D.bus!.line, stops: D.bus!.stops.map(s => ({...s, shelter: beside(D.bus!.line, cum, s.d, BUS.shelter)}))} })() : null
  // the game's own walkable mask over the district, one bit per half metre
  const b = D.bounds, W = Math.ceil((b.x1 - b.x0) / CELL), Hh = Math.ceil((b.z1 - b.z0) / CELL)
  const bits = Buffer.alloc(Math.ceil(W * Hh / 8))
  for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) if (openGround(L, b.x0 + (i + 0.5) * CELL, b.z0 + (j + 0.5) * CELL)) { const k = j * W + i; bits[k >> 3]! |= 1 << (k & 7) }
  clubs[id] = {
    frame: {osmOrigin: osm.origin, home: raw.origin, turnDeg: raw.turn, squeeze: id === 'hapoel-tel-aviv' ? 0.55 : 1, shift},
    streets: D.streets.map(s => ({id: s.id, name: s.name, cls: s.cls, road: s.road, walk: s.walk, oneway: s.oneway, p: s.p})),
    buildings: D.buildings.map(x => ({id: x.id, p: x.p, h: x.h, src: x.src ?? null})),
    green: D.green.map(g => ({id: g.id, kind: g.kind, name: g.name, p: g.p})),
    rooms: D.rooms.map(r => ({id: r.id, basis: r.basis, name: r.name, street: r.street, at: r.at, door: r.door, face: r.face, onRoad: !!onRoad(D, r.door.x, r.door.z, 0)})),
    doors: doors.map(d => ({...d, open: openGround(L, d.x, d.z), onRoad: !!onRoad(D, d.x, d.z, 0)})),
    bus: bus && {line: bus.line, stops: bus.stops.map(s => ({...s, shelterOpen: openGround(L, s.shelter.x, s.shelter.z), shelterOnRoad: !!onRoad(D, s.shelter.x, s.shelter.z, 0)}))},
    start: {x: L.start.x, z: L.start.z},
    mask: {x0: b.x0, z0: b.z0, cell: CELL, w: W, h: Hh, bits: bits.toString('base64')},
  }
  console.log(id, 'streets', D.streets.length, 'buildings', D.buildings.length, 'doors', doors.length, 'mask', W, 'x', Hh)
}
writeFileSync(out, JSON.stringify(clubs))
