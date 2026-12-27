/**
 * LIFE · every place on the map, standing up off the paper (owner, 25.12.2026: "complete an icon for every place that
 * deserves one, but never show it before the script lets him know of it"). Each is a small model built of boxes and roofs
 * in the map's own projection, on the place's own lot. The hall and the ground have theirs, from their real outlines
 * (hallArt.ts, cityArt.ts → groundArt). Who may be drawn is decided by one thing: `shown` below. Pure; map tokens only.
 */
import type {Level} from '@/lib/life/rush/level'
import {project} from './atlas'

type V = {x: number; z: number}
type Rect = {x0: number; x1: number; z0: number; z1: number}
/** a painted piece: a path, its fill (a map token, or `club`), and a line of its own where it is not a filled face */
export type Piece = {d: string; f: string; s?: string; w?: number}
export type PlaceArt = {id: string; c: {x: number; y: number}; /** its width on the paper, map metres */ size: number; /** its highest line above `c` */ up: number; shadow: string; pieces: Piece[]}

const TALL = 1.35
/** a drawing board: metres from the place's middle, x right, z towards the reader, y up; faces are the front, the right side and the top */
function board(at: V, k: number) {
  const pieces: Piece[] = []; let up = 0
  const P = (x: number, z: number, y = 0) => { const q = project(at.x + x * k, at.z + z * k, y * TALL * k); return q }
  const n = (x: number, z: number, y = 0) => { const q = P(x, z, y), o = P(0, 0); up = Math.max(up, o.y - q.y); return q.x.toFixed(1) + ' ' + q.y.toFixed(1) }
  const poly = (f: string, ...ps: (readonly [number, number, number])[]) => pieces.push({d: 'M' + ps.map(p => n(p[0], p[1], p[2])).join('L') + 'Z', f})
  const line = (s: string, w: number, ...ps: (readonly [number, number, number])[]) => pieces.push({d: 'M' + ps.map(p => n(p[0], p[1], p[2])).join('L'), f: 'none', s, w: w * k})
  const flat = (f: string, x0: number, x1: number, z0: number, z1: number, y = 0) => poly(f, [x0, z0, y], [x1, z0, y], [x1, z1, y], [x0, z1, y])
  const front = (f: string, x0: number, x1: number, z: number, y0: number, y1: number) => poly(f, [x0, z, y0], [x1, z, y0], [x1, z, y1], [x0, z, y1])
  const side = (f: string, x: number, z0: number, z1: number, y0: number, y1: number) => poly(f, [x, z0, y0], [x, z1, y0], [x, z1, y1], [x, z0, y1])
  const box = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, f: string, s: string, t: string) => { side(s, x1, z0, z1, y0, y1); front(f, x0, x1, z1, y0, y1); flat(t, x0, x1, z0, z1, y1) }
  /** a ridge roof along x */
  const gable = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, lit: string, dark: string, end: string) => { const m = (z0 + z1) / 2; poly(end, [x1, z0, y0], [x1, z1, y0], [x1, m, y1]); poly(dark, [x0, z0, y0], [x1, z0, y0], [x1, m, y1], [x0, m, y1]); poly(lit, [x0, z1, y0], [x1, z1, y0], [x1, m, y1], [x0, m, y1]) }
  const disc = (f: string, x: number, z: number, y: number, r: number, s?: string, w?: number) => { const q = P(x, z, y), R = r * k; up = Math.max(up, P(0, 0).y - q.y + R); pieces.push({d: `M${(q.x - R).toFixed(1)} ${q.y.toFixed(1)}a${R.toFixed(2)} ${R.toFixed(2)} 0 1 0 ${(2 * R).toFixed(2)} 0a${R.toFixed(2)} ${R.toFixed(2)} 0 1 0 ${(-2 * R).toFixed(2)} 0Z`, f, ...(s ? {s, w: (w ?? 0.3) * k} : {})}) }
  /** rows of windows on a front */
  const panes = (x0: number, x1: number, z: number, y0: number, floors: number, cols: number, f = 'window') => { for (let i = 0; i < floors; i++) for (let j = 0; j < cols; j++) { const w = (x1 - x0) / cols, x = x0 + w * (j + 0.22); front(f, x, x + w * 0.56, z, y0 + i * 2.6 + 0.8, y0 + i * 2.6 + 2.1) } }
  const awning = (x0: number, x1: number, z: number, y: number, a: string, b: string, n2 = 6, out = 1.5) => { const w = (x1 - x0) / n2; for (let i = 0; i < n2; i++) poly(i % 2 ? b : a, [x0 + w * i, z, y + 0.9], [x0 + w * (i + 1), z, y + 0.9], [x0 + w * (i + 1), z + out, y], [x0 + w * i, z + out, y]) }
  const tree = (x: number, z: number, r = 1.7) => { line('trunk', 0.45, [x, z, 0], [x, z, 2.2]); disc('tree', x, z, 3.2, r); disc('tree-light', x - r * 0.3, z, 3.7, r * 0.5) }
  return {pieces, poly, line, flat, front, side, box, gable, disc, panes, awning, tree, P, up: () => up}
}
type B = ReturnType<typeof board>
const house = (b: B) => { b.flat('grass', -6, 6, -4.6, 5); b.box(-5, 4, -3.4, 2.8, 0, 4.2, 'wall', 'wall-shade', 'wall'); b.gable(-5.5, 4.5, -4, 3.4, 4.2, 7, 'roof-tile-light', 'roof-tile-dark', 'wall-shade'); b.front('trunk', -1.4, 0.2, 2.8, 0, 2.5); b.front('window', -4, -2.4, 2.8, 1.4, 2.8); b.front('window', 1.4, 3, 2.8, 1.4, 2.8); b.box(1.8, 2.8, -1.6, -0.8, 5.6, 7.8, 'brick', 'brick', 'dark') }
const tower = (b: B, w: number, d: number, floors: number, wall: string, side: string, cols: number) => { const h = floors * 2.6 + 0.8; b.box(-w / 2, w / 2, -d / 2, d / 2, 0, h, wall, side, 'roof-flat'); b.panes(-w / 2, w / 2, d / 2, 0.4, floors, cols); b.front('dark', -0.8, 0.8, d / 2, 0, 1.9); b.box(-1.2, 0.8, -1.4, 0.2, h, h + 1.4, 'wall-shade', 'mass', 'far') }
const field = (b: B, long = 7.5, deep = 5, f = 'pitch', l = 'lane') => { b.flat(f, -long, long, -deep, deep); const y = 0.02; b.line(l, 0.22, [-long + 0.7, -deep + 0.6, y], [long - 0.7, -deep + 0.6, y], [long - 0.7, deep - 0.6, y], [-long + 0.7, deep - 0.6, y], [-long + 0.7, -deep + 0.6, y]); b.line(l, 0.22, [0, -deep + 0.6, y], [0, deep - 0.6, y]); b.disc('none', 0, 0, 0, 1.5, l, 0.22) }
const goal = (b: B, x: number, s: number) => { b.line('lane', 0.3, [x, -1.6, 0], [x, -1.6, 2.1], [x, 1.6, 2.1], [x, 1.6, 0]); b.line('kerb', 0.14, [x, -1.6, 2.1], [x + s, -1.6, 0], [x + s, 1.6, 0], [x, 1.6, 2.1]) }
/** a shirt laid on a sign over a shop */
const shirt = (b: B, x: number, z: number, y: number, k: number, f: string) => b.poly(f, ...([[-1, 2], [-0.35, 2.2], [0, 1.95], [0.35, 2.2], [1, 2], [1.5, 1.1], [0.95, 0.8], [0.85, 1.05], [0.85, 0], [-0.85, 0], [-0.85, 1.05], [-0.95, 0.8], [-1.5, 1.1]] as const).map(q => [x + q[0] * k, z, y + q[1] * k] as const))
const shop = (b: B, mark: (b: B) => void, a: string, c: string) => { b.box(-4.6, 4.6, -3.2, 2.8, 0, 5.2, 'wall', 'wall-shade', 'roof-flat'); b.front('window', -4, 1.4, 2.8, 0.6, 3); b.front('trunk', 2, 3.8, 2.8, 0, 3); b.awning(-4.6, 4.6, 2.8, 3.1, a, c, 8); b.box(-3.6, 3.6, 1.6, 2, 5.2, 9.4, 'sign', 'dark', 'sign'); mark(b) }

