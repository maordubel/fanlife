import * as THREE from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/**
 * LIFE · what the player rides. The bicycle (owner, 23.12.2026: riding must look natural, human, sure of itself) is a town
 * bike a man sits on properly: a high saddle, bars that come back to his hands, and pedals that turn under his feet. It is
 * drawn for a rider of 1.78 m and scaled to whoever rides it (`bikeScale`); the rider's hands, hips and feet are put on the
 * points of `BIKE` (human/human.ts), so the two never drift apart. Metres, +z forward, +x to his left, 0 the road.
 */
export const BIKE = {
  /** the axle the pedals turn round, how long a crank is, how far out a pedal stands */
  crankY: 0.29, crankZ: 0.04, crank: 0.165, pedalX: 0.125,
  /** the top of the saddle, where he sits */
  seatY: 0.93, seatZ: -0.2,
  /** the grips */
  gripX: 0.265, gripY: 1.065, gripZ: 0.235,
  wheel: 0.34, axle: 0.55,
  /** ground covered in one turn of the pedals */
  gear: 5.3,
} as const
/** the size of the bike for a rider of this height: a boy's bike is a small one, never a man's with short legs on it */
export const bikeScale = (height: number): number => Math.max(0.62, Math.min(1.02, height / 1.78))

/** the ride from frame to frame: the pedals' turn, the ground the wheels have rolled, how hard he pushes, his gathering or
 *  losing of speed (m/s², smoothed: the sim steps 60 times a second whatever the screen does) and whether he lets it roll */
export type Pedals = {crank: number; rolled: number; push: number; gain: number; was: number; rolls: boolean}
export const newPedals = (): Pedals => ({crank: 0, rolled: 0, push: 0, gain: 0, was: 0, rolls: true})
/** he pedals with the ground the wheels cover and pushes hardest as he sets off; losing speed he lets the bike roll with his
 *  feet level, and pedals again only when the speed holds (the two lines apart, so his feet never tremble between them) */
export function pedal(p: Pedals, speed: number, dt: number): void {
  if (!(dt > 0)) return
  p.gain += ((speed - p.was) / dt - p.gain) * Math.min(1, dt * 6); p.was = speed; p.rolled += dt * speed
  p.push += (Math.max(0, Math.min(1, p.gain / 3)) - p.push) * Math.min(1, dt * 4)
  if (speed < 0.15 || p.gain < -0.5) p.rolls = true; else if (p.gain > -0.2) p.rolls = false
  const a = ((p.crank % Math.PI) + Math.PI) % Math.PI
  p.crank = p.rolls ? p.crank + (a < Math.PI / 2 ? -a : Math.PI - a) * Math.min(1, dt * 5) : (p.crank - dt * speed / BIKE.gear * Math.PI * 2) % (Math.PI * 2)
}

type Ride = THREE.Group & {userData: {/** the pedals' turn (radians, the left crank up at a quarter) and the ground covered (metres) */ turn?: (crank: number, dist: number) => void}}

