/**
 * LIFE · the hood — THE CUTS OF THE FIRST DAY (rule life-the-day-leads-to-the-game; owner, 30.12.2026: "smart cuts, for the air,
 * the tension and the drama, told in pictures"). The hours between its three scenes do not simply go by: they pull. Pure.
 *
 * `later-pocket`, morning into afternoon: his father turns the one ticket over, puts it away, and his hand stays on it; then,
 * from down on the pavement, scarves go past him, all of them one way, and he does not move.
 * `later-gone`, afternoon into evening: the last of them walk off up the street, and the SAME picture again with nobody in it, the
 * light going down over it; and up to the windows, where the voice comes from. The next picture is the radio.
 */
import {laterAt} from './dayTurn'
import {heightOf} from './family-kit'
import type {Film, FilmActor, FilmCam, Geo, Shot, V} from './film'
import {hand} from './team-turns'
import {add, at3, ease, faceTo, mix, tallOf} from './triumph'

export const DAY_CUTS = ['later-pocket', 'later-gone'] as const
export type DayCutId = (typeof DAY_CUTS)[number]
export const isDayCut = (id: string): id is DayCutId => (DAY_CUTS as readonly string[]).includes(id)
/** the cut that brings him to this piece of the day (first-day.ts) */
export const cutInto = (scene: string | null | undefined): DayCutId | null => (scene === 'first-noise' ? 'later-pocket' : scene === 'open-radio' ? 'later-gone' : null)
/** the look its line is said over: the hand that stays, the street with nobody in it */
export const DAY_CUT_SAYS = 1

type P3 = {x: number; y: number; z: number}
const lerp3 = (a: P3, b: P3, k: number): P3 => ({x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), z: mix(a.z, b.z, k)})
const lens = (p: P3, l: P3, fov: number): FilmCam => ({...p, lx: l.x, ly: l.y, lz: l.z, fov, near: 0.05})
const from = (g: Geo) => g.hours?.from
const pass = (a: number, b: number) => (k: number, g: Geo) => (g.hours ? laterAt(g.hours, Math.max(0, Math.min(1, (k - a) / (b - a)))) : undefined)
/** the three in the club's colours and his own age between them: enough to be everybody */
const FOLK = ['man:0', 'pal:0', 'man:1', 'man:2', 'pal:1'] as const

/* ── the pocket ── */
const DAD = 2.1, dadAt = (g: Geo): V => add(g.H, g.d, DAD)
/** he stands half to the lens and half to the boy */
const dadLooks = (g: Geo): number => { const x = g.a.x * 0.75 - g.d.x * 0.6, z = g.a.z * 0.75 - g.d.z * 0.6; return Math.atan2(x, z) }
/** the pocket over his heart: the hand that stays on it is in every picture of him, near and far (at his hip it hung beside the pocket the line spoke of, 30.12.2026) */
const POCKET = (g: Geo): P3 => hand(dadAt(g), dadLooks(g), 0.15, -0.05, 0.735 * 1.78), UP = (g: Geo): P3 => hand(dadAt(g), dadLooks(g), 0.33, 0.05, 0.71 * 1.78)
const boy = (g: Geo): FilmActor => ({...g.H, face: faceTo(g.H, dadAt(g)), pose: {mood: 'neutral', look: at3(dadAt(g), 1.2)}})
const dad = (g: Geo, at: P3, look: P3 | null): FilmActor => ({...dadAt(g), face: dadLooks(g), pose: {mood: 'worried', handR: at, grip: at.y > 0.725 * 1.78 ? 0.12 : 0.7, palm: true, hang: 0.7, look, ...(look ? {} : {lookDown: 0.2})}})
const ticket = (at: P3) => ({id: 'ticket' as const, up: 0, at, held: true as const})
/** they go by behind his father, along the road, all of them one way */
const ROAD = 4.1
const goBy = (g: Geo, sec: number): (FilmActor & {who: string})[] => FOLK.map((who, i) => { const p = add(add(g.H, g.d, ROAD + 0.55 * (i % 2)), g.a, -0.9 - 0.8 * i + 1.75 * sec)
  return {who, ...p, face: Math.atan2(g.a.x, g.a.z), crowd: true as const, pose: {mood: i % 2 ? 'smile' as const : 'neutral' as const, speed: 1.75}} })
