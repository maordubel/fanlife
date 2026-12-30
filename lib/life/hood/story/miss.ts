/**
 * LIFE · the hood — MISSED IT, and the choice after it (owner, 1.12.2026, in meaning: "we have a lot in common with GTA.
 * Our WASTED, like GTA's, is missing a big event of a match, but not always: it depends on the mission and what it is
 * about. Every player can retry the mission or carry on with it failed"). Rule: docs/rules/life-missed-it-and-retry.md.
 *
 * Pure.
 *   · Every mission has a FAIL KIND, as data: `missed-moment` (the big card: he committed to see a match moment and was
 *     not there), `soft` (its own quiet line), `none` (nothing in it can be failed: a loss of the team is history, a
 *     disappointment is not a failure, and giving up a choice to help somebody is an outcome of its own).
 *   · Before every decision that can be missed (the moment he picks a way) the whole life is saved: the clock, the
 *     bonds, the Box, the promises, where he stands (`MissSnap`, kept in the save so a reload mid-decision resumes it).
 *   · When the way slips, the card says what happened in the moment's own words, with two buttons of EQUAL size:
 *     TRY AGAIN restores the snapshot at once (no film again, no second ticket, no second keep), and CARRY ON WITH WHAT
 *     HAPPENED keeps where he was as the way he lived it (`witness`), and the story goes on in order.
 */
import type {Effect, Mission} from './types'

export type FailKind = 'missed-moment' | 'soft' | 'none'
/** a mission's fail: its kind, the line of the moment (a `story.miss.*` key), and a hint from inside the scene for the second go */
export type Fail = {kind: FailKind; words: string; hint?: string}

/**
 * The written life, mission by mission (the club tracks carry their own `fail` on the mission). Only a matchday
 * chapter that takes him to the ground for the night itself can be MISSED IT: the first time in (the-way-in), the
 * seat he took her to (her-seat), the day he led the way (lead-the-way), the night with no ticket (no-ticket).
 * A way with a clock, a watcher, a load or a promise can slip: soft. Everything else cannot be failed.
 */
const WRITTEN: Readonly<Record<FailKind, readonly string[]>> = {
  'missed-moment': ['the-way-in', 'her-seat', 'lead-the-way', 'no-ticket'],
  soft: ['first-noise', 'six-short', 'monday-colours', 'the-window', 'missing-square', 'the-banner', 'the-box', 'first-away', 'radio-aerial', 'papers', 'kickabout', 'their-banner'],
  none: ['old-photo', 'lost-ball', 'half-a-loaf', 'wrong-shirt', 'the-photo', 'rubber-band', 'other-half', 'good-tickets', 'happy-city', 'lent-drum', 'forty-people', 'our-own-wall', 'wet-socks', 'until-morning', 'the-small-lamp', 'one-more-seat', 'count-them-back', 'a-third-short', 'two-minutes', 'one-phone-box', 'the-back-seat', 'under-the-board', 'this-ones-on-me', 'bag-under-the-bed', 'forty-seconds', 'seventeen-keys', 'pay-back', 'the-way-in-money', 'the-way-in-people', 'the-way-in-thing', 'the-way-in-monday', 'no-ticket-money', 'no-ticket-people', 'no-ticket-thing', 'no-ticket-monday', 'radio-check', 'the-wall', 'know-in-time', 'dads-hero', 'too-dear', 'the-end', 'the-road', 'the-room', 'the-same-step', 'stand-through-it', 'the-only-bus', 'the-steps', 'gang-gate', 'gang-results', 'gang-after-loss', 'grounded', 'shirt-swap', 'first-away-money', 'first-away-people', 'first-away-thing', 'first-away-monday', 'too-dear-money', 'too-dear-people', 'too-dear-thing', 'too-dear-monday', 'the-end-money', 'the-end-people', 'the-end-thing', 'the-end-monday', 'kiosk-shift', 'five-a-side', 'the-coupon', 'own-seat', 'away-abroad', 'the-drift', 'the-coach', 'the-vote', 'the-far-job', 'sunday-table', 'just-there', 'the-promise', 'the-calendar', 'the-new-gate', 'the-news', 'paying-back', 'the-older-lot', 'away-abroad-money', 'away-abroad-people', 'away-abroad-thing', 'away-abroad-monday', 'the-promise-money', 'the-promise-people', 'the-promise-thing', 'the-promise-monday', 'the-new-gate-money', 'the-new-gate-people', 'the-new-gate-thing', 'the-new-gate-monday', 'the-week', 'midweek-game', 'sunday-call', 'arms-up', 'the-armchair', 'their-first', 'dads-last-away', 'their-saturday', 'the-empty-seat', 'dads-cupboard', 'the-bucket', 'nobody-went-home', 'no-reserved-place', 'handed-on', 'the-key', 'who-holds-the-tickets', 'the-way-home', 'dads-stories', 'the-shutters', 'nobody-went-home-money', 'nobody-went-home-people', 'nobody-went-home-thing', 'nobody-went-home-monday', 'school-run', 'pitch-with-them', 'the-shop'],
}
/** the written life's fail kinds, by mission id (data; `tests/life-missed-it.test.ts` holds every mission to one) */
export const WRITTEN_FAILS: Readonly<Record<string, FailKind>> = Object.fromEntries((Object.keys(WRITTEN) as FailKind[]).flatMap(k => WRITTEN[k].map(id => [id, k])))

