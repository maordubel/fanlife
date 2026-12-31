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

/** how large a person is to his picture (m): his height, and room for a tall one */
export const MAN = 2
/** of what waits for the next picture, what may be left out of this one: a wall, a car. Never a mesh of somebody: cut out one by one he was
 *  a coat and hair with no face for a picture (review, 31.12.2026). Whether he comes now or a picture later is asked of him whole (stage.ts → lastLook) */
export function mayWait<T extends THREE.Object3D>(wait: readonly T[], people: readonly THREE.Object3D[]): T[] {
  if (!wait.length || !people.length) return [...wait]
  const men = new Set(people)
  return wait.filter(o => { for (let p: THREE.Object3D | null = o; p; p = p.parent) if (men.has(p)) return false; return true })
}
/** a computer holds a wider circle, for longer */
export const WIDE = {near: 170, door: 24, rest: 45} as const

export type ColdDeps = {
  tight?: boolean; wide?: boolean
  /** a thing this wide (m), this far, shown on this much of its picture, reads this picture (look/stream.ts) */ ask?: (t: THREE.Texture, width: number, metres: number, span: number) => void
  /** a round is over */ round?: (now: number) => void
  scene: THREE.Scene; cam: THREE.PerspectiveCamera; me: () => {x: number; z: number}
  pictures: (m: THREE.Material, out: THREE.Texture[]) => void
  /** the renderer holds this picture now */ onCard: (t: THREE.Texture) => boolean
  /** sends one picture up again, cut for this device */ send: (t: THREE.Texture) => void
  /** the renderer's own book of what it holds is told */ forget: (t: THREE.Texture, wornBy: readonly THREE.Material[]) => void
}
export type Cold = {/** once a frame, before it is drawn. `most`: no more than this goes up in it; what the lens shows and still waits comes back, to be left out of this one picture */ frame(now: number, most?: {bytes: number; of(t: THREE.Texture): number}): THREE.Mesh[]; /** looks round now: what is in reach, and what may wait */ look(now: number): void; isCold(t: THREE.Texture): boolean; /** the pictures this very lens shows and the card does not hold: what the next frame would send in one breath */ due(): THREE.Texture[]; /** how large this thing is seen from this very lens: its pictures are asked for at that size, before anybody sends them */ want(o: THREE.Mesh): void; /** what nobody has seen for this long (s) is put down now, all of it: the lens is in the dark sky, and another place comes */ tidy(now: number, rest: number, /** and nothing goes up in it: the cut sends what it needs in portions */ quiet?: boolean): void; /** the card fell: less is held round him from now on, and let go sooner */ tighten(): void; /** this near him, whichever way he looks (look/layIn.ts) */ near(o: THREE.Mesh, within: number): boolean; /** the card came back empty: nothing is held, nothing is cold */ reset(): void; count(): {held: number; cold: number; /** the longest look round (ms) */ ms: number}}

