/**
 * LIFE · Athens — THE METRO HE RIDES, year by year (rule life-athens-map: a line carries him only from the year it carried
 * passengers there). The railway itself is the map's own (public/life/city/athens/map.json: every stop with the year it
 * opened); here are the stops that stand inside the quarters, and the way between two of them: which line, how many stops,
 * where he changes. Before Line 3 there is no metro under Alexandras Avenue: he takes the bus down to Omonia, or up from it.
 * Pure.
 */
import type {AthensRaw} from '../map/athens'
import type {AthensId} from '../district/quarters'

type V = {x: number; z: number}
export type LineNo = 1 | 2 | 3
/** `at` is the stop on the plan (metres from Omonia, east and south); `on` the lines that stop there, by their place on the line */
export type Stop = {id: string; /** the name on its own sign, as the city writes it */ sign: string; quarter: AthensId; at: V; on: readonly (readonly [LineNo, number])[]; /** the city's bus stops here, no train: a sign on the pavement, and Omonia at the other end */ bus?: true}
export const STOPS: readonly Stop[] = [
  {id: 'omonia', sign: 'ΟΜΟΝΟΙΑ', quarter: 'exarchia', at: {x: 7, z: -44}, on: [[1, 8], [2, 7]]},
  {id: 'thissio', sign: 'ΘΗΣΕΙΟ', quarter: 'kentro', at: {x: -664, z: 820}, on: [[1, 6]]},
  {id: 'monastiraki', sign: 'ΜΟΝΑΣΤΗΡΑΚΙ', quarter: 'kentro', at: {x: -200, z: 858}, on: [[1, 7], [3, 10]]},
  {id: 'panepistimio', sign: 'ΠΑΝΕΠΙΣΤΗΜΙΟ', quarter: 'kentro', at: {x: 433, z: 413}, on: [[2, 8]]},
  {id: 'syntagma', sign: 'ΣΥΝΤΑΓΜΑ', quarter: 'kentro', at: {x: 666, z: 951}, on: [[2, 9], [3, 11]]},
  {id: 'victoria', sign: 'ΒΙΚΤΩΡΙΑ', quarter: 'kypseli', at: {x: 201, z: -1038}, on: [[1, 9]]},
  {id: 'kypseli', sign: 'ΠΛ. ΚΥΨΕΛΗΣ', quarter: 'kypseli', at: {x: 1164, z: -2103}, on: [], bus: true},
  {id: 'perissos', sign: 'ΠΕΡΙΣΣΟΣ', quarter: 'nea-filadelfeia', at: {x: 1489, z: -5428}, on: [[1, 15]]},
  {id: 'piraeus', sign: 'ΠΕΙΡΑΙΑΣ', quarter: 'piraeus', at: {x: -7445, z: 3988}, on: [[1, 0], [3, 1]]},
  {id: 'faliro', sign: 'ΦΑΛΗΡΟ', quarter: 'piraeus', at: {x: -5511, z: 4319}, on: [[1, 1]]},
  {id: 'dimotiko-theatro', sign: 'ΔΗΜΟΤΙΚΟ ΘΕΑΤΡΟ', quarter: 'piraeus', at: {x: -7064, z: 4552}, on: [[3, 0]]},
  {id: 'ampelokipoi', sign: 'ΑΜΠΕΛΟΚΗΠΟΙ', quarter: 'ampelokipoi', at: {x: 2537, z: -321}, on: [[3, 14]]},
]
/** the station of each club's own street: he goes down to the city's trains from there, and the train brings him back to it */
export const OWN_STOP: Readonly<Record<string, string>> = {panathinaikos: 'ampelokipoi', 'aek-athens': 'perissos', olympiacos: 'faliro'}
export const ownStop = (club: string | null | undefined): string => OWN_STOP[club ?? ''] ?? 'ampelokipoi'
export const stopById = (id: string | null | undefined): Stop | undefined => STOPS.find(s => s.id === id)
/** the year the first train stopped there */
export const openedIn = (m: AthensRaw, s: Stop): number => Math.min(...s.on.map(([l, i]) => m.metro.find(q => q.line === l)!.stops[i]![2]))
export const linesAt = (m: AthensRaw, s: Stop, year: number): LineNo[] => s.on.filter(([l, i]) => m.metro.find(q => q.line === l)!.stops[i]![2] <= year).map(([l]) => l)
/** what he may choose that year: every stop open by then, and his own street, which had its stop on the pavement long before its station */
export const stopsIn = (m: AthensRaw, year: number, own = 'ampelokipoi'): Stop[] => STOPS.filter(s => s.id === own || s.bus || openedIn(m, s) <= year)

