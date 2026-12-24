/**
 * LIFE · THE BUS OVER THE WHOLE MAP (owner, 24.12.2026: "more bus stops, in a smart way: the whole map covered, and not much
 * walking from anywhere to the nearest one"). When a district is built its drivable roads become one net, and stops are set
 * on it: the real ones first, wherever the city's map has one near enough, and a stop named after its street only where the
 * map has none. A ride between any two of them runs along that net (`bus.ts → lineOf`). Pure; the build only.
 */
type V = {x: number; z: number}
type Road = {id: number; name: string | null; road: number; p: V[]}
type Mapped = {name: string | null; own: string | null; osm: number; at: V}
export type NetStop = {name: string | null; /** as the town writes it */ own?: string; osm: number | null; at: V; /** along the line from home to the ground; only its own stops have it */ d?: number; /** its node in the net */ n?: number}
export type Net = {/** x, z, x, z … */ p: number[]; /** pairs of nodes */ e: number[]}

/** no walk to a stop is longer than about this from any street that can be reached (metres as the crow flies) */
export const WALK = 150
const dist = (a: V, b: V) => Math.hypot(a.x - b.x, a.z - b.z), r1 = (v: number) => Math.round(v * 10) / 10
const onSeg = (a: V, b: V, q: V) => { const dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.z - a.z) * dz) / L)); return {x: a.x + dx * t, z: a.z + dz * t} }

