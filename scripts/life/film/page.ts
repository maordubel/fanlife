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
import {loadOldBloomfield, type OldPart} from '@/lib/life/rush-render/look/bloomfieldAsset'
import {outdoorPaper, outdoorQuads} from '@/lib/life/rush-render/look/outdoorPrint'
import {leoforosBoards} from '@/lib/life/rush-render/look/leoforosBowl'
import {HALL, hallCentre, hallPlan} from '@/lib/life/hood/places/hall'
import {loadHallAsset} from '@/lib/life/rush-render/look/hallAsset'
import {buildHall} from '@/lib/life/rush-render/look/hallBowl'

let RED = '#c8102e'; const WHITE = '#f7f4ee'
const INK: Record<string, string> = {'hapoel-tel-aviv': '#c8102e', panathinaikos: '#0b7a3b'}
type Key = {t: number; p: Pose}
export type Who = {name: string; cast: CastId; height: number; look?: string; lead?: string; kit?: string; top?: string; child?: boolean; scarf?: boolean; grey?: boolean; rank?: number; at?: [number, number, number]; turn?: number; phase?: number; pose: Pose | Key[]; on?: string; sit?: [number, number, number]; face?: Record<string, number>; aim?: Record<string, [number, number, number]>; sway?: number
  /** acting, in seconds of the shot: face units and bone turns [yaw, pitch, roll] keyed in time, each eased into the next */ keys?: {face?: [number, Record<string, number>][]; bone?: Record<string, [number, number, number, number][]>; voice?: [number, Record<string, number>][]; blink?: [number, Record<string, number>][]}}
export type Ask = {people?: Who[]; frames?: number; fps?: number; warm?: number; year?: number; club?: string; set?: 'bloomfield-old' | 'hall' | 'leoforos' | null; setYear?: number; hallShot?: string}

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
/** What a material's own shader makes of its surface (a drawn face laid on a head, a crest on a shirt, the wear of a cloth), read
 *  back as a picture in the mesh's own uv: Blender has the light, the game has the look. */
const baked = new Map<string, string>()
function bake(gl: T.WebGLRenderer, m: T.Mesh, size: number): string | null {
  const src = m.material as T.MeshStandardMaterial, g = m.geometry; if (Array.isArray(m.material) || !g.attributes.uv || !(src.map && src.name) || src.onBeforeCompile.toString().length < 41 || /kit_shirt|kit_collar|groom|hair|lashes|mouth|wisp|brows|beard|moustache/i.test(src.name) || !/Standard|Physical/.test(src.type)) return null
  const t0 = performance.now(), key = src.uuid + g.uuid; if (baked.has(key)) return baked.get(key)!
  const c = src.clone(), old = src.onBeforeCompile, off = {value: new T.Vector2()}, say = src.customProgramCacheKey.bind(src); c.side = T.DoubleSide; c.transparent = false; c.alphaTest = 0; c.depthTest = c.depthWrite = false; c.fog = false; c.toneMapped = false
  c.customProgramCacheKey = () => 'bake|' + say()
  c.onBeforeCompile = (sh, r) => { old.call(src, sh, r); sh.uniforms.uOff = off; sh.vertexShader = 'uniform vec2 uOff;\n' + sh.vertexShader.replace(/}\s*$/, ' gl_Position = vec4(uv * 2. - 1. + uOff, 0., 1.);\n}'); if (!/attribute vec2 uv\b/.test(sh.vertexShader)) { /* three declares it */ } sh.fragmentShader = sh.fragmentShader.replace(/}\s*$/, ' { vec3 k = clamp(diffuseColor.rgb, 0., 1.); gl_FragColor = vec4(mix(k * 12.92, 1.055 * pow(k, vec3(1. / 2.4)) - .055, step(.0031308, k)), 1.); }\n}') }
  const rt = new T.WebGLRenderTarget(size, size, {depthBuffer: false}), s = new T.Scene(), q = new T.Mesh(g, c), cam = new T.PerspectiveCamera(); q.frustumCulled = false; s.add(q, new T.DirectionalLight()); const auto = gl.autoClear; gl.setRenderTarget(rt); gl.setClearColor(0x808080, 1); gl.clear(); gl.autoClear = false
  for (const w of [6, 3, 1.5, 0]) for (const [x, y] of w ? [[1, 0], [-1, 0], [0, 1], [0, -1]] as const : [[0, 0]] as const) { off.value.set(x * w * 2 / size, y * w * 2 / size); gl.render(s, cam) }
  const t1 = performance.now(), px = new Uint8Array(size * size * 4), im = new ImageData(size, size); gl.readRenderTargetPixels(rt, 0, 0, size, size, px); for (let y = 0; y < size; y++) im.data.set(px.subarray(y * size * 4, (y + 1) * size * 4), (size - 1 - y) * size * 4)
  gl.setRenderTarget(null); gl.autoClear = auto; rt.dispose(); const cv = document.createElement('canvas'); cv.width = cv.height = size; cv.getContext('2d')!.putImageData(im, 0, 0); const id = 'bake-' + baked.size; images.set(id, cv.toDataURL('image/png')); baked.set(key, id); console.log('image', src.name, m.name, size, Math.round(t1 - t0), Math.round(performance.now() - t1)); return id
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
function meshes(root: T.Object3D, all = false): T.Mesh[] { root.updateMatrixWorld(true); const l: T.Mesh[] = []; root.traverse(o => { const m = o as T.Mesh; if (m.isMesh && (all || shown(m)) && m.geometry.attributes.position && (m.material as T.Material).visible !== false) l.push(m) }); return l }

