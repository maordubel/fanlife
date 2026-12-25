/**
 * LIFE · what the card may put down (owner, 25.12.2026: the game stops on the phone; the reports count 376 pictures when the
 * street opens, 792 a few minutes later and 1,331 after twenty minutes with the map).
 * Every place he walked past left its walls, cars, goods and faces on the graphics card for the rest of the day: nothing was
 * ever given back, so the longer he played the nearer the phone was to closing the page. Here a picture or a shape that no
 * drawn thing has used for a while is taken off the card. It is not lost: the file stays, and the moment its thing is about
 * to be seen again it goes up again, cut for this device, before the frame that shows it. What was never near him yet does not
 * go up at all until he comes: of the 443 pictures a street sent at its opening, 188 were in reach of his eyes.
 */
import * as THREE from 'three'

export const COLD = {/** seconds between two rounds of the street */ every: 1.2, /** how many things are looked at in one frame */ step: 320, /** how many things only near him go up in one frame */ soon: 2, /** a thing this near is kept whatever way he looks (m) */ near: 80, /** and a hidden one this near, behind a door he may open */ door: 16, /** seconds unseen before it is put down */ rest: 14, /** the most pictures put down in one look, so no frame pays for it */ most: 32, /** and shapes (most were never sent, and cost nothing) */ shapes: 240, /** how much wider than the picture the lens is taken (m), so a turn finds it in place */ rim: 14} as const

/** a phone whose card gave out before holds less round him, and lets go sooner */
export const TIGHT = {near: 48, door: 9, rest: 7} as const

type Held = THREE.Texture | THREE.BufferGeometry
/** what is put down now: the longest unseen first, never more than `most` in a look */
export function putDown<T>(seen: ReadonlyMap<T, number>, now: number, rest: number = COLD.rest, most: number = COLD.most): T[] {
  const out: [T, number][] = []
  for (const [x, at] of seen) if (now - at > rest) out.push([x, at])
  return out.sort((a, b) => a[1] - b[1]).slice(0, most).map(x => x[0])
}

export type ColdDeps = {
  tight?: boolean
  scene: THREE.Scene; cam: THREE.PerspectiveCamera; me: () => {x: number; z: number}
  pictures: (m: THREE.Material, out: THREE.Texture[]) => void
  /** the renderer holds this picture now */ onCard: (t: THREE.Texture) => boolean
  /** sends one picture up again, cut for this device */ send: (t: THREE.Texture) => void
  /** the renderer's own book of what it holds is told */ forget: (t: THREE.Texture, wornBy: readonly THREE.Material[]) => void
}
export type Cold = {/** once a frame, before it is drawn */ frame(now: number): void; /** looks round now: what is in reach, and what may wait */ look(now: number): void; isCold(t: THREE.Texture): boolean; /** the card came back empty: nothing is held, nothing is cold */ reset(): void; count(): {held: number; cold: number; /** the longest look round (ms) */ ms: number}}

