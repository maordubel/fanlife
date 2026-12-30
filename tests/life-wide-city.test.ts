/**
 * LIFE · the full city (rule life-full-city): the whole real city round the playable district, from Overture Maps, in the
 * district's own frame, never on top of the district, and within its size and triangle budgets.
 */
import {describe, expect, it} from 'vitest'
import {existsSync, readFileSync, statSync} from 'node:fs'
import * as THREE from 'three'
import type {District} from '@/lib/life/hood/district/build'
import {centred} from '@/lib/life/hood/district/level'
import {decodeWide, vdec, type WideRaw} from '@/lib/life/hood/district/wide'
import {wideHeight, standWide, WIDE_TONES, WIDE_TRIS} from '@/lib/life/rush-render/look/wideCity'

const CLUBS = ['hapoel-tel-aviv', 'panathinaikos']
const read = <T,>(p: string) => JSON.parse(readFileSync(p, 'utf8')) as T

describe('LIFE full city (Overture, 19.12.2026)', () => {
  it('the integer strings decode', () => {
    expect(vdec('')).toEqual([])
    // 0, -1, 1, 16, -17, 1000 as wide.py `venc` writes them
    expect(vdec('ABCgBhBw-B')).toEqual([0, -1, 1, 16, -17, 1000])
  })
  for (const club of CLUBS) describe(club, () => {
    const path = `public/life/city/${club}.wide.json`
    it('exists, credits its source, keeps to its size budget', () => {
      expect(existsSync(path)).toBe(true)
      expect(statSync(path).size).toBeLessThan(1_550_000)
      const raw = read<WideRaw>(path)
      expect(raw.club).toBe(club)
      expect(raw.source).toMatch(/Overture/)
      expect(raw.licence).toMatch(/ODbL/)
      expect(raw.b.length).toBeGreaterThan(20_000)
      expect(raw.r.flat().length).toBeGreaterThan(5_000)
    })
    it('is in the district frame: it surrounds the district, and nothing of it stands on the district', () => {
      const d = read<District>(`public/life/city/${club}.json`), raw = read<WideRaw>(path)
      const w = decodeWide({...raw, door: {x: 0, z: 0}}) // the district's own frame
      // the sources' area holds the whole district, and reaches well past it on every side
      expect(w.bounds.x0).toBeLessThan(d.bounds.x0 - 1000); expect(w.bounds.x1).toBeGreaterThan(d.bounds.x1 + 1000)
      expect(w.bounds.z0).toBeLessThan(d.bounds.z0 - 1000); expect(w.bounds.z1).toBeGreaterThan(d.bounds.z1 + 1000)
      // the full city's buildings gather round the district: the nearest are a street away from its last blocks
      const cells = new Set<string>(), C = raw.bcell ?? 5, key = (x: number, z: number) => Math.floor(x / C) + ':' + Math.floor(z / C)
      for (const b of d.buildings) for (const q of b.p) cells.add(key(q.x, q.z))
      let inside = 0, near = 0
      for (const b of w.buildings) {
        let cx = 0, cz = 0; const n = b.p.length / 2; for (let i = 0; i < n; i++) { cx += b.p[i * 2]!; cz += b.p[i * 2 + 1]! } cx /= n; cz /= n
        if (cells.has(key(cx, cz))) inside++
        if (cx > d.bounds.x0 - 150 && cx < d.bounds.x1 + 150 && cz > d.bounds.z0 - 150 && cz < d.bounds.z1 + 150) near++
      }
      expect(inside).toBe(0)
      expect(near).toBeGreaterThan(500)
    })
    it('in the level frame it moves with the district (the ground door on x = 0)', () => {
      const d = read<District>(`public/life/city/${club}.json`), raw = read<WideRaw>(path), c = centred(d), w = decodeWide(raw)
      expect(w.bounds.x0 - raw.bounds.x0).toBeCloseTo(c.bounds.x0 - d.bounds.x0, 1)
    })
    it('stands up within its triangle budget, never yellow', () => {
      const d = centred(read<District>(`public/life/city/${club}.json`)), w = decodeWide(read<WideRaw>(path))
      for (const lite of [false, true]) {
        const g = new THREE.Group(), r = standWide({group: g, district: d, lite, banned: () => false}, w)
        expect(r.triangles).toBeLessThanOrEqual(lite ? WIDE_TRIS.lite : WIDE_TRIS.high)
        expect(r.buildings).toBeGreaterThan(lite ? 800 : 2000)
        console.log(club, lite ? 'lite' : 'high', 'buildings', r.buildings, 'triangles', r.triangles, 'ground tris', r.ground)
        for (const m of r.meshes) { m.geometry.dispose(); (m.material as THREE.Material).dispose() }
      }
    })
  })
  it('a shed nobody measured is one storey, not a tower', () => {
    expect(wideHeight(12, 9.6)).toBe(3); expect(wideHeight(12, -16)).toBe(3); expect(wideHeight(12, 180)).toBe(12); expect(wideHeight(40, 20)).toBe(40); expect(wideHeight(2, 90)).toBe(3)
  })
  it('the walls are greys and whites, never yellow', () => {
    for (const hex of Object.values(WIDE_TONES).flat()) {
      // near-neutral: the gap between the strongest and weakest channel stays small (a yellow is a wide one)
      const n = parseInt(hex.slice(1), 16), ch = [n >> 16, (n >> 8) & 255, n & 255]
      expect(Math.max(...ch) - Math.min(...ch)).toBeLessThan(48)
    }
  })
})
