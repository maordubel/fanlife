/**
 * LIFE · the rooms — the way in and the way out (owner, 17.12.2026: "improve going into rooms, every room: the doors,
 * the feeling of coming in and going out, and finding your way").
 *
 * Every doorway the street has (the flat, the two shops, every place, the hall) gets the same four things:
 *  · a real DOOR that swings open as he comes to it and closes behind him when he has gone (eased, never a pop), in the
 *    place's own kind: the flat's varnished wood with its little window, a shop's glass in a steel frame, a place's
 *    painted wood, the hall's red steel pair (A 00:14); where a lens stands outside the room he is in and the front wall is cut for it,
 *    the door is cut with it. The flat's walls are never cut, so its door never is: it stood in the open doorway at half
 *    its height, a brown block, the whole time he was at home (owner, 30.12.2026);
 *  · a MAT on the pavement and a small LAMP over the door that glows as the street gets dark, with its pool of light on
 *    the pavement: the door reads as a door from down the street;
 *  · the WAY OUT: once he is in, a soft spill of the street's light lies on the floor just inside the door (cool by day,
 *    warm under the lamps at night), so from anywhere in the room the way back is the bright patch;
 *  · nothing new to load: boxes, two shared canvas glows, additive quads (no light is added or removed, so no material
 *    recompiles). No words, never yellow.
 * The host already plays the door's sound when he crosses (`HoodHost → cue('door')`).
 */
import * as THREE from 'three'
import {leafPaint, leafTexture} from './doorLeaf'

export type DoorKind = 'wood' | 'glass' | 'painted' | 'steel'
export type Doorway = {
  id: string; x: number; z: number; w: number; kind: DoorKind
  /** the unit vector pointing OUT of the room, toward the street */ out: {x: number; z: number}
  /** the floor's height */ y: number
  /** the place's own leaf and frame (placeDoor.ts); without one the door is its kind's */ own?: {map: THREE.Texture; frame: string} | null
}
export type Thresholds = {
  /** every frame: where he is, which doorway's room he is in (null: the street), the street lamps' light 0..1, seconds, and where the lens is */
  update(x: number, z: number, inside: string | null, lit: number, dt: number, eye?: {x: number; z: number}): void
  /** the doors that do not open for him yet (hood/homesShown.ts) */ lock(shut: ReadonlySet<string> | undefined): void
  /** how open each door is (0..1), for the test stand */ probe(): Record<string, number>
}

const H = 2.1
let GLOW: THREE.Texture | null = null
function glowTex(): THREE.Texture | null {
  if (GLOW || typeof document === 'undefined') return GLOW
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'); if (!g) return null
  const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); GLOW = new THREE.CanvasTexture(cv); return GLOW
}

/** a coir mat: short bristles in two browns, a darker bound edge (it was a flat brown board on the pavement) */
let COIR: THREE.Texture | null = null
function coirTex(): THREE.Texture | null {
  if (COIR || typeof document === 'undefined') return COIR
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 256; const g = cv.getContext('2d'); if (!g) return null
  g.fillStyle = '#6d5540'; g.fillRect(0, 0, 128, 256)
  for (let i = 0; i < 5200; i++) { const h = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1, v = Math.abs(Math.sin(i * 78.233) * 43758.5453) % 1, k = Math.abs(Math.sin(i * 37.719) * 43758.5453) % 1
    g.fillStyle = k < 0.4 ? 'rgba(42,30,20,.5)' : k < 0.8 ? 'rgba(140,112,84,.45)' : 'rgba(90,68,50,.6)'; g.fillRect(h * 128, v * 256, 1 + k, 2 + k * 3) }
  g.strokeStyle = '#33271d'; g.lineWidth = 9; g.strokeRect(4, 4, 120, 248)
  COIR = new THREE.CanvasTexture(cv); COIR.colorSpace = THREE.SRGBColorSpace; COIR.anisotropy = 8; return COIR
}

