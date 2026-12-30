/**
 * LIFE · the acts in the street — THE ULTRAS' FOUR (owner, 23.12.2026, wave 2): the alleys and the storeroom, the convoy,
 * the walk to the ground and three in the morning at their hotel, drawn from their scenes (`lib/life/hood/acts3d/sneak.ts`,
 * `convoy.ts`, `march.ts`, `wake.ts`). The places, what is carried and the people on their way are built in Blender
 * (`scripts/life/blender/games`); what the street already had (the scooter, the crates, the bins, the van) is the street's.
 *
 * Budget: a place is one painted mesh laid again and again (instanced), the people are four instanced bodies whose step is
 * in the shader, counts packed. No new light: a lamp, a torch, a window and a rocket are self-lit. What everything is made
 * of, the ground round a set and the marks that guide him are the film's (film.ts), on the bench as `bench.film`.
 */
import * as THREE from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type {ArenaFrame, ConvoyScene, L3, MarchScene, SneakScene, WakeScene} from '@/lib/life/hood/acts3d/types'
import {SNEAK} from '@/lib/life/hood/acts3d/sneak'
import {HOTEL} from '@/lib/life/hood/acts3d/wake'
import type {Raw} from '../look/field'
import type {GripAt} from '../human/human'
import {GAIN, part, TOWN, type Film, type Finish} from './film'
import {crowdMaterial, crowdOf, loadSet, painted, peopleOf, WAIT, type SetId} from './set'

type Keep = <T extends {dispose(): void}>(x: T) => T
export type UltraKind = 'sneak' | 'convoy' | 'march' | 'wake'
export const isUltra = (k: string): k is UltraKind => k === 'sneak' || k === 'convoy' || k === 'march' || k === 'wake'
/** where a hand has something (`h`: where a hat sits on a head) */
export type Grip = (who: string, side: GripAt, at: THREE.Vector3, axis: THREE.Vector3) => boolean
/** the bench these sets are built on: the matchday's four (matchday.ts) are built on the same one */
export type Bench = {
  /** the one finish (film.ts): grounds, contact, a wall, a rope, a net, the paint an hour leaves */
  film: Film
  group(name: string): THREE.Group
  /** a thing (`paint`) throws a shadow and takes one, a ground or a building (`stone`) takes them; anything else does neither */
  mk(g: THREE.BufferGeometry, m: THREE.Material, name: string, parent: THREE.Object3D): THREE.Mesh
  inst(g: THREE.BufferGeometry, m: THREE.Material, n: number, name: string, parent: THREE.Object3D, tint?: boolean): THREE.InstancedMesh<THREE.BufferGeometry, THREE.Material>
  more(im: THREE.InstancedMesh, p: L3, size?: number | readonly [number, number, number], yaw?: number, roll?: number, tint?: THREE.ColorRepresentation, k?: number, pitch?: number): number
  clear(...all: THREE.InstancedMesh[]): void; sent(...all: THREE.InstancedMesh[]): void
  piece(id: SetId, into: THREE.Mesh, paint?: Readonly<Record<string, string>>, gain?: Readonly<Record<string, number>>): Promise<boolean>
  part(g: THREE.BufferGeometry, c: string, as?: Finish): THREE.BufferGeometry; built(...parts: THREE.BufferGeometry[]): THREE.BufferGeometry
  /** the marks that tell him what to do (film.ts): `more` puts one down, its last number is how strongly it is seen; `close` closes a ring on its dot */
  cues(n: number, parent: THREE.Object3D, name: string, o?: Parameters<Film['cues']>[2]): THREE.InstancedMesh<THREE.BufferGeometry, THREE.Material>; close(im: THREE.InstancedMesh, i: number, k: number): void
  /** the dark under what moves: a blob each, about 1.15 of its footprint */
  shades(n: number, parent: THREE.Object3D, name: string): THREE.InstancedMesh
  /** lamps and the light they lay on the ground (nothing by day) */
  glows(n: number, parent: THREE.Object3D, name: string, map?: THREE.Texture): THREE.InstancedMesh; pools(n: number, parent: THREE.Object3D, name: string, map?: THREE.Texture, add?: boolean): THREE.InstancedMesh
  drumOf(parent: THREE.Object3D): {skin: THREE.Mesh; stick: THREE.Mesh}; beat(g: THREE.Object3D, d: {skin: THREE.Mesh; stick: THREE.Mesh}, who: string, side: 'l' | 'r', grip: Grip): void
  gBox: THREE.BufferGeometry; gPlane: THREE.BufferGeometry; gFlat: THREE.BufferGeometry; TOWN: typeof TOWN
  /** people on their way (the walkers of the period) */
  crowd(parent: THREE.Object3D, n: number, what: {step?: boolean; up?: boolean; ride?: boolean; kids?: boolean}): Crowd; dress(c: Crowd, lamp?: {value: THREE.Vector3}): Promise<void>; pick(seed: number): string
}
export type Crowd = {step: THREE.InstancedMesh[]; go: THREE.InstancedBufferAttribute[]; up: THREE.InstancedMesh[]; ride: THREE.InstancedMesh[]; /** a class: every one of them a child of his own age, never a grown man made small */ kids?: boolean}
export type Ultras = {
  bench: Bench
  groups: Record<UltraKind, THREE.Group>
  need(k: UltraKind): void
  /** its place and its people are in (or could not be had) */
  come(k: UltraKind): Promise<unknown>
  draw(f: ArenaFrame): void
  hold(f: ArenaFrame, grip: Grip): void
}

const DOOR_U = SNEAK.doorU
/** where a drum hangs on him */
const BELT = {y: 0.99, z: 0.36, tilt: -0.5} as const
/** the rival's cloth, whoever the rival is: undyed */
const THEIRS = {roll: '#cbbf9f', bag: '#857a68', box: '#ffffff'} as const
const SHIRTS = ['#d8d3c7', '#2e3440', '#4a4640', '#34405a'] as const
const wob = (i: number) => { const h = Math.sin(i * 12.9898) * 43758.5453; return h - Math.floor(h) }
const UP = new THREE.Vector3(0, 1, 0), palmA = new THREE.Vector3(), axisA = new THREE.Vector3(), axisB = new THREE.Vector3()

