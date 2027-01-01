/**
 * LIFE · which pieces of the city kit stand on a wall (owner, 22.12.2026: "depth in the city and beautiful, inviting, truly
 * three-dimensional building fronts"). Pure: a wall in, a list of placed pieces out, the same for the same wall every time.
 * The pieces are Blender's (scripts/life/blender/city/geo.py), a bay wide (3.4 m) and a storey high (3.1 m); a wall is cut
 * into bays, each front has a manner (`Manner`) that says what stands in a column from the pavement to the roof, and two
 * neighbours never have the same manner, colours and wear. The drawing is cityKit.ts; Blender's street picture
 * (scripts/life/blender/city/street.py) is laid by this same file, so the picture and the game are one street.
 */
export const BAY = 3.4, STOREY = 3.1
/** the pieces that are the wall (one a bay and a storey), and those of them two bays wide */
const BASE = /^(?:t_|g_|s_|r_|a_(?!tent|ret))/, BASE2 = new Set(['t_bal2', 't_round'])
/** where a wall's own sheet of plaster starts, read back from one of its pieces */
export const sheetOf = (p: Put): {u: number; v: number} => (p.cell ? {u: p.u - (p.cell[0] + (BASE2.has(p.m) ? 1 : 0.5)) * BAY, v: p.v - p.cell[1] * STOREY} : {u: p.u, v: p.v})

/** a placed piece: `m` its name in the kit, standing at x, y, z, facing `ry` (its +z), stretched sx along the wall and sy up */
export type Put = {/** a loose piece that comes to the street later in his life: laid only once it is there */ when?: () => boolean; m: string; x: number; y: number; z: number; ry: number; sx: number; sy: number; flip?: boolean
  /** the plaster's colour, the paint of its shutters, doors and frames */ wall: string; paint: string
  /** how much of the plaster has gone, 0–1 */ wear: number
  /** metres along the front and up it, so the plaster runs on from bay to bay */ u: number; v: number
  /** the evening's window: 0 dark, 1 lit; 2 is an open shop, its lamps on by day as well */ lit: number
  /** a piece of the wall itself: its bay and its storey (the far picture of the wall is made of these) */ cell?: readonly [bay: number, storey: number]}

/** a wall seen from the street: from a to e, n its outward side */
export type FrontWall = {id: number; a: {x: number; z: number}; e: {x: number; z: number}; nx: number; nz: number; L: number; h: number
  /** a street with shops */ main: boolean
  /** the side of a house on an alley: windows and pipes, no balcony, no door */ side?: boolean
  /** a side with a yard outside it: it has its balconies, but no shop and no door */ yard?: boolean
  /** a metre or more of clear ground outside it: a balcony may stand out */ open?: boolean
  /** the foot of a wall that stands on something (the homes over a shop front), metres */ y0?: number
  /** a planted roof edge: pots, troughs and creepers between the pavement's eye and whoever lives behind them */ green?: boolean
  /** composed by hand: this wall's own columns and ground floor */ own?: Composed}
export type FrontTown = 'tlv' | 'ath'
export type Manner = 'round' | 'jaffa' | 'block' | 'rails' | 'quiet' | 'washday' | 'polyk' | 'marble'

const fract = (v: number) => v - Math.floor(v)
/** a number in 0–1 from a wall and a salt: the same wall, the same front, every visit */
export const dice = (id: number, salt: number) => fract(Math.sin(id * 12.9898 + salt * 78.233) * 43758.5453)
const pick = <T,>(l: readonly T[], id: number, salt: number): T => l[Math.floor(dice(id, salt) * l.length) % l.length]!

