/** LIFE · the boats of Piraeus lie where the map has water (hood/district/moor.ts, look/boats.ts; 31.12.2026) */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import type {District} from '@/lib/life/hood/district/build'
import {onRoad as roadAt} from '@/lib/life/hood/district/footprints'
import {BOAT, berths} from '@/lib/life/hood/district/moor'
import {atSea} from '@/lib/life/hood/district/sea'
import {boatShape} from '@/lib/life/rush-render/look/boats'
import {isYellowHex} from '@/lib/isYellow'

const d = JSON.parse(readFileSync('public/life/city/athens/piraeus.json', 'utf8')) as District, fleet = berths(d)
describe('the boats of Piraeus', () => {
  it('fills the port and the small harbours, the same way every time', () => {
    for (const k of ['ferry', 'caique', 'sail'] as const) expect(fleet.filter(b => b.kind === k).length, k).toBeGreaterThan(2)
    expect(berths(d)).toEqual(fleet)
    const port = d.places!.find(p => p.id === 'port')!.at
    for (const b of fleet) if (b.kind === 'ferry') expect(Math.hypot(b.x - port.x, b.z - port.z)).toBeLessThan(800)
  })
  it('keeps every boat afloat, off the streets, and out of the next one’s way', () => {
    fleet.forEach((b, i) => {
      const {l, b: w} = BOAT[b.kind], s = Math.sin(b.ry), c = Math.cos(b.ry)
      for (const t of [-0.46, 0, 0.5]) for (const u of [-0.5, 0.5]) { const q = {x: b.x + s * l * t + c * w * u, z: b.z + c * l * t - s * w * u}; expect(atSea(d.sea, q), `${b.kind} ${i}`).toBe(true); expect(roadAt(d, q.x, q.z), `${b.kind} ${i}`).toBeFalsy() }
      for (const o of fleet.slice(i + 1)) expect(Math.hypot(o.x - b.x, o.z - b.z)).toBeGreaterThan((w + BOAT[o.kind].b) / 2)
    })
  })
  it('has no boat where there is no sea', () => expect(berths({...d, sea: undefined})).toEqual([]))
  it('is light, sits in the water, and is no club’s yellow', () => {
    for (const [k, most] of [['ferry', 1300], ['caique', 650], ['sail', 560]] as const) { const g = boatShape(k), p = g.attributes.position!, c = g.attributes.color!; g.computeBoundingBox()
      expect(p.count / 3, k).toBeLessThan(most); expect(g.boundingBox!.min.y).toBeLessThan(0); expect(g.boundingBox!.max.z - g.boundingBox!.min.z).toBeGreaterThanOrEqual(BOAT[k].l - 0.01)
      const hex = new Set<string>(); for (let i = 0; i < c.count; i += 3) hex.add('#' + [c.getX(i), c.getY(i), c.getZ(i)].map(v => Math.round((v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055) * 255).toString(16).padStart(2, '0')).join(''))
      for (const h of hex) expect(isYellowHex(h), `${k} ${h}`).toBe(false) }
  })
})