/** the director's hand on top of the game's pose: a face held a little longer, a limb pointed where the lens needs it (world directions, his own facing) */
const NEXT: Record<string, string> = {upperarm: 'lowerarm', lowerarm: 'hand', thigh: 'calf', calf: 'foot', hand: 'middle_01'}
const eased = (u: number) => { const x = Math.max(0, Math.min(1, u)); return x * x * (3 - 2 * x) }
function keyed<V>(l: readonly (readonly [number, ...V[]])[], t: number): [number, number, number] { let i = 0; while (i < l.length - 1 && l[i + 1]![0] <= t) i++; const j = Math.min(l.length - 1, i + 1); return [i, j, i === j ? 0 : eased((t - l[i]![0]) / Math.max(1e-6, l[j]![0] - l[i]![0]))] }
/** how a bone stood when its body was bound */
function bound(f: T.Object3D, bone: T.Object3D): T.Quaternion | null { let r: T.Quaternion | null = null; f.traverse(o => { const k = (o as T.SkinnedMesh).skeleton; if (r || !k) return; const i = k.bones.indexOf(bone as T.Bone); if (i >= 0) r = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(k.boneInverses[i]!.clone().invert())) }); return r }
/** what the shot's own time asks of a face, a neck, a back: over the game's pose, never instead of it */
function act(f: T.Object3D, w: Who, tt: number) {
  const K = w.keys; if (!K) return
  const set: Record<string, number> = {}
  for (const l of [K.face, K.blink, K.voice]) if (l?.length) { const [i, j, u] = keyed(l as never, tt), a = l[i]![1], b = l[j]![1], v = l !== K.face; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const x = (a[k] ?? 0) * (1 - u) + (b[k] ?? 0) * u; set[k] = v ? Math.max(set[k] ?? 0, x) : x } }
  f.traverse(o => { const m = o as T.Mesh; if (m.morphTargetDictionary && m.morphTargetInfluences) for (const [k, v] of Object.entries(set)) for (const n of [k, k + 'Left', k + 'Right']) { const i = m.morphTargetDictionary[n]; if (i !== undefined) m.morphTargetInfluences[i] = v } })
  if (K.bone) { const by: Record<string, T.Object3D> = {}; f.traverse(o => { by[o.name] ??= o }); const fq = f.getWorldQuaternion(new T.Quaternion()), q = new T.Quaternion(), p = new T.Quaternion(), e = new T.Euler()
    for (const [n, l] of Object.entries(K.bone)) { const o = by[n]; if (!o) { console.log('no bone', n, Object.keys(by).slice(0, 80).join(' ')); continue } const [i, j, u] = keyed(l as never, tt), v = [1, 2, 3].map(k => (l[i]![k]! * (1 - u) + l[j]![k]! * u)); e.set(v[1]!, v[0]!, v[2]!, 'YXZ'); q.setFromEuler(e)
      if (n.startsWith('eye_')) { // an eye is laid in its head afresh, from how the two were bound: whatever the game last did with it is not added to
        const B = bound(f, o), H = bound(f, o.parent!); if (B && H) { o.quaternion.copy(H.invert().multiply(q).multiply(B)); o.updateMatrixWorld(true); continue } }
      q.premultiply(fq).multiply(p.copy(fq).invert()); o.getWorldQuaternion(p); q.multiply(p); o.parent!.getWorldQuaternion(p); o.quaternion.copy(p.invert().multiply(q)); o.updateMatrixWorld(true) } }
}
function touch(f: T.Object3D, w: Who, t: number) {
  if (w.face) f.traverse(o => { const m = o as T.Mesh; if (m.morphTargetDictionary && m.morphTargetInfluences) for (const [k, v] of Object.entries(w.face!)) for (const n of [k, k + '_L', k + '_R', k + 'Left', k + 'Right']) { const i = m.morphTargetDictionary[n]; if (i !== undefined) m.morphTargetInfluences[i] = v } })
  if (!w.aim) return
  const by: Record<string, T.Object3D> = {}; f.traverse(o => { by[o.name] ??= o }); const a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3(), q = new T.Quaternion(), p = new T.Quaternion(), fq = f.getWorldQuaternion(new T.Quaternion())
  for (const [k, v] of Object.entries(w.aim)) { const s = k.slice(-1), n = k.slice(0, -2), bone = by[k], next = by[`${NEXT[n]}_${s}`]; if (!bone || !next) { console.log('no bone', k); continue }
    bone.getWorldPosition(a); next.getWorldPosition(b); b.sub(a).normalize(); const sw = (w.sway ?? 0) * Math.sin(t * 6.2); d.set(v[0] + sw, v[1], v[2]).normalize().applyQuaternion(fq); q.setFromUnitVectors(b, d); bone.getWorldQuaternion(p); q.multiply(p); bone.parent!.getWorldQuaternion(p); bone.quaternion.copy(p.invert().multiply(q)); bone.updateMatrixWorld(true) }
}
const handOf = (f: T.Object3D, s: string) => { let h: T.Object3D | null = null; f.traverse(o => { if (o.name === 'middle_01_' + s) h ??= o }); return h ? (h as T.Object3D).getWorldPosition(new T.Vector3()).toArray() : null }