const LOOK: Record<Manner, {walls: string[]; paints: string[]; wear: [number, number]; roof: string}> = {
  // the White City: near white, green or brown trissim, plastered balconies that turn their corner
  round: {walls: ['#f1ebde', '#ece7dc', '#f4eedd'], paints: ['#2f5a4a', '#3d6f86', '#6d4a30'], wear: [0.28, 0.5], roof: 'r_par'},
  // Jaffa: ochre and sand, brown louvres, iron rails, the plaster going
  jaffa: {walls: ['#e6cfa6', '#e2c49b', '#ead9b8'], paints: ['#7d5231', '#6f4527', '#8a5d3a'], wear: [0.48, 0.68], roof: 'r_corn'},
  // the seventies' block on its columns: grey white, plastic shutters, closed balconies
  block: {walls: ['#e3ddd0', '#ddd9d0', '#e8dfcc'], paints: ['#e2dccb', '#d5cfbf', '#b9c0b6'], wear: [0.2, 0.38], roof: 'r_par'},
  rails: {walls: ['#efe1c4', '#e9dcc6', '#f0e6d2'], paints: ['#7a4f2d', '#3f7058', '#4a7f92'], wear: [0.36, 0.58], roof: 'r_rail'},
  quiet: {walls: ['#e6dcc9', '#ded6c8', '#ead8bb'], paints: ['#556b4d', '#7b5535', '#66777d'], wear: [0.42, 0.64], roof: 'r_par'},
  washday: {walls: ['#ead9bd', '#eee6d6', '#e3cfae'], paints: ['#7d5231', '#34705c', '#4d7c8e'], wear: [0.4, 0.6], roof: 'r_rail'},
  polyk: {walls: ['#efe9dc', '#e9e0cc', '#f2ead9', '#e6dfd4'], paints: ['#e5e0d4', '#cfc7b6', '#8a6a4c'], wear: [0.12, 0.3], roof: 'r_rail'},
  marble: {walls: ['#e8d9bb', '#ead2b4', '#efe5d2'], paints: ['#4f6a5b', '#6d7f8a', '#7a5638'], wear: [0.25, 0.45], roof: 'r_par'},
}
/** the coats a town's houses are painted in: each house takes the one its neighbours have not (cityKit.ts → house) */
export const COATS: Record<FrontTown, readonly string[]> = {
  tlv: ['#f4e9d2', '#ecc9bb', '#ebeae5', '#c6d9e0', '#efd9b2', '#dfe3d2', '#e6c3ab', '#f3efe6'],
  ath: ['#f3e8d0', '#ebebe7', '#efcfae', '#e8c8b4', '#cbdbe0', '#f1ece0', '#e6dcc2'],
}
/** how long ago the painters were here: a third of the houses are fresh, most are kept, one in five is going */
export const coatAge = (id: number): number => { const r = dice(id, 6), k = dice(id, 4); return r < 0.34 ? 0.04 + 0.1 * k : r < 0.8 ? 0.2 + 0.18 * k : 0.44 + 0.16 * k }
/** the coat of a house by its number, away from the coats round it: the first in its own order that stands nowhere near */
export function coatOf(id: number, town: FrontTown, near: readonly string[]): string {
  const l = COATS[town], at = Math.floor(dice(id, 2) * l.length), order = l.map((_, i) => l[(at + i * 3) % l.length]!)
  return order.find(c => !near.includes(c)) ?? order.reduce((a, c) => near.filter(q => q === c).length < near.filter(q => q === a).length ? c : a)
}
export const MANNERS: Record<FrontTown, readonly Manner[]> = {tlv: ['round', 'jaffa', 'rails', 'block', 'washday', 'quiet'], ath: ['polyk', 'marble', 'polyk', 'marble']}

/** what a column is, by manner and by how many bays the wall has. Two letters take two bays.
 *  W window · B iron balcony · L long iron balcony · R / r the round one, turning right / left · X short plastered balcony
 *  E closed balcony · S the stair (the door is under it) · s small window and pipes · K wide window · N bare wall · P polykatoikia bay · p the same with a window */
