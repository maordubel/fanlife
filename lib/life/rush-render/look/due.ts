/**
 * LIFE · a file is read when what it draws is about to be seen (owner, 30.12.2026; rule life-only-what-is-due).
 * A phone read every kind of thing of the whole town at the opening (a market stall, a bus stop, a tyre heap two kilometres
 * off), and unpacked it, before his first picture. Here each waits until he is on his way to the nearest one of it. The reach
 * is wider than the thing is drawn from, so it stands there before it can be seen. A computer reads everything at once, as before.
 */
export type Spot = {x: number; z: number}
/** metres past the distance a thing is drawn from at which its file is asked for: some ten seconds of a run */
export const AHEAD = 45
export type DueFiles = {
  /** `go` when he is within `reach` metres (and AHEAD more) of one of these */ when(spots: readonly Spot[], reach: number, go: () => void): void
  /** where he is now */ look(at: Spot): void
  waiting(): number
}
export function dueFiles(wait: boolean, start: Spot | null = null): DueFiles {
  let list: {spots: readonly Spot[]; reach: number; go: () => void}[] = [], at = start, tick = 0
  const near = (e: {spots: readonly Spot[]; reach: number}, p: Spot) => e.spots.some(s => Math.hypot(s.x - p.x, s.z - p.z) < e.reach + AHEAD)
  return {
    when(spots, reach, go) { const e = {spots, reach, go}; if (!wait || at && near(e, at)) go(); else list.push(e) },
    // (four times a second is enough for a man who runs; a film that cuts across the town is seen at once)
    look(p) { const far = !at || Math.hypot(p.x - at.x, p.z - at.z) > 8; if (!list.length || !far && ++tick % 15) { return } at = {x: p.x, z: p.z}; const now = list.filter(e => near(e, p)); if (!now.length) return; list = list.filter(e => !now.includes(e)); for (const e of now) e.go() },
    waiting: () => list.length,
  }
}
