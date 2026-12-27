/**
 * LIFE · the hood — GUIDANCE: how he finds the way on without being walked there (owner, 08.12.2026: "It must be very
 * clear how you can continue. Not over-explained: keep the open-world feeling, but give direction and tips"). Pure.
 *
 *   · the person with something for him wears a soft light over them, and a glow at the edge of the glass when they
 *     are off it (the host draws both; nothing is accepted for him: rule life-a-quest-starts-by-his-own-act);
 *   · LOST: no progress for `GUIDE.lost` seconds (nothing done, no closer) → the marks on the ground lead him on;
 *   · TIPS: no progress for `GUIDE.tip` seconds → one line in the world's voice, never a card. The second tip puts the
 *     way on the map and the glass. At most `GUIDE.tips`; any progress starts the count again. Settings can turn them off;
 *   · WHAT NOW: a tap on the objective says the next step in one line.
 * Progress is a change of what he is doing (a step done, a mission taken or finished) or getting 4 m nearer.
 */

export const GUIDE = {lost: 25, tip: 40, again: 30, tips: 2, nearer: 4, call: 14} as const

export type Guide = {/** seconds of play */ t: number; key: string; best: number; since: number; tips: number; lastTip: number; called: string | null}
export const newGuide = (): Guide => ({t: 0, key: '', best: Infinity, since: 0, tips: 0, lastTip: -1e9, called: null})

export type GuideEv = {k: 'lost'} | {k: 'tip'; n: number} | {k: 'call'}

/**
 * The clock moves `dt` seconds. `key` is what he is doing (open mission, step, missions done); `d` is how far the thing
 * he is after is, or null when there is nothing to find; `near` is the person who has something for him, when they are
 * within calling distance. Only playing time counts.
 */
export function guideStep(g: Guide, o: {dt: number; key: string; d: number | null; tips: boolean; near: string | null}): {g: Guide; ev: GuideEv[]} {
  const t = g.t + o.dt, ev: GuideEv[] = []
  let {best, since, tips, lastTip, called} = g
  if (o.key !== g.key) { best = o.d ?? Infinity; since = t; tips = 0; lastTip = -1e9; called = null }
  else if (o.d !== null && o.d < best - GUIDE.nearer) { best = o.d; since = t }
  const idle = t - since, was = g.t - g.since
  if (o.d !== null && idle >= GUIDE.lost && (o.key !== g.key || was < GUIDE.lost)) ev.push({k: 'lost'})
  if (o.tips && o.d !== null && tips < GUIDE.tips && idle >= GUIDE.tip && t - lastTip >= GUIDE.again) { tips++; lastTip = t; ev.push({k: 'tip', n: tips}) }
  // the one with something for him calls him over, once for each thing he has (the open-world way: he hears it)
  if (o.near && called !== o.near + o.key) { called = o.near + o.key; ev.push({k: 'call'}) }
  return {g: {t, key: o.key, best, since, tips, lastTip, called}, ev}
}

/** he has gone without progress long enough for the marks on the ground to lead him */
export const isLost = (g: Guide): boolean => g.t - g.since >= GUIDE.lost

/**
 * The tip, in the world's voice: the first says where the person is, the second gives him the way (the host marks it).
 * `who`/`place` are names; with no person (a step to a place) the place alone.
 */
export function tipKey(n: number, o: {who: string | null; place: string | null}): {key: string; vars: Record<string, string>} {
  if (n >= 2) return {key: 'guide.tip.way', vars: {}}
  if (o.who && o.place) return {key: 'guide.tip.who', vars: {who: o.who, place: o.place}}
  if (o.place) return {key: 'guide.tip.place', vars: {place: o.place}}
  return {key: 'guide.tip.way', vars: {}}
}

/** WHAT NOW, in one line: the open step, else the person with the next thing and where they are, else the street is his */
export function whatNow(o: {step: string | null; who: string | null; place: string | null; dist: number | null}): {key: string; vars: Record<string, string>} {
  const m = o.dist === null ? '' : String(Math.round(o.dist))
  if (o.step) return {key: m ? 'guide.now.step' : 'guide.now.step.here', vars: {step: o.step, m}}
  if (o.who) return {key: o.place ? 'guide.now.who' : 'guide.now.who.near', vars: {who: o.who, place: o.place ?? '', m}}
  return {key: 'guide.now.free', vars: {}}
}

/**
 * Where on the glass the edge glow sits for a point that is off it: on the frame, in its direction from the middle
 * (`p` is the projected point, `behind` when it is behind the lens). Null when it is on the glass with room to spare.
 */
export function edgeAt(p: {x: number; y: number; behind: boolean}, w: number, h: number, pad = 28): {x: number; y: number; angle: number} | null {
  const cx = w / 2, cy = h / 2
  let dx = p.x - cx, dy = p.y - cy
  if (p.behind) { dx = -dx; dy = -dy; if (Math.abs(dy) < 1 && Math.abs(dx) < 1) dy = 1 }
  else if (p.x > pad && p.x < w - pad && p.y > pad && p.y < h - pad) return null
  // a point behind him is shown at the bottom edge's side (what is behind is "turn round")
  if (p.behind) dy = Math.abs(dy) + h
  const sx = (cx - pad) / Math.max(1e-6, Math.abs(dx)), sy = (cy - pad) / Math.max(1e-6, Math.abs(dy)), s = Math.min(sx, sy)
  return {x: cx + dx * s, y: cy + dy * s, angle: Math.atan2(dx, -dy)}
}
/**
 * The pointer for a thing off the glass: at the side he has to turn to, above the thumbs and never on the boy himself,
 * turned the very way the compass in the mission's card is (one bearing: `yaw` is the lens's own). (dx, dz): from him to it.
 */
export function sideOf(dx: number, dz: number, yaw: number, w: number, h: number): {x: number; y: number; angle: number} {
  const angle = -Math.atan2(Math.sin(Math.atan2(dx, dz) - yaw), Math.cos(Math.atan2(dx, dz) - yaw)), back = (1 - Math.cos(angle)) / 2
  return {x: Math.sin(angle) < 0 ? 48 : w - 48, y: h * (0.32 + 0.16 * back), angle}
}