const PLAN: Record<Manner, Record<number, string[]>> = {
  round: {1: ['W'], 2: ['RR', 'WS'], 3: ['RRS', 'SRR'], 4: ['rrSW', 'WSRR'], 5: ['rrSRR'], 6: ['rrWSRR']},
  jaffa: {1: ['W', 'B'], 2: ['BS', 'WB'], 3: ['WBS', 'BSW'], 4: ['WBSW', 'BSWB'], 5: ['WBSBW'], 6: ['BWSBWB']},
  block: {1: ['K'], 2: ['ES', 'KE'], 3: ['ESE', 'KSE'], 4: ['ESKE', 'EKSE'], 5: ['EKSKE'], 6: ['EKSEKE']},
  rails: {1: ['B'], 2: ['LL'], 3: ['LLS', 'SLL'], 4: ['LLSW', 'BSLL'], 5: ['LLSLL'], 6: ['LLSWLL']},
  quiet: {1: ['W', 's'], 2: ['Ws', 'SW'], 3: ['WSW', 'sSW'], 4: ['WsSW', 'WSXW'], 5: ['WXSWs'], 6: ['WsWSWW']},
  washday: {1: ['X'], 2: ['LL', 'XS'], 3: ['XSX', 'LLS'], 4: ['XSLL', 'LLSX'], 5: ['LLSXW'], 6: ['LLSXLL']},
  polyk: {1: ['P'], 2: ['PP', 'Pp'], 3: ['PPp', 'pPP'], 4: ['PPpP', 'PpPP'], 5: ['PPpPP'], 6: ['PPpPPP']},
  marble: {1: ['A'], 2: ['BA', 'PP'], 3: ['ABA', 'PPA'], 4: ['ABBA', 'APPA'], 5: ['ABABA'], 6: ['ABAABA']},
}
const planOf = (m: Manner, n: number, id: number): string => n <= 6 ? pick(PLAN[m][n]!, id, 7) : pick(PLAN[m][4]!, id, 7) + planOf(m, n - 4, id + 1)

/** how many bays, and what each is stretched by: a bay stays a bay (2.9–4.2 m) */
export const baysOf = (L: number): number => Math.max(1, Math.round(L / BAY))
export const storeysOf = (h: number): number => Math.max(1, Math.round(h / STOREY))

/** whether a wall can carry the kit at all */
export const fitsKit = (w: {L: number; h: number}): boolean => w.L >= 0.3 && w.h >= 3

/** a front composed by hand, for the places the story looks at: its columns, its ground floor, its colours */
export type Composed = {plan?: string; ground?: readonly string[]; wall?: string; paint?: string; wear?: number; /** no cooling unit on it: it would hang before a sign */ bare?: true}

/** a workshop's wall (the garages and stores round old Bloomfield): iron shutters and gates to the street; at the back
 *  small windows, bars, a shutter and the bare wall between them, its upper floors a row of wide windows; grey and tired plaster */
export function workshopFront(id: number, L: number, h: number, street: boolean): Composed {
  const n = baysOf(L), fl = storeysOf(h), way = Math.floor(dice(id, 21) * n)
  const ground = Array.from({length: n}, (_, b) => { const r = dice(id, 40 + b * 3); return street ? b === way && n > 1 ? 'g_door2' : r < 0.72 ? 'g_shutter' : r < 0.84 ? 'g_bars' : 't_blank' : r < 0.36 ? 't_blank' : r < 0.62 ? 't_small' : r < 0.8 ? 'g_bars' : r < 0.93 ? 'g_shutter' : 'g_door2' })
  return {ground, ...(fl > 1 ? {plan: Array.from({length: n}, (_, b) => b % 9 === way % 9 ? 'S' : 'K').join('')} : {}), wall: pick(['#c4beb0', '#b9b6ac', '#cbbfa6', '#bdbab4', '#c6b59c'], Math.floor(id / 8), 22), paint: pick(['#5d7280', '#6b6f6c', '#7d4a38', '#4f6b5c', '#8a8d88'], Math.floor(id / 8), 23), wear: 0.62 + 0.24 * dice(id, 24)}
}