const POCKET_CUT: readonly Shot[] = [
  {dur: 2, lens: 'dolly', clock: (_k, g) => from(g), at: (k, g) => { const e = ease(k), p = add(add(g.H, g.d, mix(-1.45, -0.75, e)), g.a, mix(0.5, 0.95, e)), l = lerp3(at3(dadAt(g), 1.2), UP(g), e)
    return {cam: lens({x: p.x, y: mix(1.15 * tallOf(g), 1.4, e), z: p.z}, l, g.tall ? mix(54, 44, e) : mix(40, 32, e)), hero: boy(g), other: dad(g, UP(g), UP(g)), thing: ticket(UP(g))} }},
  // he puts it away, and the hand stays where it is while the morning goes
  {dur: 2.5, lens: 'close', cue: 'page', clock: pass(0.45, 1.6), at: (k, g) => { const go = ease((k - 0.12) / 0.34), e = ease(k), h = lerp3(UP(g), POCKET(g), go), c = add(add(dadAt(g), g.a, mix(1.35, 1.2, e)), g.d, mix(-0.75, -0.62, e))
    return {cam: lens({x: c.x, y: mix(1.32, 1.12, e), z: c.z}, {...h, y: h.y + 0.02}, 34), hero: boy(g), other: dad(g, h, k < 0.5 ? h : null), thing: k < 0.42 ? ticket(h) : null} }},
  // from the pavement: scarves, all one way, and he has not moved
  {dur: 2.3, lens: 'close', cue: 'murmur', clock: pass(-0.886, 0.96), at: (k, g) => { const e = ease(k), c = add(add(dadAt(g), g.d, mix(-1.75, -1.6, e)), g.a, mix(0.62, 0.5, e)), l = add(add(dadAt(g), g.d, 0.6), g.a, 0.12)
    return {cam: lens({x: c.x, y: mix(0.62, 0.7, e), z: c.z}, {...l, y: mix(1.0, 1.06, e)}, g.tall ? 52 : 40), hero: {...add(g.H, g.a, -0.9), face: faceTo(g.H, dadAt(g)), pose: {mood: 'neutral', look: at3(add(g.H, g.d, ROAD), 1.3)}}, other: dad(g, POCKET(g), at3(add(add(g.H, g.d, ROAD), g.a, 2.5), 1.5)), more: goBy(g, k * 2.3)} }},
  {dur: 1, lens: 'match', street: true, clock: (_k, g) => g.hours?.to, at: (_k, g) => ({cam: lens(at3(add(g.H, g.d, -3), 2), at3(add(g.H, g.d, 4), 1.1), 50), hero: boy(g), other: dad(g, POCKET(g), null)})},
]

/* ── the street that empties ── */
const BESIDE = 0.95, home = (g: Geo): V => add(g.H, g.a, BESIDE)
const watch = (g: Geo, w: number): Pick<ReturnType<Shot['at']>, 'hero' | 'other'> => { const f = Math.atan2(g.d.x, g.d.z), up = at3(add(g.H, g.d, 9), 1.4 + w)
  return {hero: {...g.H, face: f, pose: {mood: 'neutral', look: up}}, other: {...home(g), face: f, pose: {mood: 'neutral', look: up}}} }
/** the one lens of all of it: low behind the two of them, up the street */
const behind = (g: Geo, k: number, up = 0): FilmCam => { const p = add(add(g.H, g.a, BESIDE / 2), g.d, mix(-3.9, -3.5, k)), l = add(add(g.H, g.a, BESIDE / 2), g.d, 9); return lens({x: p.x, y: mix(1.0, 1.06, k), z: p.z}, {x: l.x, y: mix(1.35, 7.4, up), z: l.z}, g.tall ? 58 : 44) }
const AWAY: readonly (readonly [number, number])[] = [[2.6, -0.08], [3.6, 0.32], [4.2, -0.3], [5, 0.12], [5.7, -0.34]]
const leave = (g: Geo, sec: number): (FilmActor & {who: string})[] => [...FOLK.slice(0, 4), 'neighbour'].map((who, i) => { const [n, s] = AWAY[i === 4 ? 0 : i + 1]!, p = add(add(g.H, g.d, n + 1.35 * sec), g.a, s + BESIDE / 2)
  return {who, ...p, face: Math.atan2(g.d.x, g.d.z), ...(who === 'neighbour' ? {} : {crowd: true as const}), pose: {mood: 'smile' as const, speed: 1.35, ...(who === 'neighbour' && sec > 0.4 ? {handR: hand(p, Math.atan2(g.d.x, g.d.z), 0.05, 0.26, 1.12 * heightOf('neighbour', g))} : {})}} })
