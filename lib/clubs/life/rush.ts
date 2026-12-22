/**
 * The club side of LIFE · RUSH: one club's approved archive, shaped as the view the Fitter reads.
 *
 * A read-model over `ClubData`, like every game (rule 1): the nights are exactly the rows a universal
 * life may stand on (`lifeAnchors`), the rival is the approved primary rival, the ground is the
 * stadium the pack records as the home ground. Nothing here parses a page or adds a fact.
 */
import type {ClubData} from '@/lib/clubs/contract'
import {lifeAnchors, lifeMatches} from './pack'
import type {ArchiveRef, MatchFacts} from '@/lib/life/universal/types'
import {CLUB_SPELLINGS} from '@/lib/clubs/spellings'
import {clubWorld} from '@/lib/clubs/world'
import {namesOf, norm, sameClub} from '@/lib/fixtures/names'
import {REGISTRY} from '@/lib/master/registry'
import type {ClubArchiveView} from '@/lib/life/rush/archive'
import {fitClub, type Fit} from '@/lib/life/rush/fit'
import type {RushDoor} from '@/lib/life/rush/call'
import type {VoxelSkin} from '@/lib/life/universal/skin'
import {readMatch} from '@/lib/life/universal/match'
import awayDaysMaster from '@/content/generated/away-days-master.json'

type Named = {name?: unknown; aliases?: unknown; role?: unknown; city?: unknown}

const approved = <T,>(rows: {status: string; confidence: number; value: T}[] | null | undefined) =>
  (rows ?? []).filter(r => r.status === 'approved' && r.confidence >= 2).map(r => r.value)

/** Every spelling of a club: its own archive's, the Hebrew archive's, and (for a registry club) the spellings its own archive uses. */
function spellingsOf(name: string, id?: string): string[] {
  const reg = id ?? REGISTRY.find(c => sameClub(c.name, name))?.id
  return [...new Set([...namesOf(name), ...(reg ? CLUB_SPELLINGS[reg] ?? [] : [])])]
}

/** Words that never identify a club by themselves: a title that says only "Maccabi" is not a derby. */
const GENERIC = new Set(['maccabi', 'hapoel', 'beitar', 'bnei', 'fc', 'fk', 'sk', 'nk', 'sc', 'sv', 'ac', 'afc', 'cf', 'real', 'sporting', 'united', 'city', 'dinamo', 'dynamo', 'athletic', 'atletico'])

/**
 * The rival as the archive's titles shorten it: "FK Velež Mostar" is written "Velež" in Mostar's own
 * records. The club's own city and the club-form words come off; what is left must be a distinctive word.
 */
function shortRival(name: string, city: string): string | null {
  const cityWords = new Set(norm(city).split(' '))
  const left = norm(name).split(' ').filter(w => w && !cityWords.has(w) && !GENERIC.has(w))
  return left.length && left.join(' ').length >= 4 ? left.join(' ') : null
}

/**
 * A curated night whose own title is not a scoreline ("minute 86") still stands on the club's recorded match of that
 * day: when the club's approved match records hold exactly ONE match that day, the row carries that match's facts
 * (`lifeMatches`), its recorded name as the note ("The title decider · against Maccabi Haifa") and its source beside
 * the row's own. Nothing is added that the two records do not say; a day with no match, or two, is left as it was.
 */
export function withRecordedMatch(data: Pick<ClubData, 'matches' | 'goals' | 'sources'>, anchors: ArchiveRef[]): ArchiveRef[] {
  const facts = lifeMatches(data)
  const byId = new Map(data.sources.map(s => [s.id, s]))
  return anchors.map(a => {
    if (a.match || a.precision !== 'day' || !a.on || /\d+\s*[–—-]\s*\d+/.test(a.title) || !facts[a.on]) return a
    const rows = (data.matches ?? []).filter(f => f.status === 'approved' && f.confidence >= 2 && (f.value as unknown as {on?: string}).on === a.on)
    if (rows.length !== 1) return a
    const row = rows[0]!, name = (row.value as unknown as {name?: unknown}).name
    const more = row.sources.flatMap(id => { const s = byId.get(id); return s && !a.sources.some(x => x.title === s.title && x.url === s.url) ? [{title: s.title, publisher: s.publisher, url: s.url}] : [] })
    return {...a, match: {...facts[a.on]!, note: typeof name === 'string' && name.trim() ? name.trim() : null}, sources: [...a.sources, ...more]}
  })
}

/**
 * Who scored for the club and when, by day, where the club's own match record of that day holds them (spec 19.12.2026 §3:
 * "every fixture names the real opponent, score, venue and scorers from that club's archive"): the day's one structured
 * record (`lifeMatches`), else the day's one row written as a name and a score with its scorers ("A 2-1 B", UEFA's own
 * rows). A day with two different scorelines, or a scorer without a name, gives nothing. The rows themselves are left as
 * recorded: `storyNights` hands a dated chapter this detail only when the night's own title reads the same score and side
 * and the record names every one of the club's goals (night.ts), so the live match names the scorer at his minute.
 */
