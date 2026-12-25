/**
 * LIFE · when the ground has people in it (owner, 23.12.2026: "a crowd in the stadium only during a match, not always";
 * rule life-ground-empty). Pure. The gates fill from the gold hour of a match day and are empty again an hour and a half
 * into the night; a live match or a film set on the terraces is a match by itself. Any other hour: bare steps, no flags, no
 * sheets, nobody warming up.
 */
export const GATES_FILL = 16 * 60, GATES_EMPTY = 21 * 60 + 45
/** the last whistle of a big night nobody has written down: everybody is still in his place */
export const LAST_WHISTLE = 21 * 60 + 36
/** the hour it is then: a clock already past it is not turned back (HoodHost `stays` keeps the end full) */
export const lastWhistle = (clock: number): number => { const m = ((clock % 1440) + 1440) % 1440; return m > LAST_WHISTLE || m < 6 * 60 ? m : LAST_WHISTLE }
export function groundFull(o: {matchday: boolean; /** minutes since midnight */ clock: number; live?: boolean; film?: boolean}): boolean {
  const m = ((o.clock % 1440) + 1440) % 1440
  return !!o.live || !!o.film || (o.matchday && m >= GATES_FILL && m <= GATES_EMPTY)
}