async function dump(o: Ask) {
  RED = INK[o.club ?? 'hapoel-tel-aviv'] ?? RED
  chunks.length = 0; at = 0; images.clear(); baked.clear()
  const hands: Record<string, unknown[]> = {}, out: Mesh[] = [], F = o.frames ?? 1, fps = o.fps ?? 30, scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 0.56, 0.05, 80); cam.position.set(0, 1.5, 4); cam.lookAt(0, 1.2, 0); scene.add(cam)
  const c = document.createElement('canvas'), gl = new T.WebGLRenderer({canvas: c}); gl.setSize(64, 64)
  if (o.set === 'bloomfield-old') {
    const kept: {dispose(): void}[] = [], bowl = oldBowl({scene, plan: standPlan(-60), lite: false, night: true, colours: ['#c8102e', '#ffffff'], keep: <X extends {dispose(): void}>(x: X) => { kept.push(x); return x }} as unknown as Parameters<typeof oldBowl>[0])
    const show = bowl.show as unknown as (y: number, v: string) => boolean; for (let i = 0; !show(o.setYear ?? 1994, 'ultras') && i < 300; i++) await new Promise(r => setTimeout(r, 100))
    bowl.day(false); await new Promise(r => setTimeout(r, 900)); show(o.setYear ?? 1994, 'ultras'); bowl.update(1, 0); gl.render(scene, cam)
    for (const m of meshes(scene)) out.push(one(m, 'set', false))
  }
  if (o.set === 'leoforos') { // the measured inside, in the ground's own frame: every stand, and our own boards round the grass
    const kept = <X extends {dispose(): void}>(x: X) => x, seats = (o.setYear ?? 2026) >= 2001, m = await loadOldBloomfield((seats ? 'leoforos/inside-seats' : 'leoforos/inside-terrace') as OldPart, {lite: false, keep: kept} as never)
    const g = new T.Group(); scene.add(g); for (const [name, mesh] of m!.nodes) if (!/-mix\./.test(name)) { mesh.name = name; g.add(mesh) }
    const all = [...leoforosBoards('family', seats), ...leoforosBoards('ultras', seats)].filter((b, i, l) => l.indexOf(b) === i)
    let shownYet = false; const paper = outdoorPaper({lite: false, ink: RED, keep: kept, alive: () => true, shown: () => { shownYet = true }}), ads = new T.Mesh(outdoorQuads(all), paper); ads.name = 'ads'; g.add(ads)
    for (let i = 0; !shownYet && i < 100; i++) { gl.render(scene, cam); await new Promise(r => setTimeout(r, 100)) } gl.render(scene, cam)
    for (const x of meshes(g)) out.push({...one(x, 'set', false), path: x.name})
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
    const troupe = createTroupe({max: who.length + 4, lite: false, year: () => o.year ?? 1995, streetLight: true, ownFaces: true, expressive: true, cloth: (h: string) => clubCloth(h, RED, () => false)} as never), cloths = createCloths({lite: false}), book = await loadKitBook(o.club ?? 'hapoel-tel-aviv'), rows = await lookIndex(), cl = {primary: '#888888', secondary: WHITE, trim: WHITE, pattern: 'plain' as const}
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
    const step = (t: number, tt: number) => { who.forEach((w, i) => { const f = figs[i]!; pose(f, {speed: 0, awake: true, busy: true, ...poseAt(w, tt)}, t + (w.phase ?? 0) * 7, 1 / fps); if (w.on) { const c = figs[who.findIndex(q => q.name === w.on)]!; c.updateMatrixWorld(true); const a = humanPoint(c, 'shoulderL', new T.Vector3()), z = humanPoint(c, 'shoulderR', new T.Vector3()); if (a && z) { const s = w.sit ?? [0, 0, 0]; f.position.set((a.x + z.x) / 2 + s[0], (a.y + z.y) / 2 + s[1], (a.z + z.z) / 2 + s[2]) } } }); troupe.update(cam.position, null, undefined, cam); scene.updateMatrixWorld(true); who.forEach((w, i) => { touch(figs[i]!, w, t); act(figs[i]!, w, tt) }); scene.updateMatrixWorld(true) }
    let t = 0; const W = Math.round((o.warm ?? 2) * fps); for (let i = 0; i < W; i++) { step(t, -1); t += 1 / fps } gl.render(scene, cam); await new Promise(r => setTimeout(r, 800)); troupe.cut(); step(t, -1); gl.render(scene, cam)
    const list = figs.map((f, i) => meshes(f, true).map(m => { const d = one(m, who[i]!.name, true), k = shown(m) || /Head|kit_/.test(m.name) ? bake(gl, m, who[i]!.rank ? 512 : /Head|kit_shirt/.test(m.name) ? 2048 : 1024) : null; if (k) { const g = d.mat as Mesh; g.map = k; g.color = [1, 1, 1]; g.vc = false; d.color = null; d.uv = uvs(m.geometry, null) } return {m, d} }))
    for (let i = 0; i < F; i++) { step(t, i / fps); t += 1 / fps; who.forEach((w, k) => (hands[w.name] ??= []).push([handOf(figs[k]!, 'l'), handOf(figs[k]!, 'r')])); for (const l of list) for (const x of l) (x.d.frames as unknown[]).push(shown(x.m) ? put(verts(x.m, true)) : null) }
    for (const l of list) for (const x of l) if ((x.d.frames as unknown[]).some(Boolean)) out.push(x.d) // (a mouth is there only while it is open)
  }
  const all = new Uint8Array(at); let q = 0; for (const x of chunks) { all.set(new Uint8Array(x), q); q += x.byteLength }
  ;(window as unknown as {__bin: Uint8Array}).__bin = all
  gl.dispose()
  return {fps, frames: F, size: at, hands, meshes: out, images: [...images.keys()]}
}
/** the street of the running game, as it stands (its own scene, handed over by the page that plays it) */
function street(scene: T.Object3D, box?: [number, number, number, number]) {
  chunks.length = 0; at = 0; images.clear(); const out: Mesh[] = [], v = new T.Vector3(), odd: Record<string, number> = {}
  for (const m of meshes(scene)) {
    if ((m as unknown as {isBatchedMesh?: boolean}).isBatchedMesh) odd.batched = (odd.batched ?? 0) + 1
    if ((m as unknown as T.SkinnedMesh).isSkinnedMesh) continue
    if (box && !(m as unknown as T.InstancedMesh).isInstancedMesh) { m.geometry.computeBoundingSphere(); v.copy(m.geometry.boundingSphere!.center).applyMatrix4(m.matrixWorld); const r = m.geometry.boundingSphere!.radius * m.matrixWorld.getMaxScaleOnAxis(); if (v.x + r < box[0] || v.x - r > box[1] || v.z + r < box[2] || v.z - r > box[3]) continue }
    let p: T.Object3D | null = m, path = ''; while (p) { path = `${p.name}/${path}`; p = p.parent }
    try { out.push({...one(m, 'set', false), path}) } catch (e) { odd[String(e).slice(0, 80)] = (odd[String(e).slice(0, 80)] ?? 0) + 1 }
  }
  const all = new Uint8Array(at); let q = 0; for (const x of chunks) { all.set(new Uint8Array(x), q); q += x.byteLength }
  ;(window as unknown as {__bin: Uint8Array}).__bin = all
  return {fps: 30, frames: 1, size: at, meshes: out, images: [...images.keys()], odd}
}
Object.assign(window, {__street: street, __dump: dump, __image: (k: string) => images.get(k), __part: (a: number, b: number) => { const u = (window as unknown as {__bin: Uint8Array}).__bin.subarray(a, b); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s) }, __looks: lookIndex})
