/**
 * LIFE · the street the city kit is judged on: 40 metres laid by the game's own grammar (look/cityFronts.ts), written as JSON for
 * street.py. Two places: `yard`, an alley between two old houses with a yard wall (the opening street's kind), and `row`, a
 * boulevard's fronts with shops.   npx tsx scripts/life/blender/city/street.ts <out.json>
 */
import {writeFileSync} from 'node:fs'
import {frontPieces, roofPieces, type Composed, type FrontTown, type FrontWall, type Manner, type Put} from '../../../../lib/life/rush-render/look/cityFronts'

type Side = 'n' | 's' | 'e' | 'w'   // s faces +z, the viewer
type House = {x0: number; x1: number; z0: number; z1: number; h: number; id: number; town?: FrontTown; manner?: Manner; main?: boolean; front: Side[]; side?: Side[]} & Composed
const puts: Record<string, Put[]> = {}, solids: Record<string, number[][]> = {}

function house(list: Put[], sol: number[][], q: House) {
  const c = {n: [q.x0, q.z0, q.x1, q.z0, 0, -1], s: [q.x0, q.z1, q.x1, q.z1, 0, 1], e: [q.x1, q.z0, q.x1, q.z1, 1, 0], w: [q.x0, q.z0, q.x0, q.z1, -1, 0]} as const
  const town = q.town ?? 'tlv'
  for (const [k, s] of [...q.front.map(v => [v, false] as const), ...(q.side ?? []).map(v => [v, true] as const)]) {
    const [ax, az, ex, ez, nx, nz] = c[k], w: FrontWall = {id: q.id * 7 + 'nsew'.indexOf(k), a: {x: ax, z: az}, e: {x: ex, z: ez}, nx, nz, L: Math.hypot(ex - ax, ez - az), h: q.h, main: !!q.main && !s, side: s, open: !s}
    const ref = frontPieces({...w, id: q.id * 7}, {town, year: 1989, ...q})[0]!
    list.push(...frontPieces(w, {town, year: 1989, ...q, wall: q.wall ?? ref.wall, paint: q.paint ?? ref.paint, wear: q.wear ?? ref.wear, ...(s ? {plan: undefined, ground: undefined} : {})}))
  }
  sol.push([q.x0, q.z0, q.x1, q.z1, q.h]); list.push(...roofPieces({id: q.id, x: (q.x0 + q.x1) / 2, z: (q.z0 + q.z1) / 2, h: q.h, r: Math.min(q.x1 - q.x0, q.z1 - q.z0) / 2, ry: 0}, town))
}
function at(m: string, x: number, z: number, ry = 0, s = 1, k: Partial<Put> = {}): Put { return {m, x, y: 0.1, z, ry, sx: s, sy: s, wall: '#b8ab95', paint: '#7d5231', wear: 0.66, u: 2, v: 0, lit: 0, ...k} }

