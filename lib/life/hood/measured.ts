/**
 * LIFE · A MEASURED GROUND, WHERE ITS PEOPLE STAND AND SIT: one reading of `rows.json` for every ground built on Leoforos's
 * kit (scripts/life/blender/leoforos/ground.py). The real frame: x along the pitch with his own end at −x, y up from the
 * grass, z across with the family stand at +z. He always looks along −z in the game, so the ground is turned to him. Pure.
 */
import type {Stretch} from './away/slots'

/** `visitors`: an away night, his own end laid at the other goal (the rivals' grounds) */
export type MeasuredView = 'family' | 'ultras' | 'visitors'
export type MeasuredOwn = {y: number; family: {at: number[]; turn: number}; ultras: {at: number[]; turn: number}; visitors?: {at: number[]; turn: number}}
type V3 = {x: number; y: number; z: number}
type End = [number, number, number, number, number]
export type MeasuredRow = {stand: string; own: MeasuredView | null; a: End; b: End; y: number; rise: number; /** the rise behind the cross aisle, where it differs */ rise2?: number; n: number; aisle: [number, number]; mouth: [number, number] | null}

/** a real place in the stand's frame (z = 0 the walkway's front edge, y = 0 its floor, −z toward the pitch) */
export function toMeasured(own: MeasuredOwn, view: MeasuredView, x: number, y: number, z: number): V3 {
  const at = own[view]!.at as [number, number], h = y - own.y
  return view === 'family' ? {x: x - at[0], y: h, z: z - at[1]} : view === 'visitors' ? {x: at[1] - z, y: h, z: x - at[0]} : {x: z - at[1], y: h, z: at[0] - x}
}
/** a real direction, turned the same way */
export const turnMeasured = (view: MeasuredView, x: number, z: number): {x: number; z: number} => view === 'family' ? {x, z} : view === 'visitors' ? {x: -z, z: x} : {x: z, z: -x}

const rng = (seed: number) => { let s = (seed >>> 0) % 2147483647 || 77; return () => (s = (s * 16807) % 2147483647) / 2147483647 }

/** the stands he looks at: every row but his own end's, in pieces of about `width` metres. A phone skips every other row
 *  past the eighth. */
export function measuredRows(own: MeasuredOwn, rows: readonly MeasuredRow[], view: MeasuredView, o: {lite: boolean; seated: boolean; visitors: string | null; seed?: number; width?: number; fill?: number}): Stretch[] {
  const r = rng((o.seed ?? 1) + 5), w = o.width ?? 4.8, fill = o.fill ?? 0.93, out: Stretch[] = []
  for (const s of rows) { if (s.own === view) continue
    const {a, b} = s, side = s.stand === o.visitors ? 'theirs' as const : 'ours' as const
    for (let row = 0; row < s.n - 1; row++) {
      if (s.mouth && row >= s.mouth[0] - 1 && row < s.mouth[1]) continue
      if (o.lite && row > 7 && row % 2) continue
      const past = s.aisle[0] && row > s.aisle[0] ? s.aisle[1] : 0, da = (row + 0.45) * a[4] + past, db = (row + 0.45) * b[4] + past, y = s.y + row * s.rise + Math.max(0, row - s.aisle[0]) * ((s.rise2 ?? s.rise) - s.rise)
      const ax = a[0] + a[2] * da, az = a[1] + a[3] * da, bx = b[0] + b[2] * db, bz = b[1] + b[3] * db, L = Math.hypot(bx - ax, bz - az), k = Math.max(1, Math.round(L / w))
      for (let i = 0; i < k; i++) { if (r() > fill) continue
        const t = (i + 0.5) / k, p = toMeasured(own, view, ax + (bx - ax) * t, y, az + (bz - az) * t), q = turnMeasured(view, -(a[2] + (b[2] - a[2]) * t), -(a[3] + (b[3] - a[3]) * t))
        out.push({side, x: p.x, y: p.y, z: p.z, yaw: Math.atan2(q.x, q.z), width: L / k, row, up: row / s.n, tier: 0, ...(o.seated ? {seated: true} : {})}) }
    }
  }
  return out
}
