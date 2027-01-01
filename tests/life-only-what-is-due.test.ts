import {heroRow} from '../lib/life/rush-render/human/heroLook'
import {readFileSync} from 'node:fs'
import * as THREE from 'three'
import {describe, expect, it, vi} from 'vitest'
import {AHEAD, dueFiles} from '@/lib/life/rush-render/look/due'
import {PROGRAMS, programGate} from '@/lib/life/rush-render/look/programs'
import {WAKE, wakeOf} from '@/lib/life/rush-render/look/props'
import {frontPieces} from '@/lib/life/rush-render/look/cityFronts'
import {castSpots} from '@/lib/life/hood/castPlace'
import {cardTime, EVERY} from '@/lib/life/rush-render/look/cardTime'
import {bothSidesAtOnce} from '@/lib/life/rush-render/look/phonePost'
import {half, packShapes, whole} from '@/lib/life/rush-render/look/morphCard'

/** rule life-only-what-is-due (owner, 30.12.2026: "one solution, strong and stable"; "characters load only when they are due") */
const street = () => {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, 0.1, 500), me = {x: 0, z: 0}
  cam.position.set(0, 1, 0); cam.lookAt(0, 1, -10)
  const put = (x: number, z: number, m: THREE.Material = new THREE.MeshBasicMaterial()) => { const o = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m); o.position.set(x, 1, z); scene.add(o); o.updateMatrixWorld(); return o }
  const programs = new Set<THREE.Material>(), compiled: THREE.Object3D[][] = []; let t = 0
  const gate = programGate({scene, cam, near: (o, n) => Math.hypot(o.position.x - me.x, o.position.z - me.z) < n, person: o => !!o.userData.person, told: o => o.parent?.name === 'acts3d', held: () => programs.size, now: () => t,
    compile: async l => { compiled.push(l); for (const o of l) { const m = (o as THREE.Mesh).material as THREE.Material; if (!programs.has(m)) { programs.add(m); m.addEventListener('dispose', () => programs.delete(m)) } } }})
  const pass = async (n: number) => { for (let i = 0; i < n; i++) { gate.frame(); await Promise.resolve(); await Promise.resolve(); await Promise.resolve() } }
  const vis = (o: THREE.Mesh) => (o.material as THREE.Material).visible
  return {scene, cam, me, put, gate, programs, compiled, pass, vis, at: (s: number) => { t = s }}
}
const now = async () => undefined

