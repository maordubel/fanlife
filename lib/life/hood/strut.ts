/**
 * LIFE · how fast the player walks in the open neighbourhood (owner, 21.12.2026: "ההליכה של הדמות הראשית, יותר אנושית,
 * יותר איטית ועם ביטחון ופאסון"; 22.12.2026: "להישאר בהליכה רגילה", rule life-walk-stays-a-walk).
 *
 * 23.12.2026: "ההליכה של הדמות איטית מידי": the stroll was twice too slow to play. He walks briskly now.
 *
 * The street's walking pace (rush/sim.ts, level.hood: 5.6 m/s) is a jog: what the player saw was a boy jogging everywhere.
 * His own stick now goes through this before the sim: a push of the stick however far and however long is a real, brisk walk
 * (`stroll` times the casual walk's own pace for his body: about 2.1 m/s for a man, and never under `least`, so a boy of
 * seven keeps up at 1.7; the longer stride is human/heroGait.ts gaitBand's, so the feet are planted, not slid). Holding the stick never
 * rolls him up into a jog: the walk stays the walk (the 0.45 s hold-to-jog of 21.12.2026 is gone). The sprint control is
 * untouched: it passes whole while his legs can sprint, and held with the legs gone it is the easy jog (`cruise`); letting
 * go of it is the walk again. Starting and stopping stay instant (the sim's grip is unchanged). Pure; it scales the input
 * it is given, in place.
 */

export const STRUT = {
  /** a brisk walk: the casual walk's own pace for his body (OWN_PACE) times this */
  stroll: 2,
  /** and no body walks slower than this, m/s: a small boy's legs go quicker, as they do beside his father */
  least: 1.7,
  /** sprint held with the legs gone: an easy jog, a share of the street's walking pace (× 0.87 ≈ 4.85 m/s) */
  cruise: 0.87,
} as const

/** what the governor remembers between steps: how long he has been on the move (seconds, held at a minute); his pace never reads it */
export type Strut = {held: number}
export const strutStart = (): Strut => ({held: 0})

/** the casual walk's own pace, metres a second per metre of height, for each of his bodies: the library's walk goes 1.023
 *  m/s on its 0.9499 m hip; LIFE's boy stands on a hip of 0.506 of his height, the teen 0.519, the man 0.529 (the kit's
 *  manifest), and his stride is 3 % long (motion.HERO_STRIDE). A man of 1.78 m walks 1.04 m/s, a boy of seven 0.68 */
export const OWN_PACE: Record<'boy' | 'teen' | 'father', number> = {boy: 1.023 * 1.03 * 0.506 / 0.9499, teen: 1.023 * 1.03 * 0.519 / 0.9499, father: 1.023 * 1.03 * 0.529 / 0.9499}

/** his walk as a share of the street's walking pace (`walk`, m/s; rush/sim.ts walkPace), for his body (age.ts heroBody) */
export const strollShare = (body: {cast: 'boy' | 'teen' | 'father'; height: number}, walk: number): number =>
  Math.min(STRUT.cruise, Math.max(STRUT.least, STRUT.stroll * OWN_PACE[body.cast] * body.height) / Math.max(0.1, walk))

/**
 * One fixed step: scales `inp` (the world-space stick, x and z) to his walk (`stroll`: strollShare), however long it is
 * held. Sprint passes whole while his legs can sprint (`canSprint`: the sim's stamina); sprint held with the legs gone is
 * the easy jog, never the old full pace. Returns `inp`.
 */
export function strutStep<T extends {x: number; z: number; sprint: boolean}>(s: Strut, inp: T, dt: number, stroll: number, canSprint = true): T {
  const m = Math.hypot(inp.x, inp.z)
  if (m < 0.05) { s.held = 0; return inp }
  s.held = Math.min(60, s.held + dt)
  if (inp.sprint && canSprint) return inp
  const cap = inp.sprint ? STRUT.cruise : stroll, want = Math.min(m, cap)
  if (want < m) { const k = want / m; inp.x *= k; inp.z *= k }
  return inp
}
