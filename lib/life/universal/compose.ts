/**
 * LIFE, universal — the composer.
 *
 * Takes what a club pack actually holds — its registry row, its skin, its cast names, and the
 * rows of its archive that are approved and sourced — and returns one playable life.
 *
 * What it will not do is the whole design:
 *  · it never states a year for a universal chapter. A universal chapter has an AGE. Only a row
 *    of the archive carries a date, and it is printed as the archive recorded it;
 *  · it never invents a match. With no archive rows a life still plays — every chapter of it
 *    fiction about one family — and the pack says PARTIAL, with the reasons;
 *  · it never claims to be finished. `provenance.kind` is `generated-from-anchors`, and the
 *    culture a club is entitled to (its food, its songs, its way to the ground) stays `pending`
 *    until somebody who knows that terrace has written it and the owner has approved it.
 */
import {buildCast, HERO_LOOKS, type CastManifest} from './cast'
import {screenplayChapters} from './screenplay'
import {SEASON_ONE_UNTIL, seasonNights, seasonOne} from './season'
import {MASTER_IDS, masterChapters} from './screenplay/master'
import {nightChapter} from './content/night'
import {centrepieceOf, readMatch} from './match'
import {ROOMS} from './rooms'
import {sideLife} from './content/side'
import {ritualLife} from './content/ritual'
import type {MatchdayRitual} from './ritual'
import type {VoxelSkin} from './skin'
import {fillChapter, type Vars} from './text'
import type {ArchiveRef, CardDef, Chapter, LifeCulture, LifeCultureKind, LifePack, LifeReadiness, MatchDetail, MatchFacts} from './types'

const CULTURE_KINDS: LifeCultureKind[] = ['food', 'habit', 'humour', 'meetup', 'route']
import {validateChapter, lifeFlagsOf} from './validate'

export type TimelineManifest = {schemaVersion: 1; clubId: string; birthYear: number; status: string; note?: string; /** the hood's chapters the pack dates itself: mission id → ISO day of an archive row (see `chapterFits`) */ chapterNights?: Record<string, string>}
/** `nights` name archive rows by fact id or by the ISO day the archive records; `aliases` are other names the archive writes the club by. */
export type AnchorSelection = {schemaVersion: 1; clubId: string; status: string; /** who approved the selection and when (ISO day), once `status` is approved */ approvedBy?: string; approvedOn?: string; nights: string[]; aliases?: string[]; /** the fact id or ISO day of THE night; without it the best-served readable row is chosen */ centrepiece?: string; note?: string}

export type ComposeInput = {
  club: {id: string; name: string; city: string; country: string}
  /** other names the archive writes the club by, so a recorded scoreline can be read */
  aliases?: string[]
  skin: VoxelSkin
  skinIssues: string[]
  skinPending: string[]
  cast: CastManifest | null
  timeline: TimelineManifest | null
  selection: AnchorSelection | null
  /** approved, sourced, confidence ≥ 2 — eligibility is decided by the club compiler, not here */
  anchors: ArchiveRef[]
  /** the club's own match record by ISO day: starters, bench and goals, where it has them */
  details?: Record<string, MatchDetail>
  /** the club's own recorded match by ISO day (one match on that day, approved): for a CURATED night whose title is not a scoreline */
  matches?: Record<string, MatchFacts>
  /** the club's sourced matchday culture (world.json, already validated); omitted or empty means none is recorded */
  culture?: LifeCulture[]
  /** the club's matchday as its city lives it (`ritual.ts`, every element sourced); omitted or null means none */
  ritual?: MatchdayRitual | null
  /** the club's data version: a new archive is a new pack */
  dataVersion: string
  /** the language the club's life is told in; default English */
  storyLocale?: 'en' | 'he'
  /** master-screenplay chapters (bible §16) this life adds to the shared ones; default: all of them, for every club; pass [] to opt out */
  master?: readonly string[]
  /** Season One (29.10.2026) plays ages 6–16 in place of the childhood and youth chapters; false keeps the old ones */
  season?: boolean
}

export const ANCHOR_TARGET = 8
export const MAX_NIGHTS = 5
/** With no approved timeline, the life is placed so that the archive's nights fall in its adult years. */
const DEFAULT_AGE_AT_NIGHT = 38
const FIRST_AGE = 5

