/**
 * LIFE · STAND SECTIONS AND CROWD POSITIONS: every place to stand or sit in a ground, by section. Nobody is drawn here;
 * the picture puts people on these places. How it works, for any ground that wants the same format:
 *
 *  - One frame for a whole ground: metres, x right, y up, z toward the street; z = 0 is the front edge of the walkway at
 *    the top of the end he stands in, y = 0 its floor, and the rows go down toward the pitch (−z). In the world the frame
 *    sits at (0, 0, StandPlan.terrace.z0) with no turn.
 *  - The measures live in one JSON (here plan.json) that the Blender build and this file both read, so feet are on real
 *    steps. Straight banks: {face, at, from, to, rows, depth, riser, y}. A stand that goes round: a rounded rectangle
 *    {cx, cz, hx, hz, r} walked `d` metres out from its front (`ringWalk`), with its tiers {d, y, rows, depth, riser}.
 *  - Near (his own end): `SlotSection[]`, a slot a person; `side` picks the colours, `seated` the pose.
 *  - Far (every other stand): `Stretch[]`, a few metres of one row drawn as one picture of many people, since nobody
 *    can tell one figure from another at that distance and a phone cannot pay for them.
 *  - Optional for whoever draws the people: `Slot.role` (where the ground wants its set pieces), `seated` on a section or a
 *    stretch, and `light` on the whole (the baked light's main direction and colour, so people match the concrete).
 *  - Everything is seeded: the same seed, the same crowd.
 */
import type {AwayGround} from './ground'
import PLAN from './plan.json'

/** a set piece the ground asks for at a place: a drum, a flag on its pole, a scarf held up, whoever leads the end */
export type SlotRole = 'drum' | 'flag' | 'scarf' | 'capo'
export type Slot = {x: number; y: number; z: number; /** which way he faces (0 looks along +z, so π looks at the pitch) */ yaw: number; row: number; /** along the row, metres */ d: number; role?: SlotRole}
/** the light a ground is baked in: a unit vector from the ground toward its main light, and that light's colour */
export type GroundLight = {key: readonly [number, number, number]; tint: string}
export type SlotSection = {id: string; side: 'ours' | 'theirs'; seated: boolean; slots: Slot[]}
/** a stretch of one row of the far stands: people `width` metres wide are drawn on it as one picture */
export type Stretch = {side: 'ours' | 'theirs'; x: number; y: number; z: number; yaw: number; width: number; row: number; /** 0 front .. 1 back */ up: number; tier: number; /** sitting; absent: they stand */ seated?: boolean}

const O = PLAN.own
const rng = (seed: number) => { let s = (seed >>> 0) % 2147483647 || 77; return () => (s = (s * 16807) % 2147483647) / 2147483647 }

/** the visitors' end: three sections split by its two aisles, a person every 0.6 m (a seat every 0.56) */
export function endSlots(ground: AwayGround, o: {seed?: number; /** how full, 0..1 */ fill?: number} = {}): SlotSection[] {
  const r = rng((o.seed ?? 1) + 11), fill = o.fill ?? (ground === 'europe' ? 0.9 : 0.93), seated = ground === 'europe', gap = seated ? 0.56 : 0.6
  const a = O.aisle, h = O.aisleHalf, spans = [['left', -O.x + 0.5, -a - h - 0.15], ['centre', -a + h + 0.15, a - h - 0.15], ['right', a + h + 0.15, O.x - 0.5]] as const
  return spans.map(([id, x0, x1]) => {
    const slots: Slot[] = []
    for (let row = 0; row < O.rows; row++) for (let x = x0 + (row % 2) * gap / 2; x <= x1; x += gap) {
      if (r() > fill) continue
      slots.push({x: x + (r() - 0.5) * 0.1, y: -(row + 1) * O.riser, z: -(row + 0.5) * O.depth + (r() - 0.5) * 0.12, yaw: Math.PI + (r() - 0.5) * 0.35 - x * 0.006, row, d: x - x0})
    }
    return {id, side: 'ours' as const, seated, slots: withRoles(id, slots, ground, (o.seed ?? 1) + 31 + x0)}
  })
}
/** the set pieces: two drums low in the middle, by whoever leads; flags spread over the upper rows, fewer where the end is
 *  a caged block of seats; scarves held up here and there. Its own stream, so the places never move when the roles change. */
function withRoles(id: string, slots: Slot[], ground: AwayGround, seed: number): Slot[] {
  const r = rng(Math.abs(Math.round(seed * 97)) + 1), set = (row: number, x: number, role: SlotRole) => {
    let best: Slot | null = null; for (const s of slots) if (s.row === row && !s.role && (!best || Math.abs(s.x - x) < Math.abs(best.x - x))) best = s
    if (best) best.role = role }
  if (id === 'centre') { set(O.rows - 2, -1.6, 'drum'); set(O.rows - 2, 1.6, 'drum') }
  const x0 = slots[0]?.x ?? 0, w = (slots.length ? Math.max(...slots.map(s => s.d)) : 0)
  for (const [row, k] of ground === 'europe' ? [[7, 0.5]] as const : [[5, 0.22], [8, 0.72], [12, 0.4]] as const) set(row, x0 + w * k, 'flag')
  for (const s of slots) if (!s.role && r() < 0.05) s.role = 'scarf'
  return slots
}
/** the place above the front row, over the rail, his back to the pitch: whoever leads the end */
export const leaderSpot = (): Slot => ({x: 0, y: -O.rows * O.riser + 0.62, z: -O.rows * O.depth - 0.9, yaw: 0, row: O.rows, d: 0, role: 'capo'})
/** where cloths hang on the front rail: between the aisles, the platform left clear */
export const railCloths = (): {x0: number; x1: number; y: number; z: number}[] => {
  const y = -O.rows * O.riser + 1.2, z = -O.rows * O.depth - 0.11
  return ([[-22, -16.6], [-16, -10.6], [-7.6, -2.2], [2.2, 7.6], [10.6, 16], [16.6, 22]] as const).map(([x0, x1]) => ({x0, x1, y, z}))
}

