/** LIFE · the longest part of a walker's line that touches nothing solid; the line itself when it is clear, null when too little is left. Pure */
import {lane, laneAt, type Lane, type Rect} from '@/lib/life/rush/level'

export const CLEAR = {step: 0.4, body: 0.2, least: 24} as const
export function clearRun(l: Lane, blocks: readonly Rect[], house: (x: number, z: number) => boolean): Lane | null {
  const xs = l.pts.map(p => p[0]), zs = l.pts.map(p => p[1]), b = CLEAR.body, x0 = Math.min(...xs) - b, x1 = Math.max(...xs) + b, z0 = Math.min(...zs) - b, z1 = Math.max(...zs) + b
  const near = blocks.filter(q => q.x1 > x0 && q.x0 < x1 && q.z1 > z0 && q.z0 < z1), total = l.cum[l.cum.length - 1]!
  const shut = (u: number) => { const p = laneAt(l, u); return house(p.x, p.z) || near.some(q => p.x > q.x0 - b && p.x < q.x1 + b && p.z > q.z0 - b && p.z < q.z1 + b) }
  let from = 0, best: [number, number] = [0, 0], hit = false
  for (let u = 0; u <= total; u += CLEAR.step) if (shut(u)) { hit = true; if (u - from > best[1] - best[0]) best = [from, u - CLEAR.step]; from = u + CLEAR.step }
  if (!hit) return l
  if (total - from > best[1] - best[0]) best = [from, total]
  if (best[1] - best[0] < CLEAR.least) return null
  const at = (u: number): [number, number] => { const p = laneAt(l, u); return [p.x, p.z] }
  return lane([at(best[0]), ...l.pts.filter((_, i) => l.cum[i]! > best[0] + 0.01 && l.cum[i]! < best[1] - 0.01), at(best[1])])
}
