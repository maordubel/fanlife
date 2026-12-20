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
 * A night whose title IS a scoreline carries who scored for the club and when, where the club's own match record of that
 * day holds them (spec 19.12.2026 §3: "every fixture names the real opponent, score, venue and scorers from that club's
 * archive"). Only when the day has exactly one recorded match (`lifeMatches`), the record's score and side agree with the
 * title's, and the record names every one of the club's goals: then the title's own reading gets the record's detail.
 * Every club, every shared chapter the Fitter dates: the live match names the scorer at his minute (liveMatch.ts).
 */
export function withRecordedDetail(data: Pick<ClubData, 'matches' | 'goals'>, anchors: ArchiveRef[], names: readonly string[], club: string | null = null): ArchiveRef[] {
  const facts = lifeMatches(data, club)
  // a record written as a name and a score only ("A 2-1 B", UEFA's own rows): its scorers, when it is the day's one record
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
  return anchors.map(a => {
    if (a.match || a.precision !== 'day' || !a.on) return a
    const f = facts[a.on]?.detail?.scorers.length ? facts[a.on] : named(a.on)
    if (!f?.detail?.scorers.length) return a
    const m = readMatch(a.title, names)
    if (!m || m.homeGoals !== f.homeGoals || m.awayGoals !== f.awayGoals || m.us !== f.us) return a
    const ours = m.us === 'home' ? m.homeGoals : m.awayGoals
    if (f.detail.scorers.length !== ours) return a
    return {...a, match: {...m, detail: f.detail}}
  })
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
    anchors: withRecordedDetail(data, withRecordedMatch(data, lifeAnchors(data)), spellingsOf(data.identity.name, data.identity.id), data.identity.id),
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