describe('a program is built when its thing is about to be seen', () => {
  it('his first picture builds what it shows and what stands round him, and nothing else', async () => {
    const s = street(), front = s.put(0, -30), behind = s.put(0, 8), far = s.put(0, 60), town = s.put(0, 400), man = s.put(5, 60); man.userData.person = true
    await s.gate.first(() => false, now)
    expect([front, behind].map(s.vis)).toEqual([true, true]); expect([far, town].map(s.vis)).toEqual([false, false]); expect(s.programs.size).toBe(2)
    expect(s.vis(man)).toBe(true) // (a person is never held)
    await s.pass(60); expect(s.vis(far)).toBe(true); expect(s.vis(town)).toBe(false)
    s.me.z = 380; await s.pass(60); expect(s.vis(town)).toBe(true)
  })
  it('a hidden thing waits until he is at its door, and a copy of a held material is met like any other', async () => {
    const s = street(), room = s.put(0, 30); room.visible = false; await s.gate.first(() => false, now); await s.pass(60); expect(s.vis(room)).toBe(false)
    const copy = s.put(2, -5, (room.material as THREE.Material).clone()); expect(s.vis(copy)).toBe(false); s.gate.look(); await s.pass(60); expect(s.vis(copy)).toBe(true)
    s.me.z = 25; await s.pass(60); expect(s.vis(room)).toBe(true)
  })
  it('over its ceiling it gives back what nobody has been near for a while, and builds it again when he returns', async () => {
    const s = street(), n = PROGRAMS.most + 30, all = Array.from({length: n}, () => s.put(0, 5)); await s.gate.first(() => false, now); expect(s.programs.size).toBe(n)
    s.me.z = 1000; s.cam.position.z = 1000; s.cam.lookAt(0, 1, 2000); await s.pass(60); expect(s.programs.size).toBe(n) // (just left)
    s.at(PROGRAMS.rest + 60); await s.pass(70); expect(s.programs.size).toBe(PROGRAMS.most)
    s.me.z = 0; await s.pass(600); expect(all.every(s.vis)).toBe(true)
  })
  it('over its ceiling a street that is only within reach gives back too, and what is on its way waits for room', async () => {
    const s = street(), n = PROGRAMS.most + 30, back = Array.from({length: n}, () => s.put(0, 5)), front = s.put(0, -20); await s.gate.first(() => false, now); await s.pass(20)
    // (he walks on inside the same street: they stand forty metres behind him, the one before him is still in the picture)
    s.me.z = -36; s.cam.position.z = -10; s.at(3); await s.pass(10); s.at(PROGRAMS.rest + 10); await s.pass(20)
    expect(s.programs.size).toBeLessThanOrEqual(PROGRAMS.most); expect(s.vis(front)).toBe(true)
    await s.pass(300); expect(s.programs.size).toBeLessThanOrEqual(PROGRAMS.most) // (and nothing is built only to be given back)
    s.me.z = 0; await s.pass(900); expect(back.every(s.vis)).toBe(true)
  })
  it('the hidden set of an act is no room behind a door: it is built when it opens', async () => {
    const s = street(), act = s.put(0, -3), root = new THREE.Group(); root.name = 'acts3d'; root.visible = false; s.scene.add(root); root.add(act)
    await s.gate.first(() => false, now); await s.pass(100); expect(s.vis(act)).toBe(false); expect(s.programs.size).toBe(0)
    root.visible = true; await s.pass(60); expect(s.vis(act)).toBe(true)
  })
  it('in play the pictures of a thing go up a portion a frame before it is drawn', async () => {
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(), o = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial()); scene.add(o); let left = 3, frames = 0, held = 0
    const gate = programGate({scene, cam, near: () => true, person: () => false, held: () => held, compile: async () => { held++ }, pictures: () => (left > 0 ? (left--, 4e6) : 0), frame: async () => { frames++; expect((o.material as THREE.Material).visible).toBe(false) }})
    gate.look(); for (let i = 0; i < 8; i++) gate.frame(); await new Promise(r => setTimeout(r, 5)); expect(frames).toBe(3); expect((o.material as THREE.Material).visible).toBe(true)
  })
  it('a card that came back empty has nothing built', async () => { const s = street(), a = s.put(0, -5); await s.gate.first(() => false, now); expect(s.vis(a)).toBe(true); s.gate.reset(); expect(s.vis(a)).toBe(false); await s.gate.first(() => false, now); expect(s.vis(a)).toBe(true) })
})

