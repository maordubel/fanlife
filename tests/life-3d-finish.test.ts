import {existsSync, readFileSync} from 'node:fs'
import {join} from 'node:path'
import {describe, expect, it} from 'vitest'
import * as THREE from 'three'
import {createFilm, cueShader, dressed, filmShader, FINISH, GAIN, pack, part, toned, TOWN} from '@/lib/life/rush-render/acts/film'
import {createUltras} from '@/lib/life/rush-render/acts/ultras'
import {createEnd, seats} from '@/lib/life/rush-render/acts/set'

/** the one finish of every 3D set (lib/life/rush-render/acts/film.ts): the audit of 24.12.2026, held */
const ACTS = 'lib/life/rush-render/acts', src = (f: string) => readFileSync(join(process.cwd(), f), 'utf8')
const keep = <T extends {dispose(): void}>(x: T): T => x
const film = () => createFilm({keep, lite: true, chalk: '#f4f1ea'})
const pic = () => new THREE.Texture()
const bench = () => { const ring = pic(), blob = pic(), f = film(), root = new THREE.Group()
  const basic = (p: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial({transparent: true, depthWrite: false, ...p})
  const u = createUltras({keep, root, lite: true, year: () => 1999, cA: '#aa2020', cB: '#ffffff', accent: '#aa2020', strong: '#aa2020', bright: '#cc5050', chalk: '#f4f1ea', film: f, basic, soft: pic(), pool: pic(), blob, ring, model: () => Promise.resolve()})
  return {b: u.bench, f, ring, blob, basic, root, u} }

describe('what tells him what to do is seen at every hour', () => {
  it('a mesh asked for with the ring is a cue: laid as chalk, held through the day, however it was asked', () => {
    const {b, ring, basic} = bench(), g = new THREE.Group()
    for (const im of [b.glows(3, g, 'a', ring), b.pools(3, g, 'b', ring), b.inst(b.gPlane, basic({map: ring}), 3, 'c', g, true), b.cues(3, g, 'd'), b.cues(3, g, 'e', {flat: true, map: pic()})]) {
      const m = im.material as THREE.MeshBasicMaterial
      expect(m.blending).toBe(THREE.NormalBlending); expect(m.userData.dayFixed).toBe(true); expect(im.userData.mark).toBeDefined()
      const i = b.more(im, {u: 1, y: 0, v: 2}, 1, 0, 0, '#ffffff', 0.25), mark = im.userData.mark as THREE.InstancedBufferAttribute
      expect(mark.getX(i)).toBeCloseTo(0.5); expect(im.instanceColor!.getX(i)).toBeCloseTo(1); b.close(im, i, 0.4); expect(mark.getY(i)).toBeCloseTo(0.4)
    }
  })
  it('a lamp stays a lamp, a blob a blob', () => {
    const {b} = bench(), g = new THREE.Group()
    expect((b.glows(1, g, 'x').material as THREE.Material).blending).toBe(THREE.AdditiveBlending)
    expect((b.shades(1, g, 'y').material as THREE.Material).blending).toBe(THREE.NormalBlending)
  })
  it('no mark of these files is made of light', () => {
    for (const f of ['arena', 'ultras']) for (const line of src(`${ACTS}/${f}.ts`).split('\n')) if (/mArrow|mDoor|'(heard|mark|waiting|aim|call)'/.test(line)) expect(line).not.toMatch(/(mDoor|mArrow) = (basic|std)|(glows|pools)\(\d+, \w+, '(heard|mark|waiting|aim|call)'/)
  })
})

describe('one table for how bright a set is, one palette', () => {
  it('no paint but a lamp goes past 0.9, so nothing loses the shade in its corners', () => {
    const c = new THREE.Color()
    for (const [hour, table] of Object.entries(GAIN)) for (const [name, k] of Object.entries(table)) { if (name === 'lamp' || name === 'glow') continue
      toned(c, name, (TOWN as Record<string, string>)[name] ?? '#ffffff', k); expect(Math.max(c.r, c.g, c.b), `${hour} ${name}`).toBeLessThanOrEqual(0.9001) }
  })
  it('the town has no yellow', () => {
    const hsl = {h: 0, s: 0, l: 0}
    for (const [name, hex] of Object.entries(TOWN)) { new THREE.Color(hex).getHSL(hsl, THREE.SRGBColorSpace); expect(hsl.s > 0.35 && hsl.h * 360 > 42 && hsl.h * 360 < 70, name).toBe(false) }
  })
  it('arena, set and ultras keep no table, no palette and no dark unlit floor of their own; the unused palette is gone', () => {
    for (const f of ['arena', 'set', 'ultras']) { const s = src(`${ACTS}/${f}.ts`); expect(s, f).not.toMatch(/const (GLOW|LATE|DAY|NIGHT|EVENING|TOWN) = \{/); expect(s, f).not.toMatch(/\{lamp: \d/); expect(s, f).not.toMatch(/(mk|inst)\([^\n]*'round'/) }
    expect(existsSync(join(process.cwd(), 'lib/life/hood/acts/scenes/matchLook.ts'))).toBe(false)
  })
  it('nothing glows by accident: no emissive of these files is over a tenth', () => {
    for (const f of ['arena', 'set', 'ultras', 'film']) for (const m of src(`${ACTS}/${f}.ts`).matchAll(/emissiveIntensity\s*[:=]\s*(?:x\.map \? )?([\d.]+)/g)) expect(Number(m[1]), f).toBeLessThanOrEqual(0.1)
  })
})

describe('what a face is made of is in its corners', () => {
  const layer = (g: THREE.BufferGeometry) => { const a = g.getAttribute('aSurf'); return [a.getX(0), a.getY(0), a.getZ(0)] }
  it('a shape made in code carries its finish, its paint and its picture in metres', () => {
    const wood = part(new THREE.BoxGeometry(2, 1, 0.5), TOWN.wood), iron = part(new THREE.BoxGeometry(1, 1, 1), '#123456', 'steel')
    expect(layer(wood)[0]).not.toBe(layer(iron)[0]); expect(layer(iron)[2]).toBeGreaterThan(50); expect(layer(iron)[1]).toBe(Math.round(FINISH.steel.rough * 255))
    // the wood's picture is a metre wide: two metres of board take it twice
    const uv = wood.getAttribute('uv'), n = wood.getAttribute('normal'), us = Array.from({length: uv.count}, (_, i) => i).filter(i => Math.abs(n.getZ(i)) > 0.9).map(i => uv.getX(i)); expect(Math.max(...us) - Math.min(...us)).toBeCloseTo(2)
  })
  it('a set of any unwrap is brought to the same size', () => {
    const at = (per: number) => { const g = new THREE.PlaneGeometry(4, 4), uv = g.getAttribute('uv') as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4 / per, uv.getY(i) * 4 / per); dressed(g, 'concrete'); return uv.getX(1) - uv.getX(0) }
    expect(at(2)).toBeCloseTo(at(3)); expect(at(2)).toBeCloseTo(2)
  })
  it('a picture gives its tone as a share of its mean, so it never changes a paint', () => {
    const px = new Uint8ClampedArray(16 * 16 * 4); for (let i = 0; i < 256; i++) px.fill(i % 2 ? 150 : 120, i * 4, i * 4 + 4)
    const out = pack(px, 16, {relief: 1}); let mean = 0; for (let i = 0; i < 256; i++) mean += out[i * 4]!; expect(Math.abs(mean / 256 - 128)).toBeLessThan(2)
  })
  it('pieces with and without a picture still merge', () => { const bare = part(new THREE.BoxGeometry(1, 1, 1), '#ffffff'); bare.deleteAttribute('uv'); const g = film().built(bare, part(new THREE.BoxGeometry(1, 1, 1), '#000000')); expect(g.getAttribute('position').count).toBe(72); expect(g.hasAttribute('uv')).toBe(false) })
  it("every line the shaders are laid on is still in three's own", () => {
    const std = () => ({vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader}), a = std(); filmShader(a, true)
    for (const word of ['vSurf = aSurf', 'uFilm;']) expect(a.vertexShader + a.fragmentShader).toContain(word)
    for (const word of ['film = texture(uFilm', 'roughnessFactor = vSurf', 'metalnessFactor = max', 'filmFrame(-vViewPosition', 'fogColor, smoothstep', 'totalEmissiveRadiance *= diffuseColor']) expect(a.fragmentShader).toContain(word)
    const near = std(); filmShader(near, false); expect(near.fragmentShader).not.toContain('fogColor, smoothstep')
    const c = {vertexShader: THREE.ShaderLib.basic.vertexShader, fragmentShader: THREE.ShaderLib.basic.fragmentShader}; cueShader(c, true); expect(c.vertexShader).toContain('transformed *= min(1.0, uCap'); expect(c.fragmentShader).toContain('cueLine')
  })
})

describe('things stand on the ground', () => {
  it('a thing throws a shadow and takes one, a ground only takes it, a crowd and a mark do neither', () => {
    const {b, f} = bench(), g = new THREE.Group(), box = new THREE.BoxGeometry()
    expect(b.mk(box, f.paint, 'a', g)).toMatchObject({castShadow: true, receiveShadow: true}); expect(b.mk(box, f.stone, 'b', g)).toMatchObject({castShadow: false, receiveShadow: true})
    expect(b.inst(box, f.paint, 4, 'c', g).castShadow).toBe(true); for (const im of b.crowd(g, 4, {step: true}).step) expect(im.castShadow).toBe(false); expect(b.cues(2, g, 'd').castShadow).toBe(false)
  })
  it('a ground is lit, takes shadows, and runs under him a whole number of its own pictures', () => {
    const g = new THREE.Group(), way = film().ground('asphalt', g); expect(way.mesh.receiveShadow).toBe(true); expect((way.mesh.material as THREE.MeshStandardMaterial).isMeshStandardMaterial).toBe(true); expect(way.mesh.position.y).toBeLessThan(0)
    way.slide(1); const at = way.mesh.position.z; way.slide(17); expect(way.mesh.position.z).toBeCloseTo(at)
  })
  it('a rope is as thick as a rope, from hand to hand', () => {
    const g = new THREE.Group(), r = film().rope(2, '#d8cfbd', g); r.lay(0, {x: 0, y: 0, z: 0}, {x: 0, y: 0, z: 3}); r.done(1); const m = new THREE.Matrix4(); r.mesh.getMatrixAt(0, m)
    expect(new THREE.Vector3(0, 0.5, 0).applyMatrix4(m).z).toBeCloseTo(3.01, 1); expect(r.mesh.count).toBe(1); expect(r.mesh.castShadow).toBe(true)
  })
  it('a wall has a foot and a coping, its face where the act says', () => { const w = film().wall(5, 2.4); w.computeBoundingBox(); expect(w.boundingBox!.max.y).toBeGreaterThan(2.4); expect(w.boundingBox!.min.z).toBeGreaterThan(-0.08); expect(w.boundingBox!.max.x).toBeGreaterThan(2.5) })
  it('every one on the near steps has the dark under his feet', () => {
    const end = createEnd({keep, lite: true, film: film(), blob: pic(), a: '#aa2020', b: '#ffffff', ink: {chalk: '#f4f1ea', dark: '#1d2530'}, year: () => 1999})
    end.update({lift: [0, 0, 0], roar: 0, wait: null, dim: false, drum: 0, showDrum: false, t: 0, still: true}); const feet = end.group.getObjectByName('acts3d-end-feet') as THREE.InstancedMesh; expect(feet.count).toBeGreaterThan(30)
  })
})

describe('the end is people, not one man again and again', () => {
  const shirts = ['#aa2020', '#aa2020', '#aa2020', '#ffffff', '#f4f1ea', '#1d2530', '#4a4640', '#34405a']
  for (const lite of [true, false]) it(`nobody stands beside or behind his double (${lite ? 'phone' : 'desktop'})`, () => {
    const all = seats(lite, shirts); const tall = new Set<string>(); let pairs = 0
    for (const [i, a] of all.entries()) { const l = all[i - 1]; tall.add(a.tall.toFixed(3)); if (l && l.y === a.y && a.x - l.x < 0.75) { pairs++; expect(l.who).not.toBe(a.who) } }
    expect(pairs).toBeGreaterThan(80); expect(tall.size).toBeGreaterThan(60)
    const own = all.filter(a => a.col.getHexString() === 'aa2020').length / all.length; expect(own).toBeGreaterThan(0.28)
    expect(seats(lite, shirts).map(a => a.who)).toEqual(all.map(a => a.who))
  })
})

it('the lights go with him to the place he plays at', () => {
  const s = src('lib/life/rush-render/stage.ts'), a = s.indexOf('// lights follow him'), t = s.slice(a, s.indexOf('if (lampLights.length)', a))
  expect(t).toContain('playedAt'); for (const l of ['key', 'rim', 'fill']) for (const line of t.split('\n').filter(x => x.includes(`${l}.position.set(`))) expect(line).not.toMatch(/sim\.[xz]/)
})
