/**
 * LIFE · the hood — THE PACE (owner round, 30.11.2026: "the first time at the ground is fetching tickets"; the audit's
 * R1, R6, R12: a walk is played WITH somebody, not past them). Pure.
 *
 * He walks to a place with somebody slower than him: Dad's hand when he is small, Dad's knees when Dad is old, his own
 * little one at the end. The gap between them is the whole game. Walk their speed and it stays shut; run on and it
 * opens: past `far` for a few seconds they are falling behind (the HUD says so), past `lost` they have stopped and he
 * has to walk back for them. At a crossing the one button is "take hand": pressed beside them it holds, and a crossing
 * walked without it was rushed. Where they point at a place, standing still for a moment is sharing it.
 *
 * There is no clock and nothing is lost: arriving together is clean, arriving after a lost moment or a rushed crossing
 * is a partial, and a partial is a flag the next line is pitched to, never a mark against him.
 */
export const PACE = {near: 2.2, far: 6, lost: 11, grace: 4, hand: 1.6, wait: 1.2, point: 3, still: 0.25} as const
/** who walks with him, and how fast they go (metres a second) */
export type PaceWho = 'dad' | 'old' | 'child'
export const PACE_SPEED: Readonly<Record<PaceWho, number>> = {dad: 1.6, old: 1.1, child: 1.6}

export type Pace = {
  who: PaceWho
  /** seconds walked */
  t: number
  /** how far ahead of them he is, in metres (never behind: they wait a step off his shoulder) */
  gap: number
  /** seconds the gap has been past `far`, and whether the HUD has said so */
  lagFor: number; lagging: boolean
  /** they have stopped and wait for him to come back */
  away: boolean
  /** in a crossing now, and whether the hand was taken in it */
  crossing: boolean; hand: boolean
  /** seconds left to stop where they pointed, or 0 */
  pointFor: number
  lost: number; rushed: number; held: number; shared: number
  over: boolean
}
export type PaceEvent =
  | {k: 'lag'} | {k: 'lost'; n: number} | {k: 'found'} | {k: 'hand'; n: number} | {k: 'rushed'; n: number}
  | {k: 'point'} | {k: 'shared'; n: number}
  | {k: 'arrived'; clean: boolean; lost: number; rushed: number; shared: number}
/** what the walk leaves behind: the next line of whoever walked with him is pitched to it */
export const paceFlag = (who: string) => `story:pace:${who}`

export const paceStart = (who: PaceWho): Pace => ({who, t: 0, gap: 0, lagFor: 0, lagging: false, away: false, crossing: false, hand: false, pointFor: 0, lost: 0, rushed: 0, held: 0, shared: 0, over: false})
export const paceClean = (p: Pace): boolean => p.lost === 0 && p.rushed === 0
/** the hand can be taken: in a crossing, beside them, not yet held */
export const canHand = (p: Pace): boolean => !p.over && p.crossing && !p.hand && !p.away && p.gap < PACE.near

/**
 * One step of the walk. `speed` is his speed ALONG the way (forward is positive, walking back negative); `crossing`
 * says he is in a crossing this step; `point` that they pointed at something this step (once a place).
 */
export function paceStep(p: Pace, dt: number, o: {speed: number; crossing?: boolean; point?: boolean; /** the gap as measured between the two of them in the street (`companion.ts`), instead of the one worked out from his speed */ gap?: number}): {p: Pace; ev: PaceEvent[]} {
  const ev: PaceEvent[] = []; if (p.over) return {p, ev}
  const n: Pace = {...p, t: p.t + dt}
  // the gap: they walk their own speed until they have stopped; then only his feet change it
  n.gap = o.gap ?? Math.max(0, p.gap + (o.speed - (p.away ? 0 : PACE_SPEED[p.who])) * dt)
  if (p.away) { if (n.gap < PACE.near) { n.away = false; n.lagFor = 0; n.lagging = false; ev.push({k: 'found'}) } }
  else if (n.gap > PACE.lost) { n.away = true; n.lost = p.lost + 1; ev.push({k: 'lost', n: n.lost}) }
  else if (n.gap > PACE.far) { n.lagFor = p.lagFor + dt; if (!p.lagging && n.lagFor >= PACE.grace) { n.lagging = true; ev.push({k: 'lag'}) } }
  else { n.lagFor = 0; n.lagging = false }
  // a crossing: coming out of one with no hand taken was rushed
  const crossing = !!o.crossing
  if (crossing && !p.crossing) { n.crossing = true; n.hand = false }
  if (!crossing && p.crossing) { n.crossing = false; if (!p.hand) { n.rushed = p.rushed + 1; ev.push({k: 'rushed', n: n.rushed}) } n.hand = false }
  // where they point: stopping for it, beside them, is sharing it
  if (o.point) { n.pointFor = PACE.point; ev.push({k: 'point'}) }
  else if (p.pointFor > 0) {
    if (Math.abs(o.speed) < PACE.still && !n.away && n.gap < PACE.far) { n.pointFor = 0; n.shared = p.shared + 1; ev.push({k: 'shared', n: n.shared}) }
    else n.pointFor = Math.max(0, p.pointFor - dt)
  }
  return {p: n, ev}
}
/** the one button: take the hand. Beside them in a crossing it holds; anywhere else nothing happens (never a penalty). */
export function pacePress(p: Pace): {p: Pace; ev: PaceEvent[]} {
  if (!canHand(p)) return {p, ev: []}
  const held = p.held + 1
  return {p: {...p, hand: true, held}, ev: [{k: 'hand', n: held}]}
}
/** they are there (the host says when: both of them inside the place). Clean is no lost moment and no rushed crossing. */
export function paceArrive(p: Pace): {p: Pace; ev: PaceEvent[]} {
  if (p.over) return {p, ev: []}
  return {p: {...p, over: true}, ev: [{k: 'arrived', clean: paceClean(p), lost: p.lost, rushed: p.rushed, shared: p.shared}]}
}
