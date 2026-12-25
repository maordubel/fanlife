import {READY} from '@/lib/life/hood/ready'
import {existsSync, readFileSync, statSync} from 'node:fs'
import {join} from 'node:path'
import {describe, expect, it} from 'vitest'
import {flatOf, roomFile, roomLight, setTexture} from '@/lib/life/rush-render/look/roomKit'

// this file judges the new places themselves, shown or not (lib/life/hood/ready.ts)
READY.home = READY.shop = READY.stand = true

/**
 * The rooms made in Blender (scripts/life/blender/rooms/, rule life-blender-skills-pack): every source CC0 and named,
 * every file the game asks for present, textures no bigger than 1K (512 on the phone), the phone's build a handful of
 * draws, no yellow in a set, and the code that lays them wired where the flat and the way in are built.
 */
const ROOT = join(process.cwd(), 'public/life/blender/rooms')
const manifest = JSON.parse(readFileSync(join(ROOT, 'manifest.json'), 'utf8')) as {
  sources: Record<string, {site: string; url: string; licence: string}>
  sets: Record<string, {metres: number; yellow: number; maps: Record<string, Record<string, string>>}>
  assets: Record<string, {glb: string; light: string; lightPx: number; triangles: number; parts: string[]}>
  files: {file: string; bytes: number; px?: number}[]
}
const pub = (url: string) => join(process.cwd(), 'public', url)

describe('LIFE rooms kit', () => {
  it('names a CC0 source for every set, from ambientCG or Poly Haven', () => {
    expect(Object.keys(manifest.sources).length).toBeGreaterThanOrEqual(6)
    for (const s of Object.values(manifest.sources)) {
      expect(s.licence).toBe('CC0 1.0')
      expect(['ambientCG', 'Poly Haven']).toContain(s.site)
      expect(s.url).toMatch(/^https:\/\/(ambientcg\.com|polyhaven\.com)\//)
    }
  })

  it('ships every file the game asks for, for every room and tier', () => {
    for (const asset of ['flat-il', 'flat-gr', 'way-old', 'way-leo', 'way-new'] as const) for (const lite of [false, true]) {
      expect(existsSync(pub(roomFile(asset, lite))), roomFile(asset, lite)).toBe(true)
      expect(existsSync(pub(roomLight(asset, lite))), roomLight(asset, lite)).toBe(true)
    }
    for (const set of ['terrazzo-il', 'terrazzo-gr', 'tile', 'concrete', 'paint', 'wood', 'parquet', 'oak'] as const) {
      for (const lite of [false, true]) for (const kind of ['color', 'rough'] as const) expect(existsSync(pub(setTexture(set, kind, lite)))).toBe(true)
      expect(existsSync(pub(setTexture(set, 'normal', false)))).toBe(true)
    }
    for (const f of manifest.files) expect(statSync(join(ROOT, f.file)).size).toBe(f.bytes)
  })

  it('keeps textures at 1K for the desk and 512 for the phone, and the kit small', () => {
    for (const f of manifest.files) if (f.px) expect(f.px).toBeLessThanOrEqual(1024)
    for (const [tag, a] of Object.entries(manifest.assets)) expect(a.lightPx).toBe(tag.endsWith('lod1') ? 512 : 1024)
    expect(manifest.files.reduce((n, f) => n + f.bytes, 0)).toBeLessThan(6 * 1024 * 1024)
  })

  it("builds the phone's rooms in a handful of draws and few triangles", () => {
    for (const [tag, a] of Object.entries(manifest.assets)) {
      if (tag.endsWith('lod1')) { expect(a.parts.length, tag).toBeLessThanOrEqual(10); expect(a.triangles, tag).toBeLessThan(8000) }
      else expect(a.triangles, tag).toBeLessThan(40000)
    }
  })

  it('bakes no yellow into any set (rule 8)', () => {
    for (const [name, s] of Object.entries(manifest.sets)) expect(s.yellow, name).toBeLessThan(0.02)
  })

  it('gives the Israeli towns one flat and Athens its own, and leaves the rest to the flat in code', () => {
    expect(flatOf('tlv')).toBe('flat-il'); expect(flatOf('hfa')).toBe('flat-il'); expect(flatOf('ptk')).toBe('flat-il')
    expect(flatOf('ath')).toBe('flat-gr'); expect(flatOf(null)).toBeNull(); expect(flatOf('mad')).toBeNull()
  })

  it('wires the kit where the flat and the way in to the stand are built, and keeps the drawn rooms until it arrives', () => {
    const home = readFileSync(join(process.cwd(), 'lib/life/rush-render/look/home.ts'), 'utf8')
    const stand = readFileSync(join(process.cwd(), 'lib/life/rush-render/look/wayIn.ts'), 'utf8')
    const stage = readFileSync(join(process.cwd(), 'lib/life/rush-render/stage.ts'), 'utf8')
    expect(home).toMatch(/loadRoomKit\(asset, c\.lite/)
    expect(home).toMatch(/for \(const o of kitTakes\) o\.removeFromParent\(\)/)
    expect(home).toMatch(/k\.parts\.hang/)  // the hung parts go with the walls while the lens films
    expect(stand).toMatch(/loadRoomKit\(`way-\$\{style\}`, lite/)
    expect(stage).toMatch(/arrivals\.track\('home-rooms', hd\.real\)/)
    // the phone's door cull still binds to the flat's own group, which the kit is added to
    expect(stage).toMatch(/homePortal\(homeObj/)
    expect(home).toMatch(/scene\.add\(k\.group\)/)
  })
})
