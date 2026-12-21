/**
 * LIFE · the full city — the real city round the playable district (rule life-full-city; owner, 19.12.2026: "a FULL city
 * on the map, even where it can't be played, so it never looks like a broken, missing city"). The file
 * public/life/city/<club>.wide.json is written by scripts/life/city/wide.py from Overture Maps (OSM + ML footprints) in
 * the district's own frame (build.ts), without what the district already draws. This decodes it into the LEVEL's frame
 * (level.ts `centred`: the district moved so that the ground's door stands on x = 0). Pure, apart from `loadWide`'s fetch.
 */

/** the file as written (scripts/life/city/wide.py): every feature one string of zigzag 5-bit integers */
export type WideRaw = {
  club: string; name?: string; source: string; licence: string; fetched: string; bbox: [number, number, number, number]
  /** metres per unit */ q: number
  /** the ground's door in the district's frame: the level moves everything by −door.x */ door: {x: number; z: number}
  /** the area the sources cover, metres, district frame */ bounds: {x0: number; x1: number; z0: number; z1: number}
  /** the district masks' cells, metres: street lines (roads), buildings */ cell?: number; bcell?: number
  roadClass: string[]; roadWidth: number[]
  b: string[]; r: string[][]; w: string[]; g: string[]; s: string[]
}

/** a ring or a line: flat [x, z, x, z, ...] in level metres */
export type Flat = Float32Array
export type WideCity = {
  club: string; source: string; licence: string; fetched: string
  bounds: {x0: number; x1: number; z0: number; z1: number}
  buildings: {h: number; p: Flat}[]
  roads: {cls: string; width: number; p: Flat}[]
  water: Flat[]; green: Flat[]; sand: Flat[]
}

const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
const VAL = new Int8Array(128).fill(-1)
for (let i = 0; i < ALPHA.length; i++) VAL[ALPHA.charCodeAt(i)] = i

/** the integers of one feature string (wide.py `venc`) */
export function vdec(s: string): number[] {
  const out: number[] = []
  let u = 0, sh = 0
  for (let i = 0; i < s.length; i++) {
    const v = VAL[s.charCodeAt(i)]!
    if (v < 0) throw new Error('wide: bad letter')
    u += (v & 0x1f) * 2 ** sh
    if (v & 0x20) { sh += 5; continue }
    out.push(u % 2 ? -(u + 1) / 2 : u / 2); u = 0; sh = 0
  }
  return out
}

/** first point absolute, then deltas → absolute metres, moved by (dx, 0) */
function points(v: number[], from: number, q: number, dx: number): Flat {
  const n = (v.length - from) >> 1, p = new Float32Array(n * 2)
  let x = 0, z = 0
  for (let i = 0; i < n; i++) { x += v[from + i * 2]!; z += v[from + i * 2 + 1]!; p[i * 2] = x * q + dx; p[i * 2 + 1] = z * q }
  return p
}

/** the file in the level's frame */
export function decodeWide(raw: WideRaw): WideCity {
  const g = decodeWideSteps(raw)
  for (;;) { const r = g.next(); if (r.done) return r.value }
}

/** the same, as steps: it yields every `every` features, so a sliced runner (rush-render/slices.ts) can decode it in the
 *  browser's idle time instead of in one long task (20 000+ footprints: ~100 ms on a desktop, several times that on a phone) */
export function* decodeWideSteps(raw: WideRaw, every = 300): Generator<void, WideCity, void> {
  const q = raw.q, dx = -raw.door.x
  let n = 0
  const buildings: WideCity['buildings'] = [], roads: WideCity['roads'] = [], water: Flat[] = [], green: Flat[] = [], sand: Flat[] = []
  for (const s of raw.b) { const v = vdec(s); buildings.push({h: v[0]!, p: points(v, 1, q, dx)}); if (++n % every === 0) yield }
  for (let ci = 0; ci < raw.r.length; ci++) for (const s of raw.r[ci]!) { roads.push({cls: raw.roadClass[ci] ?? 'other', width: raw.roadWidth[ci] ?? 3, p: points(vdec(s), 0, q, dx)}); if (++n % every === 0) yield }
  for (const [src, out] of [[raw.w, water], [raw.g, green], [raw.s, sand]] as const) for (const s of src) { out.push(points(vdec(s), 0, q, dx)); if (++n % every === 0) yield }
  return {
    club: raw.club, source: raw.source, licence: raw.licence, fetched: raw.fetched,
    bounds: {x0: raw.bounds.x0 + dx, x1: raw.bounds.x1 + dx, z0: raw.bounds.z0, z1: raw.bounds.z1},
    buildings, roads, water, green, sand,
  }
}

/** the clubs that have a full city (the pilot cities) */
export const WIDE_CLUBS: readonly string[] = ['hapoel-tel-aviv', 'panathinaikos']

const cache = new Map<string, Promise<WideCity | null>>()
/** the club's full city, fetched once per page (the map and the street share it); null if it has none or the fetch fails.
 *  `run` decodes it in slices (the street passes its idle-time runner); without it the decode is done at once (the map). */
export function loadWide(club: string, run?: (steps: Iterator<void, WideCity>) => Promise<WideCity>): Promise<WideCity | null> {
  if (!WIDE_CLUBS.includes(club)) return Promise.resolve(null)
  let p = cache.get(club)
  if (!p) {
    p = fetch(`/life/city/${club}.wide.json`).then(r => r.ok ? r.json() as Promise<WideRaw> : null).then(raw => raw ? (run ? run(decodeWideSteps(raw)) : decodeWide(raw)) : null).catch(() => null)
    p.then(v => { if (!v) cache.delete(club) }).catch(() => undefined)
    cache.set(club, p)
  }
  return p
}
