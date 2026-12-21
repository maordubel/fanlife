/**
 * LIFE · how fast the player walks in the open neighbourhood (owner, 21.12.2026: "ההליכה של הדמות הראשית, יותר אנושית,
 * יותר איטית ועם ביטחון ופאסון").
 *
 * The street's walking pace (rush/sim.ts, level.hood: 5.6 m/s) is a jog: what the player saw was a boy jogging everywhere.
 * His own stick now goes through this before the sim: a step off, an approach to somebody, a half push of the stick is a
 * real walk (`stroll`: the casual walk's own pace for his body, about 1.1 m/s for a man and 0.7 for a boy of seven, so the
 * feet are planted, not slid; with the carriage of human/heroGait.ts). Holding the stick all the
 * way for a moment (`hold`) rolls him up (`build`) into an easy jog (`cruise`), so a long way is still quick (rule
 * life-pace-chain: walks are short, never tedious): a 40 m or a 150 m crossing costs at most a quarter more than before
 * (tests/life-hero-walk.test.ts). Sprint is untouched. Starting and stopping stay instant (the sim's grip is unchanged).
 * Pure; it scales the input it is given, in place.
 */

export const STRUT = {
  /** a walk: the casual walk's own pace for his body (OWN_PACE) times this, a hair over it so it reads as a stride, not a
   *  shuffle, and well inside what the stride absorbs (the planted foot slides by under 5 %, tests/life-hero-walk.test.ts) */
  stroll: 1.04,
  /** pushed far and held: an easy jog, a share of the street's walking pace (× 0.87 ≈ 4.85 m/s, 13 % under the old pace) */
  cruise: 0.87,
  /** how far the stick must go to count as pushing far (0 … 1) */
  push: 0.9,
  /** seconds pushed far before he rolls up, and how long the roll up takes */
  hold: 0.45, build: 0.75,
} as const

/** what the governor remembers between steps: how long the stick has been pushed far */
export type Strut = {held: number}
export const strutStart = (): Strut => ({held: 0})

const sm = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k) }

/** the casual walk's own pace, metres a second per metre of height, for each of his bodies: the library's walk goes 1.023
 *  m/s on its 0.9499 m hip; LIFE's boy stands on a hip of 0.506 of his height, the teen 0.519, the man 0.529 (the kit's
 *  manifest), and his stride is 3 % long (motion.HERO_STRIDE). A man of 1.78 m walks 1.04 m/s, a boy of seven 0.68 */
export const OWN_PACE: Record<'boy' | 'teen' | 'father', number> = {boy: 1.023 * 1.03 * 0.506 / 0.9499, teen: 1.023 * 1.03 * 0.519 / 0.9499, father: 1.023 * 1.03 * 0.529 / 0.9499}

/** his walk as a share of the street's walking pace (`walk`, m/s; rush/sim.ts walkPace), for his body (age.ts heroBody) */
export const strollShare = (body: {cast: 'boy' | 'teen' | 'father'; height: number}, walk: number): number =>
  Math.min(STRUT.cruise, STRUT.stroll * OWN_PACE[body.cast] * body.height / Math.max(0.1, walk))

/** the share of the street's pace he may go at, from how long he has pushed far (`stroll` … cruise) */
export const strutCap = (held: number, stroll: number): number => stroll + (STRUT.cruise - stroll) * sm((held - STRUT.hold) / STRUT.build)

/** the most the clock holds: past it he is at his jog, and easing off brings him back to a walk within a third of a second */
export const HELD_MAX = STRUT.hold + STRUT.build

/**
 * One fixed step: scales `inp` (the world-space stick, x and z) to his walk (`stroll`: strollShare). Sprint passes whole
 * while his legs can sprint (`canSprint`: the sim's stamina) and counts as pushing, so letting go of sprint leaves him at
 * his jog, never back to a stroll; sprint held with the legs gone is the jog, never the old full pace. Returns `inp`.
 */
export function strutStep<T extends {x: number; z: number; sprint: boolean}>(s: Strut, inp: T, dt: number, stroll: number, canSprint = true): T {
  const m = Math.hypot(inp.x, inp.z)
  if (m < 0.05) { s.held = 0; return inp }
  if (inp.sprint) { s.held = HELD_MAX; if (canSprint) return inp }
  // pushed far: the clock runs (never past HELD_MAX); eased off: it runs back down quickly (a half push is a walk again in a moment)
  else s.held = m >= STRUT.push ? Math.min(HELD_MAX, s.held + dt) : Math.max(0, s.held - dt * 3)
  const cap = strutCap(s.held, stroll), want = Math.min(m, cap)
  if (want < m) { const k = want / m; inp.x *= k; inp.z *= k }
  return inp
}