function hash(s: string): string {
  let a = 2166136261, b = 16777619
  for (let i = 0; i < s.length; i++) { a ^= s.charCodeAt(i); a = Math.imul(a, 16777619); b = Math.imul(b ^ s.charCodeAt(i), 2246822519) }
  return ((a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0'))
}

/** The cast in Hebrew, where the pack has not named them: [name, one line]. */
const HE_ROLE: Record<string, [string, string]> = {
  dad: ['אבא', 'לימד אותך איפה לעמוד, ולא הסביר אף פעם למה זה חשוב.'],
  mum: ['אמא', 'מקפלת מגבות כשהיא לחוצה. אף פעם לא לחוצה.'],
  friend: ['חבר', 'זה שכבר שם כשאתה מגיע, ואומר שלא אכפת לו אם תבוא.'],
  rival: ['חברה לכיתה', 'לא מפסיקה להתווכח איתך, ולא מפספסת אף משחק.'],
  kiosk: ['בעל הקיוסק', 'מחליט מי עומד איפה, מי חייב למי, ומי הפעם מקבל סליחה.'],
  elder: ['אוהד ותיק', 'זוכר את כל מה שהספרים שכחו.'],
  teacher: ['מורה', 'רואה הכול מהשורה הראשונה ולא מספר.'],
  steward: ['סדרן', 'עומד בשער הרבה לפני כולם, ונשאר אחרי כולם.'],
  seller: ['מוכר הצעיפים', 'מכיר כל צבע ואת כל מי שלבש אותו.'],
  boss: ['הבוס', 'מדבר מעט, ומשלם בזמן.'],
  mate: ['חבר לעבודה', 'מחליף איתך משמרות ומספר מה קרה אתמול.'],
  driver: ['נהג', 'עוצר רק כשהוא רוצה, ומחכה כשצריך.'],
  stranger: ['זר', 'מישהו שיושב לידך ויודע את כל השירים.'],
  child: ['הקטן', 'נשען עליך כמו שהיית נשען פעם.'],
}

const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]! }

/** Up to `max`, spread over the span: the first, the last, and what lies evenly between. */
function spread<T>(items: T[], max: number): T[] {
  if (items.length <= max) return items
  return Array.from({length: max}, (_, i) => items[Math.round(i * (items.length - 1) / (max - 1))]!)
}