export function frontPieces(w: FrontWall, given: {town: FrontTown; year: number; manner?: Manner} & Composed): Put[] {
  const o = w.own ? {...given, ...w.own} : given
  const out: Put[] = []; if (!fitsKit(w)) return out
  const ath = o.town === 'ath', list = MANNERS[o.town], manner = o.manner ?? list[Math.floor(dice(w.id, 1) * list.length)]!, look = LOOK[manner]
  const n = baysOf(w.L), fl = storeysOf(w.h), sx = w.L / (n * BAY), sy = w.h / (fl * STOREY), ry = Math.atan2(w.nx, w.nz), tx = Math.cos(ry), tz = -Math.sin(ry)
  // the wall's left end as the street sees it: where +x of a piece starts
  const from = (w.e.x - w.a.x) * tx + (w.e.z - w.a.z) * tz >= 0 ? w.a : w.e
  const wall = o.wall ?? pick(look.walls, w.id, 2), paint = o.paint ?? pick(look.paints, w.id, 3), wear = o.wear ?? look.wear[0] + (look.wear[1] - look.wear[0]) * dice(w.id, 4)
  const lift = dice(w.id, 5) * 92, rise = dice(w.id, 8) * 61   // where this house starts in the plaster, so no two show the same patch
  const put = (m: string, bay: number, y: number, k: {out?: number; dx?: number; flip?: boolean; free?: boolean; s?: number; paint?: string; turn?: number} = {}) => {
    const d = (bay * BAY + (k.dx ?? 0)) * sx, q = k.out ?? 0
    out.push({m, x: from.x + tx * d + w.nx * q, y: y * sy + (w.y0 ?? 0), z: from.z + tz * d + w.nz * q, ry: ry + (k.turn ?? 0), sx: k.free ? k.s ?? 1 : sx, sy: k.free ? k.s ?? 1 : sy, flip: k.flip, wall, paint: k.paint ?? paint, wear, u: lift + bay * BAY, v: rise + y, lit: m[0] === 's' ? 2 : dice(w.id, 100 + out.length), ...(BASE.test(m) ? {cell: [Math.floor(bay - (BASE2.has(m) ? 0.5 : 0)), Math.round(y / STOREY)] as const} : {})})
  }
  const has = (salt: number, rate: number) => dice(w.id, salt) < rate
  // a sliver of a wall (a cut corner, a step in the plan): the same plaster, a pipe down it where there is room
  // (and the half metre beside a place's front: a balcony there hung its washing over the place's board)
  if (w.L < 2.3 && (!w.own || w.L < 0.9)) {
    for (let f = 0; f < fl; f++) put(w.L > 1.5 && !w.main ? 't_small' : 't_blank', 0.5, f * STOREY)
    put(look.roof, 0.5, fl * STOREY); if (w.L > 0.8) for (let f = 0; f < fl; f++) put('d_pipe', 0.5, f * STOREY, {dx: -1.2})
    return out
  }
  /* the side of a house: windows here and there, the pipes, a unit */
  if ((w.side && !w.yard) || w.open === false) {
    for (let f = 0; f < fl; f++) for (let b = 0; b < n; b++) { const r = dice(w.id, 11 + b * 3); put(r < 0.12 ? 't_blank' : r < 0.45 ? 't_small' : ath ? 'a_win' : f % 2 ? 't_shut' : 't_open', b + 0.5, f * STOREY) }
    // no bare wall beside him: bills at the height of a hand, a creeper, a cooling unit higher up
    for (let b = 0; b < n; b++) { const r = dice(w.id, 70 + b); if (r < 0.3) put(ath ? 'd_billsG' : 'd_bills', b, 1.15, {dx: 0.2, free: true, out: 0.01}); else if (r < 0.45) put('d_climb', b, 0, {free: true, out: 0.02}); if (fl > 1 && dice(w.id, 80 + b) < 0.4) put('d_ac', b + 0.5, STOREY + 0.2, {dx: 1.12, free: true}) }
    for (let b = 0; b < n; b++) put(manner === 'jaffa' ? 'r_par' : look.roof, b + 0.5, fl * STOREY)
    if (n > 1) put('d_cable', 0.5, 2.85)
    return out
  }
  const plan = o.plan?.length === n ? o.plan : planOf(manner, n, w.id), split = Math.max(0, Math.min(0.55, (o.year - 1986) / 26))
  const wins = ['t_open', 't_half', 't_open', 't_shut'], unit = (b: number, y: number, s: number) => { if (!o.bare && has(s, split)) put('d_ac', b, y, {dx: 1.12, free: true}) }
  /** what lives on a balcony: washing, plants, a rug over the wall. `depth` its rail, `wide` its half width, `iron` a rail or a plaster wall */
  const life = (b: number, y: number, depth: number, wide: number, iron: boolean, s: number) => {
    const r = dice(w.id, s)
    if (iron && r < 0.42) put(r < 0.26 ? 'd_wash' : 'd_sheets', b, y, {out: depth, dx: wide > 2 ? -1.4 : 0, free: true, s: wide > 2 ? 1 : 0.95})
    else if (r < 0.55) put(r < 0.48 ? 'd_rug2' : 'd_rug', b, y - (iron ? 0.02 : 0.07), {out: depth, dx: -wide * 0.4, free: true})
    else if (!iron && r < 0.8) put('d_vine', b, y + 0.93, {out: depth + 0.02, dx: wide * 0.45, free: true})
    if (has(s + 1, 0.88)) put(pick(['d_pots', 'd_pot', 'd_pots'], w.id, s + 2), b, y, {out: depth - 0.42, dx: wide * (has(s + 3, 0.5) ? 0.62 : -0.55), free: true})
    // somebody lives here: chairs and a small table, or the crate and the broom, at the other end from the pots
    const seat = dice(w.id, s + 6); if (iron && depth >= 1 && seat < 0.62) put(seat < 0.42 ? 'd_chairs' : 'd_store', b, y, {out: depth - 0.5, dx: -wide * (has(s + 3, 0.5) ? 0.45 : -0.45), free: true})
    if (iron && has(s + 4, 0.5)) put('d_trough', b, y + 0.62, {out: depth + 0.12, dx: wide * 0.5, free: true})
  }
  for (let b = 0; b < n; b++) {
    const c = plan[b]!, c2 = plan[b + 1], wide = 'LRr'.includes(c) && c === c2, at = b + (wide ? 1 : 0.5)
    for (let f = 1; f < fl; f++) {
      const y = f * STOREY, s = 200 + b * 40 + f * 7
      switch (c) {
        case 'R': put('t_round', at, y); life(at, y, 1.25, 2.4, false, s); break
        case 'r': put('t_round', at, y, {flip: true}); life(at, y, 1.25, 2.4, false, s); break
        case 'L': put('t_bal2', at, y); life(at, y, 1.1, 2.6, true, s); break
        case 'B': put('t_bal', at, y); life(at, y, 1.0, 1.1, true, s); break
        case 'X': put('t_box', at, y); life(at, y, 1.05, 1.1, false, s); break
        case 'E': if (f % 3 === 2 && has(s, 0.4)) { put('t_box', at, y); life(at, y, 1.05, 1.1, false, s) } else put('t_enc', at, y); unit(at, y - 0.8, s + 5); break
        case 'S': put('t_stair', at, y); break
        case 's': put('t_small', at, y); break
        case 'K': put(pick(['t_roll', 't_roll2', 't_roll3', 't_roll'], w.id, s + 8), at, y); unit(at, y + 0.25, s + 5); break
        case 'P': case 'p': {
          put(c === 'P' ? 'a_bal' : 'a_balw', at, y); const r = dice(w.id, s + 9); if (r < 0.34) put(r < 0.2 ? 'a_tentG' : 'a_tentR', at, y)
          if (r > 0.45) put(pick(['d_pots', 'd_pot', 'd_pots', 'd_trough'], w.id, s + 2), at, y + 0, {out: 1.05, dx: 0.9, free: true}); if (r > 0.3 && r < 0.62) put('d_chairs', at, y, {out: 0.62, dx: -0.75, free: true}); if (r > 0.8) put('d_wash', at, y, {out: 1.35, free: true, s: 0.95})
          if (!'Pp'.includes(plan[b - 1] ?? '-')) put('a_ret', b, y, {dx: 0.02}); if (!'Pp'.includes(c2 ?? '-')) put('a_ret', b + 1, y, {dx: -0.02}); unit(at, y + 0.02, s + 5); break }
        case 'N': put('t_blank', at, y); unit(at, y + 0.9, s + 5); break
        case 'A': put('a_win', at, y); unit(at, y + 0.1, s + 5); break
        default: put(wins[(f + b + Math.floor(dice(w.id, 9) * 4)) % 4]!, at, y); unit(at, y + 0.2, s + 5); if (has(s + 6, 0.4)) put('d_trough', at, y + 0.95, {out: 0.16, free: true})
      }
    }
    if (wide) b++
  }
  /* the ground floor: the door under the stair (or in the middle), shops where the street has them */
  const stair = plan.indexOf('S'), door = stair >= 0 ? stair : n > 2 ? 1 + Math.floor(dice(w.id, 13) * (n - 2)) : n === 2 ? 0 : -1, way = w.side ? -1 : door
  const shops = ath ? ['s_kafeneio', 's_fournos', 's_books', 's_panto', 'g_shutter'] : ['s_records', 's_cafe', 's_grocer', 's_barber', 'g_shutter'], first = Math.floor(dice(w.id, 14) * shops.length)
  for (let b = 0; b < n; b++) {
    const set = o.ground?.[b]; if (set) { put(set, b + 0.5, 0)
      // (a workshop's bare bay is lived beside too: bills, a creeper, the rain's pipe; the grey box by the ground, 24.12.2026)
      if (w.own && w.y0) { if (set !== 't_blank') put('d_ac', b + 0.5, 0.75, {dx: 1.12, free: true}) }
      else if (w.own && set === 't_blank') { const r = dice(w.id, 90 + b); if (r < 0.4 && w.L > 1.6) put(ath ? 'd_billsG' : 'd_bills', b, 1.15, {dx: 0.3, free: true, out: 0.012}); else if (r < 0.7) put('d_climb', b, 0, {free: true, out: 0.02}); else put('d_pipe', b + 0.5, 0, {dx: 1.1}) }
      continue }
    if (b === way) { put(ath ? 'a_door' : manner === 'jaffa' || manner === 'quiet' ? 'g_wood' : manner === 'round' || manner === 'rails' ? 'g_door' : 'g_door2', b + 0.5, 0); continue }
    if (w.main) { put(shops[(first + b * 2) % shops.length]!, b + 0.5, 0, {paint: pick(['#7a2f33', '#2f5a4a', '#3c5468', '#6d4a30'], w.id, 15 + b)}); continue }
    // a side street has its grocer or its barber too, one to a house here and there
    if (!w.side && !w.own && n > 2 && b === (way === 0 ? n - 1 : 0) && has(52, 0.4)) { put(shops[first === 4 ? 0 : first]!, b + 0.5, 0, {paint: pick(['#7a2f33', '#2f5a4a', '#3c5468', '#6d4a30'], w.id, 15 + b)}); continue }
    if (manner === 'block' && fl >= 3) { put('g_pil', b + 0.5, 0); continue }
    const r = dice(w.id, 30 + b * 3); put(r < 0.45 ? 'g_win' : r < 0.72 ? 'g_bars' : r < 0.84 ? 'g_shutter' : r < 0.92 && n > 2 ? 'g_arch' : 'g_win', b + 0.5, 0)
    if (r >= 0.72 && has(33 + b * 3, 0.7)) put(ath ? 'd_billsG' : 'd_bills', b + 1, 1.15, {free: true, out: 0.012, s: 0.8})
    if (r < 0.45 && has(31 + b * 3, 0.4)) put('d_planter', b, 0, {out: 0.42, dx: 0.35, free: true})
  }
  if (!w.own && (manner === 'jaffa' || manner === 'washday' ? has(50, 0.4) : has(50, 0.16))) put('d_boug', dice(w.id, 51) < 0.5 ? 0.12 : n - 0.12, 0, {free: true, out: 0.02})
  for (let b = 0; b < n; b++) { put(look.roof, b + 0.5, fl * STOREY); if (!'EPp'.includes(plan[b]!)) put('d_cable', b + 0.5, 2.92) }
  // the plants of a roof: on a front that has them, and on one Athens block in ten
  if (w.green || ath && !w.own && manner === 'polyk' && fl > 3 && has(55, 0.1)) for (let b = 0; b < n; b++) {
    // (each turned its own way: far off a plant is two cards, and side by side they all hid their edge from the same eye)
    const top = fl * STOREY, turn = (k: number) => 0.55 + 0.5 * dice(w.id, 57 + b * 5 + k); for (const [k, dx] of [-1.3, -0.45, 0.45, 1.3].entries()) put('d_planter', b + 0.5, top + 0.28, {out: -0.5, dx, free: true, s: 0.95 + 0.3 * dice(w.id, 58 + b * 5 + k), turn: turn(k)})
    put('d_trough', b + 0.5, top + 0.72, {out: -0.02, dx: -0.4, free: true}); put('d_vine', b + 0.5, top + 0.86, {out: 0.1, dx: has(56 + b, 0.5) ? 0.9 : -1, free: true, s: 0.8})
  }
  if (!w.own) for (let f = 0; f < fl; f++) put('d_pipe', n, f * STOREY, {dx: -0.16})
  return out
}

