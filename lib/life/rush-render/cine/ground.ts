/**
 * LIFE · CINE — the places as a picture: the ground (his end with its tunnel and mouth, the side stands, the far end,
 * the pitch with its lines and goals, the floodlights), the outer wall with the gate and the turnstiles, the street of
 * the walk with the vendor's scarves, and the door of his home. Built from `hood/cine/place.ts` and the club's own
 * ground data (its name over the gate, its end's name on the wall); the kind of ground (home, away pen, a final's
 * bowl) and the year decide roofs, seats, pylons and the away end's fence. Every static part is merged per material:
 * the whole place is about twenty draw calls.
 */
import * as THREE from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {CONCOURSE, END, FAR, GOAL, HOME_DOOR, MOUTH_ROW, PITCH, PYLONS, SIDE, SLOT, SPOT, STREET, WALL, slotFloor, type GroundSpec} from '@/lib/life/hood/cine/place'

export type GroundCtx = {spec: GroundSpec; keep: <T extends {dispose(): void}>(x: T) => T; colours: {p: string; s: string}; /** words painted in the world, from the club's own data (never ours) */ signs: {ground: string | null; end: string | null}; lite: boolean; rnd: () => number}
export type Ground = {group: THREE.Group; /** the net pushed at (y, z) by k (0..1) */ net(k: number, y: number, z: number, age?: number): void; /** the floodlights' glow sprites follow the hour */ light(night: boolean): void}

const box = (w: number, h: number, d: number, x: number, y: number, z: number): THREE.BufferGeometry => new THREE.BoxGeometry(w, h, d).translate(x, y, z)

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, keep: GroundCtx['keep'], repeat?: [number, number]): THREE.Texture | null {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas'); c.width = w; c.height = h
  const g = c.getContext('2d'); if (!g) return null
  draw(g)
  const t = keep(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]) }
  return t
}