export type Ring = {cx: number; cz: number; hx: number; hz: number; r: number; skip: number; tiers: {d: number; y: number; rows: number; depth: number; riser: number}[]}
/** the closed line of a stand `d` metres out from its front, walked in steps of `step` metres: a place and its outward normal */
export function ringWalk(R: Ring, d: number, step: number): {x: number; z: number; nx: number; nz: number}[] {
  const out: {x: number; z: number; nx: number; nz: number}[] = [], X = R.hx - R.r, Z = R.hz - R.r
  const line = (ax: number, az: number, bx: number, bz: number, nx: number, nz: number) => { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.floor(L / step)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; out.push({x: ax + (bx - ax) * t + nx * d, z: az + (bz - az) * t + nz * d, nx, nz}) } }
  const arc = (x: number, z: number, t0: number) => { const q = R.r + d, n = Math.max(1, Math.floor(q * Math.PI / 2 / step)); for (let i = 0; i < n; i++) { const t = t0 - (i + 0.5) / n * Math.PI / 2; out.push({x: x + Math.cos(t) * q, z: z + Math.sin(t) * q, nx: Math.cos(t), nz: Math.sin(t)}) } }
  line(R.cx - X, R.cz + R.hz, R.cx + X, R.cz + R.hz, 0, 1); arc(R.cx + X, R.cz + Z, Math.PI / 2)
  line(R.cx + R.hx, R.cz + Z, R.cx + R.hx, R.cz - Z, 1, 0); arc(R.cx + X, R.cz - Z, 0)
  line(R.cx + X, R.cz - R.hz, R.cx - X, R.cz - R.hz, 0, -1); arc(R.cx - X, R.cz - Z, -Math.PI / 2)
  line(R.cx - R.hx, R.cz - Z, R.cx - R.hx, R.cz + Z, -1, 0); arc(R.cx - X, R.cz + Z, Math.PI)
  return out
}

/** at the bowl the cup's two halves meet over the halfway line: our side of it is ours. Elsewhere the ground is theirs. */
export const bowlSide = (z: number): 'ours' | 'theirs' => z > PLAN.bowl.ring.cz + 6 ? 'ours' : 'theirs'
/** nobody sits in the strip between the two halves */
const between = (z: number) => Math.abs(z - PLAN.bowl.ring.cz - 6) < 5

/** everybody else's places: the far stands as stretches of `width` metres, a phone skipping rows it could not tell apart */
export function farStretches(ground: AwayGround, o: {lite: boolean; seed?: number; width?: number}): Stretch[] {
  const w = o.width ?? 4.8, r = rng((o.seed ?? 1) + 5), out: Stretch[] = []
  if (ground === 'quarter') {
    for (const s of PLAN.quarter.stands) for (let row = 0; row < s.rows; row++) {
      const sg = s.face[1] === '+' ? 1 : -1, off = s.at - sg * (row + 0.55) * s.depth, y = s.y + row * s.riser, n = Math.floor((s.to - s.from) / w)
      for (let i = 0; i < n; i++) { if (r() < 0.05) continue
        const along = s.from + (i + 0.5) * (s.to - s.from) / n + (r() - 0.5) * 0.4, x = s.face[0] === 'x' ? off : along, z = s.face[0] === 'x' ? along : off
        out.push({side: 'theirs', x, y, z, yaw: s.face[0] === 'x' ? sg * Math.PI / 2 : sg > 0 ? 0 : Math.PI, width: w, row, up: row / s.rows, tier: 0}) }
    }
    return out
  }
  const R = PLAN[ground].ring as Ring
  R.tiers.forEach((t, tier) => {
    for (let row = 0; row < t.rows; row += o.lite && ground === 'bowl' && row > 2 ? 2 : 1) for (const p of ringWalk(R, t.d + (row + 0.55) * t.depth, w)) {
      if (Math.abs(p.x) < R.skip + w / 2 && p.z > -34) continue          // our own end, and what lies under it out of sight
      if (ground === 'bowl' && between(p.z)) continue
      if (r() < (ground === 'europe' ? 0.03 : 0.07)) continue
      out.push({side: ground === 'bowl' ? bowlSide(p.z) : 'theirs', x: p.x, y: t.y + row * t.riser, z: p.z, yaw: Math.atan2(-p.nx, -p.nz), width: w, row, up: row / t.rows, tier, seated: ground === 'europe'})
    }
  })
  return out
}
/** the light of each ground as its bake has it (scripts/life/blender/grounds/: MOOD): a low sun over the houses, the masts'
 *  wash off the infield, the white strip under the roof's edge */
export const GROUND_LIGHT: Readonly<Record<AwayGround, GroundLight>> = {
  quarter: {key: [0.78, 0.47, -0.41], tint: '#ffd6b8'}, bowl: {key: [0, 0.5, -0.866], tint: '#dbe4ff'}, europe: {key: [0, 0.93, -0.368], tint: '#f2f7ff'},
}
/** the whole ground for whoever places people: our end person by person, the far stands by stretch */
export const awaySlots = (ground: AwayGround, o: {lite: boolean; seed?: number}) => ({ours: endSlots(ground, {seed: o.seed}), far: farStretches(ground, o), leader: leaderSpot(), light: GROUND_LIGHT[ground]})