export function composeLife(input: ComposeInput): LifePack {
  const {club, skin} = input
  const locale = input.storyLocale ?? 'en'
  const cast = buildCast(input.cast && input.cast.clubId === club.id ? input.cast : null)
  if (locale === 'he') for (const m of Object.values(cast)) { const he = HE_ROLE[m.id]; if (he && m.name === m.role) { m.name = he[0]; m.role = he[0]; m.blurb = he[1] } }
  const given = (id: string, fallback: string) => { const v = input.cast?.clubId === club.id ? input.cast.names[id] : undefined; return typeof v === 'string' && v.trim() ? v.trim() : fallback }
  const vars: Vars = {
    club: club.name, short: skin.short.charAt(0) + skin.short.slice(1).toLowerCase(), city: club.city,
    ground: skin.stadium ?? (locale === 'he' ? 'המגרש' : 'the ground'),
    friend: cast.friend!.name, kiosk: cast.kiosk!.name, elder: cast.elder!.name, rival: cast.rival!.name, teacher: cast.teacher!.name,
    boss: cast.boss!.name, mate: cast.mate!.name, seller: cast.seller!.name, child: cast.child!.name,
    wild: cast.wild!.name, neighbour: cast.neighbour!.name,
    // the name he is given on the title screen: kept as a token here and filled by the shell, line by line
    hero: '{hero}',
    dadName: given('dad', locale === 'he' ? 'אבא שלך' : 'your father'), mumName: given('mum', locale === 'he' ? 'אמא שלך' : 'your mother'),
  }

  // the short name is never used to read a scoreline: "Hapoel" is half the league
  const names = [club.name, ...(input.aliases ?? [])]
  // a night the pack chose by hand stands on the club's recorded match of that day even when its own title is not a scoreline
  const curated = new Set(input.selection?.clubId === club.id ? input.selection.nights : [])
  const withMatch = (a: ArchiveRef): ArchiveRef => {
    const read = a.precision === 'day' ? readMatch(a.title, names) : null
    const recorded = !read && a.on && (curated.has(a.on) || curated.has(a.factId)) ? input.matches?.[a.on] ?? null : null
    const m = read ?? recorded
    const d = m && a.on ? input.details?.[a.on] ?? (recorded ? recorded.detail : undefined) : undefined
    return m ? {...a, match: d ? {...m, detail: d} : m} : a
  }
  const dated = input.anchors.filter(a => a.precision === 'day' && a.on).map(withMatch).sort((a, b) => a.on!.localeCompare(b.on!))
  const yearly = input.anchors.filter(a => a.precision === 'year').sort((a, b) => a.year - b.year)
  const timelineOk = input.timeline?.clubId === club.id && Number.isInteger(input.timeline.birthYear)
  const birthYear = timelineOk ? input.timeline!.birthYear : dated.length ? median(dated.map(a => a.year)) - DEFAULT_AGE_AT_NIGHT : null
  const ageAt = (year: number) => birthYear === null ? null : year - birthYear

  // the nights: the pack's own choice among its approved rows, else an even spread of them
  const chosen = input.selection?.clubId === club.id ? input.selection.nights.map(id => dated.find(a => a.factId === id || a.factId.endsWith(':' + id) || a.on === id)).filter((a): a is ArchiveRef => !!a) : []
  const grown = (a: ArchiveRef) => { const age = ageAt(a.year); return age !== null && age >= FIRST_AGE }
  let nightRows = (chosen.length ? chosen : spread(dated, MAX_NIGHTS)).filter(grown)
  // THE night: the pack's own word, else the best-served readable row (of its chosen nights, or of the whole archive when it chose none)
  const centre = centrepieceOf(chosen.length ? [...nightRows, ...dated.filter(a => a.factId === input.selection?.centrepiece || a.on === input.selection?.centrepiece)].filter(grown) : dated.filter(grown), input.selection?.clubId === club.id ? input.selection.centrepiece : undefined)
  if (centre && !nightRows.some(a => a.factId === centre.factId)) {
    // it takes the place of the night nearest to it in years, or joins the others when there is room
    if (nightRows.length >= MAX_NIGHTS) { const at = nightRows.reduce((best, a, i) => Math.abs(a.year - centre.year) < Math.abs(nightRows[best]!.year - centre.year) ? i : best, 0); nightRows = nightRows.map((a, i) => i === at ? centre : a) }
    else nightRows = [...nightRows, centre]
    nightRows = nightRows.filter((a, i) => nightRows.findIndex(b => b.factId === a.factId) === i)
  }
  // Season One: the childhood and youth as six episodes; a night it stands on is not played again as a night of its own
  const withSeason = input.season !== false
  const season = withSeason ? seasonOne({birthYear, nights: dated, chosen: chosen.map(a => a.factId)}) : []
  const seasonUsed = seasonNights(season)
  // the season IS the childhood and the youth: the life's own chapters and nights of those ages give way to it
  const afterSeason = (age: number) => !season.length || age > SEASON_ONE_UNTIL
  const nights = nightRows.filter(a => !seasonUsed.has(a.factId) && afterSeason(ageAt(a.year)!)).map((a, i) => nightChapter(a, ageAt(a.year)!, a.match?.result ?? 'unread', i + 1, !!centre && a.factId === centre.factId, locale))

  const universal = [...screenplayChapters(locale), ...masterChapters(input.master ?? MASTER_IDS, locale)].filter(c => c.id === 'finale' || afterSeason(c.age))
  const lastAge = Math.max(...universal.map(c => c.age), ...nights.map(c => c.age), 0)
  // one life, in the order it was lived: by age, a night after the ordinary day of the same age
  const ordered = [...universal.map((c, i) => ({c, k: c.age, o: i, night: 0})), ...nights.map((c, i) => ({c, k: c.age, o: i, night: 1}))]
    .sort((a, b) => a.c.id === 'finale' ? 1 : b.c.id === 'finale' ? -1 : a.k - b.k || a.night - b.night || a.o - b.o)
    .map(x => x.c.id === 'finale' ? {...x.c, age: Math.max(x.c.age, lastAge)} : x.c)
  // (the season's own episodes come first; the life's chapters follow it)
  ordered.unshift(...season)

  // a year the archive knows only as a year becomes a card before the chapter of that age — a line from the club's book, not a scene
  const preludes = new Map<string, CardDef[]>()
  for (const a of yearly) {
    const age = ageAt(a.year)
    if (age === null || age < FIRST_AGE) continue
    const host = ordered.find(c => c.age >= age) ?? ordered[ordered.length - 1]
    if (!host) continue
    const list = preludes.get(host.id) ?? []
    list.push({id: `year-${a.factId}`, kicker: `You were ${age}`, title: a.title, body: a.hint, archive: a})
    preludes.set(host.id, list)
  }

  // the side of each day, then the club's own matchday (the meet-up, the morning paper after a night), then the club's words
  const built: Chapter[] = ritualLife(ordered.map(c => ({...sideLife(c), prelude: preludes.get(c.id)})), input.ritual ?? null, birthYear, locale).map(c => fillChapter(c, vars))
  // A night may echo a choice from an ordinary day, but only when that day came first in THIS life (the order is by age,
  // and the archive's nights decide it): an echo of a day not yet lived is dropped, and the unconditional line stays.
  const raisedBefore = new Set<string>()
  const chapters: Chapter[] = built.map(c => {
    const out = c.id.startsWith('night-') ? {...c, talks: c.talks.map(t => ({...t, branches: t.branches.filter(b => !(b.when && 'is' in b.when && b.when.is[0].startsWith('life:') && !raisedBefore.has(b.when.is[0])))}))} : c
    lifeFlagsOf(c).forEach(k => raisedBefore.add(k))
    return out
  })
  const rooms = Object.fromEntries(Object.entries(ROOMS).filter(([id]) => chapters.some(c => c.start.room === id || c.cast.some(p => p.room === id) || c.doors.some(d => d.room === id || d.to === id) || c.spots.some(s => s.room === id) || c.beats.some(b => b.room === id) || JSON.stringify(c.talks).includes(`"room":"${id}"`))))

  const issues: string[] = [], earlier = new Set<string>()
  for (const c of chapters) { issues.push(...validateChapter({rooms, cast}, c, earlier)); lifeFlagsOf(c).forEach(k => earlier.add(k)) }

  const reasons: string[] = []
  if (!universal.length) reasons.push('No universal chapters are available.')
  if (issues.length) reasons.push(`${issues.length} chapter fault(s): ${issues[0]}`)
  if (input.skinIssues.length) reasons.push(`Club skin: ${input.skinIssues.join(', ')}`)
  if (dated.length < ANCHOR_TARGET) reasons.push(`${ANCHOR_TARGET - dated.length} more approved, exact-date archive rows needed for a full life (${dated.length} of ${ANCHOR_TARGET}).`)
  const culture: LifeCulture[] = (input.culture ?? []).map(c => ({id: c.id, kind: c.kind, line: c.line, ...(c.local ? {local: c.local} : {}), ...(c.name ? {name: c.name} : {}), ...(c.fromYear !== undefined ? {fromYear: c.fromYear} : {}), ...(c.untilYear !== undefined ? {untilYear: c.untilYear} : {})}))
  const cultureGaps = CULTURE_KINDS.filter(k => !culture.some(c => c.kind === k))
  reasons.push(culture.length
    ? `Club culture is partly recorded (${culture.length} sourced line(s))${cultureGaps.length ? `; still open: ${cultureGaps.join(', ')}` : ''}. It awaits owner approval.`
    : 'Club culture (matchday habits, food, humour, meet-ups, the way to the ground) is not recorded yet: the life is told in universal beats and awaits a culture pass and owner approval.')
  for (const p of input.skinPending) reasons.push(p)
  if (!timelineOk) reasons.push(birthYear === null ? 'No archive row with a date: the life has no nights from history yet.' : 'The supporter\'s birth year is the composer\'s default; the pack has not set one.')
  const broken = !universal.length || issues.length > 0 || input.skinIssues.length > 0
  const readiness: LifeReadiness = {state: broken ? 'LOCKED' : 'PARTIAL', playable: !broken, reasons, anchors: dated.length, target: ANCHOR_TARGET}

  return {
    schemaVersion: 1,
    storyLocale: locale,
    version: hash(JSON.stringify({v: input.dataVersion, ritual: input.ritual ?? null, chapters: chapters.map(c => c.id), locale, skin, cast, birthYear, text: chapters, culture})),
    clubId: club.id,
    club: {name: club.name, short: skin.short, city: club.city, country: club.country},
    skin, cast,
    hero: {birthYear, looks: HERO_LOOKS, ...(given('hero', '') ? {name: given('hero', '')} : {})},
    chapters, rooms, readiness,
    ...(input.cast?.clubId === club.id ? {given: Object.fromEntries(Object.entries(input.cast.names).filter(([k, v]) => k !== 'hero' && typeof v === 'string' && v.trim()).map(([k, v]) => [k, v.trim().slice(0, 24)]))} : {}),
    anchors: [...nightRows, ...yearly.filter(a => { const age = ageAt(a.year); return age !== null && age >= FIRST_AGE })],
    provenance: {kind: 'generated-from-anchors', universalChapters: universal.length, anchoredChapters: nights.length, cultureDna: 'pending'},
    ...(culture.length ? {culture} : {}),
  }
}