/** a mission's fail; a mission with none on file is a bug the test catches (here it can never be failed) */
export function failOf(m: Pick<Mission, 'id'> & {fail?: Fail}): Fail {
  if (m.fail) return m.fail
  const kind = WRITTEN_FAILS[m.id] ?? 'none'
  return kind === 'none' ? {kind, words: ''} : {kind, words: `story.miss.${m.id}`, hint: `story.miss.${m.id}.hint`}
}
export const hasFail = (m: Pick<Mission, 'id'> & {fail?: Fail}): boolean => !!m.fail || m.id in WRITTEN_FAILS

/** the way slipped (`feelFinish`): the card is shown when the mission's fail is not `none` and the decision was saved */
export function missCardFor(m: Pick<Mission, 'id'> & {fail?: Fail}, o: {slip: boolean; snapFor: string | null}): Fail | null {
  if (!o.slip || o.snapFor !== m.id) return null
  const f = failOf(m)
  return f.kind === 'none' ? null : f
}

/** what is said in the street at the very moment a way slips (challenge/run.ts) */
const SLIPS: ReadonlySet<string> = new Set(['late', 'seen', 'spilt', 'broke'].map(k => `feel.n.${k}`))
/**
 * A soft slip is told as it happens, not at the end: the shutter came down on him, the kiosk man gave him the shirt all the same, he
 * put it on, and only then a card said the shutter had come down (played 30.12.2026). He tries again there and then, or goes on late
 * and nobody asks him twice. A night at the ground keeps its card for the end, when it is known where he stood.
 */
export function missNow(m: Pick<Mission, 'id' | 'day'> & {fail?: Fail}, o: {said: readonly string[]; snapFor: string | null}): Fail | null {
  const f = m.day !== 'matchday' && o.said.some(k => SLIPS.has(k)) ? missCardFor(m, {slip: true, snapFor: o.snapFor}) : null
  return f?.kind === 'soft' ? f : null
}

/** how he lived the moment he missed: from outside (the roar), or late (the rest of it) */
export type Witness = 'heard-outside' | 'late'
export const witnessFlag = (mission: string): string => `story:witness:${mission}`
/**
 * Pilot A (24 May 1986, the first time in): on a missed moment the WAY he took decides where he was when it began. The
 * neighbour's early walk runs against the gates closing: missed, the gate is shut and he hears it through the wall. The
 * mate's short cut runs against kick-off: missed, he is through the gate late and the noise meets him on the stairs.
 */
export const WITNESS_BY_WAY: Readonly<Record<string, Readonly<Record<string, Witness>>>> = {
  'the-way-in': {'old-hand': 'heard-outside', 'short-cut': 'late'},
}
/** carry on with what happened: the way he lived it is kept; a later chapter or person can remember it */
export function carryOn(m: Pick<Mission, 'id'> & {fail?: Fail}, approach?: string | null): Effect[] {
  const f = failOf(m)
  if (f.kind === 'none') return []
  const v: Witness = (approach ? WITNESS_BY_WAY[m.id]?.[approach] : undefined) ?? (f.kind === 'missed-moment' ? 'heard-outside' : 'late')
  return [{flag: witnessFlag(m.id), v}]
}
/** how he lived the moment, read back (null: he was there, on time) */
export const witnessOf = (flags: Readonly<Record<string, unknown>>, mission: string): Witness | null => { const v = flags[witnessFlag(mission)]; return v === 'heard-outside' || v === 'late' ? v : null }

/** the card in words: the big word only for a missed moment, the moment's own line, two buttons of equal size */
export function missCard(f: Fail): {big: string | null; kicker: string; line: string; retry: string; carry: string} {
  return {big: f.kind === 'missed-moment' ? 'hood.miss.big' : null, kicker: f.kind === 'missed-moment' ? 'hood.miss.kicker.big' : 'hood.miss.kicker.soft', line: f.words, retry: 'hood.miss.retry', carry: 'hood.miss.carry'}
}