export function coverMap(o: {roads: readonly Road[]; walk: readonly {p: V[]}[]; line: readonly {name: string | null; own?: string; osm: number | null; at: V; d: number; on: V}[]; mapped: readonly Mapped[]; inside: (p: V) => boolean}): {net: Net; stops: NetStop[]} {
  const pts: V[] = [], byKey = new Map<string, number>(), adj: Set<number>[] = []
  const node = (q: V) => { const k = `${Math.round(q.x * 2)},${Math.round(q.z * 2)}`; let i = byKey.get(k); if (i === undefined) { i = pts.push(q) - 1; byKey.set(k, i); adj.push(new Set()) } return i }
  const link = (a: number, b: number) => { if (a !== b) { adj[a]!.add(b); adj[b]!.add(a) } }
  const name = new Map<string, string | null>(), ek = (a: number, b: number) => a < b ? `${a}-${b}` : `${b}-${a}`
  for (const r of o.roads) for (const q of r.p) node(q)
  // each piece of road is cut at every point of another road that lies on it: the junctions
  const n0 = pts.length
  for (const r of o.roads) for (let i = 0; i + 1 < r.p.length; i++) {
    const a = r.p[i]!, b = r.p[i + 1]!, L = dist(a, b), on: {i: number; t: number}[] = [{i: node(a), t: 0}, {i: node(b), t: L}]
    for (let k = 0; k < n0; k++) { const q = pts[k]!; if (q.x < Math.min(a.x, b.x) - 2.5 || q.x > Math.max(a.x, b.x) + 2.5 || q.z < Math.min(a.z, b.z) - 2.5 || q.z > Math.max(a.z, b.z) + 2.5) continue
      const f = onSeg(a, b, q), t = dist(a, f); if (dist(f, q) < 2.5 && t > 1 && t < L - 1) on.push({i: k, t}) }
    on.sort((p, q) => p.t - q.t); for (let k = 0; k + 1 < on.length; k++) { link(on[k]!.i, on[k + 1]!.i); name.set(ek(on[k]!.i, on[k + 1]!.i), r.name) }
  }
  // only the net the home line stands on: a piece of road no bus can reach has no stop
  const nearNode = (q: V, ok: (i: number) => boolean = () => true) => { let bi = -1, bd = Infinity; pts.forEach((p, i) => { if (!ok(i)) return; const d = dist(p, q); if (d < bd) { bd = d; bi = i } }); return bi }
  const live = new Set<number>(), todo = [nearNode(o.line[0]!.on)]; while (todo.length) { const i = todo.pop()!; if (live.has(i)) continue; live.add(i); for (const j of adj[i]!) todo.push(j) }
  const edges = () => { const out: [number, number][] = []; for (const i of live) for (const j of adj[i]!) if (i < j) out.push([i, j]); return out }
  /** the nearest point of the net to `q`, and the street it is on */
  const nearNet = (q: V) => { let best: {a: number; b: number; at: V; d: number} | null = null; for (const [a, b] of edges()) { const f = onSeg(pts[a]!, pts[b]!, q), d = dist(f, q); if (!best || d < best.d) best = {a, b, at: f, d} } return best! }
  /** the street a stop there is called after: its own, or the nearest with a name no other stop has taken */
  const street = (f: {a: number; b: number; at: V}): string | null => { const used = (n: string) => stops.some(s => s.name === n), mine = name.get(ek(f.a, f.b)); if (mine && !used(mine)) return mine
    let best: string | null = null, bd = 90; for (const [a, b] of edges()) { const n = name.get(ek(a, b)); if (!n || used(n)) continue; const d = dist(onSeg(pts[a]!, pts[b]!, f.at), f.at); if (d < bd) { bd = d; best = n } } return best ?? mine ?? null }
  /** a node of the net at that point, cut into its road */
  const cut = (f: {a: number; b: number; at: V}) => { for (const i of [f.a, f.b]) if (dist(pts[i]!, f.at) < 1) return i
    const i = pts.push(f.at) - 1, nm = name.get(ek(f.a, f.b)) ?? null; adj.push(new Set()); live.add(i); adj[f.a]!.delete(f.b); adj[f.b]!.delete(f.a); link(f.a, i); link(i, f.b); name.set(ek(f.a, i), nm); name.set(ek(i, f.b), nm); return i }

  const stops: NetStop[] = o.line.map(({on, ...s}) => ({...s, n: cut(nearNet(on))})), at = (s: NetStop) => pts[s.n!]!
  // every street he can walk, a point each 15 metres; again and again the one farthest from a stop gets one near it
  const ask: V[] = []; for (const s of o.walk) for (let i = 0; i + 1 < s.p.length; i++) { const a = s.p[i]!, b = s.p[i + 1]!, k = Math.max(1, Math.round(dist(a, b) / 15)); for (let t = 0; t < k; t++) { const q = {x: a.x + (b.x - a.x) * t / k, z: a.z + (b.z - a.z) * t / k}; if (o.inside(q)) ask.push(q) } }
  const far = ask.map(q => Math.min(...stops.map(s => dist(at(s), q)))), given = new Set<number>()
  const real = o.mapped.filter(m => o.inside(m.at)).map(m => ({m, f: nearNet(m.at)})).filter(c => c.f.d < 14)
  for (let turn = 0; turn < 400; turn++) {
    let w = -1; for (let i = 0; i < ask.length; i++) if (!given.has(i) && far[i]! > WALK && (w < 0 || far[i]! > far[w]!)) w = i
    if (w < 0) break
    const q = ask[w]!, apart = (p: V) => Math.min(...stops.map(s => dist(at(s), p)))
    const near = real.filter(c => dist(c.f.at, q) < WALK * 0.8 && apart(c.f.at) > WALK * 0.62 && !stops.some(s => s.name && s.name === c.m.name)).sort((a, b) => dist(a.f.at, q) - dist(b.f.at, q))[0]
    let s: NetStop
    if (near) s = {name: near.m.name, ...(near.m.own ? {own: near.m.own} : {}), osm: near.m.osm, at: near.m.at, n: cut(nearNet(near.m.at))}
    else { const f = nearNet(q); if (f.d > WALK * 0.8 || apart(f.at) < WALK * 0.5 || !o.inside(f.at)) { given.add(w); continue }
      s = {name: street(f), osm: null, at: f.at, n: cut(f)} }
    stops.push(s); for (let i = 0; i < ask.length; i++) far[i] = Math.min(far[i]!, dist(at(s), ask[i]!))
  }
  // the net as it ships: no node that only bends a road by less than a metre
  const keep = new Set(stops.map(s => s.n!)); let again = true
  while (again) { again = false; for (const i of [...live]) { if (keep.has(i)) continue
    const nb = [...adj[i]!]; if (nb.length === 1) { adj[nb[0]!]!.delete(i); live.delete(i); again = true; continue }
    if (nb.length !== 2 || adj[nb[0]!]!.has(nb[1]!) || dist(onSeg(pts[nb[0]!]!, pts[nb[1]!]!, pts[i]!), pts[i]!) > 0.9) continue
    adj[nb[0]!]!.delete(i); adj[nb[1]!]!.delete(i); link(nb[0]!, nb[1]!); live.delete(i); again = true } }
  const idx = new Map([...live].map((i, k) => [i, k] as const))
  return {net: {p: [...live].flatMap(i => [r1(pts[i]!.x), r1(pts[i]!.z)]), e: edges().flatMap(([a, b]) => [idx.get(a)!, idx.get(b)!])}, stops: stops.map(s => ({...s, at: {x: r1(s.at.x), z: r1(s.at.z)}, n: idx.get(s.n!)!}))}
}
