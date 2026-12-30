/**
 * LIFE · the hood: THE HOUR OF EVERY SCENE (owner, 26.12.2026: "let the day be a day: it goes into evening, into night, into
 * a new day … in order, at the right pace"; rule life-a-day-is-a-day). Data only.
 *
 * Six hours by place served 460 scenes, so an umbrella-table breakfast, a meeting in the school hall and the last bus home
 * all happened in the same light. A scene that says when it is ("at lunch", "the last one", "tonight, in the hall") now happens
 * then. A scene not in this table keeps the hour of its place (`daylight.ts → missionStart`).
 *
 * The big nights keep the gold hour before kick-off: nothing here moves a match, and no kick-off hour is claimed.
 */
import {SLICES, sliceHour} from './slice'

const at = (h: number, m = 0) => h * 60 + m

/** the week's small preparations are breakfast talk: the kitchen table, before anybody has gone anywhere, so the day they
 *  open runs forward from there */
export const BREAKFAST = at(7, 10)

export const SCENE_HOURS: Readonly<Record<string, number>> = {
  /* ── the spine ── */
  'six-short': at(9, 30), 'missing-square': at(10, 5),
  // (the night on the roof is a night: he hears it at home, and his father comes in from the road after it)
  'hta-the-roof': at(18, 50), 'pao-the-roof': at(18, 50),
  'the-window': at(17, 20), 'the-box': at(19, 10),
  // (the away days leave with the dawn and with the breakfast plates; the ground is hours up the road: `ROAD`)
  'first-away': at(5, 35), 'the-coach': at(9, 0), 'dads-last-away': at(8, 30),
  'the-wall': at(14, 20), 'dads-hero': at(18, 30), 'the-room': at(19, 20), 'the-only-bus': at(19, 0), 'the-steps': at(20, 30),
  'the-drift': at(18, 20), 'the-vote': at(19, 30), 'the-far-job': at(19, 30), 'the-calendar': at(8, 10), 'the-news': at(19, 0),
  'arms-up': at(17, 10), 'the-armchair': at(19, 20), 'their-saturday': at(8, 0), 'dads-cupboard': at(11, 0), 'the-bucket': at(10, 40),
  'no-reserved-place': at(16, 0), 'handed-on': at(17, 30), 'the-key': at(18, 30), 'the-way-home': at(17, 40),
  /* ── the shared chapters ── */
  // (his first day, first-day.ts: a morning, an afternoon and an evening of one match)
  'one-ticket': at(9, 10), 'first-noise': at(14, 30), 'the-street-empties': at(15, 20), 'open-radio': at(17, 40),
  'f01-drawer': at(8, 0), 'f02-colour': at(16, 10), 'f03-window': at(14, 30), 'f05-after': at(7, 45), 'f06-envelope': at(14, 45),
  'f07-holder': at(10, 0), 'f08-table': at(12, 30), 'f10-way': at(9, 10), 'f11-last': at(23, 30), 'f12-face': at(18, 0),
  'f13-wage': at(16, 0), 'f14-evening': at(19, 40), 'f15-trusted': at(11, 10), 'f16-bigger': at(18, 40), 'f18-diary': at(12, 40),
  'f19-shelf': at(11, 30), 'f20-picture': at(12, 20), 'f21-place': at(17, 0), 'f22-left': at(18, 20), 'f23-not-kept': at(16, 20),
  'f24-elsewhere': at(10, 0), 'f25-ordinary': at(6, 40), 'f27-favour': at(22, 0), 'f29-open-page': at(19, 0), 'f30-tickets': at(20, 0),
  'f32-road': at(21, 50),
  /* ── the street's small jobs ── */
  'old-photo': at(18, 40), 'pay-back': at(15, 10), 'radio-aerial': at(17, 0), 'gang-results': at(13, 20), 'gang-gate': at(15, 0),
  'gang-after-loss': at(21, 20), grounded: at(18, 50), 'shirt-swap': at(11, 20), 'the-arts-page': at(17, 0), 'the-photo': at(10, 0),
  'paying-back': at(9, 20), 'the-older-lot': at(17, 20), 'dads-stories': at(19, 30), 'move-out': at(11, 0), 'move-down': at(11, 0),
  papers: at(6, 10), 'five-a-side': at(16, 30), 'midweek-game': at(20, 0), 'sunday-call': at(11, 0), 'kiosk-shift': at(15, 40), 'the-coupon': at(17, 0),
  'the-week': at(16, 0), 'the-shop': at(18, 0), 'radio-check': at(18, 0),
  /* ── the club's own ── */
  'pao-wall': at(20, 50), 'hta-wall': at(20, 50), 'hta-another-home': at(18, 40),
  /* ── the jobs, the hall, the roads ── */
  'bio-hall': at(20, 40), 'hall-the-door': at(17, 10), 'hall-last-hands': at(20, 50), 'home-encore': at(22, 20), 'bio-music': at(18, 0), 'bio-maker': at(16, 40), 'bio-crew': at(17, 30),
  'home-the-word': at(9, 20), 'street-the-name': at(13, 10), 'street-shutters': at(20, 10), 'kiosk-till': at(20, 30), 'loyal-waited': at(21, 30), 'badge-after-shift': at(22, 50),
  'loyal-paint': at(9, 40), 'loyal-taxi': at(15, 0), 'street-taxi': at(23, 10), 'travel-last-rider': at(23, 10), 'display-lift-home': at(21, 40), 'home-two-keys': at(21, 0),
  'life-tuesday': at(7, 20), 'r-dist-s3': at(19, 40), 'r-abroad-s2': at(23, 40), 'curator-opening': at(18, 0), 'musician-paid-set': at(19, 30), 'r-owner-s3': at(8, 0),
  'drive-car-park': at(10, 0), 'drive-the-street': at(17, 0), 'drive-the-lights': at(18, 40), 'drive-the-theory': at(19, 30), 'drive-the-test': at(7, 0), 'drive-the-retest': at(16, 0),
  'md01-turnstile': at(16, 20), 'md02-green': at(16, 30), 'md18-way-out': at(18, 39),
  // (the small moments of a match: the hour is the minute of the match they happen in, story/slice.ts)
  ...Object.fromEntries(Object.entries(SLICES).map(([id, s]) => [id, sliceHour(s)])),
  'school-run': at(7, 40), 'street-two-homes': at(7, 50), 'found-morning': at(7, 0),
  /* ── the scenes of the modules ── */
  'm01-frequency': at(20, 5), 'm02-left-foot': at(17, 0), 'm03-rafis-bank': at(15, 0), 'm04-last-square': at(16, 0), 'm05-gold': at(21, 10),
  'm06-double-knot': at(15, 50), 'm07-chalk': at(20, 0), 'm08-dust-pitch': at(9, 30), 'm10-rival-bus': at(21, 20), 'm11-wall': at(20, 20),
  'm12-paycheck': at(18, 0), 'm13-one-chair': at(11, 0), 'm15-espresso': at(10, 30), 'm17-two-circles': at(13, 0), 'm18-loupe': at(12, 0),
  'm19-ghost-hall': at(17, 30), 'm21-alexs-shift': at(17, 0), 'm22-dads-pace': at(21, 40), 'm24-two-tickets': at(10, 0),
  'md19-morning': at(8, 20), 'md20-bench': at(9, 50), 'md21-first-touch': at(10, 20), 'md22-three-passes': at(10, 40), 'md23-defend': at(11, 0), 'md24-shirt-after': at(11, 30),
  'ul02-marker': at(22, 10), 'ul03-torn-scarf': at(18, 50), 'ul04-shove': at(19, 0), 'ul05-banner': at(13, 0), 'ul07-dads-car': at(19, 30),
  'ul08-loud-one': at(23, 0), 'ul10-interview': at(10, 0),
}

/** the yes is said in the evening and the thing itself is in the morning: the night goes by after the yes */
export const AFTER_YES: Readonly<Record<string, number>> = {'the-only-bus': at(6, 40)}
/** a day on the road: he leaves in the morning, and his last step is hours later (the gold hour at a gate, the evening back home) */
export const ROAD: Readonly<Record<string, number>> = {'first-away': at(16, 50), 'the-coach': at(16, 50), 'dads-last-away': at(19, 30)}

/** a grown man is at the school for the hall in it, and the hall lives in the evening */
export const HALL_EVENING = at(18, 20), GROWN = 19
type Timed = {id: string; place: string; age?: number; day?: string; prep?: string; hour?: number}
/** the hour a scene has of its own, or undefined */
export const hourOf = (m: Timed): number | undefined => m.hour ?? SCENE_HOURS[m.id] ?? (m.prep ? BREAKFAST : m.place === 'school' && (m.age ?? 0) >= GROWN && m.day !== 'matchday' ? HALL_EVENING : undefined)
/** every mission is given its hour once, where the list of the life is made (stages.ts) */
export function setHours(list: readonly Timed[]): void { for (const m of list) { const h = hourOf(m); if (h !== undefined) m.hour = h } }
