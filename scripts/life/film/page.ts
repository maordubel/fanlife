/** LIFE · the film kit, browser side: the game's own people, shirts and grounds, posed frame by frame and written out as plain
 *  geometry, so Blender can light them like a film (dump.mjs → render.py). Nothing is modelled here: what is seen is the game's. */
import * as T from 'three'
import {makeFigure, pose, type Pose} from '@/lib/life/rush-render/figure'
import {createTroupe, humanPoint} from '@/lib/life/rush-render/human/human'
import {loadChar, lookIndex, type CastId} from '@/lib/life/rush-render/human/kit'
import {clubCloth} from '@/lib/life/rush-render/colour'
import {createCloths} from '@/lib/kit/worn/cloth'
import {loadKitBook} from '@/lib/kit/worn/book'
import {standPlan} from '@/lib/life/hood/places/stand'
import {oldBowl} from '@/lib/life/rush-render/look/bloomfieldOld'
import {HALL, hallCentre, hallPlan} from '@/lib/life/hood/places/hall'
import {loadHallAsset} from '@/lib/life/rush-render/look/hallAsset'
import {buildHall} from '@/lib/life/rush-render/look/hallBowl'

const RED = '#c8102e', WHITE = '#f7f4ee'
type Key = {t: number; p: Pose}
export type Who = {name: string; cast: CastId; height: number; look?: string; lead?: string; kit?: string; top?: string; child?: boolean; scarf?: boolean; grey?: boolean; rank?: number; at?: [number, number, number]; turn?: number; phase?: number; pose: Pose | Key[]; on?: string; sit?: [number, number, number]}
export type Ask = {people?: Who[]; frames?: number; fps?: number; warm?: number; year?: number; set?: 'bloomfield-old' | 'hall' | null; setYear?: number; hallShot?: string}

/* ───────── writing out ───────── */
type Mesh = Record<string, unknown>
const chunks: ArrayBuffer[] = []; let at = 0
const put = (a: Float32Array | Uint32Array) => { const o = at; const c = new Uint8Array(a.byteLength); c.set(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)); chunks.push(c.buffer); at += a.byteLength; return [o, a.length] }
const images = new Map<string, string>()
function image(t: T.Texture | null | undefined): string | null {
  if (!t || !t.image) return null
  const key = t.source.uuid; if (images.has(key)) return key
  const s = t.image as {width: number; height: number}, k = Math.min(1, 2048 / Math.max(s.width, s.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(s.width * k)); c.height = Math.max(1, Math.round(s.height * k))
  try { const g = c.getContext('2d')!; if ((t.image as {data?: Uint8Array}).data) { const d = (t.image as {data: Uint8Array}).data; if (d.length !== s.width * s.height * 4) return null; const o = new OffscreenCanvas(s.width, s.height); o.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(d), s.width, s.height), 0, 0); g.drawImage(o, 0, 0, c.width, c.height) } else g.drawImage(t.image as CanvasImageSource, 0, 0, c.width, c.height); images.set(key, c.toDataURL('image/png')) } catch (e) { console.log('image', String(e)); return null }
  return key
}
const hex = (c?: T.Color) => c ? [c.r, c.g, c.b] : null
function material(m0: T.Material | T.Material[]): Mesh {
  const m = (Array.isArray(m0) ? m0[0] : m0) as T.MeshStandardMaterial & {uniforms?: unknown}
  return {name: m.name, type: m.type, color: hex(m.color), rough: m.roughness ?? 0.9, metal: m.metalness ?? 0, emissive: hex(m.emissive), glow: m.emissiveIntensity ?? 0, map: image(m.map), mapFlip: m.map?.flipY ?? true, normal: image(m.normalMap), ns: m.normalScale?.x ?? 1, emap: image(m.emissiveMap), alpha: m.alphaTest || 0, opacity: m.transparent ? m.opacity : 1, clear: m.transparent, side: m.side, vc: m.vertexColors, custom: m.onBeforeCompile.toString().length > 40, bump: image(m.bumpMap), rmap: image(m.roughnessMap)}
}
function uvs(g: T.BufferGeometry, t: T.Texture | null | undefined) {
  const a = (t && t.channel === 1 ? g.attributes.uv1 : g.attributes.uv) as T.BufferAttribute | undefined; if (!a) return null
  const o = new Float32Array(a.count * 2), v = new T.Vector2(); if (t) t.updateMatrix()
  for (let i = 0; i < a.count; i++) { v.set(a.getX(i), a.getY(i)); if (t) { v.applyMatrix3(t.matrix); if (!t.flipY) v.y = 1 - v.y } o[i * 2] = v.x; o[i * 2 + 1] = v.y }
  return put(o)
}
const shown = (o: T.Object3D) => { for (let p: T.Object3D | null = o; p; p = p.parent) if (!p.visible) return false; return true }
function verts(m: T.Mesh, world: boolean): Float32Array {
  const n = m.geometry.attributes.position!.count, o = new Float32Array(n * 3), v = new T.Vector3()
  for (let i = 0; i < n; i++) { m.getVertexPosition(i, v); if (world) v.applyMatrix4(m.matrixWorld); o[i * 3] = v.x; o[i * 3 + 1] = v.y; o[i * 3 + 2] = v.z }
  return o
}
function one(m: T.Mesh, group: string, skin: boolean): Mesh {
  const g = m.geometry, n = g.attributes.position!.count, idx = g.index ? Uint32Array.from(g.index.array as ArrayLike<number>) : Uint32Array.from({length: n}, (_, i) => i)
  const dr = g.drawRange, part = Number.isFinite(dr.count) && (dr.start || dr.count < idx.length) ? idx.slice(dr.start, dr.start + dr.count) : idx
  const mats = Array.isArray(m.material) ? m.material : null
  const col = g.attributes.color as T.BufferAttribute | undefined; let c: Float32Array | null = null
  if (col) { c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c[i * 3] = col.getX(i); c[i * 3 + 1] = col.getY(i); c[i * 3 + 2] = col.getZ(i) } }
  const I = (m as unknown as T.InstancedMesh).isInstancedMesh ? m as unknown as T.InstancedMesh : null
  let inst: unknown = null, ic: unknown = null
  if (I) { const o = new Float32Array(I.count * 16), a = new T.Matrix4(); for (let i = 0; i < I.count; i++) { I.getMatrixAt(i, a); a.premultiply(I.matrixWorld); o.set(a.elements, i * 16) } inst = put(o); if (I.instanceColor) ic = put(Float32Array.from((I.instanceColor.array as Float32Array).slice(0, I.count * 3))) }
  const mat0 = (mats ? mats[0] : m.material) as T.MeshStandardMaterial
  return {name: m.name, group, n, index: put(part), uv: uvs(g, mat0.map), color: c && put(c), mat: material(m.material), groups: mats && g.groups.length > 1 ? g.groups.map(q => [q.start, q.count, material(mats[q.materialIndex ?? 0]!)]) : null, matrix: skin ? null : Array.from(m.matrixWorld.elements), inst, ic, pos: skin ? null : put(verts(m, false)), frames: [] as unknown[]}
}
function meshes(root: T.Object3D): T.Mesh[] { root.updateMatrixWorld(true); const l: T.Mesh[] = []; root.traverse(o => { const m = o as T.Mesh; if (m.isMesh && shown(m) && m.geometry.attributes.position && (m.material as T.Material).visible !== false) l.push(m) }); return l }