/** two stops of two lines this near are one station */
const CHANGE = 130
export type Leg = {by: 'metro'; line: LineNo; /** stops travelled */ n: number; to: V} | {by: 'bus'; to: V}
type Node = {l: LineNo; i: number; x: number; z: number}
/** the way from one stop to another as the network ran that year (fewest stops, a change counted as three); empty: he is there */
export function ride(m: AthensRaw, from: Stop, to: Stop, year: number): Leg[] {
  if (from.id === to.id) return []
  const nodes: Node[] = m.metro.flatMap(l => l.stops.flatMap((s, i) => s[2] <= year ? [{l: l.line, i, x: s[0], z: s[1]}] : []))
  const of = (s: Stop) => nodes.flatMap((n, k) => s.on.some(([l, i]) => l === n.l && i === n.i) ? [k] : []), a = of(from), b = new Set(of(to))
  // his street before its station: the city's bus joins it to Omonia
  if (!a.length || !b.size) { const hub = stopById('omonia')!, bus = (q: Stop): Leg => ({by: 'bus', to: q.at})
    return !a.length ? [bus(hub), ...ride(m, hub, to, year)] : [...ride(m, from, hub, year), bus(to)] }
  // (the next stop that was open: a stop not opened yet was passed through)
  const line = (l: LineNo) => nodes.map((n, k) => ({n, k})).filter(q => q.n.l === l).sort((p, q) => p.n.i - q.n.i).map(q => q.k)
  const next = new Map<number, number[]>(); for (const l of [1, 2, 3] as const) line(l).forEach((k, j, all) => next.set(k, [all[j - 1], all[j + 1]].filter((v): v is number => v !== undefined)))
  const D = nodes.map(() => Infinity), prev = nodes.map(() => -1), open = new Set(nodes.keys()); for (const k of a) D[k] = 0
  while (open.size) { let u = -1; for (const k of open) if (u < 0 || D[k]! < D[u]!) u = k
    if (D[u] === Infinity) break; open.delete(u); if (b.has(u)) break
    for (const [v, w] of [...next.get(u)!.map(v => [v, 1] as const), ...nodes.flatMap((n, v) => n.l !== nodes[u]!.l && Math.hypot(n.x - nodes[u]!.x, n.z - nodes[u]!.z) < CHANGE ? [[v, 3] as const] : [])]) if (D[u]! + w < D[v]!) { D[v] = D[u]! + w; prev[v] = u } }
  let end = -1; for (const k of b) if (end < 0 || D[k]! < D[end]!) end = k
  if (D[end] === Infinity) return []
  const path: number[] = []; for (let k = end; k >= 0; k = prev[k]!) path.unshift(k)
  const legs: Extract<Leg, {by: 'metro'}>[] = []
  for (let i = 1; i < path.length; i++) { const p = nodes[path[i - 1]!]!, q = nodes[path[i]!]!; if (p.l !== q.l) continue
    const last = legs[legs.length - 1]; if (last && last.line === q.l) { last.n++; last.to = {x: q.x, z: q.z} } else legs.push({by: 'metro', line: q.l, n: 1, to: {x: q.x, z: q.z}}) }
  return legs
}
/** the named stop nearest a point of the plan, for "change at …" */
export const nameAt = (at: V): Stop | undefined => STOPS.find(s => Math.hypot(s.at.x - at.x, s.at.z - at.z) < CHANGE)
