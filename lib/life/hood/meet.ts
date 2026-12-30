/**
 * LIFE · the hood — MEETING SOMEBODY (rule life-first-minutes; owner, 25.12.2026: "placing and meetings with characters, scripted
 * and directed, with a full experience"). Pure.
 *
 * A meeting has three beats before the first line of the talk: he is BUSY with something of his own (`BUSINESS`), he SEES the boy
 * and calls him over with a line that belongs to this chapter and to no other (`CALLS`), and he STOPS as the boy arrives. Each call is
 * said once in a life (`meet:<chapter>:<who>`), so a street walked twice never says the same thing twice.
 */
export type Business = 'chip' | 'sweep' | 'count'
/** what each of the street's people is at when nobody needs him (Dad has his own table: district/dadTable.ts) */
export const BUSINESS: Readonly<Record<string, Business>> = {mate: 'chip', neighbour: 'sweep', kiosk: 'count'}
/** metres: he calls from `call`, never from right beside (`near`: the talk is there), stops at `stop`; not drawn at work past `drawn` */
export const MEET = {call: 12, near: 3.2, stop: 5, drawn: 55} as const

/** the chapter → who calls him in it, on his way to them */
export const CALLS: Readonly<Record<string, readonly string[]>> = {
  'open-wall': ['mate'], 'first-noise': ['mate', 'kiosk', 'neighbour'], 'six-short': ['kiosk', 'neighbour'], 'f02-colour': ['mate'], 'half-a-loaf': ['mate', 'kiosk'],
}
/** what is called in these is about the thing he has been sent for */
const AFTER_YES: ReadonlySet<string> = new Set(['first-noise', 'half-a-loaf'])
export const callKey = (mission: string, who: string): string => `hood.meet.${mission}.${who}`
export const meetFlag = (mission: string, who: string): string => `meet:${mission}:${who}`
export const callKeys = (): string[] => Object.entries(CALLS).flatMap(([m, ws]) => ws.map(w => callKey(m, w)))

/** who calls him now, or null: the nearest of this chapter's people he is coming to and has not been called by */
export function callsNow(o: {mission: string | null | undefined; /** he has said yes to it: what they call may be about it (“For the radio? Quick!” before Dad had said a word of a radio, 30.12.2026) */ taken?: boolean; me: {x: number; z: number}; people: readonly {id: string; x: number; z: number; gone?: boolean; beside?: boolean; from?: unknown}[]; flags: Readonly<Record<string, unknown>>; /** somebody is already speaking in the street */ busy: boolean}): {who: string; key: string; flag: string} | null {
  if (!o.mission || o.busy || (o.taken === false && AFTER_YES.has(o.mission))) return null
  let best: string | null = null, near = MEET.call as number
  for (const who of CALLS[o.mission] ?? []) { const p = o.people.find(q => q.id === who); if (!p || p.gone || p.beside || p.from || o.flags[meetFlag(o.mission, who)]) continue
    const d = Math.hypot(p.x - o.me.x, p.z - o.me.z); if (d < near && d > MEET.near) { near = d; best = who } }
  return best ? {who: best, key: callKey(o.mission, best), flag: meetFlag(o.mission, best)} : null
}

/** one chip of the ball: the foot goes through it, it goes up a metre and a bit, drops, bounces once and waits */
export const CHIP = {every: 2.3, hit: 0.24, up: 1.02, high: 1.25, back: 0.42} as const
export function chip(t: number): {y: number; z: number; kick: boolean; look: number; spin: number} {
  const u = ((t % CHIP.every) + CHIP.every) % CHIP.every, r = 0.11, a = u - CHIP.hit, b = a - CHIP.up
  const y = a <= 0 ? 0 : b <= 0 ? 4 * CHIP.high * (a / CHIP.up) * (1 - a / CHIP.up) : b < CHIP.back ? 4 * 0.2 * (b / CHIP.back) * (1 - b / CHIP.back) : 0
  return {y: r + y, z: 0.42, kick: u < 0.7, look: 0.42 - 0.5 * Math.min(1, y / CHIP.high), spin: -Math.max(0, Math.min(a, CHIP.up + CHIP.back)) * 7}
}
/** the broom's foot: long strokes across him, a step of it nearer and further */
export const sweep = (t: number): {x: number; z: number} => ({x: Math.sin(t * 2.3) * 0.27, z: 0.62 + Math.cos(t * 2.3) * 0.05})