const GONE_CUT: readonly Shot[] = [
  {dur: 2.4, lens: 'dolly', glide: true, cue: 'murmur', clock: (_k, g) => from(g), at: (k, g) => ({cam: behind(g, 0.5 * k), ...watch(g, 0), more: leave(g, k * 2.4)})},
  // the same picture, and nobody: only the light moves
  {dur: 2.6, lens: 'match', clock: pass(0.06, 1.25), at: (k, g) => ({cam: behind(g, 0.5 + 0.25 * k), ...watch(g, 0)})},
  {dur: 2.2, lens: 'match', cue: 'radio', clock: pass(-3.4, 0.9), at: (k, g) => { const e = ease((k - 0.05) / 0.8); return {cam: behind(g, 0.75 + 0.25 * k, e), ...watch(g, 4 * e)} }},
]
const film = (shots: readonly Shot[]): Film => ({kind: 'bridge', with: 'dad', after: null, shots: [...shots]})
export const DAY_CUT_FILMS: Readonly<Record<DayCutId, Film>> = {'later-pocket': film(POCKET_CUT), 'later-gone': film(GONE_CUT)}

/** where it may be played: here, or beside his father's table when he has wandered off, or stands with the table before the lens */
export function dayCutPlace(id: DayCutId, hero: V, heading: number, table: V | null, stands: (x: number, z: number) => boolean): {hero: V; at: V; toward: V} | null {
  const free = (x: number, z: number) => stands(x, z) && (!table || Math.hypot(x - table.x, z - table.z) > 1.4), near = !table || Math.hypot(hero.x - table.x, hero.z - table.z) < 9
  const here = near && (!table || free(hero.x, hero.z)) ? dayCutRoom(id, hero, heading, free) : null; if (here) return {hero, ...here}
  if (table) for (const r of [2.2, 3, 4, 5.2, 6.6]) for (let i = 0; i < 16; i++) { const a = heading + i * Math.PI / 8, p = {x: table.x + Math.sin(a) * r, z: table.z + Math.cos(a) * r}
    if (!free(p.x, p.z)) continue
    const room = dayCutRoom(id, p, a, free); if (room) return {hero: p, ...room} }
  return null
}
/** ground for it: up the street ahead of him and across it, and for the lens; which way it lies, or null */
export function dayCutRoom(id: DayCutId, hero: V, heading: number, stands: (x: number, z: number) => boolean): {at: V; toward: V} | null {
  const ok = (o: V, u: V, n: readonly number[]) => n.every(q => { const p = add(o, u, q); return stands(p.x, p.z) })
  for (let i = 0; i < 24; i++) { const turn = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 12, d = {x: Math.sin(heading + turn), z: Math.cos(heading + turn)}
    for (const s of [1, -1]) { const a = {x: -d.z * s, z: d.x * s}
      if (id === 'later-gone' ? ok(hero, d, [-3.9, -2.4, -1.2, 1.5, 3, 4.5, 6, 7.5, 9]) && ok(add(hero, a, BESIDE), d, [-2.4, 0, 2, 4, 6]) && ok(add(hero, a, -0.4), d, [3, 5])
        : ok(hero, d, [-1.45, -0.7, 0.8, 1.5, DAD]) && ok(add(hero, d, DAD), a, [0.6, 1.35]) && ok(add(hero, d, 0.4), a, [0.6, 0.95]) && ok(add(hero, d, ROAD), a, [-4, -3, -2, -1, 0, 1, 2, 3]) && ok(add(hero, a, -0.9), d, [0]))
        return {at: add(hero, d, 3), toward: add(hero, a, 10)} } }
  return null
}
