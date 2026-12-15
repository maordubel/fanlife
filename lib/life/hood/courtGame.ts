/**
 * LIFE · the hood — TO TWO, on the court (the owner's screenplay, 1:18–3:00: "go down for two against two, to two
 * goals"; the report §5: a skill, not a timer). Pure.
 *
 * He steps into the centre circle and the children make room: a game to two. Each ball that comes to him is a chance:
 * the aim swings on the glass, the press decides. In, and it is ours. Wide, and they break and it is theirs. Every
 * chance the swing is a little quicker. First to two. Nothing is spent, nothing is lost, he may walk off the lines at
 * any moment and the game simply stops; a first win is remembered by the children who saw it.
 */
import type {CourtPlan} from './places/court'

export const TO_TWO = {goals: 2, speed: 2.0, quicker: 0.35, zone: 0.4, fly: 0.75, rest: 1.5, circle: 2.3, /** a give-and-go: the ball is away this long, and the swing comes back this much slower */ back: 0.7, passSlow: 0.6} as const
export type CourtGame = {/** U16 · this chance went out to a teammate and comes back slower (one pass a chance) */ passed?: boolean; us: number; them: number; /** chances taken */ n: number; phase: 'aim' | 'fly' | 'done'; /** when this phase began */ t0: number; /** the ball in flight: ours and in, or theirs */ last: 'us' | 'them' | null}
export type CourtEvent = {k: 'goal'; side: 'us' | 'them'; us: number; them: number} | {k: 'full'; won: boolean; us: number; them: number}

export const WON_FLAG = 'court:won', WINS_FLAG = 'court:wins'
/** he is where a game begins: inside the centre circle */
export const inCircle = (c: CourtPlan, x: number, z: number): boolean => Math.hypot(c.centre.x - x, c.centre.z - z) < TO_TWO.circle
export const gameStart = (t: number): CourtGame => ({us: 0, them: 0, n: 0, phase: 'aim', t0: t, last: null})
const speedOf = (g: CourtGame) => (TO_TWO.speed + g.n * TO_TWO.quicker) * (g.passed ? TO_TWO.passSlow : 1)
/** the aim now, −1 … 1 (it starts wide), or null when no ball is at his feet */
export const gameAim = (g: CourtGame, t: number): number | null => g.phase === 'aim' && t >= g.t0 ? Math.cos((t - g.t0) * speedOf(g)) : null

/** U16 · Pass: the ball goes to a teammate and comes back (once a chance); the swing on the return is slower, a better look */
export function gamePass(g: CourtGame, t: number): CourtGame {
  if (g.phase !== 'aim' || g.passed || t < g.t0) return g
  return {...g, passed: true, t0: t + TO_TWO.back}
}

/** a press while the ball is his: the shot is away */
export function gamePress(g: CourtGame, t: number): CourtGame {
  const aim = gameAim(g, t); if (aim === null) return g
  return {...g, phase: 'fly', t0: t, n: g.n + 1, last: Math.abs(aim) < TO_TWO.zone ? 'us' : 'them'}
}
/** time passing: the ball lands, the score is said, the next ball comes or the game is over */
export function gameStep(g: CourtGame, t: number): {g: CourtGame; ev: CourtEvent[]} {
  if (g.phase !== 'fly' || t - g.t0 < TO_TWO.fly + TO_TWO.rest || !g.last) return {g, ev: []}
  const us = g.us + (g.last === 'us' ? 1 : 0), them = g.them + (g.last === 'them' ? 1 : 0), over = us >= TO_TWO.goals || them >= TO_TWO.goals
  const ev: CourtEvent[] = [{k: 'goal', side: g.last, us, them}]; if (over) ev.push({k: 'full', won: us > them, us, them})
  return {g: {...g, us, them, phase: over ? 'done' : 'aim', t0: t, passed: false}, ev}
}
/** where the ball is, for the picture: at his feet, on its way into the far goal, or broken away into ours */
export function gameBall(g: CourtGame, t: number, c: CourtPlan, me: {x: number; z: number}): {x: number; y: number; z: number} | null {
  if (g.phase === 'done') return null
  if (g.phase === 'aim') return t < g.t0 ? {x: c.centre.x + 1.2, y: 0.17, z: c.centre.z - 1.4} : {x: me.x + 0.35, y: 0.17, z: me.z}
  const k = Math.min(1, (t - g.t0) / TO_TWO.fly), to = g.last === 'us' ? {x: c.lines.x1, z: c.centre.z} : {x: c.lines.x0, z: c.centre.z + 0.4}
  const from = g.last === 'us' ? {x: me.x + 0.35, z: me.z} : {x: c.centre.x - 1.5, z: c.centre.z - 1}
  return {x: from.x + (to.x - from.x) * k, y: 0.17 + Math.sin(Math.PI * k) * (g.last === 'us' ? 0.5 : 0.2), z: from.z + (to.z - from.z) * k}
}
