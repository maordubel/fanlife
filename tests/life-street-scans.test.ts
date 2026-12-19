import {readFileSync, statSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import type {District} from '@/lib/life/hood/district/build'
import {centred} from '@/lib/life/hood/district/level'
import type {ScanManifest} from '@/lib/life/rush-render/look/scans'
import manifest from '@/public/life/scans/manifest.json'

/** LIFE · street scans (rule life-real-scans-cc-by): licence, credit, phone budget and place of every scan. */
const ROWS = (manifest as ScanManifest).rows
const PLACE_TRIS = 30000, DRESS_TRIS = 4000, FILE_BYTES = 700 * 1024, CITY_BYTES = 3 * 1024 * 1024, CITY_TRIS = 150000
const JAFFA = 'jaffa-saray-square'
const file = (r: (typeof ROWS)[number]) => `public${r.file}`
const glbTriangles = (path: string) => {
  // the GLB's JSON chunk: sum index counts of every primitive (meshopt keeps accessor counts readable)
  const b = readFileSync(path), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n).toString('utf8'))
  let t = 0
  for (const m of j.meshes ?? []) for (const p of m.primitives) t += (p.indices != null ? j.accessors[p.indices].count : j.accessors[p.attributes.POSITION].count) / 3
  return t
}
const district = (club: string) => {
  const raw = JSON.parse(readFileSync(`public/life/city/${club}.json`, 'utf8')) as District
  const d = centred(raw), dx = d.rooms.find(r => r.id === 'ground')!.door.x - raw.rooms.find(r => r.id === 'ground')!.door.x
  const wide = JSON.parse(readFileSync(`public/life/city/${club}.wide.json`, 'utf8')) as {bounds: {x0: number; x1: number; z0: number; z1: number}}
  return {d, dx, wide: wide.bounds}
}

describe('LIFE · street scans: real places of Tel Aviv-Yafo and Athens, credited and phone-sized', () => {
  it('every row is CC BY 4.0 from its own Sketchfab page, except the Jaffa square used with its creator\'s permission', () => {
    expect(ROWS.length).toBeGreaterThan(0)
    for (const r of ROWS) {
      expect(r.author, r.slug).toBeTruthy(); expect(r.name, r.slug).toBeTruthy(); expect(r.place, r.slug).toBeTruthy()
      if (r.slug === JAFFA) {
        expect(r.licence).toBe('creator-permission'); expect(r.url).toBe('https://arrival.space/old_jaffa')
        expect(r.licenceNote).toMatch(/creator's public permission/); expect(r.licenceNote).toMatch(/Not CC-BY/)
        continue
      }
      expect(r.licence, r.slug).toBe('CC BY 4.0'); expect(r.licenceUrl, r.slug).toBe('https://creativecommons.org/licenses/by/4.0/')
      expect(r.url, r.slug).toBe(`https://sketchfab.com/3d-models/${r.uid}`)
    }
  })

  it('every GLB exists and is under the phone budget (triangles, bytes), per file and per city', () => {
    const cities = new Map<string, {bytes: number; tris: number}>()
    for (const r of ROWS) {
      const path = file(r), bytes = statSync(path).size, tris = glbTriangles(path)
      expect(tris, r.slug).toBe(r.triangles)
      expect(tris, r.slug).toBeLessThanOrEqual(r.role === 'place' ? PLACE_TRIS : DRESS_TRIS)
      expect(bytes, r.slug).toBeLessThanOrEqual(FILE_BYTES); expect(r.texture, r.slug).toBeLessThanOrEqual(r.role === 'place' ? 1024 : 512)
      const c = cities.get(r.city) ?? {bytes: 0, tris: 0}; c.bytes += bytes; c.tris += tris * r.puts.length; cities.set(r.city, c)
    }
    for (const [city, c] of cities) { expect(c.bytes, city).toBeLessThanOrEqual(CITY_BYTES); expect(c.tris, city).toBeLessThanOrEqual(CITY_TRIS) }
    expect(statSync(file(ROWS.find(r => r.slug === JAFFA)!)).size).toBeLessThanOrEqual(2 * 1024 * 1024)
  })

  it('every scan stands inside its city: district rows inside the district, city rows inside the full-city layer', () => {
    for (const club of new Set(ROWS.map(r => r.club))) {
      const {d, dx, wide} = district(club), ids = new Set(d.buildings.map(b => b.id))
      for (const r of ROWS.filter(x => x.club === club)) {
        const b = r.zone === 'district' ? d.bounds : {x0: wide.x0 + dx, x1: wide.x1 + dx, z0: wide.z0, z1: wide.z1}
        expect(r.puts.length, r.slug).toBeGreaterThan(0)
        for (const p of r.puts) {
          expect(p.x, r.slug).toBeGreaterThanOrEqual(b.x0); expect(p.x, r.slug).toBeLessThanOrEqual(b.x1)
          expect(p.z, r.slug).toBeGreaterThanOrEqual(b.z0); expect(p.z, r.slug).toBeLessThanOrEqual(b.z1)
          expect(Number.isFinite(p.ry), r.slug).toBe(true)
        }
        for (const id of r.hide) expect(ids.has(id), `${r.slug} hides ${id}`).toBe(true)
      }
    }
  })

  it('/credits, the import register and the provenance file name every scan and author', () => {
    const page = readFileSync('app/credits/page.tsx', 'utf8'), register = readFileSync('docs/fanlife/import-register.md', 'utf8')
    expect(page).toMatch(/public\/life\/scans\/manifest\.json/); expect(page).toMatch(/ScansShelf/)
    for (const r of ROWS) expect(register, r.slug).toContain(r.author)
    expect(register).toContain('arrival.space/old_jaffa')
    const prov = readFileSync('content/manual/asset-provenance.json', 'utf8')
    expect(prov).toContain('public/life/scans'); expect(prov).toContain('tlv/jaffa-saray-square.glb')
  })
})