export function wheels(scooter: boolean, frame: THREE.ColorRepresentation): Ride {
  const root = new THREE.Group() as Ride
  const rubber = new THREE.MeshStandardMaterial({color: '#17181a', roughness: 0.85})
  const steel = new THREE.MeshStandardMaterial({color: '#c3c7ca', metalness: 0.75, roughness: 0.3})
  const paint = new THREE.MeshStandardMaterial({color: frame, metalness: 0.15, roughness: 0.38})
  const tube = new THREE.CylinderGeometry(1, 1, 1, 8), up = new THREE.Vector3(0, 1, 0)
  /** everything of one material that moves together is one draw */
  const body = () => {
    const by = new Map<THREE.Material, THREE.BufferGeometry[]>(), add = (g: THREE.BufferGeometry, m: THREE.Material) => { by.set(m, [...(by.get(m) ?? []), g]) }
    return {
      bar(a: number[], b: number[], m: THREE.Material, r: number) {
        const s = new THREE.Vector3().fromArray(a), e = new THREE.Vector3().fromArray(b), d = e.clone().sub(s)
        add(tube.clone().applyMatrix4(new THREE.Matrix4().compose(s.lerp(e, 0.5), new THREE.Quaternion().setFromUnitVectors(up, d.clone().normalize()), new THREE.Vector3(r, d.length(), r))), m)
      },
      bend(pts: number[][], m: THREE.Material, r: number) { add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3().fromArray(p))), 14, r, 7), m) },
      put(g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) { add(g.translate(x, y, z), m) },
      into(g: THREE.Group) { for (const [m, list] of by) { const one = mergeGeometries(list); for (const l of list) l.dispose(); if (one) { const o = new THREE.Mesh(one, m); o.castShadow = true; g.add(o) } } return g },
    }
  }
  const wheel = (r: number, spokes: number) => {
    const g = new THREE.Group(), b = body()
    b.put(new THREE.TorusGeometry(r - 0.018, 0.018, 7, 30).rotateY(Math.PI / 2), rubber); b.put(new THREE.TorusGeometry(r - 0.04, 0.009, 5, 30).rotateY(Math.PI / 2), steel)
    for (let i = 0; i < spokes; i++) { const a = i / spokes * Math.PI * 2, side = i % 2 ? 0.026 : -0.026; b.bar([side, Math.sin(a + 0.35) * 0.025, Math.cos(a + 0.35) * 0.025], [0, Math.sin(a) * (r - 0.04), Math.cos(a) * (r - 0.04)], steel, 0.0016) }
    b.bar([-0.05, 0, 0], [0.05, 0, 0], steel, 0.017)
    return b.into(g)
  }
  const b = body()
  if (scooter) {
    const r = 0.115, axle = 0.46
    const spin = [-axle, axle].map(z => { const w = wheel(r, 0); w.position.set(0, r, z); root.add(w); return w })
    b.bar([0, r, axle], [0, 1.04, 0.36], steel, 0.02); b.bar([-0.22, 1.04, 0.36], [0.22, 1.04, 0.36], steel, 0.013)
    for (const s of [-1, 1]) b.bar([s * 0.15, 1.04, 0.36], [s * 0.26, 1.04, 0.36], rubber, 0.019)
    b.put(new THREE.BoxGeometry(0.17, 0.05, 0.87), paint, 0, 0.12, 0)
    root.userData.turn = (_c, dist) => { for (const w of spin) w.rotation.x = dist / r }
    b.into(root); return root
  }
  const B = BIKE, r = B.wheel, hub = [0, B.crankY, B.crankZ], rear = [0, r, -B.axle], front = [0, r, B.axle], seat = [0, 0.8, -0.155], headTop = [0, 0.9, 0.345], headLow = [0, 0.7, 0.41]
  const spin = [rear, front].map(p => { const w = wheel(r, 18); w.position.fromArray(p); root.add(w); return w })
  // the frame, painted: seat tube, head tube, top and down tubes, the two pairs of stays, the fork's crown
  b.bar(hub, seat, paint, 0.0165); b.bar(headTop, headLow, paint, 0.02); b.bar([0, 0.755, -0.142], [0, 0.85, 0.36], paint, 0.0145); b.bar(hub, [0, 0.725, 0.402], paint, 0.0175)
  for (const s of [-1, 1]) {
    b.bar([s * 0.035, B.crankY, B.crankZ - 0.03], [s * 0.058, r, -B.axle], paint, 0.009); b.bar([s * 0.02, 0.77, -0.15], [s * 0.058, r, -B.axle], paint, 0.008)
    b.bend([[s * 0.03, 0.7, 0.41], [s * 0.052, 0.62, 0.436], [s * 0.056, 0.46, 0.488], [s * 0.056, r, B.axle]], paint, 0.011)
  }
  // mudguards close over both wheels, a guard over the chain
  const guard = (z: number, from: number, to: number) => { const n = 14, g = new THREE.CylinderGeometry(r + 0.02, r + 0.02, 0.05, n, 1, true, from, to - from); b.put(g.rotateZ(Math.PI / 2), guardPaint, 0, r, z) }
  const guardPaint = new THREE.MeshStandardMaterial({color: frame, metalness: 0.15, roughness: 0.38, side: THREE.DoubleSide})
  guard(-B.axle, Math.PI * 0.42, Math.PI * 1.3); guard(B.axle, Math.PI * 0.62, Math.PI * 1.38)
  b.bar([-0.062, B.crankY + 0.085, B.crankZ], [-0.062, r + 0.04, -B.axle + 0.03], paint, 0.016)
  // the seat post, the saddle's nose and seat, the stem, the bars back to his hands, the grips
  b.bar(seat, [0, B.seatY - 0.05, B.seatZ + 0.012], steel, 0.0125)
  { const s = new THREE.SphereGeometry(1, 14, 9); b.put(s.clone().scale(0.085, 0.032, 0.095), rubber, 0, B.seatY - 0.03, B.seatZ - 0.045); b.put(s.scale(0.03, 0.024, 0.13), rubber, 0, B.seatY - 0.026, B.seatZ + 0.07) }
  b.bar(headTop, [0, 1.03, 0.303], steel, 0.013)
  b.bend([[-B.gripX, B.gripY, B.gripZ], [-0.18, B.gripY, 0.262], [-0.1, 1.045, 0.325], [0, 1.03, 0.335], [0.1, 1.045, 0.325], [0.18, B.gripY, 0.262], [B.gripX, B.gripY, B.gripZ]], steel, 0.0115)
  for (const s of [-1, 1]) b.bar([s * (B.gripX - 0.058), B.gripY, B.gripZ + 0.017], [s * (B.gripX + 0.058), B.gripY, B.gripZ - 0.017], rubber, 0.0165)
  // the front lamp and the bell
  b.put(new THREE.SphereGeometry(0.036, 10, 8), steel, 0, 0.93, 0.42)
  b.into(root)
  // the cranks, half a turn apart, on the chain's ring; each pedal stays level under the foot
  const turn = new THREE.Group(), cb = body(); turn.position.set(0, B.crankY, B.crankZ)
  cb.put(new THREE.TorusGeometry(0.082, 0.007, 5, 26).rotateY(Math.PI / 2), steel, -0.055); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; cb.bar([-0.055, 0, 0], [-0.055, Math.sin(a) * 0.08, Math.cos(a) * 0.08], steel, 0.006) }
  cb.bar([-0.075, 0, 0], [0.075, 0, 0], steel, 0.014); cb.bar([0.075, 0, 0], [0.08, 0, B.crank], steel, 0.0095); cb.bar([-0.075, 0, 0], [-0.08, 0, -B.crank], steel, 0.0095)
  cb.into(turn); root.add(turn)
  const pedals = [1, -1].map(s => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.022, 0.07), rubber); p.position.set(s * B.pedalX, 0, s * B.crank); turn.add(p); return p })
  root.userData.turn = (crank, dist) => { turn.rotation.x = -crank; for (const p of pedals) p.rotation.x = crank; for (const w of spin) w.rotation.x = dist / r }
  return root
}
