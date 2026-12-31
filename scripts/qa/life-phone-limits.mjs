/** What one frame may hand to a phone's graphics card, and what the card may hold (docs/rules/life-card-in-portions.md). Measured
 *  28.12.2026: the version that crashed handed over 22 programs and 39 MB of shapes in a frame; the repaired one 7 and 10.
 *  Lowered the same day (22 before) with the turn of the day measured as well, and again on 29.12.2026 (14 before).
 *  These are lowered when a round makes the game lighter. They are never raised to let a round pass. */
export const LIMITS = {programs: 12, shapes: 11e6, pictures: 16e6, /** things drawn in one frame */ draws: 900, /** megabytes of pictures held (look/stream.ts CARD) */ held: 190, /** and once the phone has taken the card away: less than before it fell */ heldAfter: 130, /** programs the card holds at once (30.12.2026: 151 with the opening film over the street, about 110 in the street; before it 198 in the street alone) */ built: 155, /** a frame with more draws than this is the street itself */ street: 150}

/** why this run is refused; empty: it may go up */
export function judge(r, limits = LIMITS) {
  const bad = [], over = (k, what, unit = 1) => { const f = r.frames.reduce((a, b) => (b[k] > (a?.[k] ?? 0) ? b : a), null); if (f && f[k] > limits[k]) bad.push(`one frame (at ${(f.t / 1000).toFixed(1)} s) handed over ${(f[k] / unit).toFixed(unit > 1 ? 1 : 0)} ${what}; the limit is ${limits[k] / unit}`) }
  if (!r.reached) bad.push('the street never opened')
  if (!r.frames.length) bad.push('nothing was measured')
  over('programs', 'programs'); over('shapes', 'MB of shapes', 1e6); over('pictures', 'MB of pictures', 1e6); over('draws', 'draws')
  if (r.held !== null && r.held > limits.held) bad.push(`the card holds ${r.held} MB of pictures; the limit is ${limits.held}`)
  if ((r.built ?? 0) > limits.built) bad.push(`the card holds ${r.built} programs; the limit is ${limits.built} (docs/rules/life-only-what-is-due.md)`)
  if ((r.filmHeld ?? 0) > limits.held) bad.push(`in the opening film the card holds ${r.filmHeld} MB of pictures; the limit is ${limits.held}`)
  if (r.filmDue && !(r.film > 20)) bad.push('the opening film was not played')
  if (r.wasLost && r.held !== null && r.held > limits.heldAfter) bad.push(`after the card was taken away it still holds ${r.held} MB of pictures; the limit is then ${limits.heldAfter}`)
  if (r.wasLost && r.lost === null) bad.push('the card was never taken away, so its return was not tested')
  if (r.early) bad.push('the loading card went while the graphics card was away')
  if (r.wasLost && r.loading === false) bad.push('the card was taken after the loading, so the loading was not tested')
  // the browser closes the page at the third fall within half a minute: after the second one the card is left alone (rush-render/look/calm.ts)
  if (r.twice) { if (!r.again) bad.push('the card was not taken a second time'); else { const n = r.frames.filter(f => f.t > r.again + 1200 && f.t < r.again + 29000).reduce((a, f) => a + f.shapes + f.pictures, 0); if (n > 1e6) bad.push(`${(n / 1e6).toFixed(1)} MB were sent within half a minute of the second fall; the third one closes the page`) } }
  if (r.sorry) bad.push('it ended on "Sorry, we crashed"')
  if (r.films && r.films.length < (r.asked ?? 5)) bad.push('the films were not all played')
  for (const f of r.films ?? []) if (!f.film) bad.push(`the film "${f.name}" never opened, so it was not measured`)
    else if (f.ended === false) bad.push(`the film "${f.name}" was never seen to its end`)
  for (const e of r.errors) bad.push(`page error: ${e}`)
  return bad
}

/** The same for a computer on High (29.12.2026: it had never been opened by any check, and it sent 182 programs in one breath: the
 *  opening film stood still for minutes). A computer may hold more; what one frame hands over is held just as short. Only go down */
export const DESK = {...LIMITS, programs: 16, shapes: 12e6, pictures: 45e6, draws: 2200, held: 380, /* the gate's computer has no card of its own, and builds what is about to be seen: 170, and 280 before (31.12.2026) */ built: 200}