{ // the yard
  const p: Put[] = puts.yard = [], s: number[][] = solids.yard = []
  house(p, s, {id: 3, x0: 2.4, x1: 12.6, z0: -20, z1: -9.8, h: 9.3, manner: 'jaffa', front: ['s'], side: ['w'], plan: 'WBS', ground: ['g_win', 'g_wood', 'g_win'], wear: 0.52})
  house(p, s, {id: 11, x0: -14, x1: -3.8, z0: -16.4, z1: -2.8, h: 9.3, manner: 'washday', front: ['e'], side: ['s'], main: true, plan: 'WXSW', ground: ['s_grocer', 'g_door', 'g_shutter', 'g_win']})
  house(p, s, {id: 5, x0: -13, x1: -3.2, z0: -30, z1: -17.6, h: 12.4, manner: 'rails', front: ['e'], side: ['s']})
  house(p, s, {id: 8, x0: 3.2, x1: 13, z0: -34, z1: -21.5, h: 12.4, manner: 'jaffa', front: ['w'], side: ['s']})
  house(p, s, {id: 13, x0: -8, x1: 5.6, z0: -58, z1: -46, h: 15.5, manner: 'block', front: ['s']})
  house(p, s, {id: 17, x0: -16, x1: -4.5, z0: -44, z1: -32, h: 9.3, manner: 'quiet', front: ['e'], side: ['s']})
  house(p, s, {id: 19, x0: 14, x1: 26, z0: -26, z1: -14, h: 9.3, manner: 'round', front: ['s'], side: ['w']})
  for (const [x, z] of [[2.7, -6.2], [6.1 + 0, -6.9]] as const) p.push(at('y_wall', x, z, 0, 1, {u: x + 3}))
  p.push(at('y_pier', 4.4, -6.2), at('y_wall', 9.5, -6.9, 0, 1, {u: 11}), at('y_wall', 1.0, -7.9, -Math.PI / 2, 1, {u: 5}), at('y_pier', 1.0, -6.2))
  p.push(at('d_boug', 12.0, -9.75), at('tree_young', 6.6, -8.4, 0.6, 0.8), at('d_climb', 11.2, -9.75), at('d_planter', -3.2, -8.2), at('tree_cypress', 1.8, -21, 0, 0.9), at('tree_palm', -5.6, -45, 0, 1.1), at('tree_ficus', 0.2, -43, 1, 0.9))
}
{ // the row: forty metres of a boulevard
  const p: Put[] = puts.row = [], s: number[][] = solids.row = []
  const white = {wall: '#efe9dd', paint: '#2f5a4a'}
  house(p, s, {id: 21, x0: -14.2, x1: -0.6, z0: -12, z1: 0, h: 12.4, manner: 'round', main: true, front: ['s'], side: ['e'], plan: 'rrRR', ground: ['g_shutter', 's_records', 'g_door', 'g_win'], ...white, wear: 0.42})
  house(p, s, {id: 23, x0: 2.4, x1: 12.6, z0: -12, z1: 0, h: 9.3, manner: 'round', main: true, front: ['s'], side: ['w', 'e'], plan: 'rrW', ground: ['s_cafe', 'g_win', 's_barber'], ...white, wear: 0.5})
  house(p, s, {id: 27, x0: -30, x1: -16.4, z0: -13, z1: 0, h: 12.4, manner: 'jaffa', main: true, front: ['s'], side: ['e']})
  house(p, s, {id: 29, x0: 14.8, x1: 28.4, z0: -13, z1: -0.4, h: 12.4, manner: 'rails', main: true, front: ['s'], side: ['w']})
  house(p, s, {id: 31, x0: 31, x1: 44, z0: -13, z1: 0, h: 15.5, manner: 'block', main: true, front: ['s'], side: ['w']})
  house(p, s, {id: 33, x0: -10, x1: 8, z0: -40, z1: -26, h: 18.6, manner: 'block', front: ['s']})
  for (const [i, x0, x1, h, m] of [[41, -34, -20.4, 12.4, 'quiet'], [43, -18, -4.4, 9.3, 'round'], [45, -2, 11.6, 12.4, 'rails'], [47, 14, 27.6, 9.3, 'jaffa'], [49, 30, 43.6, 15.5, 'round'], [51, 46, 60, 12.4, 'washday']] as const) house(p, s, {id: i, x0, x1, z0: 17.4, z1: 29, h, manner: m, main: true, front: ['n'], side: ['e', 'w']})
  house(p, s, {id: 53, x0: 62, x1: 74, z0: -8, z1: 24, h: 18.6, manner: 'block', front: ['w']}); for (const x of [-26, -10, 5, 20, 36]) p.push(at('tree_ficus', x, 14.6, x, 1))
  p.push({...at('g_arch', 0.9, -1.4), y: 0, wall: white.wall, sx: 0.9, wear: 0.4}, {...at('r_par', 0.9, -1.4), y: 3.1, sx: 0.9, wall: white.wall}, {...at('d_boug', 2.2, -1.2, 0, 1.1)}, at('d_planter', -6.4, 0.45), at('d_planter', 2.7, 0.45), at('d_planter', 6.0, 0.45), at('d_pot', 0.2, -1.0, 0, 1.4), {...at('d_pots', 1.2, -1.2), y: 3.4})
  p.push(at('tree_ficus', -8.4, 3.2, 0.4, 0.95), at('tree_ficus', 6.6, 3.2, 2.2), at('tree_ficus', 18, 3.1, 4), at('tree_ficus', -20, 3.1, 1.2), at('tree_palm', 30, -16, 0, 1.2), at('tree_ficus', 0.6, -20, 0, 1.1))
}
writeFileSync(process.argv[2]!, JSON.stringify({puts, solids}))
console.log(Object.entries(puts).map(([k, v]) => `${k} ${v.length}`).join(' · '))