export function coldKeeper(d: ColdDeps): Cold {
  const reach = {...COLD, ...(d.tight ? TIGHT : {})}
  const seen = new Map<Held, number>(), cold = new Set<THREE.Texture>(), waiting = new Map<THREE.Mesh, THREE.Sphere>(), worn = new WeakMap<THREE.Texture, readonly THREE.Material[]>()
  const frustum = new THREE.Frustum(), pv = new THREE.Matrix4(), ball = new THREE.Sphere(), rim = new THREE.Sphere(), tex: THREE.Texture[] = []
  let next = 0, slow = 0
  const mats = (o: THREE.Mesh): THREE.Material[] => Array.isArray(o.material) ? o.material : o.material ? [o.material] : []
  const shown = (o: THREE.Object3D): boolean => { for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return false; return true }
  const lens = () => { d.cam.updateMatrixWorld(); frustum.setFromProjectionMatrix(pv.multiplyMatrices(d.cam.projectionMatrix, d.cam.matrixWorldInverse)) }
  /** where a thing stands, as one ball; null when it cannot be said (it is then always kept) */
  const where = (o: THREE.Mesh): THREE.Sphere | null => {
    if (!o.frustumCulled) return null
    const im = o as unknown as THREE.InstancedMesh, g = o.geometry
    if ((o as unknown as THREE.SkinnedMesh).isSkinnedMesh) { ball.center.setFromMatrixPosition(o.matrixWorld); ball.radius = 3; return ball }
    if (im.isInstancedMesh) { if (!im.boundingSphere) im.computeBoundingSphere(); if (!im.boundingSphere) return null; ball.copy(im.boundingSphere) }
    else { if (!g.boundingSphere) g.computeBoundingSphere(); if (!g.boundingSphere) return null; ball.copy(g.boundingSphere) }
    return ball.applyMatrix4(o.matrixWorld)
  }
  /** is it drawn now, or near enough to be drawn at a turn of his head (or, hidden, at the opening of a door) */
  const wanted = (o: THREE.Object3D, s: THREE.Sphere | null, up: boolean, me: {x: number; z: number}): boolean => {
    if (!s) return up
    if (!(s.radius >= 0)) return false
    const c = s.center, far = Math.min(Math.hypot(c.x - me.x, c.z - me.z), Math.hypot(c.x - d.cam.position.x, c.z - d.cam.position.z)) - s.radius
    if (!up) return far < reach.door && s.radius < reach.door
    // a speck far off is left out of a phone's lens (phoneCull.ts, by its layer): in front of him or not, it holds no picture
    // (report 20261225123229: a street of 17 minutes held 595 of them when the card gave out)
    return far < reach.near || d.cam.layers.test(o.layers) && frustum.intersectsSphere(rim.set(c, s.radius + COLD.rim))
  }
  const wake = (o: THREE.Mesh) => { tex.length = 0; for (const m of mats(o)) d.pictures(m, tex); for (const t of tex) if (cold.delete(t)) d.send(t); waiting.delete(o) }
  const lent = (t: THREE.Texture) => !!(t as THREE.Texture & {isRenderTargetTexture?: boolean}).isRenderTargetTexture
  /** the pictures of a material, read again now and then (a picture may be swapped under it) */
  const book = new WeakMap<THREE.Material, {at: number; ts: THREE.Texture[]}>()
  const of = (m: THREE.Material, turn: number): THREE.Texture[] => {
    const had = book.get(m); if (had && turn - had.at < 8) return had.ts
    const ts: THREE.Texture[] = []; d.pictures(m, ts); const own = ts.filter(t => !lent(t)); book.set(m, {at: turn - (had ? 0 : turn % 8), ts: own}); return own
  }
  type Round = {turn: number; at: number; todo: {o: THREE.Object3D; on: boolean}[]; away: THREE.Mesh[]; met: Set<THREE.Material>}
  let round: Round | null = null, turns = 0
  const begin = (now: number): Round => ({turn: ++turns, at: now, todo: [{o: d.scene, on: true}], away: [], met: new Set()})
  /** looks at so many things of the street; true when the round is done */
  const visit = (r: Round, many: number): boolean => {
    const me = d.me()
    for (let n = 0; n < many; n++) {
      const it = r.todo.pop(); if (!it) return true
      const mesh = it.o as THREE.Mesh, up = it.on && it.o.visible
      if (mesh.material && mesh.geometry) {
        for (const m of mats(mesh)) r.met.add(m)
        if (wanted(mesh, where(mesh), up, me)) { seen.set(mesh.geometry, r.at); for (const m of mats(mesh)) for (const t of of(m, r.turn)) { seen.set(t, r.at); if (cold.delete(t)) d.send(t) } }
        else r.away.push(mesh)
      }
      for (const c of it.o.children) r.todo.push({o: c, on: up})
    }
    return !r.todo.length
  }
  const finish = (r: Round) => {
    // what stands somewhere he is not is followed from now, and put down once it has rested long enough
    const wear = new Map<THREE.Texture, THREE.Material[]>()
    for (const m of r.met) for (const t of of(m, r.turn)) { const w = wear.get(t); if (w) w.push(m); else wear.set(t, [m]); if (!cold.has(t) && !seen.has(t)) { if (d.onCard(t)) seen.set(t, r.at); else cold.add(t) } }
    for (const [t, w] of wear) worn.set(t, w)
    const pics = new Map<Held, number>(), shapes = new Map<Held, number>(); for (const [x, at] of seen) ((x as THREE.Texture).isTexture ? pics : shapes).set(x, at)
    for (const x of [...putDown(pics, r.at, reach.rest), ...putDown(shapes, r.at, reach.rest, COLD.shapes)]) {
      seen.delete(x); x.dispose()
      if ((x as THREE.Texture).isTexture) { const t = x as THREE.Texture; d.forget(t, worn.get(t) ?? []); if (wear.has(t)) cold.add(t) }
    }
    // (a thing taken off the street since: nobody will ask for it by name again)
    for (const t of cold) if (!wear.has(t)) cold.delete(t)
    waiting.clear()
    if (cold.size) for (const o of r.away) if (mats(o).some(m => of(m, r.turn).some(t => cold.has(t)))) waiting.set(o, where(o)?.clone() ?? new THREE.Sphere(new THREE.Vector3(), 1e6))
  }
  return {
    frame(now) {
      if (now < next && !round && !waiting.size) return
      const a = performance.now(); lens()
      // a round is spread over many frames; what is waiting is asked for in every one
      if (round) { if (visit(round, COLD.step)) { finish(round); round = null; next = now + COLD.every } } else if (now >= next) round = begin(now)
      slow = Math.max(slow, performance.now() - a)
      // what this very frame shows goes up now; what is only near him goes up two at a time
      const me = d.me(); let soon = COLD.soon
      for (const [o, s] of waiting) { if (!wanted(o, s, true, me)) continue; const now = !(s.radius < 1e5) || d.cam.layers.test(o.layers) && frustum.intersectsSphere(s); if ((now || soon > 0) && shown(o)) { if (!now) soon--; wake(o) } }
    },
    look(now) { lens(); round = null; const r = begin(now); visit(r, Infinity); finish(r); next = now + COLD.every },
    isCold: t => cold.has(t),
    reset() { round = null; seen.clear(); cold.clear(); waiting.clear() },
    count: () => ({held: seen.size, cold: cold.size, ms: Math.round(slow * 10) / 10})
  }
}
