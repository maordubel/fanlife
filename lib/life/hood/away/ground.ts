/**
 * LIFE · THE THREE AWAY GROUNDS — which ground a night is played in (rule docs/rules/life-three-away-grounds.md). Pure.
 *
 *  - `quarter`: a small ground tight among the houses of a quarter; a domestic away match.
 *  - `bowl`:    the big open concrete bowl with a track round the pitch; a domestic final or any neutral ground in the
 *               club's own country, and an away match whose record names a ground of that kind.
 *  - `europe`:  the modern covered ground under floodlights; an away match in a continental competition, and any night
 *               the record puts outside the club's country.
 *  - `home`:    the club's own ground, as it always was. Also what a record that does not say keeps (`why: 'unknown'`).
 *  - null:      no ground at all: the night is lived by a radio, a screen or a telephone, or it is basketball (a hall).
 *
 * The answer is read off the archive's own row: the sides, the competition, the venue. Never by hand, night by night.
 * The three grounds are nobody's: they stand for a kind of place. What the scene SAYS of the venue stays the record's.
 */
import type {ArchiveRef} from '@/lib/life/universal/types'
import {nightKindOf} from '../cinema/nights'

export type AwayGround = 'quarter' | 'bowl' | 'europe'
export const AWAY_GROUND_IDS: readonly AwayGround[] = ['quarter', 'bowl', 'europe']
export type GroundWhy = 'home' | 'domestic-away' | 'big-open-ground' | 'final' | 'neutral' | 'continental-away' | 'abroad' | 'no-ground' | 'hall' | 'unknown'
export type GroundPick = {ground: AwayGround | 'home' | null; why: GroundWhy}

export type GroundClub = {id: string; /** the club's own ground, every name it is recorded under */ grounds: readonly string[]; city: string | null; country: string | null; /** the spellings its archive writes it in */ names: readonly string[]}
export type GroundNight = Pick<ArchiveRef, 'title' | 'hint' | 'on'> & {match?: ArchiveRef['match']
  /** the venue, only where a record names it */ venue?: string | null
  /** the record itself says the ground was neutral */ neutral?: boolean
  /** the stage of the competition as the record of the match or of its goals writes it, in the record's own language */ stage?: string | null
  sport?: string | null}

const fold = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ı/g, 'i').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
const CONTINENTAL = /\b(uefa|europa|european|champions league|conference league|cup winners|intertoto|caf|fifa|club world cup|mitropa|balkans?)\b/
const FINAL = /\bfinals?\b|(?:^| )גמר(?: |$)/, NOT_FINAL = /\b(semi|quarter|half|1 2|1 4|ceyrek|yari) finals?\b|(?:^| )(?:חצי|רבע|שמינית) גמר(?= |$)/g
const LEGS = /\b(leg|legs)\b/
/** the big open grounds the records name (a track round the pitch, or a bowl built for finals) */
const BIG_OPEN = /\b(ramat gan|olympic stadium|olimpico|olimpiyat|hampden|ibrox)\b/
/** where the venues the records name are, when it is not said beside them: only what decides "outside the club's country" */
const PLACES: readonly [RegExp, string][] = [
  [/\b(agadir|marrakesh|marrakech|casablanca|rabat)\b/, 'Morocco'], [/\b(cotonou)\b/, 'Benin'], [/\b(seville|sevilla)\b/, 'Spain'],
  [/\b(nicosia|gsp)\b/, 'Cyprus'], [/\b(athens|piraeus|nea smyrni|opap)\b/, 'Greece'], [/\b(backa topola|belgrade|beograd)\b/, 'Serbia'],
  [/\b(ramat gan|bloomfield|tel aviv|petah tikva|jerusalem|haifa)\b/, 'Israel'], [/\b(hampden|ibrox|glasgow)\b/, 'Scotland'], [/\b(dublin)\b/, 'Ireland'],
]
export const placeOf = (venue: string): string | null => { const v = fold(venue); return PLACES.find(([re]) => re.test(v))?.[1] ?? null }

/** the sides as the title writes them ("A 2-1 B"), when the row holds no structured match: which of them is the club */
function sideOf(title: string, names: readonly string[]): 'home' | 'away' | null {
  const m = /^(.+?)\s+\d+\s*[-–—]\s*\d+\s+(.+?)(?:\s*[,(].*)?$/.exec(title)
  if (!m || /\b(beat|won|drew|lost)\b/i.test(m[1]!)) return null
  const is = (s: string) => { const f = ` ${fold(s)} `; return names.some(n => { const k = fold(n); return k.length > 2 && f.includes(` ${k} `) }) }
  const h = is(m[1]!), a = is(m[2]!)
  return h === a ? null : h ? 'home' : 'away'
}

/** the venue the record names: its own field, else the one its competition line says ("... at the Nea Smyrni Stadium") */
const venueOf = (n: GroundNight): string | null => n.venue?.trim() || /\b(?:at|in)(?: the)? ([A-Z][\p{L}' ]+)/u.exec(n.hint ?? '')?.[1]?.trim() || /\bin ([A-Z][\p{L}]+)$/u.exec(n.title)?.[1] || null

export function groundPick(club: GroundClub, night: GroundNight | null | undefined, mission?: string | null): GroundPick {
  const kind = mission ? nightKindOf(mission) : null
  if (kind && kind !== 'stand') return {ground: null, why: 'no-ground'}
  if (!night) return {ground: 'home', why: 'home'}
  const m = night.match ?? null
  if (night.sport === 'basketball' || (m && m.homeGoals + m.awayGoals > 60)) return {ground: null, why: 'hall'}
  const comp = fold(`${night.hint ?? ''} ${night.title} ${m?.note ?? ''} ${night.stage ?? ''}`), venue = venueOf(night)
  const continental = CONTINENTAL.test(comp), side = m?.us ?? sideOf(night.title, club.names)
  const isFinal = FINAL.test(comp.replace(NOT_FINAL, ' ')) && !LEGS.test(comp)
  const v = venue ? fold(venue) : null, own = !!v && club.grounds.some(g => { const k = fold(g); return !!k && (v.includes(k) || k.includes(v)) })
  const land = venue ? placeOf(venue) : null, abroad = !!land && !!club.country && land !== club.country
  // whoever is written first, a night the record puts at his own ground is a night at home
  if (own) return {ground: 'home', why: 'home'}
  if (abroad) return {ground: 'europe', why: 'abroad'}
  if (isFinal) return continental && !land ? {ground: 'europe', why: 'abroad'} : {ground: 'bowl', why: 'final'}
  if (night.neutral) return {ground: 'bowl', why: 'neutral'}
  if (side === 'home') {
    // written first, at a ground that is not his, in his own country: a semi-final or a tournament's neutral ground
    const inCity = !!v && !!club.city && v.includes(fold(club.city)), cupTie = /\bsemi final|world cup\b/.test(comp)
    return v && !inCity && cupTie ? {ground: 'bowl', why: 'neutral'} : {ground: 'home', why: 'home'}
  }
  if (side === 'away') {
    if (continental) return {ground: 'europe', why: 'continental-away'}
    return v && BIG_OPEN.test(v) ? {ground: 'bowl', why: 'big-open-ground'} : {ground: 'quarter', why: 'domestic-away'}
  }
  // the row does not say who was at home: the club's own ground, as before, and it is listed
  return {ground: 'home', why: 'unknown'}
}

/** home ground | quarter | bowl | europe (null: no ground that night) */
export const groundFor = (club: GroundClub, night: GroundNight | null | undefined, mission?: string | null): GroundPick['ground'] => groundPick(club, night, mission).ground