/** what stands on a roof: the sun boilers and the aerials (Tel Aviv), tanks and washing, the stair's head */
export function roofPieces(r: {id: number; x: number; z: number; h: number; r: number; ry: number}, town: FrontTown, year = 1990): Put[] {
  const out: Put[] = [], base = {wall: '#e6dfd0', paint: '#8a6a48', wear: 0.3, u: 3, v: 0, lit: 0, sx: 1, sy: 1}
  if (r.r < 2.4) return out
  const c = Math.cos(r.ry), s = Math.sin(r.ry), put = (m: string, u: number, v: number, turn = 0) => out.push({...base, m, x: r.x + c * u + s * v, y: r.h, z: r.z - s * u + c * v, ry: r.ry + turn})
  const k = Math.max(0, r.r - 1.7)
  // the sun boiler: one house in twenty in 1967, most of them once the law of 1980 had put one on every new roof
  const sun = town === 'tlv' ? Math.min(0.9, Math.max(0.05, 0.05 + (year - 1967) * 0.037)) : Math.min(0.35, Math.max(0, (year - 1974) * 0.03))
  if (r.r > 3.4) put('r_hut', -k * 0.35, k * 0.1, dice(r.id, 60) < 0.5 ? 0 : Math.PI)
  if (dice(r.id, 61) < sun) put('r_solar', k * 0.6, k * 0.55, 0.1)
  if (dice(r.id, 62) < sun * 0.5 && r.r > 4) put('r_solar', k * 0.62, -k * 0.35, -0.08)
  if (dice(r.id, 63) < 0.4) put('r_tank', -k * 0.7, -k * 0.7)
  if (dice(r.id, 64) < 0.85) put('r_aerial', k * 0.2, k * 0.85, dice(r.id, 65) * 3)
  if (dice(r.id, 66) < 0.5) put('r_aerial', -k * 0.8, k * 0.7, dice(r.id, 67) * 3)
  if (dice(r.id, 68) < 0.4 && r.r > 4) put('r_wash', 0, k * 0.75, 0.05)
  return out
}