export function dressThresholds(c: {
  scene: THREE.Scene; doors: readonly Doorway[]; lite: boolean
  keep: <T extends {dispose(): void}>(x: T) => T
  std: (col: THREE.ColorRepresentation, o?: THREE.MeshStandardMaterialParameters) => THREE.MeshStandardMaterial
  /** a colour the club's picture never shows */ banned?: (hex: string) => boolean
}): Thresholds {
  const {keep, std} = c, steel = c.banned?.('#a8222c') ? {leaf: '#4a5058', frame: '#2f343a'} : {leaf: '#a8222c', frame: '#5c1a20'}
  const box = keep(new THREE.BoxGeometry(1, 1, 1)), quad = keep(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2))
  const tex = glowTex()
  const glowMat = (col: string) => keep(new THREE.MeshBasicMaterial({color: col, map: tex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false}))
  const mats: Record<DoorKind, {leaf: THREE.Material; frame: THREE.Material; pane?: THREE.Material}> = {
    wood: {leaf: keep(std('#5a3a24', {roughness: 0.45})), frame: keep(std('#3a2618', {roughness: 0.5})), pane: keep(std('#cfe0e8', {roughness: 0.1, transparent: true, opacity: 0.5}))},
    glass: {leaf: keep(std('#d8e6ee', {roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.28, depthWrite: false})), frame: keep(std('#4a4f58', {roughness: 0.35, metalness: 0.7}))},
    painted: {leaf: keep(std('#6b5a48', {roughness: 0.6})), frame: keep(std('#3a3d44', {roughness: 0.5})), pane: keep(std('#cfe0e8', {roughness: 0.1, transparent: true, opacity: 0.5}))},
    steel: {leaf: keep(std(steel.leaf, {roughness: 0.5, metalness: 0.3})), frame: keep(std(steel.frame, {roughness: 0.5, metalness: 0.3}))},
  }
  // a drawn leaf wants a street: tests and servers keep the plain board
  const drawn = new Map<string, THREE.Material>(), leafOf = (d: Doorway): THREE.Material => {
    if (d.kind === 'glass' || typeof document === 'undefined') return M(d.kind).leaf
    const paint = d.kind === 'steel' ? steel.leaf : d.kind === 'wood' ? '#6a4329' : leafPaint(d.id, c.banned), key = d.kind + paint
    let m = drawn.get(key); if (!m) { m = keep(std('#ffffff', {map: keep(leafTexture(paint, d.kind !== 'steel')), roughness: d.kind === 'steel' ? 0.5 : 0.6, metalness: d.kind === 'steel' ? 0.2 : 0})); drawn.set(key, m) }
    return m
  }
  const handle = keep(std('#c9ccd0', {roughness: 0.25, metalness: 0.85})), mat = keep(std('#ffffff', {roughness: 1, map: coirTex()}))
  const lampBody = keep(std('#2b2d31', {roughness: 0.5})), lampGlass = keep(new THREE.MeshBasicMaterial({color: '#ffe0b0', toneMapped: false}))
  type Live = {d: Doorway; leaves: {pivot: THREE.Group; sign: number}[]; open: number; sink: number; way: number; pool: THREE.Mesh; spill: THREE.Mesh; poolM: THREE.MeshBasicMaterial; spillM: THREE.MeshBasicMaterial; lampG: THREE.MeshBasicMaterial; /** the jambs and the head of a place's own door: they go with its front, or a post stands across the room for the lens */ posts: THREE.Mesh[]}
  const live: Live[] = []
  for (const d of c.doors) {
    const g = new THREE.Group(); g.name = 'door-' + d.id; c.scene.add(g)
    // the door's own frame: across is the door's width (perpendicular to `out`), in is −out
    const ax = -d.out.z, az = d.out.x  // the across direction
    const yaw = Math.atan2(ax, az)     // a box's local +z runs across the door
    g.position.set(d.x, d.y, d.z); g.rotation.y = yaw
    // local frame of g: +z across, +x = ? (rotation of +z by yaw gives across); local −x is into the room when out = local +x
    const m = d.own ? {leaf: keep(std('#ffffff', {map: keep(d.own.map), roughness: 0.6})), frame: keep(std(d.own.frame, {roughness: 0.5})), pane: undefined} : M(d.kind)
    const pairs = d.w > 1.5 ? 2 : 1, lw = d.w / pairs
    const leaves: Live['leaves'] = []
    for (let k = 0; k < pairs; k++) {
      const sign = pairs === 2 ? (k === 0 ? -1 : 1) : -1  // hinge at the −across jamb for one leaf; a pair hinges at both jambs
      const pivot = new THREE.Group(); pivot.position.set(0, 0, sign * d.w / 2); g.add(pivot)
      const leaf = new THREE.Mesh(box, d.own ? m.leaf : leafOf(d)); leaf.scale.set(0.045, H, lw - (d.own ? 0.004 : 0.02)); leaf.position.set(0, H / 2, -sign * (lw / 2)); pivot.add(leaf)
      if (m.pane && !c.lite && typeof document === 'undefined') { const pn = new THREE.Mesh(box, m.pane); pn.scale.set(0.05, 0.45, (lw - 0.02) * 0.5); pn.position.set(0, H * 0.72, -sign * (lw / 2)); pivot.add(pn) }
      if (d.kind === 'glass') for (const [hy, hh] of [[0.03, 0.06], [H - 0.06, 0.06]] as const) { const r = new THREE.Mesh(box, m.frame); r.scale.set(0.05, hh, lw - 0.02); r.position.set(0, hy + hh / 2, -sign * (lw / 2)); pivot.add(r) }
      const hd = new THREE.Mesh(box, handle); hd.scale.set(0.09, 0.03, 0.12); hd.position.set(0, 1.0, -sign * (lw - 0.1)); pivot.add(hd)
      leaves.push({pivot, sign})
    }
    // the frame round the opening, the mat outside, the lamp over it
    const posts: THREE.Mesh[] = []
    for (const s of [-1, 1]) { const j = new THREE.Mesh(box, m.frame); j.scale.set(0.12, H + 0.08, 0.07); j.position.set(0, (H + 0.08) / 2, s * (d.w / 2 + 0.035)); g.add(j); if (d.own) posts.push(j) }
    { const l = new THREE.Mesh(box, m.frame); l.scale.set(0.12, 0.08, d.w + 0.14); l.position.set(0, H + 0.04, 0); g.add(l); if (d.own) posts.push(l) }
    { const mt = new THREE.Mesh(box, mat); mt.scale.set(0.45, 0.018, Math.min(1.4, d.w * 0.62)); mt.position.set(0.5, 0.009, 0); g.add(mt) }
    const lampG = lampGlass.clone() as THREE.MeshBasicMaterial; keep(lampG)
    // (on the face of the lintel, under its own cap: it hung in the air in front of the wall as a dark block. The house has a
    //  lamp in its canopy and wants no second one: owner, 30.12.2026)
    if (d.id !== 'home') { const lb = new THREE.Mesh(box, lampBody); lb.scale.set(0.055, 0.016, 0.22); lb.position.set(0.086, H + 0.072, 0); g.add(lb)
      const lg = new THREE.Mesh(box, lampG); lg.scale.set(0.034, 0.044, 0.18); lg.position.set(0.076, H + 0.042, 0); g.add(lg) }
    // the way-out patch LIGHTS the floor it lies on (floor × (1 + light)): added on top it washed the boards out to a white haze
    const poolM = glowMat('#ffc6a0'), spillM = glowMat('#dfe9f2')
    spillM.blending = THREE.CustomBlending; spillM.blendSrc = THREE.DstColorFactor; spillM.blendDst = THREE.OneFactor; spillM.premultipliedAlpha = true
    const pool = new THREE.Mesh(quad, poolM); pool.scale.set(2.6, 1, Math.max(2.4, d.w + 1.2)); pool.position.set(1.1, 0.02, 0); pool.renderOrder = 2; g.add(pool)
    const spill = new THREE.Mesh(quad, spillM); spill.scale.set(2.4, 1, d.w + 0.8); spill.position.set(-1.0, 0.018, 0); spill.renderOrder = 2; g.add(spill)
    live.push({d, leaves, open: 0, sink: 0, way: 0, pool, spill, poolM, spillM, lampG, posts})
  }
  function M(k: DoorKind) { return mats[k] }
  const ease = (t: number) => t * t * (3 - 2 * t)
  let locked: ReadonlySet<string> | undefined
  return {
    lock(shut) { locked = shut },
    update(x, z, inside, lit, dt, eye) {
      const k = Math.min(1, dt * 3.5)
      for (const L of live) {
        const d = L.d, dist = Math.hypot(x - d.x, z - d.z), mine = inside === d.id
        // open as he comes within a stride and a half, stay open while he is in the doorway's reach, close behind him
        // (the hall is walked through under its own roof: its doors stay open behind him until the lens is through as well)
        // (and a door stays open until the lens has come through after him, in or out: it is not shut in its face)
        const beyond = eye ? (eye.x - d.x) * d.out.x + (eye.z - d.z) * d.out.z : -9, across = eye ? Math.abs((eye.x - d.x) * d.out.z - (eye.z - d.z) * d.out.x) : 9
        const want = !locked?.has(d.id.replace('venue-', '')) && (dist < (mine && d.kind === 'steel' ? 4.2 : 2.4) || (dist < 7 && across < d.w / 2 + 1 && (mine ? d.id === 'home' && beyond > -0.35 && beyond < 4 : beyond < 0.35 && beyond > -4))) ? 1 : 0
        L.open += (want - L.open) * k; if (Math.abs(want - L.open) < 0.002) L.open = want
        const a = ease(L.open) * 1.45  // just short of square, into the room (at a hundred degrees the leaf went through the wall, and its white casing stood out of the wood as two stripes: 31.12.2026)
        for (const lf of L.leaves) lf.pivot.rotation.y = lf.sign * a
        // the door is cut when its wall is (roomCut.ts: the lens is in it or beyond it), and only where walls are cut at all
        const cut = mine && d.id !== 'home' && beyond > -0.3
        L.sink = cut ? 1 : L.sink * (1 - k); /* (at once, as its wall goes: eased only on the way back) */ L.way += ((mine ? 1 : 0) - L.way) * k
        // (the hall keeps its walls and its ceiling, so its doors keep their height)
        const sy = d.kind === 'steel' ? 1 : 1 - 0.55 * ease(L.sink)
        for (const lf of L.leaves) lf.pivot.scale.y = sy
        for (const post of L.posts) post.visible = L.sink < 0.5
        // the lamp and its pool as the street darkens; the way-out spill only while he is inside
        L.poolM.opacity = 0.22 * lit; L.lampG.color.setRGB(0.35 + 0.65 * lit, 0.3 + 0.58 * lit, 0.22 + 0.47 * lit)
        L.spillM.color.set(lit > 0.5 ? '#ffd9a8' : '#dfe9f2'); L.spillM.opacity = 0.5 * ease(L.way) * (dist < 14 ? 1 : 0)
        L.pool.visible = L.poolM.opacity > 0.01; L.spill.visible = L.spillM.opacity > 0.01
      }
    },
    probe: () => Object.fromEntries(live.map(L => [L.d.id, Math.round(L.open * 100) / 100])),
  }
}