async function dump(o: Ask) {
  chunks.length = 0; at = 0; images.clear()
  const out: Mesh[] = [], F = o.frames ?? 1, fps = o.fps ?? 30, scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 0.56, 0.05, 80); cam.position.set(0, 1.5, 4); cam.lookAt(0, 1.2, 0); scene.add(cam)
  const c = document.createElement('canvas'), gl = new T.WebGLRenderer({canvas: c}); gl.setSize(64, 64)
  if (o.set === 'bloomfield-old') {
    const kept: {dispose(): void}[] = [], bowl = oldBowl({scene, plan: standPlan(-60), lite: false, night: true, colours: ['#c8102e', '#ffffff'], keep: <X extends {dispose(): void}>(x: X) => { kept.push(x); return x }} as unknown as Parameters<typeof oldBowl>[0])
    const show = bowl.show as unknown as (y: number, v: string) => boolean; for (let i = 0; !show(o.setYear ?? 1994, 'ultras') && i < 300; i++) await new Promise(r => setTimeout(r, 100))
    bowl.day(false); await new Promise(r => setTimeout(r, 900)); show(o.setYear ?? 1994, 'ultras'); bowl.update(1, 0); gl.render(scene, cam)
    for (const m of meshes(scene)) out.push(one(m, 'set', false))
  }
  if (o.set === 'hall') {
    const plan = hallPlan(-60, 5, 40), asset = await loadHallAsset(false), hall = buildHall(plan, {ink: '#c8102e', paper: '#f4efe4', name: 'HAPOEL', initials: 'HTA'}, {year: o.setYear ?? 2004, night: true, shot: undefined} as never, false, false, asset), q = hallCentre(plan)
    const pivot = new T.Group(); pivot.position.set(q.x, HALL.y, q.z); pivot.rotation.y = plan.bowl.turn; pivot.updateMatrixWorld(true)
    scene.add(hall.group); hall.animate(0.9); await new Promise(r => setTimeout(r, 2500)); gl.render(scene, cam)
    const inv = pivot.matrixWorld.clone().invert(); hall.group.applyMatrix4(inv); hall.group.updateMatrixWorld(true)
    for (const m of meshes(hall.group)) { let p: T.Object3D | null = m, path = ''; while (p) { path = `${p.name}/${path}`; p = p.parent } out.push({...one(m, 'set', false), path}) }
  }
  const who = o.people ?? []
  if (who.length) {
    const troupe = createTroupe({max: who.length + 4, lite: false, year: () => o.year ?? 1995, streetLight: false, expressive: true, cloth: (h: string) => clubCloth(h, RED, () => false)} as never), cloths = createCloths({lite: false}), book = await loadKitBook('hapoel-tel-aviv'), rows = await lookIndex(), cl = {primary: '#888888', secondary: WHITE, trim: WHITE, pattern: 'plain' as const}
    scene.add(troupe.shadows, troupe.far)
    const figs: T.Object3D[] = []
    for (const w of who) {
      await loadChar(w.cast)
      const k = w.kit ? book!.kits.find(x => x.id === w.kit) ?? null : null; if (w.kit && !k) throw new Error('no kit ' + w.kit)
      const tex = k ? cloths.of(k) : null; await cloths.ready()
      const f = troupe.make(w.cast, {top: k?.base ?? w.top ?? RED, height: w.height, child: !!w.child, rank: w.rank ?? 0, noBlob: true, kitKey: k?.id ?? '', trim: k?.collar, jersey: tex && k ? {neck: k.neck, tex} : null, leadFallback: w.lead ?? w.look, scarf: w.scarf ? {p: RED, s: WHITE} : null, hair: w.grey ? '#9a958f' : undefined, phase: w.phase, busy: true} as never, () => makeFigure(cl, new T.Texture(), {noBlob: true}))
      f.position.set(...(w.at ?? [0, 0, 0])); f.rotation.y = w.turn ?? 0; scene.add(f); figs.push(f)
      if (w.look) { const row = rows.find(r => r.asset === w.look || r.id === w.look!.replace(/^look-/, '')); if (!row) console.log('no look', w.look); troupe.wear(f, row ?? null) }
      troupe.cut(); await troupe.dressing(f)
    }
    const poseAt = (w: Who, t: number): Pose => { if (!Array.isArray(w.pose)) return w.pose; let p = w.pose[0]!.p; for (const k of w.pose) if (t >= k.t) p = k.p; return p }
    const step = (t: number, tt: number) => { who.forEach((w, i) => { const f = figs[i]!; pose(f, {speed: 0, awake: true, busy: true, ...poseAt(w, tt)}, t + (w.phase ?? 0) * 7, 1 / fps); if (w.on) { const c = figs[who.findIndex(q => q.name === w.on)]!; c.updateMatrixWorld(true); const a = humanPoint(c, 'shoulderL', new T.Vector3()), z = humanPoint(c, 'shoulderR', new T.Vector3()); if (a && z) { const s = w.sit ?? [0, 0, 0]; f.position.set((a.x + z.x) / 2 + s[0], (a.y + z.y) / 2 + s[1], (a.z + z.z) / 2 + s[2]) } } }); troupe.update(cam.position, null, undefined, cam); scene.updateMatrixWorld(true) }
    let t = 0; const W = Math.round((o.warm ?? 2) * fps); for (let i = 0; i < W; i++) { step(t, -1); t += 1 / fps } gl.render(scene, cam); await new Promise(r => setTimeout(r, 800)); troupe.cut(); step(t, -1); gl.render(scene, cam)
    const list = figs.map((f, i) => meshes(f).map(m => ({m, d: one(m, who[i]!.name, true)}))); for (const l of list) for (const x of l) out.push(x.d)
    for (let i = 0; i < F; i++) { step(t, i / fps); t += 1 / fps; for (const l of list) for (const x of l) (x.d.frames as unknown[]).push(put(verts(x.m, true))) }
  }
  const all = new Uint8Array(at); let q = 0; for (const x of chunks) { all.set(new Uint8Array(x), q); q += x.byteLength }
  ;(window as unknown as {__bin: Uint8Array}).__bin = all
  gl.dispose()
  return {fps, frames: F, size: at, meshes: out, images: [...images.keys()]}
}
Object.assign(window, {__dump: dump, __image: (k: string) => images.get(k), __part: (a: number, b: number) => { const u = (window as unknown as {__bin: Uint8Array}).__bin.subarray(a, b); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s) }, __looks: lookIndex})
