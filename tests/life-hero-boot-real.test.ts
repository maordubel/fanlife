/**
 * The boot through the real loader (three's FileLoader joins a pending request for the same URL): a stalled download
 * must be asked for again under a new URL, and a saved teenager or man waits for his own body (rule life-hero-waited-for).
 */
import {describe, expect, it, vi, beforeEach} from 'vitest'
import {readFileSync} from 'node:fs'
import {bootAge, heroBody} from '@/lib/life/rush-render/human/age'

// the shipped files without their pictures (node has no image decoder); geometry, skeleton and clips are untouched
const strip = (b: Buffer) => { const jl = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + jl).toString())
  delete j.images; delete j.textures; delete j.samplers
  for (const m of j.materials ?? []) { const p = m.pbrMetallicRoughness ?? {}; delete p.baseColorTexture; delete p.metallicRoughnessTexture; delete m.normalTexture; delete m.occlusionTexture; delete m.emissiveTexture; m.extensions = {} }
  j.extensionsUsed = (j.extensionsUsed ?? []).filter((e: string) => e !== 'EXT_texture_webp'); j.extensionsRequired = (j.extensionsRequired ?? []).filter((e: string) => e !== 'EXT_texture_webp')
  let js = Buffer.from(JSON.stringify(j)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 0x20)])
  const rest = b.subarray(20 + jl), head = Buffer.alloc(20); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(20 + js.length + rest.length, 8); head.writeUInt32LE(js.length, 12); head.writeUInt32LE(0x4e4f534a, 16)
  return Buffer.concat([head, js, rest]) }

/** a line where the first request for each file in `stall` never answers; every other request is served from public/ */
function line(stall: string[]) {
  const asked: string[] = [], g = globalThis as Record<string, unknown>
  g.window = globalThis; g.Request = class { url: string; headers = new Headers(); credentials = 'same-origin'; constructor(u: string) { this.url = u } }
  g.ProgressEvent = class { type: string; lengthComputable = false; loaded = 0; total = 0; constructor(t: string, o: object = {}) { this.type = t; Object.assign(this, o) } }
  g.fetch = async (u: {url?: string} | string) => {
    const url = String(typeof u === 'string' ? u : u.url); asked.push(url)
    const [path, q] = url.split('?'); if (!q && stall.some(s => path!.endsWith(s))) return new Promise<Response>(() => undefined)
    const b = readFileSync('public' + path); return new Response(path!.endsWith('.glb') ? strip(b) : b, {status: 200})
  }
  return asked
}
/** the people behind the two (the rest of the street) are still being fetched when the boot resolves: let them finish */
const drain = async (asked: string[]) => { for (let n = -1, k = 0; k < 60 && n !== asked.length; k++) { n = asked.length; await new Promise(r => setTimeout(r, 400)) } }

describe('the boot through the real loader', () => {
  beforeEach(() => { vi.resetModules() })
  it('a saved teenager opens as himself: the teen and his father are what is waited for, never the boy', async () => {
    const age = bootAge({saved: 15, fresh: false, now: 6}); expect(age).toBe(15)
    const asked = line([])
    const kit = await import('@/lib/life/rush-render/human/kit')
    const t0 = Date.now(); expect(await kit.preloadHumans(true, heroBody(age).cast, {first: 20000})).toBe(true); const before = asked.slice()
    expect(Date.now() - t0).toBeLessThan(15000)
    expect(kit.charNow('teen')).toBeTruthy()
    const bodies = (l: string[]) => l.filter(u => /\/cast\/[^/]+\.glb$/.test(u)).map(u => u.split('/').pop())
    expect(bodies(before).slice(0, 2).sort()).toEqual(['father.glb', 'teen.glb'])  // the rest of the street starts only after these
    await drain(asked)
  }, 60000)
  it('a saved man opens as the man; a new life (or New chosen over a save) as the six-year-old', async () => {
    expect(heroBody(bootAge({saved: 30, fresh: false, now: 6})).cast).toBe('father')
    expect(bootAge({saved: 30, fresh: true, now: 6})).toBe(6)
    expect(bootAge({saved: undefined, fresh: false, now: 6})).toBe(6)
    const asked = line([])
    const kit = await import('@/lib/life/rush-render/human/kit')
    expect(await kit.preloadHumans(true, 'father', {first: 20000})).toBe(true); const before = asked.slice()
    expect(before.filter(u => /\/cast\/[^/]+\.glb$/.test(u))[0]).toMatch(/cast\/father\.glb$/)
    await drain(asked)
  }, 60000)
  it('a stalled clip download is asked for again under a new URL, and the stage opens on real bodies', async () => {
    const asked = line(['clips/clips.glb'])
    const kit = await import('@/lib/life/rush-render/human/kit')
    expect(await kit.preloadHumans(true, 'boy', {first: 400, second: 20000})).toBe(true)
    expect(asked.filter(u => u.includes('clips/clips.glb'))).toEqual(['/life/assets/clips/clips.glb', '/life/assets/clips/clips.glb?try=1'])
    expect(kit.charNow('boy')).toBeTruthy(); expect(kit.charNow('father')).toBeTruthy()
  }, 60000)
  it('a stalled body is asked for again under a new URL', async () => {
    const asked = line(['cast/father.glb'])
    const kit = await import('@/lib/life/rush-render/human/kit')
    expect(await kit.preloadHumans(true, 'boy', {first: 400, second: 20000})).toBe(true)
    expect(asked).toContain('/life/assets/cast/father.glb?try=1')
  }, 60000)
  it('the stage asks for the player\'s own cast, and builds him at the age it is given', () => {
    const stage = readFileSync('lib/life/rush-render/stage.ts', 'utf8'), host = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
    expect(stage).toMatch(/charNow\(heroBody\(o\.heroAge \?\? spec\.age\)\.cast\) && charNow\('father'\)/)
    expect(stage).toMatch(/leadFallback:leadFallback\(age0\)/)
    expect(host).toMatch(/openAge = bootAge\(\{saved: sv\?\.story\?\.state\.age/)
  })
})