export function createUltras(o: {
  keep: Keep; root: THREE.Object3D; lite: boolean; year: () => number | null; cA: string; cB: string; accent: string; strong: string; bright: string; chalk: string
  /** the arena's own: the film, a self-lit material, its small pictures (a lamp's halo, the light it lays, a blob, the ring) and the street's models */
  film: Film; basic: (p: THREE.MeshBasicMaterialParameters) => THREE.MeshBasicMaterial; soft: THREE.Texture; pool: THREE.Texture; blob: THREE.Texture; ring: THREE.Texture
  model: (path: string, then: (g: THREE.BufferGeometry, m: THREE.Material, raw: Raw) => void, second?: string) => Promise<unknown>
}): Ultras {
  const {keep, lite, basic, film} = o, {paint, stone, built} = film, group = (name: string) => { const g = new THREE.Group(); g.name = name; o.root.add(g); return g }
  const groups = {sneak: group('acts3d-sneak'), convoy: group('acts3d-convoy'), march: group('acts3d-march'), wake: group('acts3d-wake')}
  const gBox = keep(new THREE.BoxGeometry(1, 1, 1)), gPlane = keep(new THREE.PlaneGeometry(1, 1)), gFlat = keep(new THREE.PlaneGeometry(1, 1)); gFlat.rotateX(-Math.PI / 2)
  const ADD = {blending: THREE.AdditiveBlending} as const
  const mk = (g: THREE.BufferGeometry, m: THREE.Material, name: string, parent: THREE.Object3D) => { const x = new THREE.Mesh(g, m); x.name = 'acts3d-' + name; x.castShadow = m === paint; x.receiveShadow = m === paint || m === stone; parent.add(x); return x }
  const inst = (g: THREE.BufferGeometry, m: THREE.Material, n: number, name: string, parent: THREE.Object3D, tint = false) => {
    if ((m as THREE.MeshBasicMaterial).map === o.ring) return cues(n, parent, name, {flat: g === gFlat})
    const x: THREE.InstancedMesh<THREE.BufferGeometry, THREE.Material> = new THREE.InstancedMesh(g, m, n); x.name = 'acts3d-' + name; x.frustumCulled = false; x.count = 0; x.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (tint) x.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); parent.add(x)
    // (a long row of things on a phone keeps to its blobs)
    x.castShadow = m === paint && !(lite && n > 16); x.receiveShadow = m === paint || m === stone; return x }
  const cues: Bench['cues'] = (n, parent, name, w) => { const x = film.cues(n, parent, w); x.name = 'acts3d-' + name; return x }
  const close: Bench['close'] = (im, i, k) => { if (i >= 0) (im.userData.mark as THREE.InstancedBufferAttribute | undefined)?.setY(i, k) }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3(), col = new THREE.Color()
  /** one more of it, at the next free place (a scene that asks for more than was made leaves the last ones out) */
  const more = (im: THREE.InstancedMesh, p: L3, size: number | readonly [number, number, number] = 1, yaw = 0, roll = 0, tint?: THREE.ColorRepresentation, k = 1, pitch = 0) => {
    const i = im.count; if (i >= im.instanceMatrix.count) return -1
    typeof size === 'number' ? s3.setScalar(size) : s3.set(size[0], size[1], size[2])
    im.setMatrixAt(i, m4.compose(p3.set(-p.u, p.y, p.v), q.setFromEuler(e.set(pitch, yaw, roll, 'YXZ')), s3)); const mark = im.userData.mark as THREE.InstancedBufferAttribute | undefined
    if (mark) mark.setXY(i, Math.sqrt(Math.min(1, Math.max(0, k))), 0); if (tint !== undefined && im.instanceColor) im.setColorAt(i, col.set(tint).multiplyScalar(mark ? 1 : k)); im.count++; return i
  }
  const clear = (...all: THREE.InstancedMesh[]) => { for (const im of all) im.count = 0 }
  const sent = (...all: THREE.InstancedMesh[]) => { for (const im of all) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; if (im.userData.mark) (im.userData.mark as THREE.InstancedBufferAttribute).needsUpdate = true } }

  /* ─── what more than one of them shows ─── */
  const light = {value: new THREE.Vector3(0.94, 0.94, 0.94)}, scarf = {value: new THREE.Color(o.cB)}
  const crowd = (parent: THREE.Object3D, n: number, what: {step?: boolean; up?: boolean; ride?: boolean; kids?: boolean}): Crowd => {
    const four = (name: string, on?: boolean) => (on ? [0, 1, 2, 3].map(w => { const im = inst(gBox, paint, n, `${name}-${w}`, parent, true); im.castShadow = false; return im }) : [])
    return {step: four('walk', what.step), go: [], up: four('up', what.up), ride: four('ride', what.ride), kids: what.kids}
  }
  const pick = (seed: number) => { const x = wob(seed * 31 + 7); return x < 0.5 ? o.cA : x < 0.62 ? o.cB : SHIRTS[Math.floor(wob(seed * 17 + 3) * SHIRTS.length)]! }
  async function dress(c: Crowd, /** the lamp these stand in, where the street's hour is not what lights them */ lamp: {value: THREE.Vector3} = light): Promise<void> {
    // these stand beside him: the near bodies (`near-*`), the far ones only where the near did not come; a rider is far away on his saddle
    const era = crowdOf(o.year()), of = (k: string) => loadSet(era.replace('crowd', k) as SetId), near = c.step.length || c.up.length ? await (c.kids ? loadSet('near-class') : of('near')) : null
    const [walk, far] = await Promise.all([c.ride.length || (c.step.length && !near) ? of('walk') : null, c.up.length && !near ? loadSet(era) : null]), mats = new Map<string, THREE.Material>()
    const wear = (from: string, who: number, map: THREE.Texture | null, walks: boolean) => { const k = from + who + (walks ? 'w' : ''); let m = mats.get(k); if (!m) mats.set(k, m = crowdMaterial(keep, map, lamp, scarf, walks)); return m }
    const put = (g: THREE.Group | null, from: string, poses: readonly string[]) => { for (const x of g ? peopleOf(g) : []) {
      const walks = x.pose === 'w0', all = poses.includes(x.pose) ? (walks ? c.step : x.pose === 'up' ? c.up : c.ride) : []; if (!all[x.who]) { x.geo.dispose(); continue }
      // (a class is a boy and a girl: each of them stands for two of the four)
      for (const who of c.kids ? [x.who, x.who + 2] : [x.who]) { const im = all[who]; if (!im) continue; const geo = who === x.who ? x.geo : x.geo.clone()
        if (walks) { const go = new THREE.InstancedBufferAttribute(new Float32Array(im.instanceMatrix.count), 1); go.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aGo', go); c.go[who] = go }
        im.geometry = keep(geo); im.material = wear(from, x.who, x.map, walks); im.userData.in = true } } }
    put(near, 'n', ['w0', 'up']); put(walk, 'f', near ? ['ride'] : ['ride', 'w0']); put(far, 'f', ['up'])
  }
  const LAID: ReadonlySet<SetId> = new Set<SetId>(['yard', 'corner'])
  /** a piece of the set, painted and finished; until it is here nothing stands in for it, and one that did not come (no signal) is asked for again next time */
  const nothing = keep(new THREE.BufferGeometry()); nothing.setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3))
  const piece = (id: SetId, into: THREE.Mesh, colours: Readonly<Record<string, string>> = TOWN, gain: Readonly<Record<string, number>> = GAIN.evening): Promise<boolean> => { if (into.userData.in) return Promise.resolve(true); into.geometry = nothing; return loadSet(id).then(g => { const x = g && painted(g, {club: o.cA, cloth: o.cA, skin: '#ece7da', label: o.chalk, ...colours}, gain, LAID.has(id)); if (x) { into.geometry = keep(x); into.userData.in = true } return !!x }) }
  /** a glow that always faces the lens of these acts (they all look up the way) */
  const glows = (n: number, parent: THREE.Object3D, name: string, map: THREE.Texture = o.soft) => inst(gPlane, basic({map, color: '#ffffff', ...ADD, side: THREE.DoubleSide}), n, name, parent, true)
  const pools = (n: number, parent: THREE.Object3D, name: string, map: THREE.Texture = o.pool, add = true) => inst(gFlat, basic({map, color: '#ffffff', ...(add ? ADD : {})}), n, name, parent, true)
  const shades = (n: number, parent: THREE.Object3D, name: string) => pools(n, parent, name, o.blob, false)
  // the stick, the drum at his belt, the horn, the flare: whoever plays holds them (`hold`)
  const gStick = built(part(new THREE.CylinderGeometry(0.011, 0.013, 0.34, 7), TOWN.wood), part(new THREE.SphereGeometry(0.036, 8, 6).translate(0, 0.18, 0), TOWN.paper))
  /** the strap: from the rim's two sides up his chest, over his shoulders and behind his neck (laid out on the man, then turned into the tilted drum's own frame) */
  const strap = () => part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.24, 0.98, 0.35], [-0.18, 1.2, 0.17], [-0.13, 1.4, 0.07], [-0.07, 1.46, -0.05], [0, 1.45, -0.09], [0.07, 1.46, -0.05], [0.13, 1.4, 0.07], [0.18, 1.2, 0.17], [0.24, 0.98, 0.35]].map(([x, y, z]) => new THREE.Vector3(x, y, z))), 24, 0.013, 5).translate(0, -BELT.y, -BELT.z).rotateX(-BELT.tilt), '#3b4048', 'cloth')
  const drumOf = (parent: THREE.Object3D) => { const skin = mk(gBox, paint, 'tabor', parent), stick = mk(gStick, paint, 'stick', parent); skin.visible = stick.visible = false; skin.position.set(0, BELT.y, BELT.z); skin.rotation.x = BELT.tilt; return {skin, stick} }

  /* ─── THE ALLEYS ─── */
  const S = groups.sneak, CAP = lite ? 5 : 7
  const lane = inst(gBox, stone, CAP, 'alley', S), over = inst(gBox, paint, CAP, 'washing', S), nooks = inst(gBox, stone, 8, 'nook', S), ways = inst(gBox, paint, 8, 'doorway', S)
  const doors = mk(gBox, stone, 'doors', S), store = mk(gBox, stone, 'store', S), shut = mk(gBox, paint, 'shutter', S), lintel = mk(gBox, stone, 'lintel', S)
  lintel.geometry = built(part(new THREE.BoxGeometry(6.4, 2.6, 0.5).translate(0, 4.4, 0), TOWN.plaster), part(new RoundedBoxGeometry(6.4, 0.16, 0.6, 2, 0.03).translate(0, 3.12, 0), TOWN.concrete))
  const blocks = {dumpster: inst(gBox, paint, 8, 'dumpster', S), crates: inst(gBox, paint, 12, 'crates', S), bottles: inst(gBox, paint, 12, 'bottles', S), tyres: inst(gBox, paint, 12, 'tyres', S), bin: inst(gBox, paint, 12, 'bin', S), shelf: inst(gBox, paint, 6, 'shelf', S)}
  const sizes = {dumpster: [1.51, 1.6], crates: [1.09, 0.76], bottles: [0.72, 0.82], tyres: [1.22, 1.04], bin: [0.85, 0.7], shelf: [1.9, 0.6]} as Record<keyof typeof blocks, [number, number]>
  const loot = {roll: inst(gBox, paint, 6, 'roll', S, true), bag: inst(gBox, paint, 6, 'bag', S, true), box: inst(gBox, paint, 6, 'box', S)}
  const dark = shades(30, S, 'dark'), spots = pools(12, S, 'lamplight'), rings = cues(10, S, 'heard', {flat: true, real: true}), marks = cues(4, S, 'mark', {flat: true}), bulbs = glows(16, S, 'bulbs')
  const pebble = mk(built(part(new THREE.IcosahedronGeometry(0.075, 0), '#c9c4b8', 'concrete')), paint, 'stone', S)
  // a torch's light on the ground: a fan a metre long, bright at his feet, gone at its end and soft at its sides
  const HALF = 0.42, fan = (() => { const R = 10, C = 12, pos: number[] = [], cl: number[] = [], ix: number[] = []
    for (let r = 0; r <= R; r++) for (let c = 0; c <= C; c++) { const k = r / R, w = (c / C) * 2 - 1, a = w * HALF, d = 0.06 + 0.94 * k, v = (1 - k) ** 1.25 * (1 - Math.abs(w) ** 5) * 0.95; pos.push(Math.sin(a) * d, 0, Math.cos(a) * d); cl.push(v, v, v) }
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) { const a = r * (C + 1) + c, b = a + C + 1; ix.push(a, b, a + 1, a + 1, b, b + 1) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setIndex(ix); return keep(g) })()
  const beams = inst(fan, basic({vertexColors: true, ...ADD, side: THREE.DoubleSide}), 5, 'torchlight', S, true)
  const torches = Array.from({length: 4}, () => mk(gBox, paint, 'torch', S)), gTorch = built(part(new THREE.CylinderGeometry(0.017, 0.017, 0.15, 9), TOWN.dark), part(new THREE.CylinderGeometry(0.03, 0.019, 0.05, 10).translate(0, 0.095, 0), TOWN.steel), part(new THREE.CylinderGeometry(0.026, 0.026, 0.006, 10).translate(0, 0.122, 0), '#ffffff', 'lamp'))
  for (const x of torches) { x.geometry = gTorch; x.visible = false }

  // what each door gives away: wet paint on the step, a thread in the hinge, a cat's bowl, a baker's flour
  const clues = new THREE.Group(); clues.name = 'acts3d-clues'; S.add(clues)
  const disc = (r: number, x: number, z: number, c: string, sx = 1, y = 0.006) => part(new THREE.CylinderGeometry(r, r, 0.006, 14).scale(sx, 1, 1).translate(x, y, z), c)
  const sign = (name: string, ...parts: THREE.BufferGeometry[]) => { const g = built(...parts); return inst(g, paint, 3, 'clue-' + name, clues) }
  const signs = {
    paint: sign('paint', disc(0.13, 0.12, -0.05, '#f4f1e8', 1.3), disc(0.05, -0.08, -0.12, '#f4f1e8'), disc(0.035, -0.16, 0.02, '#f4f1e8'), disc(0.028, 0.31, -0.14, '#f4f1e8'), part(new THREE.CylinderGeometry(0.1, 0.09, 0.2, 16, 1).translate(-0.34, 0.1, -0.02), '#8d949b'), disc(0.092, -0.34, -0.02, '#f4f1e8', 1, 0.202), part(new THREE.BoxGeometry(0.035, 0.07, 0.008).translate(-0.31, 0.16, -0.125), '#f4f1e8')),
    cloth: sign('cloth', /* a corner of the banner, in the club's own cloth, shut in the hinge, and what frays out of it (two white boards stood in the air there, 26.12.2026) */ part((() => { const g = new THREE.PlaneGeometry(0.16, 0.3, 4, 6), p = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const k = (p.getY(i) + 0.15) / 0.3; p.setX(i, p.getX(i) * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, 0.25 + k * 0.6))) - 0.02 * Math.sin(k * 7)); p.setZ(i, 0.02 * Math.sin(p.getX(i) * 40 + k * 3)) } const b = g.clone(); b.scale(1, 1, -1); const ix = b.index!; for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, t) } const m = mergeGeometries([g, b])!; m.computeVertexNormals(); return m.translate(0.52, 1.36, 0.15) })(), o.cA), ...[-0.03, 0, 0.035].map((x, k) => part(new THREE.BoxGeometry(0.007, 0.13 - k * 0.02, 0.004).rotateZ(0.2 * (k - 1)).translate(0.52 + x, 1.16, 0.15), o.cA))),
    bowl: sign('bowl', part(new THREE.CylinderGeometry(0.13, 0.09, 0.07, 18).translate(0.2, 0.035, -0.03), '#7d9aa3'), disc(0.108, 0.2, -0.03, '#efe9dc', 1, 0.071)),
    flour: sign('flour', disc(0.2, 0.05, -0.04, '#d9d3c6', 1.6), disc(0.09, -0.3, -0.1, '#d9d3c6'), part(new THREE.CylinderGeometry(0.15, 0.17, 0.42, 12).translate(-0.36, 0.21, 0.0), '#cdbf9f'), part(new THREE.CylinderGeometry(0.05, 0.13, 0.09, 12).translate(-0.36, 0.46, 0.0), '#bfae8a')),
  }
  const walls = glows(3, S, 'door-light')

  function sneak(s: SneakScene, f: ArenaFrame) {
    const alley = s.set === 'alley' || s.set === 'chase', at = s.set === 'chase' ? s.along : 0, eye = s.set === 'chase' ? 0 : f.hero.at.v
    clear(lane, over, nooks, ways, walls, ...Object.values(signs), ...Object.values(blocks), ...Object.values(loot), dark, spots, rings, marks, bulbs, beams)
    doors.visible = s.set === 'doors'; clues.visible = doors.visible
    if (doors.visible) s.clue.forEach((c, i) => { const u = DOOR_U[i]!; more(spots, {u, y: 0.1, v: 4.5}, [2.5, 1, 2.4], 0, 0, TOWN.lamp, s.look === i ? 0.5 : 0.26); more(bulbs, {u, y: 2.5, v: 4.85}, 0.3, 0, 0, TOWN.lamp, 0.8); more(walls, {u, y: 1.5, v: 5.05}, [2.4, 3, 1], 0, 0, TOWN.lamp, s.look === i ? 0.16 : 0.09); for (const k of Object.keys(signs) as (keyof typeof signs)[]) if (k === c) more(signs[k], {u, y: 0.09, v: 4.86}) })
    store.visible = s.set === 'store'; pebble.visible = !!s.stone; shut.visible = lintel.visible = !!s.shutter
    if (alley) { const first = Math.floor((at + eye - 13) / 12); for (let i = 0; i < CAP; i++) { const n = first + i, v = n * 12 - at; more(lane, {u: 0, y: 0, v}); if (s.set === 'chase') more(over, {u: 0, y: 0, v}); more(bulbs, {u: 2.15, y: 3.5, v: v + 6}, 0.6, 0, 0, TOWN.lamp, 0.45) } }
    if (s.set === 'chase') for (let i = 0; i < 4; i++) { const v = Math.floor(at / 12) * 12 + 6 + i * 12 - at; more(spots, {u: 1.2, y: 0.03, v}, [4.4, 1, 5], 0, 0, TOWN.lamp, 0.3) }
    for (const b of s.blocks) { const [w, d] = sizes[b.m], k = [2 * b.hu / w, 2 * b.hv / d] as const; more(blocks[b.m], {u: b.u, y: 0, v: b.v}, [k[0], (k[0] + k[1]) / 2, k[1]], b.yaw ?? 0); more(dark, {u: b.u, y: 0.02, v: b.v}, [b.hu * 3, 1, b.hv * 3.4]) }
    for (const w of s.ways) { more(ways, {u: w.side * 2.95, y: 0, v: w.v}, 1, w.side < 0 ? -Math.PI : 0); if (w.on) { more(spots, {u: w.side * 2.0, y: 0.03, v: w.v}, [2.6, 1, 2.4], 0, 0, TOWN.glow, 0.55) } }
    for (const p of s.safe) { if (alley && Math.abs(p.u) > 1) { more(nooks, {u: Math.sign(p.u) * 2.95, y: 0, v: p.v}, 1, p.u < 0 ? -Math.PI : 0); more(dark, {u: p.u, y: 0.025, v: p.v}, [2.9, 1, 2.7]) }
      if (p.on) { more(marks, {u: p.u, y: 0.04, v: p.v}, 1.5, 0, 0, o.accent, 0.85) } }
    for (const l of s.lamps) { more(spots, {u: l.u, y: 0.03, v: l.v}, l.r * 2.6, 0, 0, TOWN.lamp, 0.26); /* the storeroom has its bulb; over an alley nothing hangs, and seen from above the glow lay in the air by itself (26.12.2026) */ if (s.set === 'store') more(bulbs, {u: l.u, y: 2.5, v: l.v}, 0.3, 0, 0, TOWN.lamp, 0.7) }
    for (const c of s.cones) { col.set(TOWN.lamp).lerp(red, Math.min(1, c.hot * 1.15)); const tint = '#' + col.getHexString(); more(beams, {u: c.at.u, y: 0.05, v: c.at.v}, c.len, c.face, 0, tint, 0.55 + 0.5 * c.hot) }
    for (const r of s.rings) more(rings, {u: r.u, y: 0.045, v: r.v}, r.r * 2.4, 0, 0, o.chalk, 0.75 * Math.max(0, r.k))
    // what is theirs is drawn in nobody's colour; what is his own end's, in his
    for (const l of s.loot) { if (l.at.y < 0.3) more(dark, {...l.at, y: 0.02}, l.k === 'roll' ? [2, 1, 0.6] : [0.8, 1, 0.7], l.yaw); more(loot[l.k], l.at, 1, l.yaw, 0, s.theirs ? THEIRS[l.k] : l.k === 'bag' ? '#8a8378' : o.cA) }
    if (s.stone) pebble.position.set(-s.stone.u, s.stone.y, s.stone.v)
    if (s.shutter) { shut.position.set(0, 3.05 * (1 - s.shutter.down), s.shutter.v); lintel.position.set(0, 0, s.shutter.v + 0.1); more(spots, {u: 0, y: 0.04, v: s.shutter.v - 0.4}, [6, 1, 3], 0, 0, red, 0.6) }
    sent(lane, over, nooks, ways, walls, ...Object.values(signs), ...Object.values(blocks), ...Object.values(loot), dark, spots, rings, marks, bulbs, beams)
  }
  const red = new THREE.Color('#ff4a3d')

  /* ─── THE CONVOY ─── */
  const C = groups.convoy, RID = 14
  const road = inst(gBox, stone, 22, 'road', C), stalls = inst(gBox, paint, 44, 'stalls', C), bikes = inst(gBox, paint, RID + 2, 'bikes', C), flags = inst(gBox, paint, 6, 'convoy-flags', C, true)
  const riders = crowd(C, RID, {ride: true}), signals = inst(gBox, paint, 6, 'signals', C), cars = inst(gBox, paint, 6, 'cars', C), marksOf = {fruit: inst(gBox, paint, 6, 'fruit', C), bottles: inst(gBox, paint, 6, 'glass', C), tyres: inst(gBox, paint, 6, 'rubber', C)}
  const tails = glows(40, C, 'tails'), beamsC = pools(RID + 8, C, 'headlights'), waiting = cues(6, C, 'waiting', {flat: true}), dim = shades(RID + 28, C, 'dim'), arch = mk(gBox, stone, 'arrive', C), landC = film.ground('asphalt', C, {hour: 'evening'}), kerbside = crowd(C, 8, {step: true}); arch.visible = false
  function bike(at: L3, face: number, lean: number, brake: number) {
    // (the model's middle is its footboard: under a man on the saddle it stands a little ahead of him)
    more(bikes, {u: at.u - Math.sin(face) * 0.22, y: 0, v: at.v + Math.cos(face) * 0.22}, 1, face, lean); more(dim, {...at, y: 0.03}, [1.1, 1, 2.3], face)
    const c = Math.cos(face), n = Math.sin(face), back = (d: number): L3 => ({u: at.u - n * d, y: 0.62, v: at.v + c * d})
    more(tails, back(-0.93), 0.42, face, 0, red, 0.8 + brake); const h = back(3); more(beamsC, {...h, y: 0.035}, [1.9, 1, 4.4], face, 0, TOWN.lamp, 0.26)
  }
  function convoy(s: ConvoyScene, f: ArenaFrame) {
    clear(road, stalls, bikes, flags, ...riders.ride, signals, cars, ...Object.values(marksOf), tails, beamsC, waiting, dim, ...kerbside.step)
    landC.slide(s.travelled)
    for (const t of s.tiles) { more(road, {u: t.u, y: 0, v: t.v}, 1, t.yaw)
      // the town comes out to look: somebody at every other door, his face to the road
      if (!s.market && wob(t.side * 5 + 2) < 0.62) { const d = wob(t.side * 7) < 0.5 ? -1 : 1, who = Math.floor(wob(t.side * 11) * 4), c = Math.cos(t.yaw), n = Math.sin(t.yaw), a = d * 4.7, b = 2 + 3 * wob(t.side * 3), at = {u: t.u + c * a - n * b, y: 0.14, v: t.v + n * a + c * b}; if (more(kerbside.step[who]!, at, 0.94 + 0.1 * wob(t.side * 9), t.yaw + d * Math.PI / 2 + Math.PI, 0, pick(t.side + 40)) >= 0) more(dim, {...at, y: 0.155}, 0.7) }
      if (s.market) for (const d of [-1, 1]) { const c = Math.cos(t.yaw), n = Math.sin(t.yaw), a = d * 4.75, b = 1.6 + 3.4 * wob(t.side * 3 + d); more(stalls, {u: t.u + c * a - n * b, y: 0.1, v: t.v + n * a + c * b}, 1, t.yaw + (d > 0 ? 0 : -Math.PI)) } }
    bike(f.hero.at, 0, (f.hero.pose.dive ?? 0) * 1.12, 0); f.cast.forEach(c => bike(c.at, c.face, 0, 0))
    s.riders.forEach((r, i) => { if (i === 0 && f.cast.length) return
      // the column's own are drawn for the distance: none of them rides through the lens, or stands a step from it at the gate (25.12.2026)
      if (Math.hypot(r.at.u - f.cam.at.u, r.at.v - f.cam.at.v) < 5.2 && f.cam.at.y < 2.4) return
      bike(r.at, r.face, r.lean * 0.67, r.lost ? 0.6 : 0); more(riders.ride[r.who % 4]!, {...r.at, y: 0.2}, 1, r.face + Math.PI, -r.lean * 0.67, pick(r.who))
      if (r.wait) more(waiting, {...r.at, y: 0.04}, 2, 0, 0, o.accent, 1)
      if (r.who % 3 === 1 && /* the one right behind him holds none: his cloth lay over the one you steer (26.12.2026) */ !(Math.abs(r.at.u - f.hero.at.u) < 1.7 && Math.abs(r.at.v - f.hero.at.v) < 9)) more(flags, {u: r.at.u + Math.sin(r.face) * 0.5, y: 0.75, v: r.at.v - Math.cos(r.face) * 0.5}, 0.8, /* it streams out from the column: straight behind him it was a red stick in the air */ r.face + Math.PI / 2 + (r.at.u > f.hero.at.u ? 0.7 : -0.7) + (f.still ? 0 : 0.16 * Math.sin(f.t * 7 + i)), 0, r.who % 2 ? o.cA : o.cB, 1) })
    for (const l of s.lights) { more(signals, {...l.at, y: 0.14}, 1.15, l.face); const y = l.red ? 3.68 : 3.04; more(tails, {u: l.at.u, y, v: l.at.v - 0.35}, l.red ? 0.8 : 0.7, l.face, 0, l.red ? red : go, 1.2); more(dim, {...l.at, y: 0.155}, 0.5) }
    for (const t of s.things) { if (t.k === 'car') { more(cars, t.at, 1, t.face); more(dim, {...t.at, y: 0.03}, [2.8, 1, 5.4], t.face) } else if (t.k === 'cart') { more(dim, {...t.at, y: 0.03}, [2, 1, 1.7], t.face); more(marksOf.fruit, t.at, 1.5, t.face) } else { more(dim, {...t.at, y: 0.03}, 1.7, t.face); more(marksOf[t.k], {...t.at, y: 0}, 1.6, t.face); more(beamsC, {...t.at, y: 0.04}, 3, 0, 0, TOWN.lamp, 0.4) } }
    arch.visible = !!s.gate && !!arch.userData.in; if (s.gate) { const c = Math.cos(s.gate.face), n = Math.sin(s.gate.face); arch.position.set(-(s.gate.at.u + n * 6.6), 0.16, s.gate.at.v - c * 6.6); arch.rotation.y = s.gate.face }
    sent(road, stalls, bikes, flags, ...riders.ride, signals, cars, ...Object.values(marksOf), tails, beamsC, waiting, dim, ...kerbside.step)
  }
  const go = new THREE.Color('#5fe39b')

  /* ─── THE WALK ─── */
  const M = groups.march, PPL = 40
  const way = inst(gBox, stone, 12, 'street', M), folk = crowd(M, PPL, {step: true, up: true}), under = shades(PPL + 16, M, 'feet'), landM = film.ground('asphalt', M, {hour: 'evening'}), banners = inst(gBox, paint, 5, 'march-flags', M, true)
  const sig = inst(gBox, paint, 2, 'signal', M), sigL = glows(3, M, 'signal-light'), quiet = mk(gBox, paint, 'quiet', M), end = mk(gBox, stone, 'the-ground', M); end.visible = false
  // where people are asleep: a blue plate with a white bed on it, on its post
  quiet.geometry = built(...[part(new THREE.CylinderGeometry(0.045, 0.045, 2.5, 8).translate(0, 1.25, 0), TOWN.steel), part(new THREE.BoxGeometry(0.95, 0.95, 0.05).translate(0, 2.7, 0), '#2f5f9e'), part(new THREE.BoxGeometry(0.62, 0.09, 0.07).translate(0, 2.62, 0), o.chalk), part(new THREE.BoxGeometry(0.08, 0.42, 0.07).translate(0.3, 2.68, 0), o.chalk), part(new THREE.BoxGeometry(0.08, 0.24, 0.07).translate(-0.3, 2.56, 0), o.chalk), part(new THREE.BoxGeometry(0.2, 0.12, 0.07).translate(0.13, 2.76, 0), o.chalk)])
  const drumM = drumOf(M), twoM = mk(gStick, paint, 'stick', M), torchM = mk(gBox, paint, 'hand-flare', M), glowM = glows(8, M, 'flare-light'), smokeM = inst(gPlane, basic({map: o.soft, color: '#ffffff', opacity: 0.2, side: THREE.DoubleSide}), 28, 'smoke', M, true)
  const burning = (into: THREE.InstancedMesh, smoke: THREE.InstancedMesh, at: L3, lit: number, f: ArenaFrame, i: number) => {
    const k = f.still ? 1 : 1 + 0.07 * Math.sin(f.t * 5.3 + i) + 0.04 * Math.sin(f.t * 8.9 + i * 2)
    more(into, at, 2 * lit * k, 0, 0, o.bright, 0.8 * lit); more(into, at, 0.6 * lit * k, 0, 0, '#ffffff', lit)
    for (let j = 0; j < 6; j++) { const a = f.still ? (j + 0.5) / 6 : (f.t * 0.17 + j / 6 + i * 0.13) % 1; more(smoke, {u: at.u + Math.sin(j * 2.1 + a * 2 + i) * 0.5 * a, y: at.y + 0.15 + a * 2.4, v: at.v - 0.4 * a}, (0.7 + 2.4 * a) * lit * Math.sin(Math.PI * Math.min(1, a * 1.1 + 0.08)), 0, 0, o.bright, 0.8) }
  }
  function march(s: MarchScene, f: ArenaFrame) {
    clear(way, ...folk.step, ...folk.up, under, banners, sig, sigL, glowM, smokeM)
    const first = Math.floor((s.along - 82) / 8); for (let i = 0; i < 12; i++) more(way, {u: 0, y: 0, v: (first + i) * 8 - s.along})
    s.crowd.forEach((c, i) => { const w = c.who % 4, up = c.up && folk.up[w]!.userData.in, hop = up && !f.still ? Math.abs(Math.sin(f.t * 7 + c.who)) * 0.1 * c.k : 0, im = (up ? folk.up : folk.step)[w]!
      const n = more(im, {...c.at, y: hop}, 0.95 + 0.1 * wob(c.shirt * 9 + i), Math.PI, 0, pick(c.shirt * 7 + c.who)); if (!up && n >= 0) folk.go[w]?.setX(n, s.along / 1.45 + wob(c.who * 5 + c.shirt))
      more(under, {...c.at, y: 0.025}, 0.95); if (i % 9 === 4) more(banners, {...c.at, y: 0.95}, 0.9, f.still ? 0.2 : Math.sin(f.t * 1.5 + i) * 0.4 + 0.2, f.still ? 0 : Math.sin(f.t * 1.9 + i) * 0.2, i % 2 ? o.cA : o.cB, 1) })
    // and who has come out to see them pass: one at every second or third door, still while the street goes by
    landM.slide(s.along); const last = s.signs.find(x => x.k === 'gate')?.v ?? 99, hush = s.signs.some(x => x.k === 'hush' && Math.abs(x.v) < 12)
    for (let k = Math.ceil((s.along - 8) / 6.5); k * 6.5 - s.along < Math.min(60, last - 9); k++) { if (wob(k * 3 + 1) > 0.7) continue
      const d = wob(k * 7) < 0.5 ? -1 : 1, w = Math.floor(wob(k * 11) * 4), at = {u: d * (4.35 + 0.5 * wob(k * 13)), y: 0.14, v: k * 6.5 + 2 * wob(k * 5) - s.along}, up = !hush && s.loud > 0.35 + 0.6 * wob(k * 17) && folk.up[w]!.userData.in, im = (up ? folk.up : folk.step)[w]!
      const n = more(im, up && !f.still ? {...at, y: at.y + 0.08 * Math.abs(Math.sin(f.t * 6 + k))} : at, 0.94 + 0.12 * wob(k * 19), d * Math.PI / 2 + Math.PI, 0, pick(k + 60)); if (!up && n >= 0) folk.go[w]?.setX(n, WAIT); more(under, {...at, y: 0.155}, 0.8) }
    for (const g of folk.go) if (g) g.needsUpdate = true
    more(under, {...f.hero.at, y: 0.025}, 0.95); for (const c of f.cast) more(under, {...c.at, y: 0.025}, 0.95)
    quiet.visible = false; end.visible = false
    for (const x of s.signs) {
      if (x.k === 'red' || x.k === 'green') { more(sig, {u: 3.1, y: 0.14, v: x.v}, 1, Math.PI); more(under, {u: 3.1, y: 0.155, v: x.v}, 0.5); more(sigL, {u: 3.1, y: x.k === 'red' ? 3.22 : 2.66, v: x.v + 0.32}, 0.75, 0, 0, x.k === 'red' ? red : go, 1.4) }
      else if (x.k === 'hush') { quiet.visible = true; quiet.position.set(-3.6, 0.14, x.v); quiet.rotation.y = 0.25; more(under, {u: 3.6, y: 0.155, v: x.v}, 0.45) }
      else { end.visible = !!end.userData.in; end.position.set(0, 0.16, x.v - 6.6) } }
    s.flares.forEach((x, i) => burning(glowM, smokeM, {...x.at, y: x.at.y + 0.16}, x.lit, f, i))
    drumM.skin.visible = drumM.stick.visible = s.drum && !!drumM.skin.userData.in; twoM.visible = false; torchM.visible = s.flares.length > 0 && !!torchM.userData.in
    sent(way, ...folk.step, ...folk.up, under, banners, sig, sigL, glowM, smokeM)
  }

  /* ─── THREE IN THE MORNING ─── */
  const W = groups.wake, ROOMS = HOTEL.cols * HOTEL.rows
  const front = mk(gBox, stone, 'hotel', W), panes = inst(gPlane, basic({color: '#ffffff', transparent: false, depthWrite: true, side: THREE.DoubleSide}), ROOMS, 'rooms', W, true), halo = glows(ROOMS + 8, W, 'room-light'), voice = cues(1, W, 'horn-rings', {real: true}), soles = shades(12, W, 'feet'), blues = pools(6, W, 'blue'), heads = inst(keep(new THREE.CircleGeometry(0.5, 14)), basic({color: '#14181f', opacity: 1, side: THREE.DoubleSide}), 16, 'who-woke', W)
  front.visible = false
  const drumW = drumOf(W), horn = mk(gBox, paint, 'horn', W), van = mk(gBox, paint, 'their-van', W); van.visible = horn.visible = false
  horn.geometry = built(part(new THREE.CylinderGeometry(0.032, 0.032, 0.15, 12), o.cA), part(new THREE.CylinderGeometry(0.018, 0.032, 0.03, 12).translate(0, 0.09, 0), TOWN.steel), part(new THREE.CylinderGeometry(0.06, 0.014, 0.17, 14, 1, true).rotateX(Math.PI / 2).translate(0, 0.12, 0.09), TOWN.red), part(new THREE.BoxGeometry(0.03, 0.03, 0.04).translate(0, 0.115, -0.01), TOWN.dark))
  const SPK = lite ? 260 : 420, sPos = new Float32Array(SPK * 3), sCol = new Float32Array(SPK * 3), gS = keep(new THREE.BufferGeometry()); gS.setAttribute('position', new THREE.BufferAttribute(sPos, 3)); gS.setAttribute('color', new THREE.BufferAttribute(sCol, 3))
  const sparks = new THREE.Points(gS, keep(new THREE.PointsMaterial({map: o.soft, size: 0.42, sizeAttenuation: true, transparent: true, depthWrite: false, vertexColors: true, ...ADD}))); sparks.frustumCulled = false; sparks.name = 'acts3d-rockets'; W.add(sparks)
  film.ground('asphalt', W, {hour: 'night'})
  function wake(s: WakeScene, f: ArenaFrame) {
    clear(panes, halo, blues, heads, voice, soles); for (const a of [f.hero, ...f.cast]) more(soles, {u: a.at.u, y: 0.02, v: a.at.v}, 0.85); more(soles, {u: 3.2, y: 0.02, v: -3.4}, [2.5, 1, 5.2], -0.5); front.visible = !!front.userData.in; van.visible = !!van.userData.in; van.position.set(-3.2, 0, -3.4); van.rotation.y = -0.5
    // the picture opens with the hotel behind him and the lads in front of a hedge of dark windows
    for (let i = 0; i < ROOMS; i++) { const c = i % HOTEL.cols, r = Math.floor(i / HOTEL.cols), u = (c - (HOTEL.cols - 1) / 2) * HOTEL.w, y = HOTEL.sill + r * HOTEL.h + 0.55 + 0.775, k = s.lit[i] ?? 0
      col.set('#1c2735').lerp(tmp.set(ROOM[Math.floor(wob(i * 7) * ROOM.length)]!), k); more(panes, {u, y, v: HOTEL.v + 0.2}, [1.25, 1.55, 1], 0, 0, '#' + col.getHexString(), 0.8 + 0.7 * k)
      if (k > 0.05) { more(halo, {u, y, v: HOTEL.v - 0.62}, [2.1, 2.4, 1], 0, 0, TOWN.glow, 0.16 * k); if (k > 0.6 && wob(i * 13) > 0.45) { more(heads, {u: u + (wob(i * 3) - 0.5) * 0.5, y: y - 0.36, v: HOTEL.v + 0.12}, [0.3, 0.38, 1]); more(heads, {u: u + (wob(i * 3) - 0.5) * 0.5, y: y - 0.78, v: HOTEL.v + 0.12}, [0.62, 0.6, 1]) } } }
    // the blue light, round the corner first and then on the walls; it swells, it never strobes
    if (s.blue > 0) for (const d of [-1, 1]) { const a = f.still ? 0.7 : 0.5 + 0.5 * Math.sin(f.t * 3.2 + d * 1.6); more(blues, {u: d * (15 - 6 * s.blue), y: 0.05, v: 8}, [14, 1, 16], 0, 0, '#4f7dff', s.blue * a * 0.9); more(halo, {u: d * (12 - 5 * s.blue), y: 2.4, v: HOTEL.v - 1.5}, [11, 9, 1], 0, 0, '#4f7dff', s.blue * a * 0.7) }
    let n = 0; const put = (u: number, y: number, v: number, c: THREE.ColorRepresentation, k: number) => { if (n >= SPK) return; sPos.set([-u, y, v], n * 3); col.set(c).multiplyScalar(k); sCol.set([col.r, col.g, col.b], n * 3); n++ }
    for (const [i, r] of s.rockets.entries()) { const hue = r.hue === 0 ? o.bright : r.hue === 1 ? o.cB : '#ffffff'
      if (r.k < 1) for (let j = 0; j < 22; j++) put(r.at.u + (wob(j + i) - 0.5) * 0.12, r.at.y - j * 0.16 * (1 - r.k * 0.6), r.at.v - j * 0.05, j < 3 ? '#ffffff' : TOWN.glow, (1 - j / 22) * 0.9)
      else { const a = r.k - 1, fade = Math.max(0, 1 - a / 1.6), N = lite ? 60 : 96; more(halo, r.at, 9 * (1 - a * 0.4), 0, 0, hue, 0.5 * Math.max(0, 1 - a * 1.6))
        for (let j = 0; j < N; j++) { const th = Math.acos(1 - 2 * (j + 0.5) / N), ph = j * 2.39996, R = 4.6 * (1 - Math.exp(-a * 2.6)) * (0.8 + 0.3 * wob(j)); put(r.at.u + Math.sin(th) * Math.cos(ph) * R, r.at.y + Math.cos(th) * R - 1.7 * a * a, r.at.v + Math.sin(th) * Math.sin(ph) * R, j % 4 ? hue : '#ffffff', fade * 1.3) } } }
    gS.setDrawRange(0, n); gS.attributes.position!.needsUpdate = true; gS.attributes.color!.needsUpdate = true
    // the horn's sound, seen: rings leaving his hand
    if (s.horn > 0) more(voice, {u: 0.32, y: 2.1, v: 0.6 + (1 - s.horn) * 2}, 0.6 + (1 - s.horn) * 2.4, 0, 0, o.chalk, 0.5 * s.horn)
    const plays = !s.bus; drumW.skin.visible = drumW.stick.visible = plays && !!drumW.skin.userData.in; horn.visible = plays;
    sent(panes, halo, blues, heads, voice, soles)
  }
  const ROOM = ['#ffd9b0', '#ffe6cc', '#fff1e2', '#cfe0ff'] as const, tmp = new THREE.Color()

  /* ─── fetched when it is asked of him ─── */
  const asked = new Map<UltraKind, Promise<unknown>>()
  const model = (path: string, into: THREE.InstancedMesh | THREE.Mesh, second?: string) => o.model(path, (g, m) => { into.geometry = g; into.material = m; into.userData.in = true }, second)
  const tabor = (d: ReturnType<typeof drumOf>) => piece('tabor', d.skin, {...TOWN, steel: '#9aa0a6', line: o.chalk}).then(ok => { if (ok && !d.skin.userData.worn) { d.skin.userData.worn = true; d.skin.geometry = built(d.skin.geometry.toNonIndexed(), strap()) } return ok })
  const LOAD: Record<UltraKind, () => Promise<unknown>[]> = {
    sneak: () => [piece('alley', lane, TOWN, GAIN.night), piece('washing', over, TOWN, GAIN.night), piece('nook', nooks, TOWN, GAIN.night), piece('doorway', ways, TOWN, GAIN.night), piece('doors', doors, {...TOWN, plaster: '#cfc3b3', wood: '#b08a66', steel: '#a9b1b8', door: '#7fa3a0', line: '#ece9e2'}, GAIN.night), piece('store', store, TOWN, GAIN.night), piece('shelf', blocks.shelf, TOWN, GAIN.night), piece('shutter', shut, TOWN, GAIN.night), piece('roll', loot.roll, {...TOWN, cloth: '#ffffff', club: '#5a5650'}, GAIN.night), piece('bag', loot.bag, {...TOWN, cloth: '#ffffff', club: '#ffffff'}, GAIN.night), piece('box', loot.box, {...TOWN, wood: '#c2a27a'}, GAIN.night),
      model('street/dumpster-open', blocks.dumpster), model('street/crates-fruit', blocks.crates), model('street/crates-bottles', blocks.bottles), model('street/set-tyres', blocks.tyres), model('street/bin-old', blocks.bin)],
    convoy: () => [piece('street', road), piece('stall', stalls), piece('signal', signals), piece('flag', flags, {...TOWN, cloth: '#ffffff'}), piece('gate', arch), dress(riders), dress(kerbside).then(() => { for (const g of kerbside.go) if (g) { g.array.fill(0.25); g.needsUpdate = true } }), model('street/scooter', bikes, o.cA), model('vehicles/' + ((o.year() ?? 1995) >= 1996 ? 'saloon-98' : 'sedan-84'), cars), model('street/crates-fruit', marksOf.fruit), model('street/crates-bottles', marksOf.bottles), model('street/set-tyres', marksOf.tyres)],
    march: () => [piece('street', way), piece('signal', sig), piece('flag', banners, {...TOWN, cloth: '#ffffff'}), piece('gate', end), piece('flare', torchM, {...TOWN, cloth: o.strong, club: o.strong}), tabor(drumM), dress(folk)],
    wake: () => [piece('hotel', front, {...TOWN, plaster: '#a7a29a'}, GAIN.evening), tabor(drumW), model('vehicles/vw-bus', van, o.chalk)],
  }
  const need = (k: UltraKind) => { if (typeof window !== 'undefined' && !asked.has(k)) asked.set(k, Promise.all(LOAD[k]()).then(all => { if (all.includes(false)) asked.delete(k) }, () => { asked.delete(k) })) }

  /** the stick out of a fist, toward the drum's skin */
  function beat(g: THREE.Object3D, d: ReturnType<typeof drumOf>, who: string, side: 'l' | 'r', grip: Grip) {
    if (!d.stick.visible || !grip(who, side, palmA, axisA)) { d.stick.visible = false; return }
    g.updateWorldMatrix(true, false); if (axisA.y < 0) axisA.negate(); axisB.copy(palmA).add(axisA); g.worldToLocal(palmA); g.worldToLocal(axisB).sub(palmA)
    // from the fist to the middle of the skin
    if (palmA.y > d.skin.position.y + 0.55) axisB.set(0, 1, 0.12).normalize() /* a fist in the air holds it up like a fist does (its two heads hung beside his cheeks, 26.12.2026) */
    else axisB.copy(d.skin.position).setY(d.skin.position.y + 0.02).sub(palmA).normalize(); d.stick.quaternion.setFromUnitVectors(UP, axisB); d.stick.position.copy(palmA).addScaledVector(axisB, 0.1)
  }
  return {
    bench: {film, group, mk, inst, more, clear, sent, piece, part, built, cues, close, shades, glows, pools, drumOf, beat, gBox, gPlane, gFlat, TOWN, crowd, dress, pick},
    groups, need, come: k => { need(k); return asked.get(k) ?? Promise.resolve() },
    draw(f) { const s = f.scene; if (s.k === 'sneak') sneak(s, f); else if (s.k === 'convoy') convoy(s, f); else if (s.k === 'march') march(s, f); else if (s.k === 'wake') wake(s, f) },
    hold(f, grip) {
      const s = f.scene
      if (s.k === 'sneak') { let i = 0; for (const x of torches) x.visible = false
        S.updateWorldMatrix(true, false)
        for (const c of f.cast) { if (!(c.who.startsWith('guard:') || c.who === 'steward') || !c.pose.reachR || i >= torches.length || !grip(c.who, 'r', palmA, axisA)) continue
          const x = torches[i++]!; S.worldToLocal(palmA); axisB.set(Math.sin(c.face), -0.28, Math.cos(c.face)).normalize(); x.visible = true; x.quaternion.setFromUnitVectors(UP, axisB); x.position.copy(palmA).addScaledVector(axisB, 0.03)
          more(bulbs, {u: -(palmA.x + axisB.x * 0.17), y: palmA.y + axisB.y * 0.17, v: palmA.z + axisB.z * 0.17}, 0.24, 0, 0, '#ffffff', 1.1) }
        sent(bulbs)
      } else if (s.k === 'march') {
        const lit = torchM.visible; twoM.visible = drumM.stick.visible && !lit; beat(M, drumM, 'hero', lit ? 'l' : 'r', grip); /* two sticks, one in each fist (the left hung shut and empty over the rim, 26.12.2026) */ beat(M, {skin: drumM.skin, stick: twoM}, 'hero', 'l', grip)
        if (lit && grip('hero', 'r', palmA, axisA)) { M.updateWorldMatrix(true, false); if (axisA.y < 0) axisA.negate(); axisB.copy(palmA).add(axisA); M.worldToLocal(palmA); M.worldToLocal(axisB).sub(palmA).normalize(); torchM.quaternion.setFromUnitVectors(UP, axisB); torchM.position.copy(palmA).addScaledVector(axisB, 0.075); torchM.scale.setScalar(1.25) }
      } else if (s.k === 'wake') {
        beat(W, drumW, 'hero', 'l', grip)
        if (horn.visible && grip('hero', 'r', palmA, axisA)) { W.updateWorldMatrix(true, false); W.worldToLocal(palmA); horn.position.copy(palmA).addScaledVector(UP, 0.03); horn.rotation.set(-0.45, 0, 0) }
      }
    },
  }
}
