import {describe, expect, it} from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import type {District} from '@/lib/life/hood/district/build'
import {onRoad} from '@/lib/life/hood/district/footprints'
import {placeScenes, SCENES} from '@/lib/life/rush-render/look/scenes'

/** LIFE · the composed scenes on the ground (look/scenes.ts), over the two real cities: full enough to feel lived in, and
 *  never in a road, a door or on each other. */
type V = {x: number; z: number}
const read = (club: string) => JSON.parse(fs.readFileSync(path.resolve(process.env.LIFE_CITY_DIR ?? 'public/life/city', `${club}.json`), 'utf8')) as District
const seg = (p: V[], q: V) => { let m = Infinity; for (let i = 0; i + 1 < p.length; i++) { const a = p[i]!, b = p[i + 1]!, dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.z - a.z) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(a.x + dx * t - q.x, a.z + dz * t - q.z)) } return m }
const along = (p: V[], step: number, off: number, start: number) => { const out: (V & {ry: number; nx: number; nz: number})[] = []; let carry = start
  for (let i = 0; i + 1 < p.length; i++) { const a = p[i]!, b = p[i + 1]!, L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 0.01) continue; const dx = (b.x - a.x) / L, dz = (b.z - a.z) / L
    for (let t = carry; t < L; t += step) out.push({x: a.x + dx * t + dz * off, z: a.z + dz * t - dx * off, ry: Math.atan2(dx, dz), nx: dz, nz: -dx}); carry = ((carry - L) % step + step) % step } return out }
const place = (club: string, town: 'tlv' | 'ath', year: number) => { const d = read(club); return {d, list: placeScenes(d, {year, town, lite: true, along, near: (q, m) => seg(d.route, q) < m, free: q => !onRoad(d, q.x, q.z, 0.12) && !d.rooms.some(r => Math.hypot(r.door.x - q.x, r.door.z - q.z) < 1.5)})} }

describe('LIFE · composed scenes in the real streets', () => {
  for (const [club, town, year] of [['hapoel-tel-aviv', 'tlv', 1985], ['panathinaikos', 'ath', 1995]] as const) it(`${club}: many kinds, none in a road, a doorway or another scene`, () => {
    const {d, list} = place(club, town, year), kinds = new Set(list.map(p => p.use))
    if (process.env.SHOW) console.log(club, list.map(p => `${p.use} ${Math.round(p.x)},${Math.round(p.z)} ry${p.ry.toFixed(2)}`).join(' | '))
    expect(kinds.size).toBeGreaterThanOrEqual(5); expect(list.length).toBeGreaterThanOrEqual(8)
    for (const p of list) { expect(onRoad(d, p.x, p.z, 0)).toBeFalsy(); expect(d.rooms.every(r => Math.hypot(r.door.x - p.x, r.door.z - p.z) > 1.5)).toBe(true); expect(list.every(q => q === p || Math.hypot(q.x - p.x, q.z - p.z) >= 14)).toBe(true) }
    expect(place(club, town, year).list).toEqual(list)
  })
  it('a ring seller is Athens’ alone, and the children’s goal and the dominoes belong to their years', () => {
    expect(place('hapoel-tel-aviv', 'tlv', 1985).list.some(p => p.use === 'rings')).toBe(false)
    const late = place('panathinaikos', 'ath', 2022).list; expect(late.some(p => p.use === 'goal' || p.use === 'domino')).toBe(false); expect(SCENES.goal.to).toBeLessThan(2022)
  })
})