export function recordedDetails(data: Pick<ClubData, 'matches' | 'goals'>, names: readonly string[], club: string | null = null): Record<string, MatchFacts> {
  const facts = lifeMatches(data, club)
  type Row = {on?: string; name?: string; scorers?: {name?: string | null; minute?: number | null}[]}
  const byDay = new Map<string, Row[]>()
  for (const f of data.matches ?? []) { const v = f.value as unknown as Row
    if (f.status === 'approved' && f.confidence >= 2 && v.on && typeof v.name === 'string') byDay.set(v.on, [...(byDay.get(v.on) ?? []), v]) }
  const named = (day: string): MatchFacts | null => {
    const rows = byDay.get(day) ?? []
    // the same match recorded twice (a match row and a timeline row) is one match; two different scorelines are two
    const scored = rows.filter(r => r.scorers?.length), m = scored.length === 1 ? readMatch(scored[0]!.name!, names) : null
    if (!m || new Set(rows.map(r => readMatch(r.name!, names)).filter(Boolean).map(x => `${x!.homeGoals}-${x!.awayGoals}`)).size > 1) return null
    const sc = scored[0]!.scorers!
    if (!sc.every(x => typeof x.name === 'string' && x.name.trim())) return null
    return {...m, detail: {scorers: sc.map(x => ({name: x.name!, minute: Number.isInteger(x.minute) ? x.minute! : null})), lineup: [], bench: []}}
  }
  const out: Record<string, MatchFacts> = {}
  for (const day of new Set([...Object.keys(facts), ...byDay.keys()])) {
    const f = facts[day]?.detail?.scorers.length ? facts[day] : named(day)
    if (f?.detail?.scorers.length) out[day] = f
  }
  return out
}

/** Hapoel Tel Aviv's home ties played abroad (the away-days master: the designated home side, physically abroad, e.g. the
 *  2002 UEFA Cup ties in Florence and Sofia): the day is a home row in the archive but not a night at the home ground */
const HOME_ABROAD: Readonly<Record<string, ReadonlySet<string>>> = {
  'hapoel-tel-aviv': new Set(((awayDaysMaster as unknown as {visits?: {playedOn?: string; designatedSide?: string; physicallyAbroad?: boolean}[]}).visits ?? [])
    .filter(v => v.designatedSide === 'HOME' && v.physicallyAbroad && v.playedOn).map(v => v.playedOn!)),
}
const withVenue = (club: string, anchors: ArchiveRef[]): ArchiveRef[] => {
  const abroad = HOME_ABROAD[club]
  return abroad?.size ? anchors.map(a => (a.precision === 'day' && a.on && abroad.has(a.on) ? {...a, venue: 'neutral' as const} : a)) : anchors
}

export function rushView(data: ClubData): ClubArchiveView {
  const rival = approved(data.rivals as {status: string; confidence: number; value: Named}[] | null)[0]
  const ground = approved(data.stadiums as {status: string; confidence: number; value: Named}[] | null)
    // a stadium is the home ground when the pack says so, or (no role recorded) when it stands in the club's own city —
    // a neutral final venue abroad is never mistaken for home
    .find(s => typeof s.name === 'string' && (s.role === 'home ground' || (s.role === undefined && s.city === data.identity.city)))
  return {
    clubId: data.identity.id,
    name: data.identity.name,
    city: data.identity.city,
    ownNames: spellingsOf(data.identity.name, data.identity.id),
    rival: rival && typeof rival.name === 'string'
      ? {name: rival.name, aliases: [...new Set([...(Array.isArray(rival.aliases) ? rival.aliases.filter((a): a is string => typeof a === 'string') : []), ...spellingsOf(rival.name), ...[shortRival(rival.name, data.identity.city)].filter((a): a is string => !!a)])].filter(a => a !== rival.name)}
      : null,
    // the pack's recorded home ground, else the ground the club's sourced world file names (two publishers, rule 100)
    ground: ground ? String(ground.name) : clubWorld(data.identity.id)?.ground?.name ?? null,
    anchors: withVenue(data.identity.id, withRecordedMatch(data, lifeAnchors(data))),
    recorded: recordedDetails(data, spellingsOf(data.identity.name, data.identity.id), data.identity.id),
  }
}

/** Every mission template fitted to this club, most relevant first. */
export const clubMissions = (data: ClubData): Fit[] => fitClub(rushView(data))

/**
 * What LIFE receives about RUSH for this club: every template's fit (with its research), the club's names,
 * and the gate as the club's own signs write it — the number only when the club's sourced terrace line
 * names one (rule 101), never a guessed one. Only the one night each fit is bound to travels; a mission
 * inside a chapter stands on that chapter's night (`chapterFit`), which LIFE already holds.
 */
export function rushDoor(data: ClubData, skin: Pick<VoxelSkin, 'strings'>): RushDoor {
  const view = rushView(data)
  const word = skin.strings.gate ?? 'Gate'
  const n = clubWorld(data.identity.id)?.terrace ? /\bgate\s+(\d{1,2})\b/i.exec(clubWorld(data.identity.id)!.terrace!.name) : null
  const {anchors: _anchors, ...names} = view
  return {fits: fitClub(view), view: names, gateLabel: n ? `${word} ${n[1]}` : word}
}
