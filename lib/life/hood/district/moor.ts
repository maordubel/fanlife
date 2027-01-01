/**
 * LIFE · the hood — WHAT IS MOORED IN A HARBOUR (31.12.2026). Greece's largest port had water and a quay and not one boat.
 * The map gives the shore; a berth is only where the map has room for the boat: her whole length and beam over water, no
 * other boat in it, and a street near enough for somebody to have tied her up. Ferries lie stern to the quay in the port's
 * own basin (the outline no headland closes), wooden boats and sailing boats side by side in the small ones.
 *
 * Pure, and the same every time.
 */
import type {District} from './build'
import {atSea, type V} from './sea'

export type Boat = 'ferry' | 'caique' | 'sail'
export type Berth = {kind: Boat; x: number; z: number; /** her bow points at sin, cos of it: out to sea */ ry: number; u: number}
/** metres: length, beam, the free water ahead of her */
export const BOAT: Readonly<Record<Boat, {l: number; b: number; ahead: number}>> = {ferry: {l: 88, b: 16, ahead: 30}, caique: {l: 8.4, b: 3, ahead: 8}, sail: {l: 11, b: 3.4, ahead: 10}}
const hash = (x: number, z: number) => { const s = Math.sin(Math.round(x * 10) * 12.9898 + Math.round(z * 10) * 78.233) * 43758.5453; return s - Math.floor(s) }

export function berths(d: Pick<District, 'sea' | 'streets' | 'bounds' | 'places'>, most: Readonly<Record<Boat, number>> = {ferry: 5, caique: 34, sail: 30}): Berth[] {
  const sea = d.sea, out: Berth[] = []; if (!sea) return out
  const b = d.bounds, edge = (q: V) => q.x < b.x0 - 60 || q.x > b.x1 + 60 || q.z < b.z0 - 60 || q.z > b.z1 + 60
  /** a street within `r` metres of its middle; with `own`, of its pavement's edge */
  const road = (q: V, r: number, own = 0) => d.streets.some(s => s.p.some((p, i) => { const n = s.p[i + 1]; if (!n) return false
    const dx = n.x - p.x, dz = n.z - p.z, t = Math.max(0, Math.min(1, ((q.x - p.x) * dx + (q.z - p.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(q.x - p.x - t * dx, q.z - p.z - t * dz) < r + own * (s.road / 2 + s.walk) }))
  /** is she afloat from stern to bow, with a metre either side, and clear ahead */
  const fits = (kind: Boat, stern: V, o: V) => { const {l, b: w, ahead} = BOAT[kind], half = w / 2 + 1, step = Math.max(2, l / 8)
    for (let t = 1.6; t <= l + ahead; t += step) for (const s of [-half, 0, half]) if (!atSea(sea, {x: stern.x + o.x * t - o.z * s, z: stern.z + o.z * t + o.x * s})) return false
    const m = {x: stern.x + o.x * l / 2, z: stern.z + o.z * l / 2}
    return out.every(q => { const L = BOAT[q.kind], c = Math.cos(q.ry), n = Math.sin(q.ry), dx = m.x - q.x, dz = m.z - q.z, far = Math.hypot(dx, dz)
      return far > (l + L.l) / 2 + 2 || (Math.abs(dx * c - dz * n) > (w + L.b) / 2 + 0.7 && o.x * n + o.z * c > 0.9) }) }
  const tally: Record<Boat, number> = {ferry: 0, caique: 0, sail: 0}
  const port = d.places?.find(p => p.id === 'port')?.at
  const lay = (kinds: readonly Boat[], every: number, reach: number, waters: readonly V[][]) => { for (const w of waters) w.forEach((p, i) => {
    const n = w[(i + 1) % w.length]!, L = Math.hypot(n.x - p.x, n.z - p.z); if (L < 3 || edge(p) || edge(n)) return
    // (the land is on the outline's left as it turns: the sea is the other way, as the quay's bollards have it)
    const o = {x: -(n.z - p.z) / L, z: (n.x - p.x) / L}
    for (let t = Math.min(every / 2, L / 2); t < L; t += every) { const q = {x: p.x + (n.x - p.x) * t / L, z: p.z + (n.z - p.z) * t / L}, u = hash(q.x, q.z), kind = kinds[Math.floor(u * 97) % kinds.length]!
      if ((kind === 'ferry' && tally.ferry >= most.ferry) || (port && kind === 'ferry' && Math.hypot(q.x - port.x, q.z - port.z) > 700) || (kind !== 'ferry' && u < 0.18)) continue
      if (!road(q, reach)) continue
      // a street on the very edge has its pavement over the water: she lies a few metres further out, on longer ropes
      const stern = (kind === 'ferry' ? [1.4] : [1.4, 3, 4.6, 6.2]).map(m => ({x: q.x + o.x * m, z: q.z + o.z * m}))
        .find(v => fits(kind, v, o) && ![0, 0.5, 1].some(t => road({x: v.x + o.x * BOAT[kind].l * t, z: v.z + o.z * BOAT[kind].l * t}, BOAT[kind].b / 2 + 0.4, 1)))
      if (!stern) continue
      out.push({kind, x: stern.x + o.x * BOAT[kind].l / 2, z: stern.z + o.z * BOAT[kind].l / 2, ry: Math.atan2(o.x, o.z), u}); tally[kind]++ } }) }
  // the port is the water nearest the port's own name on the map; the headlands' harbours are for small boats
  const near = port ? [...sea.water].sort((a, c) => Math.min(...a.map(q => Math.hypot(q.x - port.x, q.z - port.z))) - Math.min(...c.map(q => Math.hypot(q.x - port.x, q.z - port.z))))[0] : undefined
  if (near) lay(['ferry'], 34, 90, [near])
  lay(['caique', 'sail'], 5.2, 45, sea.water.filter(w => w !== near))
  // as many as the device holds, in rows of five with open water between them, the whole length of the harbour
  const small = out.filter(b => b.kind !== 'ferry'), rows: Berth[][] = []; for (let i = 0; i < small.length; i += 5) rows.push(small.slice(i, i + 5))
  const n = Math.min(rows.length, Math.floor((most.caique + most.sail) / 5)), kept = Array.from({length: n}, (_, i) => rows[Math.floor(i * rows.length / n)]!)
  return [...out.filter(b => b.kind === 'ferry'), ...kept.flat()]
}