export function buildGround(c: GroundCtx): Ground {
  const {spec, keep, lite, rnd} = c
  const group = new THREE.Group(); group.name = 'cine-ground'
  const std = (col: THREE.ColorRepresentation, o: THREE.MeshStandardMaterialParameters = {}) => keep(new THREE.MeshStandardMaterial({color: col, roughness: 0.92, ...o}))
  const add = (parts: THREE.BufferGeometry[], m: THREE.Material, name: string) => { if (!parts.length) return null; const g = keep(mergeGeometries(parts.map(p => p.index ? p.toNonIndexed() : p), false)!); parts.forEach(p => p.dispose()); const mesh = new THREE.Mesh(g, m); mesh.name = name; mesh.matrixAutoUpdate = false; group.add(mesh); return mesh }

  /* the pitch: stripes, lines, the run-off and the track */
  const grass = canvasTex(1024, 512, g => {
    for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#2f6b34' : '#2a6230'; g.fillRect(i * 64, 0, 64, 512) }
    g.strokeStyle = 'rgba(240,240,232,0.92)'; g.lineWidth = 3
    const sx = 1024 / 115, sz = 512 / 78, X = (x: number) => (x + 57.5) * sx, Z = (z: number) => (z + 39) * sz
    g.strokeRect(X(-52.5), Z(-34), 105 * sx, 68 * sz); g.beginPath(); g.moveTo(X(0), Z(-34)); g.lineTo(X(0), Z(34)); g.stroke()
    g.beginPath(); g.arc(X(0), Z(0), 9.15 * sx, 0, Math.PI * 2); g.stroke()
    for (const s of [-1, 1]) { g.strokeRect(s < 0 ? X(-52.5) : X(52.5 - 16.5), Z(-20.16), 16.5 * sx, 40.32 * sz); g.strokeRect(s < 0 ? X(-52.5) : X(52.5 - 5.5), Z(-9.16), 5.5 * sx, 18.32 * sz)
      g.beginPath(); g.arc(X(s * 41.5), Z(0), 2, 0, Math.PI * 2); g.fill() }
  }, keep)
  const pitch = new THREE.Mesh(keep(new THREE.PlaneGeometry(115, 78).rotateX(-Math.PI / 2)), std('#ffffff', {map: grass, roughness: 0.95}))
  pitch.name = 'pitch'; group.add(pitch)
  const apron = new THREE.Mesh(keep(new THREE.PlaneGeometry(140, 110).rotateX(-Math.PI / 2).translate(0, -0.02, 0)), std('#2b3a2c'))
  group.add(apron)

  /* the goals: posts and bar, and the net (back, roof, sides) that a shot pushes */
  const netTex = canvasTex(64, 64, g => { g.clearRect(0, 0, 64, 64); g.strokeStyle = 'rgba(235,235,235,0.9)'; g.lineWidth = 3; for (let i = 0; i <= 64; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 64); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(64, i); g.stroke() } }, keep, [24, 8])
  const netMat = keep(new THREE.MeshBasicMaterial({map: netTex, transparent: true, alphaTest: 0.15, side: THREE.DoubleSide, depthWrite: false, color: '#dcdcdc'}))
  const postMat = std('#f4f4f0', {roughness: 0.4, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.18})
  const posts: THREE.BufferGeometry[] = []
  const backs: {mesh: THREE.Mesh; base: Float32Array}[] = []
  for (const s of [-1, 1]) {
    const gx = s * PITCH.L / 2
    for (const z of [-GOAL.w / 2, GOAL.w / 2]) posts.push(new THREE.CylinderGeometry(0.06, 0.06, GOAL.h, 8).translate(gx, GOAL.h / 2, z))
    posts.push(new THREE.CylinderGeometry(0.06, 0.06, GOAL.w, 8).rotateX(Math.PI / 2).translate(gx, GOAL.h, 0))
    const back = new THREE.Mesh(keep(new THREE.PlaneGeometry(GOAL.w, GOAL.h, 18, 8).rotateY(Math.PI / 2).translate(gx + s * GOAL.d, GOAL.h / 2, 0)), netMat)
    group.add(back); if (s > 0) backs.push({mesh: back, base: Float32Array.from(back.geometry.attributes.position!.array as Float32Array)})
    const roof = new THREE.Mesh(keep(new THREE.PlaneGeometry(GOAL.d, GOAL.w).rotateX(-Math.PI / 2).translate(gx + s * GOAL.d / 2, GOAL.h, 0)), netMat); group.add(roof)
    for (const z of [-GOAL.w / 2, GOAL.w / 2]) { const side = new THREE.Mesh(keep(new THREE.PlaneGeometry(GOAL.d, GOAL.h).translate(gx + s * GOAL.d / 2, GOAL.h / 2, z)), netMat); group.add(side) }
  }
  add(posts, postMat, 'goals')

  /* his end: rows from the pitch up, the tunnel cut through them, its walls and its steps */
  const conc = std('#8d8a83'), concDark = std('#5d5a55'), wallMat = std('#6f6a62'), seatA = std(spec.seats ? c.colours.p : '#77736b'), seatB = std(spec.seats ? '#3c3f46' : '#6a665e')
  const endParts: THREE.BufferGeometry[] = [], endDark: THREE.BufferGeometry[] = []
  for (let i = 0; i < END.rows; i++) {
    const x0 = END.x0 + i * END.depth, top = END.base + i * END.riser, xc = x0 + END.depth / 2
    if (i < MOUTH_ROW || x0 >= SLOT.x1) { endParts.push(box(END.depth, top, END.half * 2, xc, top / 2, 0)); continue }
    const w = END.half - SLOT.half - 0.3
    for (const s of [-1, 1]) endParts.push(box(END.depth, top, w, xc, top / 2, s * (SLOT.half + 0.3 + w / 2)))
    // over the tunnel: only what lies above its ceiling
    const ceil = slotFloor(xc) + SLOT.head
    if (top > ceil + 0.05) endParts.push(box(END.depth, top - ceil, SLOT.half * 2 + 0.6, xc, ceil + (top - ceil) / 2, 0))
  }
  // the tunnel: its two walls, its stepped floor, the concourse behind it
  for (let i = MOUTH_ROW; i < END.rows; i++) { const x0 = END.x0 + i * END.depth; if (x0 >= SLOT.x1) break; const top = END.base + i * END.riser; for (const s of [-1, 1]) endDark.push(box(END.depth, top, 0.3, x0 + END.depth / 2, top / 2, s * (SLOT.half + 0.15))) }
  for (let x = SLOT.x0; x < SLOT.x1; x += 0.5) { const y = slotFloor(x + 0.25); endDark.push(box(0.5, Math.max(0.05, y), SLOT.half * 2, x + 0.25, Math.max(0.05, y) / 2, 0)) }
  endDark.push(box(CONCOURSE.x1 - CONCOURSE.x0, 0.1, 60, (CONCOURSE.x0 + CONCOURSE.x1) / 2, -0.05, 0))
  // the end's back wall and the concourse's roof (the end's underside)
  const topY = END.base + (END.rows - 1) * END.riser
  endParts.push(box(0.6, topY + 2.4, END.half * 2, END.x0 + END.rows * END.depth + 0.3, (topY + 2.4) / 2, 0))
  endDark.push(box(CONCOURSE.x1 - CONCOURSE.x0 + 0.4, 0.4, 60, (CONCOURSE.x0 + CONCOURSE.x1) / 2, 4.8, 0))
  // the front wall at the pitch side; the away end's fence
  endParts.push(box(0.3, 1.1, END.half * 2, END.x0 - 0.15, 0.55, 0))
  add(endParts, conc, 'end'); add(endDark, concDark, 'tunnel')
  // the crush barriers along the end: a rail every four rows
  const rails: THREE.BufferGeometry[] = []
  for (let i = 3; i < END.rows; i += 4) { const x = END.x0 + i * END.depth + 0.1, y = END.base + i * END.riser + 1.0; for (const s of [-1, 1]) rails.push(new THREE.CylinderGeometry(0.035, 0.035, END.half - SLOT.half - 0.6, 6).rotateX(Math.PI / 2).translate(x, y, s * (SLOT.half + 0.45 + (END.half - SLOT.half - 0.6) / 2))) }
  if (spec.cage) rails.push(box(0.05, 4.2, END.half * 2, END.x0 - 0.4, 2.1 + 0.6, 0))
  add(rails, std('#5c6066', {metalness: 0.4, roughness: 0.6, transparent: spec.cage, opacity: spec.cage ? 0.55 : 1}), 'rails')

  /* the far end and the side stands */
  const far: THREE.BufferGeometry[] = [], sides: THREE.BufferGeometry[] = [], sidesB: THREE.BufferGeometry[] = []
  for (let i = 0; i < FAR.rows; i++) { const top = 0.5 + i * FAR.riser; far.push(box(FAR.depth, top, END.half * 2, FAR.x0 - i * FAR.depth - FAR.depth / 2, top / 2, 0)) }
  far.push(box(0.6, 0.5 + FAR.rows * FAR.riser + 2.4, END.half * 2, FAR.x0 - FAR.rows * FAR.depth - 0.3, (0.5 + FAR.rows * FAR.riser + 2.4) / 2, 0))
  for (const s of [-1, 1]) for (let i = 0; i < SIDE.rows; i++) {
    const top = 1.0 + i * SIDE.riser, z = s * (SIDE.z0 + i * SIDE.depth + SIDE.depth / 2)
    ;(i % 2 ? sidesB : sides).push(box(110, top, SIDE.depth, 0, top / 2, z))
  }
  const sideTop = 1.0 + SIDE.rows * SIDE.riser
  for (const s of [-1, 1]) sides.push(box(112, sideTop + 3, 0.6, 0, (sideTop + 3) / 2, s * (SIDE.z0 + SIDE.rows * SIDE.depth + 0.3)))
  add(far, conc, 'far'); add(sides, seatA, 'sides'); add(sidesB, seatB, 'sides-b')
  // roofs: over the sides (and a final's or a modern away ground's ends), dark undersides, thin columns
  const roofs: THREE.BufferGeometry[] = []
  if (spec.roof) {
    for (const s of [-1, 1]) { roofs.push(box(114, 0.5, SIDE.rows * SIDE.depth + 6, 0, sideTop + 6, s * (SIDE.z0 + SIDE.rows * SIDE.depth / 2 + 1))); for (let x = -50; x <= 50; x += 25) roofs.push(box(0.4, sideTop + 6, 0.4, x, (sideTop + 6) / 2, s * (SIDE.z0 + SIDE.rows * SIDE.depth))) }
    if (spec.kind !== 'home') { roofs.push(box(END.rows * END.depth + 4, 0.5, END.half * 2 + 4, END.x0 + END.rows * END.depth / 2 + 1, topY + 7.5, 0)); roofs.push(box(FAR.rows * FAR.depth + 4, 0.5, END.half * 2 + 4, FAR.x0 - FAR.rows * FAR.depth / 2 - 1, 0.5 + FAR.rows * FAR.riser + 7.5, 0)) }
  }
  add(roofs, std('#2a2c31', {roughness: 0.8}), 'roofs')

  /* the floodlights: four pylons with their banks, or the ring along the roofs; a glow round each lamp */
  const lampMat = keep(new THREE.MeshBasicMaterial({color: new THREE.Color('#fffaf0').multiplyScalar(2.2), toneMapped: false}))
  const pylons: THREE.BufferGeometry[] = [], lamps: THREE.BufferGeometry[] = [], glowAt: THREE.Vector3[] = []
  if (spec.lights === 'pylons') for (const [x, y, z] of PYLONS) { pylons.push(new THREE.CylinderGeometry(0.5, 1.2, y, 6).translate(x, y / 2, z)); const bank = new THREE.BoxGeometry(5, 3.2, 0.5); bank.lookAt(new THREE.Vector3(-x, -y * 0.8, -z)); lamps.push(bank.translate(x, y + 1.6, z)); glowAt.push(new THREE.Vector3(x - Math.sign(x) * 0.8, y + 1.6, z - Math.sign(z) * 0.8)) }
  else for (const s of [-1, 1]) for (let x = -48; x <= 48; x += 12) { lamps.push(box(3, 0.4, 1.2, x, sideTop + 5.6, s * (SIDE.z0 + 2))); glowAt.push(new THREE.Vector3(x, sideTop + 5.4, s * (SIDE.z0 + 2))) }
  add(pylons, std('#3b3e45', {metalness: 0.3}), 'pylons'); add(lamps, lampMat, 'lamps')
  const glowTex = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,250,235,1)'); r.addColorStop(0.25, 'rgba(255,246,225,0.45)'); r.addColorStop(1, 'rgba(255,240,220,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64) }, keep)
  const glowMat = keep(new THREE.SpriteMaterial({map: glowTex, color: '#ffffff', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false}))
  const glows = glowAt.map(p => { const s = new THREE.Sprite(glowMat); s.position.copy(p); s.scale.setScalar(spec.lights === 'pylons' ? 26 : 9); group.add(s); return s })

  /* the outer wall, the gate (the ground's name over it, his end's name beside it) and two turnstiles */
  const outer: THREE.BufferGeometry[] = []
  for (const s of [-1, 1]) outer.push(box(0.6, WALL.h, 45 - WALL.gate, WALL.x + 0.3, WALL.h / 2, s * (WALL.gate + (45 - WALL.gate) / 2)))
  outer.push(box(0.6, WALL.h - WALL.gateH, WALL.gate * 2, WALL.x + 0.3, WALL.gateH + (WALL.h - WALL.gateH) / 2, 0))
  add(outer, wallMat, 'outer-wall')
  const sign = (text: string | null, w: number, h: number, x: number, y: number, z: number, bg: string, fg: string) => {
    if (!text) return
    const t = canvasTex(512, Math.round(512 * h / w), g => { g.fillStyle = bg; g.fillRect(0, 0, 512, 512); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; const px = Math.round(512 * h / w * 0.55); g.font = `700 ${px}px system-ui, sans-serif`; g.fillText(text, 256, Math.round(512 * h / w / 2), 480) }, keep)
    const m = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, h).rotateY(Math.PI / 2)), keep(new THREE.MeshBasicMaterial({map: t, toneMapped: false})))
    m.position.set(x, y, z); group.add(m)
  }
  sign(c.signs.ground, 12, 1.4, WALL.x + 0.62, WALL.gateH + 1.6, 0, c.colours.p, '#f4f1ea')
  sign(c.signs.end, 4.2, 1.2, WALL.x + 0.62, WALL.gateH - 0.2, -WALL.gate - 2.6, '#f4f1ea', '#1c1d22')
  const turn: THREE.BufferGeometry[] = []
  for (const z of [-0.9, 0.9]) { turn.push(box(0.9, 1.0, 0.08, WALL.x - 0.6, 0.5, z - 0.55), box(0.9, 1.0, 0.08, WALL.x - 0.6, 0.5, z + 0.55), box(0.9, 0.06, 1.1, WALL.x - 0.6, 2.3, z)); for (let a = 0; a < 3; a++) turn.push(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 6).rotateZ(Math.PI / 2).rotateY(a * Math.PI * 2 / 3).translate(WALL.x - 0.6, 0.95, z)); turn.push(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 6).translate(WALL.x - 0.6, 0.5, z)) }
  add(turn, std('#8e9298', {metalness: 0.6, roughness: 0.4}), 'turnstiles')

  /* the street of the walk: road, pavements, houses with lit windows, lamps, the vendor's stall with scarves, his door */
  const road: THREE.BufferGeometry[] = [box(STREET.x1 - STREET.x0, 0.1, STREET.half * 2, (STREET.x0 + STREET.x1) / 2, -0.05, 0)], pave: THREE.BufferGeometry[] = []
  for (const s of [-1, 1]) pave.push(box(STREET.x1 - STREET.x0, 0.14, 2.2, (STREET.x0 + STREET.x1) / 2, 0.02, s * (STREET.half + 1.1)))
  add(road, std('#2d2f33'), 'road'); add(pave, std('#6b6862'), 'pavement')
  const win = canvasTex(128, 256, g => { g.fillStyle = '#4a4440'; g.fillRect(0, 0, 128, 256); for (let y = 0; y < 4; y++) for (let x = 0; x < 2; x++) { const lit = (x * 7 + y * 3) % 4 !== 0; g.fillStyle = lit ? '#e8b76a' : '#22252b'; g.fillRect(14 + x * 60, 18 + y * 60, 40, 40) } }, keep, [1, 1])
  const houseMat = std('#ffffff', {map: win, emissive: new THREE.Color('#ffffff'), emissiveMap: win, emissiveIntensity: 0.55})
  const houses: THREE.BufferGeometry[] = []
  for (const s of [-1, 1]) for (let x = STREET.x0 + 6; x < STREET.x1; ) {
    const w = 7 + rnd() * 6, h = 8 + rnd() * 9, g = new THREE.BoxGeometry(w, h, 6)
    // the window picture repeats with the house's size
    const uv = g.attributes.uv!; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 6, uv.getY(i) * h / 7)
    houses.push(g.translate(x + w / 2, h / 2, s * (STREET.houses + 3))); x += w + 0.6
  }
  win && (win.wrapS = win.wrapT = THREE.RepeatWrapping)
  add(houses, houseMat, 'houses')
  const lampHead = keep(new THREE.MeshBasicMaterial({color: new THREE.Color('#ffd9a0').multiplyScalar(1.6), toneMapped: false}))
  const poles: THREE.BufferGeometry[] = [], heads: THREE.BufferGeometry[] = []
  for (let x = STREET.x0 + 10; x < STREET.x1; x += 15) for (const s of [-1, 1]) { poles.push(new THREE.CylinderGeometry(0.07, 0.09, 5, 6).translate(x + (s > 0 ? 7 : 0), 2.5, s * (STREET.half + 1.8))); heads.push(new THREE.SphereGeometry(0.22, 8, 6).translate(x + (s > 0 ? 7 : 0), 5.1, s * (STREET.half + 1.8))) }
  add(poles, std('#2a2c30'), 'lamp-poles'); add(heads, lampHead, 'lamp-heads')
  // the stall: a counter, an awning, a line of scarves hanging in the club's colours over the pavement
  const [vx, , vz] = SPOT.vendor
  add([box(2.4, 1.0, 1.0, vx, 0.5, vz - 0.4), box(3.2, 0.08, 2.4, vx, 2.45, vz + 0.3)], std('#6d4a33'), 'stall')
  const scarfA: THREE.BufferGeometry[] = [], scarfB: THREE.BufferGeometry[] = []
  for (let i = 0; i < 7; i++) { const x = vx - 1.4 + i * 0.47; for (let j = 0; j < 5; j++) (j % 2 ? scarfB : scarfA).push(box(0.18, 0.22, 0.02, x, 2.3 - j * 0.22, vz + 1.45)) }
  add(scarfA, std(c.colours.p, {roughness: 0.95}), 'scarves-a'); add(scarfB, std(c.colours.s, {roughness: 0.95}), 'scarves-b')
  // his door: a lit doorway in a house at the end of the street
  add([box(1.1, 2.1, 0.1, HOME_DOOR[0], 1.05, HOME_DOOR[2] - 0.05)], keep(new THREE.MeshBasicMaterial({color: new THREE.Color('#e9b97a').multiplyScalar(1.2), toneMapped: false})), 'door')

  const netBack = backs[0]!
  // the bulge (the ball's shape pushed through, a metre deep) and a ripple running out over the mesh from where it hit
  const net = (k: number, y: number, z: number, age = 0) => {
    const pos = netBack.mesh.geometry.attributes.position!, a = pos.array as Float32Array, b = netBack.base
    const rip = k > 0 ? Math.exp(-age * 1.2) : 0
    for (let i = 0; i < pos.count; i++) { const dy = b[i * 3 + 1]! - y, dz = b[i * 3 + 2]! - z, r2 = dy * dy + dz * dz, w = Math.exp(-r2 / 1.1), r = Math.sqrt(r2); a[i * 3] = b[i * 3]! + k * 1.15 * w + rip * 0.16 * Math.sin(r * 4.5 - age * 13) * Math.exp(-r * 0.35) }
    pos.needsUpdate = true
  }
  const light = (night: boolean) => { for (const s of glows) s.visible = night || spec.lights === 'pylons' }
  if (lite) group.traverse(o => { (o as THREE.Mesh).castShadow = false })
  return {group, net, light}
}