const ART: Record<string, (b: B) => void> = {
  home: house,
  'adult-home': b => { house(b); b.tree(5, 3.6, 1.5) },
  'flat-cheap': b => tower(b, 7, 6, 3, 'wall-warm', 'wall-shade', 2), 'flat-average': b => { tower(b, 9, 6.4, 4, 'wall', 'wall-shade', 3); b.tree(5.8, 3.4, 1.4) }, 'flat-luxury': b => { tower(b, 7.4, 6.4, 7, 'glass', 'far', 3); b.tree(-5, 4, 1.4); b.tree(5, 4, 1.4) },
  kiosk: b => { b.flat('pave', -4.4, 4.4, -3, 4.4); b.box(-3, 3, -2, 1.8, 0, 3.6, 'wall-warm', 'wall-shade', 'roof-flat'); b.front('window', -2.4, 2.4, 1.8, 1.3, 2.9); b.front('trunk', -2.7, 2.7, 1.8, 0.9, 1.3); b.awning(-3.4, 3.4, 1.8, 3, 'club', 'lane', 7); b.box(-3.6, -2.4, 2.6, 3.6, 0, 1.3, 'lit', 'sand', 'foam'); b.box(2.6, 3.6, 2.6, 3.6, 0, 1.6, 'river', 'sea-deep', 'river') },
  cafe: b => { b.flat('pave', -5, 5, -3.4, 5.2); b.box(-4.4, 4.4, -3.2, 1.6, 0, 4.4, 'wall', 'wall-shade', 'roof-flat'); b.front('window', -3.8, 1, 1.6, 0.8, 3); b.front('trunk', 1.8, 3.4, 1.6, 0, 3); b.awning(-4.6, 4.6, 1.6, 3.2, 'tree', 'lane', 8); for (const x of [-2.6, 2.6]) { b.line('dark', 0.25, [x, 4, 0], [x, 4, 3]); b.disc('trunk', x, 4, 1.1, 0.9); b.poly('club', [x - 1.8, 4, 2.6], [x + 1.8, 4, 2.6], [x, 4, 3.7]) } },
  corner: b => { b.flat('pave', -4, 4, -3, 3.4); b.box(-3.6, 0.6, -2.6, 1.4, 0, 6.4, 'wall-warm', 'wall-shade', 'roof-flat'); b.panes(-3.6, 0.6, 1.4, 2.6, 1, 2); b.front('sign', -3.2, 0.2, 1.4, 0.5, 2.3); b.front('club', -2.9, -1.8, 1.4, 0.8, 2); b.front('lane', -1.5, -0.4, 1.4, 0.8, 2); b.line('dark', 0.35, [2.8, 2, 0], [2.8, 2, 6.8], [1.6, 2.4, 7.2]); b.disc('lit', 1.5, 2.4, 7, 0.7); b.box(1.2, 3.4, 2.6, 3.2, 0, 0.7, 'trunk', 'brick', 'trunk') },
  school: b => { b.flat('pave', -8, 8, -4.6, 6); b.box(-7.4, 7.4, -4, 0.6, 0, 5.8, 'wall-blue', 'wall-shade', 'roof-flat'); b.panes(-7.4, -2, 0.6, 0.4, 2, 3); b.panes(2, 7.4, 0.6, 0.4, 2, 3); b.box(-2, 2, -4, 1.6, 0, 6.6, 'wall', 'wall-shade', 'wall'); b.gable(-2.4, 2.4, -4.2, 2, 6.6, 8.8, 'roof-tile-light', 'roof-tile-dark', 'wall-shade'); b.front('trunk', -0.9, 0.9, 1.6, 0, 2.8); b.disc('lane', 0, 1.6, 4.8, 0.95, 'ink', 0.25); b.line('ink', 0.2, [0, 1.6, 5.4], [0, 1.6, 4.8], [0.5, 1.6, 4.8]); b.line('mass', 0.3, [6.6, 3.6, 0], [6.6, 3.6, 8]); b.poly('club', [6.6, 3.6, 8], [9.2, 3.6, 7.4], [6.6, 3.6, 6.6]); b.line('lane', 0.2, [-6.4, 2.2, 0], [-6.4, 5, 0], [3.4, 5, 0], [3.4, 2.2, 0]) },
  pitch: b => { b.flat('asphalt', -8.6, 8.6, -6, 6); b.line('mass', 0.2, [-8.4, 5.4, 0], [-8.4, 5.4, 3], [-8.4, -5.8, 3], [8.4, -5.8, 3], [8.4, 5.4, 3], [8.4, 5.4, 0]); for (const x of [-4.2, 0, 4.2]) b.line('mass', 0.18, [x, -5.8, 0], [x, -5.8, 3]); field(b, 7.6, 4.8, 'mass'); goal(b, -6.9, -0.9); goal(b, 6.9, 0.9)
    for (const s of [-1, 1]) { b.line('dark', 0.35, [s * 8, 0, 0], [s * 8, 0, 4]); b.poly('foam', [s * 7.4, -1.1, 3.4], [s * 7.4, 1.1, 3.4], [s * 7.4, 1.1, 4.9], [s * 7.4, -1.1, 4.9]) }
    b.front('club', -8.5, -1.8, 5.9, 0, 1.1); b.front('club', 1.8, 8.5, 5.9, 0, 1.1); b.disc('lane', 1.6, 1.2, 0.4, 0.55, 'ink', 0.2) },
  training: b => { b.flat('grass', -9, 9, -6, 6); field(b); goal(b, -6.8, -0.9); goal(b, 6.8, 0.9); for (const x of [-4, -2.4, 2.6, 4.2]) b.poly('club', [x - 0.5, 2.6, 0], [x + 0.5, 2.6, 0], [x, 2.6, 1.3]); b.line('mass', 0.3, [8.4, -5.4, 0], [8.4, -5.4, 8]); b.front('lit', 7.4, 9.4, -5.4, 7.6, 8.8) },
  'club-store': b => shop(b, q => shirt(q, 0, 2.02, 5.5, 1.6, 'club'), 'club', 'lane'),
  'fanlife-store': b => shop(b, q => { shirt(q, 0, 2.02, 5.5, 1.6, 'lane'); q.disc('club', 0, 2.03, 7, 0.75) }, 'lane', 'club'),
  workshop: b => { b.box(-5.4, 5.4, -3.4, 2.8, 0, 4, 'brick', 'trunk', 'roof-slate'); for (let i = 0; i < 3; i++) { const x = -5.4 + i * 3.6; b.poly('roof-slate', [x, -3.4, 5.8], [x, 2.8, 5.8], [x + 3.6, 2.8, 4], [x + 3.6, -3.4, 4]); b.poly('brick', [x, 2.8, 4], [x, 2.8, 5.8], [x + 3.6, 2.8, 4]) } b.front('dark', -2.6, 2.6, 2.8, 0, 3.1); for (const y of [0.8, 1.6, 2.4]) b.line('mass', 0.18, [-2.6, 2.8, y], [2.6, 2.8, y]); b.disc('dark', 4.2, 3.6, 0.8, 0.85); b.disc('mass', 4.2, 3.6, 0.8, 0.4) },
  ticket: b => { b.flat('pave', -4.4, 4.4, -2.6, 4); b.box(-4, 4, -2.2, 1.6, 0, 3.8, 'wall', 'wall-shade', 'club'); for (const x of [-2.6, 0, 2.6]) { b.front('window', x - 0.8, x + 0.8, 1.6, 1.4, 2.7); b.front('trunk', x - 0.95, x + 0.95, 1.6, 1.1, 1.4) } b.poly('lane', [-3.2, 1, 4.6], [3.2, 1, 4.6], [3.2, 1, 7.4], [-3.2, 1, 7.4]); b.poly('club', [-3.2, 1.01, 6.6], [3.2, 1.01, 6.6], [3.2, 1.01, 7.4], [-3.2, 1.01, 7.4]); b.line('ink', 0.2, [1.4, 1.02, 4.6], [1.4, 1.02, 6.6]); b.line('ink', 0.24, [-2.4, 1.02, 5.8], [0.6, 1.02, 5.8]) },
  office: b => tower(b, 8, 6.4, 6, 'glass', 'far', 4), business: b => { tower(b, 9.4, 6.4, 5, 'wall-blue', 'mass', 4); b.box(1.4, 4.2, 2.4, 3.3, 5.6, 8.4, 'club', 'dark', 'club') },
  media: b => { b.box(-4.4, 4.4, -3, 2.4, 0, 5, 'wall', 'wall-shade', 'roof-flat'); b.panes(-4.4, 4.4, 2.4, 0.6, 1, 4); b.line('dark', 0.35, [-1.6, -0.6, 5], [0, -0.6, 14], [1.6, -0.6, 5]); for (const [y, w] of [[7, 1.24], [9, 0.9], [11, 0.55]] as const) b.line('dark', 0.25, [-w, -0.6, y], [w, -0.6, y]); b.disc('club', 0, -0.6, 14, 0.8); b.disc('foam', 3, 0.4, 6.6, 1.3, 'ink', 0.25) },
  station: b => { b.flat('pave', -7, 7, -4, 5); b.box(-5.6, 5.6, -3.6, 0.4, 0, 4.4, 'wall-warm', 'wall-shade', 'wall'); b.gable(-6, 6, -4, 0.9, 4.4, 6.8, 'roof-tile-light', 'roof-tile-dark', 'wall-shade'); for (const x of [-3.8, 0, 3.8]) b.front('window', x - 1.1, x + 1.1, 0.4, 0.8, 3); b.disc('lane', 0, 0.9, 6.4, 1.1, 'ink', 0.25); b.box(-6.6, 6.6, 2.4, 4.6, 0.3, 3, 'river', 'sea-deep', 'foam'); for (const x of [-5.4, -2.8, -0.2, 2.4, 4.6]) b.front('window', x, x + 1.7, 4.6, 1.5, 2.6); b.front('club', -6.6, 6.6, 4.6, 0.8, 1.2) },
  park: b => { b.flat('meadow', -7, 7, -5, 5); b.line('sand', 1.1, [-6.6, 3.6, 0], [-1.4, 0.6, 0], [2, 2.4, 0], [6.6, -0.6, 0]); b.tree(-4, -2, 2.1); b.tree(3.6, -2.6, 2.4); b.tree(-0.4, -3.4, 1.7); b.tree(5, 2.6, 1.6); b.box(-3.6, -0.8, 2.6, 3.4, 0, 0.9, 'trunk', 'brick', 'trunk') },
  tattoo: b => { b.box(-4, 4, -3, 2.2, 0, 5, 'dark', 'ink', 'roof-flat'); b.front('window', -3.4, 0.8, 2.2, 0.7, 3); b.front('club', 1.5, 3.1, 2.2, 0, 3); b.front('lane', -3.4, 3.1, 2.2, 3.5, 4.5); b.disc('club', -2.1, 2.21, 4, 0.4); b.disc('club', 0, 2.21, 4, 0.4); b.disc('club', 2.1, 2.21, 4, 0.4) },
  bus: b => { b.flat('pave', -3.6, 3.6, -1.6, 2); b.line('dark', 0.3, [-3, -1, 0], [-3, -1, 3]); b.line('dark', 0.3, [3, -1, 0], [3, -1, 3]); b.front('glass', -3, 3, -1, 0.5, 2.8); b.box(-2, 2, -0.4, 0.4, 0, 0.7, 'trunk', 'brick', 'trunk'); b.box(-3.4, 3.4, -1.4, 1.2, 3, 3.3, 'river', 'sea-deep', 'river'); b.disc('lane', 3.2, 1.4, 5, 0.9, 'sea-deep', 0.35); b.line('dark', 0.28, [3.2, 1.4, 0], [3.2, 1.4, 4.2]) },
}
const idOf = (id: string) => id.replace(/_/g, '-').replace(/^bus-\d+$/, 'bus')
/** how wide each is, metres (its lot decides the rest) */
const WIDE: Record<string, number> = {school: 16, pitch: 17, training: 18, station: 14, park: 14, workshop: 11, home: 12, 'adult-home': 12, bus: 7, kiosk: 9, corner: 8, ticket: 9, office: 8, 'flat-cheap': 7, 'flat-luxury': 11, tattoo: 9}
export const hasArt = (id: string): boolean => idOf(id) in ART
export function placeArt(id: string, at: V, k = 1): PlaceArt | null {
  const draw = ART[idOf(id)]; if (!draw) return null
  const b = board(at, k); draw(b); const c = b.P(0, 0), size = (WIDE[idOf(id)] ?? 10) * k, r = size * 0.5
  return {id, c, size, up: b.up(), shadow: `M${(c.x - r * 0.8).toFixed(1)} ${(c.y + r * 0.38).toFixed(1)}h${(r * 2).toFixed(1)}l${(-r * 0.1).toFixed(1)} ${(-r * 0.75).toFixed(1)}h${(-r * 1.9).toFixed(1)}Z`, pieces: b.pieces}
}
const mid = (r: Rect): V => ({x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2})
/** where a place's drawing stands: the middle of its own lot, or its spot where it has none */
export function lotAt(level: Level, id: string, spot: V): {at: V; wide: number} {
  const h = level.hood, venue = (h?.venues as Record<string, {lot?: Rect} | undefined> | undefined)?.[id]?.lot
  const home = h?.home ? Object.values(h.home.rooms) : null
  const r: Rect | null = venue ?? (id === 'home' && home ? {x0: Math.min(...home.map(q => q.x0)), x1: Math.max(...home.map(q => q.x1)), z0: Math.min(...home.map(q => q.z0)), z1: Math.max(...home.map(q => q.z1))} : id === 'school' ? h?.yard?.lot : id === 'pitch' ? h?.court?.lot : id === 'club-store' ? h?.shops?.club.lot : id === 'fanlife-store' ? h?.shops?.fanlife.lot : null) ?? null
  return r && Math.abs(mid(r).x - spot.x) < 60 && Math.abs(mid(r).z - spot.z) < 60 ? {at: mid(r), wide: Math.max(r.x1 - r.x0, (r.z1 - r.z0) * 0.8)} : {at: spot, wide: 0}
}
/** THE gate: a drawing says what a place is, so none is shown before the story has let him know of it (home is his) */
export const shown = (place: string | null, known: ((id: string) => boolean) | null): boolean => !known || !place || known(place)
/** every place he knows, drawn on its lot, the far ones first */
export function placesArt(level: Level, spots: readonly {id: string; place: string | null; x: number; z: number}[], known: ((id: string) => boolean) | null): PlaceArt[] {
  return spots.filter(s => hasArt(s.id) && shown(s.place, known)).map(s => { const l = lotAt(level, s.id, s), w = WIDE[idOf(s.id)] ?? 10; return placeArt(s.id, l.at, Math.max(0.9, Math.min(1.45, l.wide / w)))! }).sort((a, b) => a.c.y - b.c.y)
}
/** how much larger than life they stand: real close by, up to three times when the map draws back, gone past that (the marks take over) */
export const placeHold = (s: number): number => s < 1.5 ? 0 : Math.round(Math.max(1, Math.min(2, 3.6 / s)) * 4) / 4