describe('a file is read when what it draws is near', () => {
  it('a thing of the town waits for him; a computer reads at once', () => {
    const go = vi.fn(), d = dueFiles(true, {x: 0, z: 0}); d.when([{x: 500, z: 0}, {x: 0, z: 300}], 60, go); expect(go).not.toHaveBeenCalled()
    d.look({x: 0, z: 100}); expect(go).not.toHaveBeenCalled(); d.look({x: 0, z: 300 - 60 - AHEAD + 1}); expect(go).toHaveBeenCalledTimes(1); d.look({x: 0, z: 0}); d.look({x: 0, z: 300}); expect(go).toHaveBeenCalledTimes(1)
    const near = vi.fn(); d.when([{x: 0, z: 290}], 60, near); expect(near).toHaveBeenCalled(); const desk = vi.fn(); dueFiles(false).when([{x: 9e3, z: 0}], 1, desk); expect(desk).toHaveBeenCalled()
  })
  it('a kettle is asked for nearer than a wardrobe, on a phone only', () => { expect(wakeOf({w: 0.2, h: 0.3}, true)).toBe(18); expect(wakeOf({h: 2.2}, true)).toBeGreaterThan(40); expect(wakeOf({w: 0.2}, false)).toBe(WAKE) })
  it('nobody is dressed before he is due, and who is far gives it back (source)', () => {
    const h = readFileSync('lib/life/rush-render/human/human.ts', 'utf8')
    expect(h).toContain('later(h, () => wearNow(h, look))'); expect(h).toContain('whoIsDue(eye, clockNow)'); expect(h).toContain('if (x.lite) dropLooks(new Set())')
    // a film and a talk that ask whether he is ready are what makes him ready
    expect(h).toMatch(/here\(fig\) \{ const h = humanOf\(fig\); if \(h\) askNow\(h\)/); expect(h).toMatch(/coming\(fig\) \{ const h = humanOf\(fig\); if \(h\) askNow\(h\)/)
  })
})

describe('what is not looked at weighs nothing', () => {
  it('the shapes of a face are never sent as points, weigh half in the page, and are the same shapes', () => {
    const g = new THREE.BufferGeometry(), src = new Float32Array([0.0123, -0.0045, 0, 0.5, 0, -0.031]), a = new THREE.BufferAttribute(src.slice(), 3); g.morphAttributes.position = [a]
    expect(packShapes(g)).toBe(24); expect(packShapes(g)).toBe(0)
    const v = new THREE.Vector3(); for (let i = 0; i < 2; i++) { v.fromBufferAttribute(a, i); v.toArray().forEach((x, c) => expect(x).toBeCloseTo(src[i * 3 + c]!, 4)) }
    let read = 0; const own = Object.getOwnPropertyDescriptor(a, 'array')!; Object.defineProperty(a, 'array', {configurable: true, get() { read++; return own.get!.call(a) }}); new THREE.Vector4().fromBufferAttribute(a, 1); expect(read).toBe(0) // (a point is read without unpacking the face)
    expect(a.array).toBeInstanceOf(Float32Array); expect(a.array[3]).toBeCloseTo(0.5, 4); expect(a.clone().getX(1)).toBeCloseTo(0.5, 4); expect((a as unknown as {isGLBufferAttribute: boolean}).isGLBufferAttribute).toBe(true)
    for (const x of [0, 1, -2.5, 0.000001, 1e-7, 0.1]) expect(whole(half(x))).toBeCloseTo(x, 4)
  })
  it('a wall of the town works out its own pieces again, the same ones, and is not held for it', () => {
    const w = {id: 77, a: {x: 0, z: 0}, e: {x: 18, z: 0}, nx: 0, nz: 1, L: 18, h: 13, main: true, side: false} as unknown as Parameters<typeof frontPieces>[0], o = {town: 'tlv', year: 1994} as unknown as Parameters<typeof frontPieces>[1]
    const one = frontPieces(w, o); expect(one.length).toBeGreaterThan(5); expect(frontPieces(w, o)).toEqual(one)
    const s = readFileSync('lib/life/rush-render/look/cityKit.ts', 'utf8'); expect(s).toContain('plan.length = 0; for (const s of stood) if (s.state < 0) { s.puts = NONE'); expect(s).toContain('s.puts = s.again()')
  })
})

describe('LIFE · a computer with its card inside the processor is kept like a phone', () => {
  it('builds only what is about to be seen, and its loading never waits for the town', () => {
    const s = readFileSync('lib/life/rush-render/stage.ts', 'utf8')
    expect(s).toMatch(/const gate = \(phone \|\| onSmallDesk\(\)\) && level\.hood \? programGate\(/)
    expect(s).toMatch(/if \(deskHood && gate\) \{[^\n]*await firstPrograms\([^\n]*> DESK_COMPILE_MS\) \}\s+else if \(deskHood\) void joinLater\(/)
    expect(s).toMatch(/ceilingFor\(phone, gpuHurt\(\), [^\n]*!phone && onSmallDesk\(\)\)/)
  })
})

describe('LIFE · where the people of a town stand is found by looking at what is near', () => {
  it('a town of thousands of things costs no more than the few round each place', () => {
    const zone = {yard: [{x0: 0, x1: 8, z0: 0, z1: 8}]}, table = {x0: 3, x1: 4.6, z0: 3, z1: 3.9, h: 0.75}
    const far = Array.from({length: 20_000}, (_, i) => ({x0: 100 + i, x1: 101 + i, z0: 50, z1: 51, h: 0.75}))
    const cast = Array.from({length: 40}, (_, i) => ({id: `p${i}`, at: 'yard', motion: i % 2 ? 'fold' : 'stand', from: 0, to: 90})) as unknown as Parameters<typeof castSpots>[0]
    let read = 0; const seen = far.map(o => new Proxy(o, {get: (t, k) => { read++; return t[k as keyof typeof t] }}))
    const at = (solid: Parameters<typeof castSpots>[1]['solid']) => castSpots(cast, {y: {}, zone, solid, keepOut: []} as unknown as Parameters<typeof castSpots>[1])
    const near = at([table]), all = at([table, ...seen])
    expect(all).toEqual(near); expect(near.some(s => s.work)).toBe(true)
    expect(read / far.length).toBeLessThan(400) // (it was thousands for each)
  })
})

describe('LIFE · a report says who was slow', () => {
  const gl = (over: Record<string, unknown> = {}) => ({QUERY_RESULT_AVAILABLE: 1, QUERY_RESULT: 2, getExtension: () => ({}), isContextLost: () => false, getParameter: () => false, createQuery: vi.fn(() => ({})), beginQuery: vi.fn(), endQuery: vi.fn(), deleteQuery: vi.fn(), getQueryParameter: (_: unknown, k: number) => (k === 1 ? true : 180e6), ...over}) as unknown as WebGL2RenderingContext
  it('one picture in thirty is timed on the card, never two at once', () => {
    const g = gl(), t = cardTime(g); for (let i = 0; i <= EVERY; i++) { t.begin(); t.end() }
    expect(g.createQuery).toHaveBeenCalledTimes(2); expect(t.ms()).toBe(180)
    const w = gl({getQueryParameter: () => false}), late = cardTime(w); for (let i = 0; i < EVERY * 5; i++) { late.begin(); late.end() }
    expect(w.createQuery).toHaveBeenCalledTimes(1); expect(late.ms()).toBeNull()
  })
  it('a browser that does not say is not asked', () => { const g = gl({getExtension: () => null}), t = cardTime(g); t.begin(); t.end(); expect(g.createQuery).not.toHaveBeenCalled(); expect(t.ms()).toBeNull() })
  it('what is see-through and has two sides is drawn once', () => {
    const leaf = new THREE.MeshStandardMaterial({transparent: true, side: THREE.DoubleSide}), wall = new THREE.MeshStandardMaterial({side: THREE.DoubleSide}); bothSidesAtOnce(leaf); bothSidesAtOnce(wall)
    expect(leaf.forceSinglePass).toBe(true); expect(wall.forceSinglePass).toBe(false)
  })
  it('a cloth is "all up" only until one of its pictures leaves the card, whoever put it down', () => {
    const s = readFileSync('lib/life/rush-render/stage.ts', 'utf8')
    expect(s.match(/upWhole\.add\(/g)).toHaveLength(1); expect(s).toMatch(/const allUp = [^\n]*upWhole\.add\(x\)[^\n]*addEventListener\('dispose', leftCard\)/)
    expect(s).toMatch(/for \(const t of wearers\.keys\(\)\) t\.removeEventListener\('dispose', leftCard\)/)
  })
})

describe('LIFE · a weak computer opens on what he is about to see (31.12.2026)', () => {
  const src = readFileSync('lib/life/rush-render/stage.ts', 'utf8')
  it('his own body is chosen in one place, by his age and the year of the street', () => {
    const row = (id: string, age: number, decade: string) => ({id, asset: 'look-' + id, family: 'canon', club: null, role: 'hero', age, decade}) as unknown as Parameters<typeof heroRow>[0][number]
    const rows = [row('hta-pogi-6', 6, '80s'), row('hta-pogi-12', 12, '90s'), row('hta-pogi-adult', 30, '20s')], o = {club: 'x', year: 1986}
    expect(heroRow(rows, {...o, age: 8})?.id).toBe('hta-pogi-6'); expect(heroRow(rows, {...o, age: 26})?.id).toBe('hta-pogi-adult'); expect(heroRow([], {...o, age: 8})).toBeNull()
    expect(src).toMatch(/troupe\.wear\(hero, heroRow\(lookRows/)
  })
  it('its programs come before the pictures, and the pictures are those of what has one', () => {
    const i = src.indexOf('const firstOnly = small'), own = src.indexOf('!gate.waits(m)) texOf(m, own)', i), up = src.indexOf('upload(uniq[i]!)', i)
    expect(i).toBeGreaterThan(0); expect(own).toBeGreaterThan(src.indexOf('await firstPrograms', i)); expect(up).toBeGreaterThan(own)
  })
  it('a card that was taken teaches it to hold less, as it teaches a phone', () => { expect(src).toMatch(/\(picCap \|\| small\) && !document\.hidden\) \{ const r = noteFall/); expect(src).toMatch(/phone \|\| small \? readRoom/) })
  it('a hundred is said only when he can walk, and a loading that stands has a way out', () => {
    const w = readFileSync('components/clubs/life/hood/Walk.tsx', 'utf8'), h = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
    expect(w).toMatch(/k >= 1 \? 100 : Math\.min\(99/); expect(w).toMatch(/hood-boot-again/); expect(w).toMatch(/hood-boot-leave/); expect(h).toMatch(/setStuck\(true\) \}, STUCK_MS\)/)
  })
})
