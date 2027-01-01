/**
 * LIFE · Athens — A CLUB'S LIFE ON THE ONE MAP (owner, 31.12.2026: "in the end these three clubs use the same map structure,
 * each by the places that suit it and by its club's colours"). The streets, houses, greens, squares and the sea of a quarter
 * are kept once (public/life/city/athens/<quarter>.json). A club adds only what is its own (public/life/city/<club>.json,
 * scripts/life/city/athens-clubs.ts): his home, the walk to the ground, the rooms at their real doors and the bus. The two
 * are laid together here, in the frame the game walks in: home at the origin, the ground up −z. Pure.
 */
import {inPoly, nearestOn, type District, type DRoom} from './build'
import type {QuarterId} from './quarters'

type V = {x: number; z: number}
/** a club's own sheet over a quarter */
export type ClubSheet = Pick<District, 'club' | 'name' | 'turn' | 'origin' | 'bounds' | 'marks' | 'skyline' | 'bus'> & {route: V[]; rooms: DRoom[]; quarter: QuarterId
  /** the paved ground round his stadium, where the map draws it as open land and no way */ apron?: District['streets']
  /** from the quarter's metres to the club's: x' = c·x + s·z + dx, z' = −s·x + c·z + dz */ frame: {c: number; s: number; dx: number; dz: number}}
/** the file a club's street is read from: its own district whole, or its sheet laid over the quarter it names */
export const laid = (file: District | ClubSheet, read: (quarter: QuarterId) => District): District => isSheet(file) ? layClub(file, read(file.quarter)) : file
export const isSheet = (d: unknown): d is ClubSheet => !!d && typeof d === 'object' && 'quarter' in d && 'frame' in d

/** how far either side of his walk the quarter is kept: a device holds the streets he can live in, not the whole port */
export const CLUB_REACH = 330

const r1 = (v: number) => Math.round(v * 10) / 10
export function layClub(sheet: ClubSheet, quarter: District): District {
  const {c, s, dx, dz} = sheet.frame, T = (q: V): V => ({x: r1(q.x * c + q.z * s + dx), z: r1(-q.x * s + q.z * c + dz)}), P = (p: readonly V[]) => p.map(T)
  const near = (p: readonly V[], r = CLUB_REACH) => p.some((q, i) => { const n = p[i + 1]; return nearestOn(sheet.route, q).d < r || (!!n && nearestOn(sheet.route, {x: (q.x + n.x) / 2, z: (q.z + n.z) / 2}).d < r) })
  const kept = <T extends {p: V[]}>(l: readonly T[], r?: number): T[] => l.flatMap(o => { const p = P(o.p); return near(p, r) ? [{...o, p}] : [] })
  const {frame: _frame, apron = [], ...own} = sheet, ground = quarter.groundShape ? P(quarter.groundShape) : null
  // the ground is drawn by its year (look/rivalOutside.ts): the map's own block of it is not a house as well
  const stands = (b: {p: V[]}) => !ground || !inPoly(ground, {x: b.p.reduce((a, q) => a + q.x, 0) / b.p.length, z: b.p.reduce((a, q) => a + q.z, 0) / b.p.length})
  return {licence: quarter.licence, fetched: quarter.fetched, ...own,
    streets: [...kept(quarter.streets), ...apron], buildings: kept(quarter.buildings).filter(stands), green: kept(quarter.green), signals: quarter.signals.map(T).filter(q => near([q])),
    squares: kept(quarter.squares ?? []), coast: (quarter.coast ?? []).map(P), groundShape: ground,
    ...(quarter.sea ? {sea: {water: quarter.sea.water.map(P), islands: quarter.sea.islands.map(P)}} : {})}
}