export function coldKeeper(d: ColdDeps): Cold {
  const reach: {-readonly [K in keyof typeof COLD]: number} = {...COLD, ...(d.wide ? WIDE : d.tight ? TIGHT : {})}
  const seen = new Map<Held, number>(), cold = new Set<THREE.Texture>(), waiting = new Map<THREE.Mesh, THREE.Sphere>(), worn = new WeakMap<THREE.Texture, readonly THREE.Material[]>()
  const frustum = new THREE.Frustum(), pv = new THREE.Matrix4(), ball = new THREE.Sphere(), rim = new THREE.Sphere(), tex: THREE.Texture[] = []
  /** each body carries a small sheet of where its bones are, and nothing ever took one off the card: 68 of them when the street
   *  opened, 222 after a walk round the town, and 870 pictures of every kind on the owner's phone when it closed the page after
   *  24 minutes (report 20261226095519). A body nobody sees puts its own down; the renderer makes it anew when he is drawn */
  const bones = new Map<THREE.Skeleton, number>()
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
  /** how much of its picture a shape shows: a sheet of posters shows one on each wall */
  const spans = new WeakMap<THREE.BufferGeometry, number>()
  const spanOf = (g: THREE.BufferGeometry): number => {
    let s = spans.get(g); if (s !== undefined) return s
    const uv = g.getAttribute('uv') as THREE.BufferAttribute | undefined; s = 1
    if (uv && uv.count && (uv.array as ArrayLike<number> | undefined)?.length) { let a = Infinity, b = -Infinity, c = Infinity, e = -Infinity; const by = Math.max(1, Math.floor(uv.count / 400)); for (let i = 0; i < uv.count; i += by) { const x = uv.getX(i), y = uv.getY(i); a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); e = Math.max(e, y) } s = Math.min(1, Math.max(b - a, e - c)) || 1 }
    // (many of one shape, each told by its own numbers which cell of a sheet it shows)
    if (Object.values(g.attributes).some(a => (a as THREE.InstancedBufferAttribute).isInstancedBufferAttribute && a.itemSize === 2)) s *= 0.12
    spans.set(g, s); return s
  }
  /** many of one thing are one shape to the card: each is as wide as itself, not as the street they stand along */
  const wides = new WeakMap<THREE.Object3D, number>()
  const eachWide = (o: THREE.Mesh): number | null => {
    const im = o as unknown as THREE.InstancedMesh; if (!im.isInstancedMesh || !im.count) return null
    let w = wides.get(o); if (w !== undefined) return w
    const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere()
    const a = im.instanceMatrix.array; let k = 0; for (let i = 0, by = Math.max(1, Math.floor(im.count / 24)); i < im.count; i += by) k = Math.max(k, Math.hypot(a[i * 16]!, a[i * 16 + 1]!, a[i * 16 + 2]!), Math.hypot(a[i * 16 + 4]!, a[i * 16 + 5]!, a[i * 16 + 6]!))
    w = 2 * (g.boundingSphere?.radius ?? Infinity) * k * o.matrixWorld.getMaxScaleOnAxis(); if (!(w > 0)) return null
    wides.set(o, w); return w
  }
  /** and as near as the nearest of them; null: too many to look at one by one, or not a row of things */
  const eachNear = (o: THREE.Mesh, me: {x: number; z: number}): number | null => {
    const im = o as unknown as THREE.InstancedMesh; if (!im.isInstancedMesh || !im.count || im.count > 1200) return null
    const a = im.instanceMatrix.array, e = o.matrixWorld.elements, c = d.cam.position; let k = Infinity
    for (let i = 0; i < im.count; i++) {
      const j = i * 16; if (!a[j] && !a[j + 1] && !a[j + 2] && !a[j + 5]) continue // (put away: drawn as nothing)
      const x = a[j + 12]!, y = a[j + 13]!, z = a[j + 14]!, X = e[0]! * x + e[4]! * y + e[8]! * z + e[12]!, Z = e[2]! * x + e[6]! * y + e[10]! * z + e[14]!
      k = Math.min(k, Math.hypot(X - me.x, Z - me.z), Math.hypot(X - c.x, Z - c.z))
    }
    return k === Infinity ? 1e4 : k
  }
  const ask = (o: THREE.Mesh, s: THREE.Sphere | null, ts: readonly THREE.Texture[], me: {x: number; z: number}) => {
    if (!d.ask || !ts.length) return
    // (a person is never left out by the lens, so has no ball above; here his place is enough)
    if (!s && (o as unknown as THREE.SkinnedMesh).isSkinnedMesh) { ball.center.setFromMatrixPosition(o.matrixWorld); ball.radius = 1.5; s = ball }
    const far = s ? Math.min(Math.hypot(s.center.x - me.x, s.center.z - me.z), s.center.distanceTo(d.cam.position)) - s.radius : 0
    const w = eachWide(o), n = w === null ? null : eachNear(o, me)
    // (a man is as large as he is tall: asked for as three metres of him, one 96 pixels high had a picture of 1024, and ten stood round him, 29.12.2026)
    const man = (o as unknown as THREE.SkinnedMesh).isSkinnedMesh
    for (const t of ts) d.ask(t, w ?? (s ? man ? MAN : s.radius * 2 : Infinity), w !== null && n !== null ? n - w / 2 : far, spanOf(o.geometry))
  }
  const wake = (o: THREE.Mesh) => { tex.length = 0; for (const m of mats(o)) d.pictures(m, tex); ask(o, where(o), tex.filter(t => !lent(t)), d.me()); for (const t of tex) if (cold.delete(t)) d.send(t); waiting.delete(o) }
  const want = (o: THREE.Mesh): void => { tex.length = 0; for (const m of mats(o)) d.pictures(m, tex); ask(o, where(o), tex.filter(t => !lent(t)), d.me()) }
  function lent(t: THREE.Texture): boolean { return !!(t as THREE.Texture & {isRenderTargetTexture?: boolean}).isRenderTargetTexture }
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
  const visit = (r: Round, many: number, quiet = false): boolean => {
    const me = d.me()
    for (let n = 0; n < many; n++) {
      const it = r.todo.pop(); if (!it) return true
      const mesh = it.o as THREE.Mesh, up = it.on && it.o.visible
      if (mesh.material && mesh.geometry) {
        for (const m of mats(mesh)) r.met.add(m)
        { const k = (mesh as unknown as THREE.SkinnedMesh).skeleton; if (k && (up || !bones.has(k))) bones.set(k, r.at) }
        const s = where(mesh)
        if (wanted(mesh, s, up, me)) { seen.set(mesh.geometry, r.at); for (const m of mats(mesh)) { const ts = of(m, r.turn); ask(mesh, s, ts, me) ; for (const t of ts) { if (quiet && cold.has(t)) { r.away.push(mesh); continue } seen.set(t, r.at); if (cold.delete(t)) d.send(t) } } }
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
    for (const k of putDown(bones, r.at, reach.rest, COLD.most)) { bones.delete(k); k.dispose() }
    // (a thing taken off the street since: nobody will ask for it by name again)
    for (const t of cold) if (!wear.has(t)) cold.delete(t)
    d.round?.(r.at)
    waiting.clear()
    if (cold.size) for (const o of r.away) if (mats(o).some(m => of(m, r.turn).some(t => cold.has(t)))) waiting.set(o, where(o)?.clone() ?? new THREE.Sphere(new THREE.Vector3(), 1e6))
  }
  return {
    frame(now, most) {
      const left: THREE.Mesh[] = []; let sent = 0
      if (now < next && !round && !waiting.size) return left
      const a = performance.now(); lens()
      // a round is spread over many frames; what is waiting is asked for in every one
      if (round) { if (visit(round, COLD.step)) { finish(round); round = null; next = now + COLD.every } } else if (now >= next) round = begin(now)
      slow = Math.max(slow, performance.now() - a)
      // what this very frame shows goes up now; what is only near him goes up two at a time
      const me = d.me(); let soon = COLD.soon
      for (const [o, s] of waiting) { if (!wanted(o, s, true, me)) continue; const now = !(s.radius < 1e5) || d.cam.layers.test(o.layers) && frustum.intersectsSphere(s); if ((now || soon > 0) && shown(o)) {
        if (most) { want(o); tex.length = 0; for (const m of mats(o)) d.pictures(m, tex); const w = new Set(tex.filter(t => cold.has(t))); let n = 0; for (const t of w) n += most.of(t); if (sent && sent + n > most.bytes) { if (now) left.push(o); continue } sent += n }
        if (!now) soon--; wake(o) } }
      return left
    },
    due() {
      lens(); const me = d.me(), out = new Set<THREE.Texture>()
      for (const [o, s] of waiting) { if (!wanted(o, s, true, me) || !((!(s.radius < 1e5) || d.cam.layers.test(o.layers) && frustum.intersectsSphere(s)) && shown(o))) continue
        tex.length = 0; for (const m of mats(o)) d.pictures(m, tex); for (const t of tex) if (cold.has(t)) out.add(t) }
      return [...out]
    },
    tidy(now, rest, quiet) {
      const was = reach.rest; lens(); round = null; reach.rest = rest
      // (a round for each handful: `most` in one look is a frame's worth, and nothing is drawn but sky)
      try { const r = begin(now); visit(r, Infinity, quiet); for (let i = 0; i < 6; i++) { const n = seen.size; finish(r); if (seen.size === n) break } } finally { reach.rest = was }
      next = now + COLD.every
    },
    tighten() { if (!d.wide) Object.assign(reach, TIGHT) },
    look(now) { lens(); round = null; const r = begin(now); visit(r, Infinity); finish(r); next = now + COLD.every },
    want,
    isCold: t => cold.has(t),
    near(o, within) { const s = where(o), me = d.me(); return !s || Math.hypot(s.center.x - me.x, s.center.z - me.z) - s.radius < within },
    reset() { round = null; seen.clear(); cold.clear(); waiting.clear(); bones.clear() },
    count: () => ({held: seen.size, cold: cold.size, ms: Math.round(slow * 10) / 10})
  }
}
