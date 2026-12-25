/**
 * LIFE · THE MASTER SCRIPT — the renderer (owner, 17.12.2026: "full direction instructions for every script; every word
 * of every dialogue; step by step for every arrival at every match shown, with its YouTube link; step by step for every
 * mission, every challenge, every arrival at a mini-game; for every club").
 *
 * Pure given a club's context (`ClubCtx`, loaded by `build.ts`): it reads the code that plays (missions, dramas, the cast
 * book, check-ins, player meetings, paths, endings, THE WORKER's graph), resolves every words key to its English text with
 * the club's own names the way the host does (`HoodHost`: castName / castBookName / packNamesOf / fillPorted), and writes
 * Markdown. A date, a score, a competition or a link comes only from the club's READY archive rows and the watch layer;
 * nothing is typed here. Rule: docs/rules/life-master-script.md.
 */
import type {ArchiveRef} from '@/lib/life/universal/types'
import type {PersonId} from '@/lib/life/hood/types'
import {HOOD_WORDS, hoodWord} from '@/lib/life/hood/words'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {LIFE_MISSIONS, LIFE_SPINE, LIFE_STAGES} from '@/lib/life/hood/story/stages'
import type {Cond, Effect, Mission, StoryStep} from '@/lib/life/hood/story/types'
import {CORE} from '@/lib/life/hood/story/order'
import {trackOfMission, TRACKS} from '@/lib/life/hood/story/tracks'
import {gatedKey} from '@/lib/life/hood/story/tracks/scenes'
import {def3d, isInWorld} from '@/lib/life/hood/acts3d'
import {gateNumber} from '@/lib/life/hood/cinema/gate'
import {chapterOf, localOf, PATHS, closeWho, actAfterSay} from '@/lib/life/hood/story/script'
import {pathSceneOf} from '@/lib/life/hood/story/script/paths'
import {challengeFor, type Challenge} from '@/lib/life/hood/story/challenge/table'
import {wayAct} from '@/lib/life/hood/story/way-acts'
import {MOMENTS} from '@/lib/life/hood/story/moments'
import {DRAMAS, FARES, choiceKey, lineKey, replyKey} from '@/lib/life/hood/story/drama'
import type {Drama, DLine} from '@/lib/life/hood/story/drama/types'
import {LOVE} from '@/lib/life/hood/story/drama/love'
import {CHECK_INS} from '@/lib/life/hood/story/drama/checkins'
import {PLAYER_MEETS} from '@/lib/life/hood/story/drama/players'
import {DATA as WORKER} from '@/lib/life/hood/story/drama/worker-talks.gen'
import {CLUB_COLOUR, fillPorted, WORKER_CLUB, type WBranch, type WChoice} from '@/lib/life/hood/story/drama/worker'
import {CAST_BOOK, NEIGHBOUR_SCENES, castBookName, castEntry, type CastEntry} from '@/lib/life/hood/castBook'
import {castName, castWhoAt, packNamesOf, type CastWho} from '@/lib/life/hood/cast'
import {BECAME, COMPANY, WEALTH, LOVE_END} from '@/lib/life/hood/story/ending'
import {filmAfter, filmShots, filmWords, bridgeForAge, bridgeTitle, walkHomeOf, isBridge, type FilmId} from '@/lib/life/hood/film'
import {ARRIVAL_COVERED, toTheGround} from '@/lib/life/hood/arrival'
import {stubKept} from '@/lib/life/hood/cupboard'
import {goalsOf, ourGoals} from '@/lib/life/hood/matchday'
import {clockLabel, dayPart, missionStart} from '@/lib/life/hood/daylight'
import {cityOf, groundAt, bearingKm, landmarkState} from '@/lib/life/hood/city'
import {watchForNight, watchUrl, type WatchAnswer} from '@/lib/life/watch'
import {addStoryWords} from '@/lib/life/hood/story/words'
import {entryHook, exitHook} from '@/lib/life/hood/story/drama/hooks'
import {dayOf, greatRowsOf, memoryDrama, morningDrama, nightDrama, type Built, type GreatWire} from '@/lib/life/hood/story/drama/great'
import {endedAs} from '@/lib/life/hood/decided'
import {direct, directionLines, quote, sceneClock, type SceneFacts, type SceneKind} from '@/lib/life/hood/story/direction'
import {stageOf} from '@/lib/life/hood/story/director'

/* ───────────── the club, as the build hands it ───────────── */
type V = {x: number; z: number}
/** the district map of PR #816 (`public/life/city/<club>.json`), the fields the master reads */
export type DistrictLite = {club: string; name: string; licence: string; fetched: string
  streets: {name: string | null; cls: string; kind: string; p: V[]}[]
  rooms: {id: string; basis: string; name: string | null; street: string | null; dist: number; door: V}[]
  route: V[]; coast?: V[][]; marks?: {id: string; glyph: string; at: V}[]; skyline?: {id: string; glyph: string; at: V; from: number | null; to: number | null}[]
  bus?: {line: V[]; stops: {name: string | null; d?: number}[]} | null}
export type ClubCtx = {
  id: string; name: string; town: string | null; country: string | null; born: number | null
  pack: {cast?: Readonly<Record<string, {name: string; role: string}>>; given?: Readonly<Record<string, string>>}
  nights: Readonly<Record<string, ArchiveRef>>; legs: Readonly<Record<string, ArchiveRef>>
  cards: readonly {id: string; name: string; from: number; to: number}[]
  district: DistrictLite | null; districtFrom: string | null
  /** the sight lines of the district's walk (`hood.sight.*`), read from the same source as the district */
  sightWords: Readonly<Record<string, string>>
  /** the club's great nights as the LIFE page sends them (things.great) */
  great?: readonly GreatWire[]
}
export type MasterStats = {club: string; scenes: number; missions: number; dramas: number; meetings: number; checkIns: number; worker: number; lines: number; choices: number; nights: number; nightsWithLink: number; nightsWithMatch: number; missing: string[]; links: string[]}

/* ───────────── small helpers ───────────── */
/** a line in quotation marks, unless it is already one whole quotation */
const q = (t: string): string => (/^“[^“]*$/.test(t) ? (t.endsWith('”') ? t : `${t}”`) : `“${t}”`)
/** an id of the code (a flag, an item): in a code span */
const code = (t: string): string => `\`${t.replace(/`/g, '')}\``
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const esc = (s: string) => s.replace(/\r?\n/g, ' ').trim()
const human = (id: string) => id.replace(/[-_:]+/g, ' ').trim()
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`
/** the release year: nothing later is printed as a date */
export const RELEASE_YEAR = 2026
const compassWord = (b: number): string => ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round((((b % 360) + 360) % 360) / 45) % 8]!
const PLACE_OF: Readonly<Record<string, string>> = {kitchen: 'home', yard: 'pitch', court: 'pitch', barrier: 'ground'}
/** THE WORKER's street names for the hood's four (worker.ts → WHO): a line spoken by Kobi is Dad's */
const WORKER_STREET: Readonly<Record<string, string>> = {kobi: 'dad', ofir: 'mate', rafi: 'kiosk', shopkeeper: 'kiosk', batya: 'neighbour'}
const STREET_PLACE: Readonly<Record<string, string>> = {dad: 'home', mate: 'corner', kiosk: 'kiosk', neighbour: 'home', home: 'home', organiser: 'station'}
/** the district room a hood place stands in (PR #816's rooms) */
const ROOM_OF: Readonly<Record<string, string>> = {flat_cheap: 'flat-cheap', flat_average: 'flat-average', flat_luxury: 'flat-luxury', adult_home: 'adult-home'}

/** the scenes of the runtime that play on a club: its missions (the shared life, its own track and scenes), its
 * conversations, the cast book's people who stand on it, the check-ins of those conversations, THE WORKER's talks */
export function clubScope(club: string) {
  const trackFlagOf = (m: Mission): string | null => (m.needs?.has ?? []).find(f => f.startsWith('track:') && !f.slice(6).includes(':'))?.slice(6) ?? null
  const missionClub = (m: Mission): string | null => trackOfMission(m.id)?.club ?? localOf(m.id)?.club ?? trackFlagOf(m)
  const MINE = LIFE_MISSIONS.filter(m => { const c = missionClub(m); return !c || c === club })
  const MINE_IDS = new Set(MINE.map(m => m.id))
  const realElsewhere = (who: string) => { const c = castEntry(who); return !!c && c.kind === 'real' && !!c.club && c.club !== club }
  const DR = DRAMAS.filter(d => (!d.club || d.club === club) && !realElsewhere(d.who))
  const CB = CAST_BOOK.filter(c => !(c.kind === 'real' && c.club && c.club !== club))
  const CI = CHECK_INS.filter(x => DR.some(d => d.id === x.after) && !realElsewhere(x.who))
  const TALKS = Object.entries(WORKER.talks).filter(([, t]) => club === WORKER_CLUB || t.port)
  return {MINE, MINE_IDS, DR, CB, CI, TALKS}
}

/** the master for one club */
export function renderMaster(ctx: ClubCtx): {files: Record<string, string>; stats: MasterStats} {
  const club = ctx.id, isWorker = club === WORKER_CLUB
  const missing = new Set<string>(), links = new Set<string>()
  const stats: MasterStats = {club, scenes: 0, missions: 0, dramas: 0, meetings: 0, checkIns: 0, worker: 0, lines: 0, choices: 0, nights: 0, nightsWithLink: 0, nightsWithMatch: 0, missing: [], links: []}
  /** the calendar year at an age, for the city's own air and skyline */
  const hookTail = new Map<string, string>()
  const realYear = (age: number): number | null => (ctx.born === null ? null : ctx.born + age)
  /** the year printed: none after the release year (a life in the years ahead stays undated) */
  const yearAt = (age: number): number | null => { const y = realYear(age); return y !== null && y <= RELEASE_YEAR ? y : null }
  const pack = packNamesOf(ctx.pack)
  const nm = (who: CastWho) => castName(club, who, pack, hoodWord)

  /* the names, as HoodHost gives them, at an age (the neighbour is Ilan before 2000) */
  const hero = castName(club, 'hero', null, hoodWord) ?? hoodWord('hood.name.default')
  const mum = nm('mum') ?? hoodWord('hood.who.mum')
  function names(age: number): Record<string, string> {
    const out: Record<string, string> = {dad: hoodWord('hood.who.dad'), mate: nm('mate') ?? hoodWord('hood.who.mate'), kiosk: nm('kiosk') ?? hoodWord('hood.who.kiosk'), neighbour: nm('neighbour') ?? hoodWord('hood.who.neighbour')}
    if (castWhoAt('neighbour', yearAt(age)) === 'ilan') out.neighbour = castName(club, 'ilan', pack, hoodWord) ?? out.neighbour!
    return out
  }
  const storyVars = (age: number): Record<string, string> => {
    const n = names(age), own = (id: 'mate' | 'kiosk') => (nm(id) ?? hoodWord(`hood.who.${id}`).toLowerCase())
    // as HoodHost gives them: the club's own elder for THE WORKER's Efi, and the ultras' gate from the club's gate table
    return {mate: own('mate'), kiosk: own('kiosk'), neighbour: n.neighbour!, efi: nm('efi') ?? hoodWord('hood.who.elder').toLowerCase(), ultras: gateNumber(club, 'friends-side') ?? '', name: hero, dad: n.dad!, mum, town: ctx.town ?? '[the town]', club: ctx.name, ...FARES}
  }
  const hoodVars = (age: number): Record<string, string> => {
    const n = names(age)
    return {mate: n.mate!, kiosk: n.kiosk === hoodWord('hood.who.kiosk') ? hoodWord('hood.who.kiosk').toLowerCase() : `${n.kiosk}’s kiosk`, name: hero, ...FARES}
  }
  const castNameOf = (id: string): string => { const c = castEntry(id); return c ? castBookName(club, c, hoodWord) ?? hoodWord(`hood.cb.${id}.role`) : id }
  /** a drama's speaker (HoodHost speakerName) */
  function speaker(sp: string, age: number): string {
    if (sp === 'n') return ''
    if (sp === 'hero') return hero
    const n = names(age)
    if (sp in n) return n[sp]!
    if (sp === 'mum') return mum
    if (castEntry(sp)) return castNameOf(sp)
    if (sp in WORKER_STREET) return speaker(WORKER_STREET[sp]!, age)
    if (sp.startsWith('player:')) return '[the player]'
    return probe(`dr.who.${sp}`, age) ?? probe(`hood.who.${sp}`, age) ?? (missing.add(`dr.who.${sp}`), cap(human(sp)))
  }
  /** THE WORKER's ported lines: the club's own people (HoodHost's nameOf) */
  const portName = (k: string): string => k === 'hero' ? hero : k === 'mum' ? mum : k in names(20) ? names(20)[k]! : (() => { const c = castEntry(k); return c ? castBookName(club, c, hoodWord) ?? '' : '' })()

  /** a words key, filled; null (and counted) when the game has no words for it */
  function raw(key: string): string | undefined {
    let s: string | undefined = STORY_WORDS[key] ?? HOOD_WORDS[key]
    if (s === undefined) s = !isWorker && WORKER.ported?.[key] ? fillPorted(WORKER.ported[key]!, portName, club) : WORKER.words[key]
    if (s === undefined && key.startsWith('hood.sight.')) s = ctx.sightWords[key]
    return s
  }
  /** a key that may or may not have words (a variant): never counted as missing */
  const probe = (key: string, age: number, extra: Record<string, string> = {}): string | null => (raw(key) === undefined ? null : word(key, age, extra))
  function word(at: string, age: number, extra: Record<string, string> = {}): string | null {
    const key = gatedKey(at, gateNumber(club, 'friends-side'))
    const s = raw(key)
    if (s === undefined) { missing.add(key); return null }
    const vars = {...(key.startsWith('story.') || key.startsWith('feel.') || key.startsWith('era.') ? storyVars(age) : hoodVars(age)), ...extra}
    return esc(s.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? `[${k}]`))
  }
  const w = (key: string, age: number, extra?: Record<string, string>): string => word(key, age, extra) ?? '(no line written)'
  const printed = new Set<string>()
  const said = (key: string, age: number, extra?: Record<string, string>): string => { printed.add(key); return w(key, age, extra) }
  const placeName = (p: string, age: number) => word(`hood.place.${p}`, age) ?? cap(human(p))

  /* ───────────── which scenes are this club's ───────────── */
  const {MINE, MINE_IDS, DR, CB, CI, TALKS} = clubScope(club)

  /* ───────────── titles and the flag index (who sets what, what opens on it) ───────────── */
  const titleOf = (id: string): string => {
    if (MINE_IDS.has(id) || LIFE_MISSIONS.some(m => m.id === id)) return word(`story.m.${id}.title`, 20) ?? id
    const d = DRAMAS.find(x => x.id === id); if (d) return d.title
    return id
  }
  const needers = new Map<string, string[]>()
  const addNeed = (f: string, id: string) => { const a = needers.get(f) ?? []; if (!a.includes(id)) a.push(id); needers.set(f, a) }
  for (const m of MINE) {
    for (const f of [...(m.needs?.has ?? []), ...(m.needs?.any ?? [])]) addNeed(f, m.id)
    for (const a of m.approaches) for (const f of [...(a.needs?.has ?? []), ...(a.needs?.any ?? [])]) addNeed(f, `${m.id}`)
  }
  for (const d of DR) { for (const f of [...(d.needs?.has ?? []), ...(d.needs?.any ?? [])]) addNeed(f, d.id); for (const c of d.choices) for (const f of [...(c.needs?.has ?? []), ...(c.needs?.any ?? [])]) addNeed(f, d.id) }
  const opensText = (flag: string): string => { const n = (needers.get(flag) ?? []).filter(id => id !== flag); return n.length ? ` — opens: ${n.slice(0, 5).map(id => `${q(titleOf(id))} (${id})`).join(', ')}${n.length > 5 ? ` and ${n.length - 5} more` : ''}` : '' }

  /** a memory's name (THE WORKER's carry its year; on another club the year is not this club's, so it is not printed) */
  const evName = (ev: string): string => human(isWorker ? ev : ev.replace(/-(19|20)\d\d$/, ''))
  /** a flag, in plain words */
  function flagText(f: string, v: unknown, age: number): string {
    const val = v === undefined || v === true ? '' : ` = ${String(v)}`
    if (f.startsWith('story:done:')) return `after ${q(titleOf(f.slice(11)))}`
    if (f.startsWith('keep:')) return `has ${q(word(`story.keep.${f.slice(5)}`, age) ?? human(f.slice(5)))} in the Box`
    if (f.startsWith('bond:')) return `is close to ${speaker(f.slice(5), age) || f.slice(5)}`
    if (f.startsWith('dr:')) return `after the conversation ${q(titleOf(f.slice(3)))}${val}`
    if (f.startsWith('scene:cb-')) return `after meeting ${castNameOf(f.slice(9))}${val}`
    if (f.startsWith('bio:lean:')) return `leans toward the ${f.slice(9)} life`
    if (f.startsWith('bio:opens:') || f.startsWith('path:open:')) { const code = f.split(':')[2]!; return `the road ${q(word(`story.path.${code}`, age) ?? code)} is open` }
    if (f.startsWith('promise:')) return `promise ${q(human(f.slice(8)))}${v ? `: ${String(v)}` : ''}`
    if (f.startsWith('owner:')) return `the ${human(f.slice(6))} is held by ${speaker(String(v), age) || String(v)}`
    if (f.startsWith('mem:')) { const [, who, ev] = f.split(':'); return `${speaker(who!, age) || who} remembers: ${evName(ev ?? '')}` }
    if (f.startsWith('aff:') || f.startsWith('trust:')) { const [k, who] = f.split(':'); return `${k === 'aff' ? 'fondness' : 'trust'} of ${speaker(who!, age) || who}${val}` }
    if (f.startsWith('track:') && !f.slice(6).includes(':')) return `the club’s track is open`
    if (f.startsWith('love:')) return `love: ${human(f.slice(5))}${val}`
    if (f.startsWith('pres:')) return `how he lived the night${val}`
    return `the life remembers ${code(f)}${val}`
  }
  const condText = (c: Cond | undefined, age: number): string | null => {
    if (!c) return null
    const out = [...(c.has ?? []).map(f => flagText(f, undefined, age)), ...(c.not ?? []).map(f => `not ${flagText(f, undefined, age)}`), ...(c.money ? [`holds at least ${c.money} coins`] : []), ...(c.any?.length ? [`any of: ${c.any.map(f => flagText(f, undefined, age)).join(' / ')}`] : [])]
    return out.length ? out.join('; ') : null
  }
  function fxText(e: Effect, age: number): string {
    if ('bond' in e) return `${speaker(e.bond, age) || e.bond} ${e.n >= 0 ? '+' : ''}${e.n} (bond)`
    if ('money' in e) return `${e.money >= 0 ? '+' : ''}${e.money} coins`
    if ('rep' in e) return `reputation ${e.rep >= 0 ? '+' : ''}${e.rep}`
    if ('keep' in e) return `keeps ${q(w(`story.keep.${e.keep}`, age))} in the Box${e.ifFlag ? ` (only if ${flagText(e.ifFlag[0], e.ifFlag[1], age)})` : ''}`
    if ('drop' in e) return `gives away ${q(w(`story.keep.${e.drop}`, age))}`
    const when = e.when ? ` (when ${flagText(e.when[0], e.when[1], age)})` : ''
    return `${flagText(e.flag, e.v, age)}${when}${opensText(e.flag)}`
  }
  const fxList = (fx: readonly Effect[] | undefined, age: number): string => (fx?.length ? fx.map(e => fxText(e, age)).join(' · ') : 'nothing material')

  /* ───────────── acts, challenges, steps ───────────── */
  /** a mini-game as it is played now: a game in the street brings its own goal, and the way to do it is the pause card's (`v` is the version the script asks for) */
  function actInfo(act: string, age: number, v?: string): {title: string; goal: string; how: string; scene: string} {
    const base = `story.act.${act}`, street = `story.act3d.do.${act}`
    const pick = (...keys: (string | false | undefined)[]): string | null => { for (const k of keys) { const x = k ? probe(k, age) : null; if (x) return x } return null }
    const line = (k: string): string | null => pick(v && `${base}.${v}.${k}`, v && `${base}.${k}.${v}`, `${base}.${k}`)
    const goal = pick(v && `${street}.${v}`, v && `${base}.goal.${v}`, v && `${base}.${v}.do`, street, `${base}.goal`, ...Object.keys(STORY_WORDS).filter(k => k.startsWith(`${base}.goal.`))) ?? '(no goal line written)'
    for (const k of Object.keys(STORY_WORDS)) if (k.startsWith(`${base}.`) || k === street || k.startsWith(`${street}.`)) printed.add(k)
    return {title: pick(v && `${base}.title.${v}`, v && `${base}.${v}.title`) ?? (isInWorld(act) && def3d(act).kind === 'run' ? w('story.act3d.title.run', age) : w(`${base}.title`, age)), goal, how: [line('touch'), line('detail')].filter(Boolean).join(' '), scene: line('scene') ?? ''}
  }
  const REASON: Readonly<Record<string, string>> = {kickoff: 'kick-off', curfew: 'Mum’s curfew', 'last-bus': 'the last bus', 'kiosk-shuts': 'the kiosk shutting', bell: 'the school bell', dark: 'dark', gates: 'the gates shutting', tea: 'tea on the table'}
  function challengeText(c: Challenge, age: number): string {
    const clock = 'clock' in c && c.clock ? ` against ${REASON[c.clock.reason] ?? c.clock.reason} (${c.clock.seconds} s; ${q(w(`feel.clock.${c.clock.reason}`, age, {left: `${c.clock.seconds} s`}))})` : ''
    switch (c.kind) {
      case 'timed': return `RUN${clock}. Out of time is a slip: the story bends, the mission still ends.`
      case 'sneak': return `SNEAK past somebody watching at ${placeName(c.at, age)}${clock}. Seen is a slip, never a game over.`
      case 'find': return `FIND: the first thing to fetch is hidden near where it should be; a clue says where${clock}.`
      case 'spend': return `SPEND at ${placeName(c.at, age)}: the coins in his pocket choose between ${c.offers.map(o => `${o.id} (${o.units})`).join(', ')}${clock}.`
      case 'bargain': return `BARGAIN at ${placeName(c.at, age)}: the price (${c.units}) is said and he talks it down, or not${clock}.`
      case 'promise': return `PROMISE: ${speaker(c.who[0], age)} expects him in ${c.seconds[0]} s and ${speaker(c.who[1], age)} in ${c.seconds[1]} s; the order is his.`
      case 'carry': return `CARRY: no running with it; ${c.knocks} knocks in the street is a slip${clock}.`
      case 'play': return `PLAY with his ${c.skill} at ${placeName(c.at, age)}${c.who ? ` beside ${c.who === 'child' ? w('hood.who.child', age) : speaker(c.who, age)}${c.slow ? ' (slow, somebody old)' : ''}` : ''}${c.points?.length ? `, pointing at ${c.points.map(p => placeName(p, age)).join(', ')}` : ''}. No clock; a weaker ending is a partial, never a mark against him.`
    }
  }
  const room = (place: string) => ctx.district?.rooms.find(r => r.id === (ROOM_OF[place] ?? place)) ?? null
  const realPlace = (place: string): string | null => { const r = room(place); return r ? [r.name, r.street ? `on ${r.street}` : null].filter(Boolean).join(' ') || null : null }
  const ITEM_OBJ = (item: string, age: number) => word(`story.o.collect.${item}`, age) ?? human(item)
  function stepText(s: StoryStep, age: number): string {
    if (s.do === 'talk') { const who = speaker(s.who, age); return `Talk to ${who} (${placeName(STREET_PLACE[s.who] ?? s.who, age)}): ${who}: ${q(said(s.say, age))}` }
    if (s.do === 'collect') return `Fetch ${s.n && s.n > 1 ? `${s.n} × ` : ''}${human(s.item)} at ${placeName(s.at, age)} — objective: ${q(ITEM_OBJ(s.item, age))}`
    const rp = realPlace(s.at)
    return `Go to ${placeName(s.at, age)}${rp ? ` (${rp})` : ''} — objective: ${q(w(`story.o.reach.${s.at}`, age))}`
  }

  /* ───────────── the night: arrival, the row, the link ───────────── */
  const city = cityOf(club)
  function watchLines(ans: WatchAnswer | null): string[] {
    if (!ans) return ['- **YouTube:** no recorded link.']
    const out: string[] = []
    if (ans.highlights) { const u = watchUrl(ans.highlights); if (u) { links.add(u); out.push(`- **YouTube (the match):** ${u} — ${q(ans.highlights.title)} (${ans.highlights.status}; recorded in \`${ans.highlights.source.file}\`)`) } }
    for (const h of ans.moreHighlights) { const u = watchUrl(h); if (u) { links.add(u); out.push(`- **More of the same night:** ${u} — ${q(h.title)} (recorded in \`${h.source.file}\`)`) } }
    if (!ans.highlights) out.push('- **YouTube (the match):** no recorded link of this match.')
    if (ans.ourFilm) { const u = watchUrl(ans.ourFilm); if (u) { links.add(u); out.push(`- **Our film${ans.ourFilmFit === 'night' ? ' of this night' : ans.ourFilmFit === 'season' ? ' of this season (not of this night)' : ' about the club (not about this night)'}:** ${u} — ${q(ans.ourFilm.title)} (recorded in \`${ans.ourFilm.source.file}\`)`) } }
    return out
  }
  function arrivalLines(m: Mission, age: number, way: string | null): string[] {
    const year = realYear(age), out: string[] = []
    const d = ctx.district
    if (d) {
      out.push(`- **The district (real map):** ${d.name} (${d.licence}; fetched ${d.fetched}; read from ${ctx.districtFrom}). The walk is the real route; the game plays it behind \`?city=1\` until the owner approves it.`)
      const home = d.rooms.find(r => r.id === 'home')
      out.push(`  1. **Home:** ${home?.street ? `on ${home.street}` : 'the family’s street'}${home?.basis === 'profile' ? ' (the street is the story’s; the district is real)' : ''}.`)
      out.push(...routeLines(d, year).map((l, i) => `  ${i + 2}. ${l}`))
    } else {
      out.push('- **The district:** not built yet for this club (the hood’s street, laid toward the ground on its real bearing).')
      if (city) {
        const g = groundAt(city, year), b = bearingKm(city.home.at, g.at)
        out.push(`  1. **Home:** ${probe(`city.place.${city.home.id}`, age) ?? human(city.home.id)}, ${probe(`city.place.${city.district}`, age) ?? human(city.district)} (${city.home.basis === 'design' ? 'the family’s street is the story’s; the district is real' : 'as sourced'}).`)
        out.push(`  2. **The way:** the ground (${probe(`city.ground.${g.id}`, age) ?? human(g.id)}) lies ${Math.round(b.bearing)}° (${compassWord(b.bearing)}) from home, ${b.km.toFixed(1)} km; the street is drawn that way.`)
        const sky = city.landmarks.filter(l => l.horizon && landmarkState(l, year) !== 'gone').map(l => `${human(l.id)}${landmarkState(l, year) === 'standing' ? '' : ` (${landmarkState(l, year)})`}`)
        if (sky.length) out.push(`  3. **On the horizon (the city’s sourced landmarks of that year):** ${sky.join(', ')}.`)
      }
    }
    const steps = way ? m.approaches.find(a => a.id === way)?.steps ?? [] : []
    if (steps.length) out.push(`- **His steps (the way ${q(w(`story.m.${m.id}.a.${way}`, age))}):** ${steps.map(s => stepText(s, age)).join(' → ')}`)
    const c = m.converge
    out.push(`- **The gate:** ${c.do === 'reach' ? `${q(w(`story.o.reach.${c.at}`, age))}` : stepText(c, age)}${!ARRIVAL_COVERED.has(m.id) ? '; the first time he physically reaches the ground for a night, the film “first-arrival” plays (the road, his father’s shoulder), never twice' : '; this chapter’s own walk with Dad is the first arrival (no second film)'}.`)
    const inside = m.kind === 'main' && m.day === 'matchday' && m.id !== 'too-dear' && !filmAfter(m.id) && c.do === 'reach' && c.at === 'ground'
    if (inside) out.push(`- **Inside:** through the gate in the wall, along the tunnel under the stand, out onto the walkway at the top of the terrace, down to the barrier: ${q(w('story.o.reach.barrier', age))}.`)
    return out
  }
  function routeLines(d: DistrictLite, year: number | null): string[] {
    const segD = (a: V, b: V, q: V) => { const dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.z - a.z) * dz) / l2)); return Math.hypot(a.x + dx * t - q.x, a.z + dz * t - q.z) }
    const near = (q: V): string | null => { let best: string | null = null, bd = 28; for (const s of d.streets) { if (!s.name) continue; for (let i = 0; i + 1 < s.p.length; i++) { const x = segD(s.p[i]!, s.p[i + 1]!, q); if (x < bd) { bd = x; best = s.name } } } return best }
    const names: {name: string; m: number}[] = []
    let walked = 0
    for (let i = 0; i + 1 < d.route.length; i++) {
      const a = d.route[i]!, b = d.route[i + 1]!, L = Math.hypot(b.x - a.x, b.z - a.z)
      for (let t = 0; t < L; t += 10) { const pt = {x: a.x + (b.x - a.x) * t / L, z: a.z + (b.z - a.z) * t / L}, n = near(pt); if (n) { const last = names[names.length - 1]; if (last?.name === n) last.m += 10; else names.push({name: n, m: 10}) } }
      walked += L
    }
    // a street the route only brushes (a parallel pavement for a few metres) is not a street of the walk
    const kept: {name: string; m: number}[] = []
    for (const n of names.filter(x => x.m >= 50)) { const last = kept[kept.length - 1]; if (last?.name === n.name) last.m += n.m; else kept.push({...n}) }
    const out = [`**The walk (${Math.round(walked)} m, street by street along the route):** ${kept.map(n => `${n.name} (${n.m} m)`).join(' → ')}.`]
    const marks = (d.marks ?? []).map(m => human(m.id)), sky = (d.skyline ?? []).filter(m => year === null || ((m.from ?? -Infinity) <= year && (m.to ?? Infinity) >= year)).map(m => human(m.id))
    if (marks.length || sky.length) out.push(`**What he sees:** ${[...marks, ...sky.map(s => `${s} on the horizon`)].join(', ')}.`)
    const sights = Object.entries(ctx.sightWords).filter(([k]) => (k === 'hood.sight.sea' && (d.coast ?? []).length) || (k === 'hood.sight.promenade' && d.streets.some(s => s.kind === 'promenade')) || (k === 'hood.sight.clock' && (d.marks ?? []).some(m => m.glyph === 'clock')) || (k === 'hood.sight.lycabettus' && (d.skyline ?? []).some(m => m.glyph === 'chapelHill')) || k === 'hood.sight.floodlights')
    if (sights.length) out.push(`**The sights, said once each on the way:** ${sights.map(([k, v]) => `${q(v)} (\`${k}\`)`).join(' · ')}.`)
    if (d.bus?.stops.length) out.push(`**The bus (a short ride):** ${d.bus.stops.filter(s => s.d !== undefined).map(s => s.name ?? 'an unnamed stop').join(' → ')}; and ${d.bus.stops.filter(s => s.d === undefined).length} more stops over the whole map, a ride between any two.`)
    const g = d.rooms.find(r => r.id === 'ground')
    if (g) out.push(`**The ground:** ${g.name ?? 'the stadium'}${g.street ? `, its door on ${g.street}` : ''} (${Math.round(g.dist)} m from home as the crow flies).`)
    return out
  }
  function nightLines(m: Mission, age: number, firstWay: string | null): string[] {
    const n = ctx.nights[m.id]
    if (!n) return []
    stats.nights++
    const ans = watchForNight(club, n)
    if (ans && (ans.highlights || ans.ourFilm)) stats.nightsWithLink++
    if (ans?.highlights) stats.nightsWithMatch++
    const mt = n.match
    const out = ['', `**The night (the Fitter’s READY archive row, printed as recorded)**`, '',
      `- **Date:** ${n.on ?? `${n.year} (no day recorded)`}${n.hint ? ` · **Competition / note, as filed:** ${n.hint}` : ''}`,
      `- **As recorded:** ${n.title}${mt ? ` · **opponent:** ${mt.us === 'home' ? mt.away : mt.home} · **result for the club:** ${mt.result}${mt.note ? ` (${mt.note})` : ''}` : ''}`,
      `- **Source:** ${n.sources.map(s => `${s.title} (${s.publisher}${s.url ? `, ${s.url}` : ''})`).join('; ') || 'the club archive'}`]
    const leg = ctx.legs[m.id]
    if (leg) out.push(`- **The first leg (the note):** ${leg.on ?? leg.year} · ${leg.title}`)
    if (toTheGround(m)) { out.push('', '**Arrival, step by step**', ''); out.push(...arrivalLines(m, age, firstWay)) }
    else out.push(`- **Where he lives it:** ${trackOfMission(m.id) ? `not at the ground (${human(String(trackOfMission(m.id)!.stations.find(s => `${trackOfMission(m.id)!.key}-${s.n}` === m.id)?.where ?? 'street'))})` : 'not a walk into the ground'}.`)
    const goals = goalsOf(n)
    out.push(`- **In the ground:** ${goals ? `${plural(goals, 'goal')} the archive records (${ourGoals(n)} for the club) are lived on the live clock; how he knew the first one is kept (seen · heard · radio · told · late · tv · work)` : 'no goals to live: the archive records none or the score was not read'}.`)
    const home = mt ? walkHomeOf({lived: true, ours: mt.us === 'home' ? mt.homeGoals : mt.awayGoals, theirs: mt.us === 'home' ? mt.awayGoals : mt.homeGoals}) : null
    if (home) out.push(`- **The walk home:** the bridge film ${q(home)}${bridgeTitle(home) ? ` (${w(bridgeTitle(home)!, age)})` : ''}.`)
    out.push(`- **Watch:** ${m.kind === 'main' ? 'the watch card is offered after the chapter (a tap loads the film; Continue is never blocked)' : stubKept(m) ? 'from the stub in the cupboard, once lived' : 'from the night’s record, once lived'}.`)
    out.push(...watchLines(ans))
    return out
  }

  /* ───────────── films ───────────── */
  const filmLine = (id: FilmId, age: number): string => {
    const t = isBridge(id) ? bridgeTitle(id) : null, words = filmWords(id).map(k => word(k, age)).filter((x): x is string => !!x), shots = filmShots(id)
    return `the film ${q(id)}${t ? ` (${w(t, age)})` : ''}: ${plural(shots.length, 'shot')} (${[...new Set(shots.map(s => s.lens).filter(Boolean))].join(', ') || 'plain'})${words.length ? `; on screen: ${words.map(x => `${q(x)}`).join(' · ')}` : ''}`
  }

  /* ───────────── a mission ───────────── */
  const segIndex = new Map<string, string[]>()
  for (const k of Object.keys(STORY_WORDS)) for (const seg of k.split('.')) { const a = segIndex.get(seg) ?? []; a.push(k); segIndex.set(seg, a) }
  const kindOf = (m: Mission): SceneKind => trackOfMission(m.id) ? 'track' : localOf(m.id) ? 'local' : CORE.includes(m.id) ? 'shared' : pathSceneOf(m.id) ? 'path' : m.kind === 'main' ? 'chapter' : m.kind === 'standing' ? 'standing' : 'small-job'
  const KIND_WORD: Readonly<Record<SceneKind, string>> = {chapter: 'Chapter', shared: 'Shared chapter', 'small-job': 'Small job', standing: 'This week (standing work)', track: 'Club track station', local: 'The club’s own scene', path: 'Road scene', drama: 'Conversation', decision: 'Life decision', meeting: 'First meeting', worker: 'THE WORKER conversation', player: 'Player meeting', 'check-in': 'Check-in'}

  function missionBlock(m: Mission): string[] {
    stats.missions++; stats.scenes++
    const age = m.age, year = yearAt(age), k = `story.m.${m.id}`, kind = kindOf(m)
    const giver = speaker(m.giver, age), ch = chapterOf(m.id), ps = pathSceneOf(m.id), clock = missionStart({day: m.day, place: m.place, kind: m.kind})
    const roleWho = ch?.giver[0] ?? ps?.giver[0] ?? null
    const role = roleWho && roleWho !== m.giver ? (nm(roleWho as CastWho) ?? word(`hood.who.${roleWho}`, age) ?? cap(roleWho)) : null
    const out: string[] = ['', `### Age ${age}${year ? ` (${year})` : ''} · ${said(`${k}.title`, age)} \`${m.id}\``, '']
    out.push(`*${KIND_WORD[kind]} · ${cap(m.stage)} · given by ${giver}${role ? ` (as ${role})` : ''} at ${placeName(m.place, age)} · ${m.day === 'matchday' ? 'matchday' : 'any day'} · ${clockLabel(clock)} (${dayPart(clock)})${m.episode ? ` · episode ${m.episode}` : ''}${m.fork ? ` · fork ${q(m.fork)}` : ''}${m.prep ? ` · the week of ${q(titleOf(m.prep))}` : ''}${m.quiet ? ' · quiet: he may let it go at no cost' : ''}*`)
    const need = condText(m.needs, age)
    if (need) out.push('', `**Open when:** ${need}.`)
    // the act of the first way, the props, the next thing
    const firstWay = m.approaches[0]?.id ?? null
    const wa = firstWay ? wayAct(m, firstWay) : null
    const stepAct = m.approaches[0]?.steps.map(s => s.do === 'talk' ? actAfterSay(s.say) : null).find(Boolean) ?? null
    const act0 = wa?.act ?? stepAct
    const ai = act0 ? actInfo(act0, age, wa?.v) : null
    const keeps = [...m.aftermath, ...m.approaches.flatMap(a => a.effects)].flatMap(e => 'keep' in e ? [w(`story.keep.${e.keep}`, age)] : [])
    const items = m.approaches.flatMap(a => a.steps).flatMap(s => s.do === 'collect' ? [human(s.item)] : [])
    const film = filmAfter(m.id)
    const n = ctx.nights[m.id]
    const turn = m.complication ? word(`${k}.c`, age) : null
    const dir = direct({kind, stage: m.stage, age, place: m.place, placeName: placeName(m.place, age), realPlace: realPlace(m.place), day: m.day, missionKind: m.kind, mood: ch?.mood ?? ps?.mood ?? localOf(m.id)?.mood ?? null, quiet: !!m.quiet,
      giver, want: null, hook: word(`${k}.offer`, age), turn, act: ai ? {title: ai.title, goal: ai.goal} : null,
      steps: (m.approaches[0]?.steps ?? []).map(s => s.do === 'talk' ? `talk to ${speaker(s.who, age)}` : s.do === 'collect' ? `fetch ${human(s.item)} at ${placeName(s.at, age)}` : `reach ${placeName(s.at, age)}`),
      props: [...new Set([...keeps, ...items])], choices: (m.complication?.choices ?? []).map(c => ({label: word(`${k}.c.${c.id}`, age) ?? c.id, reply: null})),
      changes: m.aftermath.map(e => fxText(e, age)), night: n ? {result: endedAs(n)} : null, toGround: toTheGround(m),
      next: [film ? filmLine(film, age) : null, n && m.kind === 'main' ? 'the watch card (a recorded link or nothing)' : null].filter(Boolean).join('; then ') || null, club, year})
    out.push('', '**Direction**', '', ...directionLines(dir))
    // the offer
    out.push('', '**The offer**', '', `> **${giver}:** ${q(said(`${k}.offer`, age))}`, '')
    out.push(`- If he comes back while it is open — ${giver}: ${q(said(`${k}.again`, age))}`)
    out.push(`- When it is done — ${giver}: ${q(said(`${k}.done`, age))}`)
    // the ways
    out.push('', `**How he does it (${plural(m.approaches.length, 'way')}; the ones with no condition are always open)**`)
    m.approaches.forEach((a, i) => {
      out.push('', `${i + 1}. **${said(`${k}.a.${a.id}`, age)}** \`${a.id}\`${a.needs ? ` — open when: ${condText(a.needs, age)}` : ''}`)
      a.steps.forEach((s, j) => {
        out.push(`   ${j + 1}. ${stepText(s, age)}`)
        const sa = s.do === 'talk' ? actAfterSay(s.say) : null
        if (sa) { const x = actInfo(sa, age); out.push(`      - **Mini-game on this line:** ${q(x.title)} (\`${sa}\`) — ${x.goal}.${x.how ? ` How: ${x.how}` : ''}`) }
        const wy = wayAct(m, a.id)
        if (wy && wy.at === j) { const x = actInfo(wy.act, age, wy.v); out.push(`      - **Mini-game opens here:** ${q(x.title)} (\`${wy.act}\`${wy.v ? `, ${wy.v}` : ''}) — ${x.goal}.${x.how ? ` How: ${x.how}` : ''}${x.scene ? ` Scene: ${x.scene}.` : ''}`) }
      })
      const c = challengeFor(m, a.id)
      if (c) out.push(`   - **Challenge:** ${challengeText(c, age)}`)
      const pc = probe(`story.play.${m.id}.${a.id}.clean`, age), pp = probe(`story.play.${m.id}.${a.id}.part`, age)
      if (pc) { printed.add(`story.play.${m.id}.${a.id}.clean`); out.push(`   - Played clean: ${q(pc)}`) }
      if (pp) { printed.add(`story.play.${m.id}.${a.id}.part`); out.push(`   - Played in part: ${q(pp)}`) }
      out.push(`   - **What this way changes:** ${fxList(a.effects, age)}`)
    })
    // the turn
    if (m.complication) {
      out.push('', '**The turn (told as it happens, after his first step)**', '', `> ${q(said(`${k}.c`, age))}`, '')
      for (const c of m.complication.choices) out.push(`- **${said(`${k}.c.${c.id}`, age)}** \`${c.id}\` → ${fxList(c.effects, age)}`)
      stats.choices += m.complication.choices.length
    }
    // the last word
    if (m.close) {
      const who = closeWho(m.id)
      out.push('', `**The last word (on the last step${who ? `, asked by ${speaker(who, age) || nm(who as CastWho) || cap(who)}` : ''})**`, '', `> ${q(said(`${k}.z`, age))}`, '')
      for (const c of m.close.choices) out.push(`- **${said(`${k}.z.${c.id}`, age)}** \`${c.id}\` → ${fxList(c.effects, age)}`)
      stats.choices += m.close.choices.length
    }
    // the moment
    const mo = MOMENTS.find(x => x.mission === m.id)
    if (mo) {
      out.push('', '**The moment (one of two gestures, neither the right one; remembered, never scored)**', '')
      for (const id of mo.ids) out.push(`- **${said(`story.moment.${m.id}.${id}`, age)}** → said back: ${q(said(`story.moment.${m.id}.${id}.say`, age))} · card: ${q(said(`story.moment.${m.id}.${id}.after`, age))} · remembered in ${q(titleOf(mo.echo))}: ${q(said(`story.moment.${m.id}.${id}.later`, age))}`)
    }
    // the converge and the aftermath
    const stays = m.approaches.filter(a => a.stays).map(a => `\`${a.id}\``)
    out.push('', `**The one last step every way ends on:** ${stepText(m.converge, age)}${stays.length ? ` (not ${stays.join(', ')}: that way ends where its own last step is)` : ''}`)
    out.push('', '**Aftermath**', '', `> ${said(`${k}.aftermath`, age)}`, '', `- **What is true afterwards, whatever he chose:** ${fxList(m.aftermath, age)}`)
    if (m.fail && m.fail.kind !== 'none') {
      const f = word(m.fail.words, age), h = m.fail.hint ? word(m.fail.hint, age) : null
      printed.add(m.fail.words); if (m.fail.hint) printed.add(m.fail.hint)
      out.push(`- **If he misses it (${m.fail.kind}):** ${f ? `${q(f)}` : '(no line written)'}${h ? ` · hint: ${q(h)}` : ''}`)
    }
    if (film) out.push(`- **After it:** ${filmLine(film, age)}.`)
    out.push(...nightLines(m, age, firstWay))
    stats.lines += 3 + m.approaches.reduce((n2, a) => n2 + a.steps.filter(s => s.do === 'talk').length, 0)
    // every other line of this scene, word for word
    const rest = (segIndex.get(m.id) ?? []).filter(x => !printed.has(x) && (x.startsWith(`story.m.${m.id}.`) || x.startsWith(`story.s.${m.id}.`) || x.split('.').includes(m.id)))
    if (rest.length) { out.push('', '**Every other line of this scene (variants the life chooses by what it remembers)**', ''); for (const x of rest.sort()) { out.push(`- \`${x}\`: ${q(said(x, age))}`); stats.lines++ } }
    return out
  }

  /* ───────────── a drama ───────────── */
  const dramaPlace = (who: string): string => { if (who.startsWith('at:')) return who.slice(3); const c = castEntry(who); return c ? PLACE_OF[c.at] ?? c.at : STREET_PLACE[who] ?? 'home' }
  const lineOut = (l: DLine, key: string, age: number): string => { stats.lines++; const sp = speaker(l.who, age), t = said(key, age); return sp ? `> **${sp}:**${l.close ? ' *(close)*' : ''}${l.mood && l.mood !== 'neutral' ? ` *(${l.mood})*` : ''} ${q(t)}` : `> *${t}*` }
  function dramaBlock(d: Drama & {club?: string}): string[] {
    stats.dramas++; stats.scenes++
    const age = d.from, year = yearAt(age), place = dramaPlace(d.who), c = castEntry(d.who), giver = d.who === 'home' ? null : speaker(d.who, age) || castNameOf(d.who)
    const kind: SceneKind = LOVE.some(x => x.id === d.id) ? 'decision' : d.id.startsWith('w-') || d.club ? 'worker' : 'drama'
    const out: string[] = ['', `### Age ${d.from}${d.to !== d.from ? `–${d.to}` : ''}${year ? ` (${year})` : ''} · ${d.title} \`${d.id}\``, '']
    printed.add(`dr.${d.id}.title`)
    out.push(`*${KIND_WORD[kind]}${giver ? ` · with ${giver}${c ? ` (${c.role})` : ''}` : ''} · ${placeName(place, age)} · played once; a person offers at most one a week${d.first ? ' · his first meeting with this person' : ''}${d.club ? ' · THE WORKER’s own canon, this club only' : ''}*`, '', `*Source: ${d.origin.join(', ')}*`)
    const need = [condText(d.needs, age), d.after?.length ? `after ${d.after.map(a => `${q(titleOf(a))}`).join(', ')}` : null].filter(Boolean).join('; ')
    if (need) out.push('', `**Open when:** ${need}.`)
    const dir = direct({kind, stage: stageOf(age), age, place, placeName: placeName(place, age), realPlace: realPlace(place), day: d.night ? 'matchday' : 'any', mood: null, lineMoods: [...d.lines, ...d.choices.flatMap(x => x.lines)].map(l => l.mood ?? 'neutral'),
      giver, want: c?.want ?? null, hands: c?.hands ?? null, hook: d.lines.length ? w(d.lines[0]!.key ?? lineKey(d.id, 0), age) : null, turn: d.lines.length ? w(d.lines[d.lines.length - 1]!.key ?? lineKey(d.id, d.lines.length - 1), age) : null,
      act: null, props: d.choices.flatMap(x => (x.fx ?? []).flatMap(e => 'keep' in e ? [w(`story.keep.${e.keep}`, age)] : [])),
      choices: d.choices.map(x => ({label: w(x.key ?? choiceKey(d.id, x.id), age), reply: x.lines[0] ? w(x.lines[0].key ?? replyKey(d.id, x.id, 0), age) : null, speaker: x.lines[0] ? speaker(x.lines[0].who, age) || null : null})), lines: d.lines.length, close: d.lines.some(l => l.close),
      changes: [...new Set(d.choices.map(x => w(x.noteKey ?? `${choiceKey(d.id, x.id)}.note`, age)).filter(Boolean))], night: d.night && ctx.nights[d.night] ? {result: endedAs(ctx.nights[d.night])} : null,
      next: [...new Set(d.choices.flatMap(x => [x.act ? `the mini-game ${q(actInfo(x.act, age).title)}` : null, x.bridge ? filmLine(x.bridge, age) : null]).filter(Boolean))].join(' or ') || null, club, year})
    out.push('', '**Direction**', '', ...directionLines(dir), '', '**The scene, word for word**', '')
    { const h = d.id.startsWith('wk-') ? null : entryHook(d, {callback: CHECK_INS.some(c => c.after === d.id)}), x = exitHook(d, DRAMAS)
      if (h) out.push(`> **HOOK (${h.kind}):** *${h.text.includes('{name}') ? h.text.replace('{name}', speaker(d.who, age) || 'they') : h.text}*`, '')
      if (x) hookTail.set(d.id, x.text) }
    d.lines.forEach((l, i) => out.push(lineOut(l, l.key ?? lineKey(d.id, i), age)))
    if (hookTail.has(d.id)) out.push('', `**Cliffhanger after it:** ${hookTail.get(d.id)}`)
    out.push('', `**What he can do (${plural(d.choices.length, 'choice')}; walking away is always open and loses nothing)**`)
    for (const ch of d.choices) {
      stats.choices++
      const ck = choiceKey(d.id, ch.id)
      out.push('', `- **${said(ch.key ?? ck, age)}** \`${ch.id}\`${ch.needs ? ` — only when ${condText(ch.needs, age)}` : ''}`)
      ch.lines.forEach((l, i) => out.push(`  ${lineOut(l, l.key ?? replyKey(d.id, ch.id, i), age)}`))
      out.push(`  - **What stays:** ${q(said(ch.noteKey ?? `${ck}.note`, age))}${ch.stay ? ` · later he is greeted: ${q(said(`${ck}.stay`, age))}` : ''}`)
      const fx = [...(ch.fx ?? []).map(e => fxText(e, age)), ...(ch.aff ? [`fondness ${ch.aff > 0 ? '+' : ''}${ch.aff}`] : []), ...(ch.trust ? [`trust ${ch.trust > 0 ? '+' : ''}${ch.trust}`] : []), ...(ch.rel ?? []).map(r => `${speaker(r.who, age) || r.who}: fondness ${r.aff}, trust ${r.trust}`), ...(ch.mem ? [`${giver ?? 'they'} remembers: ${human(ch.mem)}`] : []), ...(ch.presence ? [`he lived the night: ${ch.presence}`] : [])]
      out.push(`  - **Effects:** ${fx.join(' · ') || 'remembered only'}`)
      if (ch.act) { const x = actInfo(ch.act, age); out.push(`  - **Mini-game:** ${q(x.title)} (\`${ch.act}\`) — ${x.goal}.${x.how ? ` How: ${x.how}` : ''}`); if (ch.actAfter) for (const t of ['clean', 'scrappy', 'missed'] as const) out.push(`    - ${t}: ${q(said(`${ck}.act.${t}`, age))}`) }
      if (ch.bridge) out.push(`  - **Then:** ${filmLine(ch.bridge, age)}.`)
      if (ch.next) out.push(`  - **Then the conversation:** \`${ch.next}\`.`)
      if (ch.short) {
        const sk = choiceKey(d.id, ch.id, true)
        out.push(`  - **When he cannot (the same intention, another outcome):** **${said(sk, age)}**`)
        ch.short.lines.forEach((l, i) => out.push(`    ${lineOut(l, l.key ?? replyKey(d.id, ch.id, i, true), age)}`))
        out.push(`    - **What stays:** ${q(said(`${sk}.note`, age))}${ch.short.stay ? ` · later: ${q(said(`${sk}.stay`, age))}` : ''} · **Effects:** ${fxList(ch.short.fx, age)}`)
      }
    }
    if (d.night) {
      const n = ctx.nights[d.night]
      out.push('', `**The night it belongs to:** ${q(titleOf(d.night))} (\`${d.night}\`)${n ? `: ${n.on ?? n.year} · ${n.title}` : ' — a personal chapter on this club (no READY row): no date, no score'}.`, ...(n ? watchLines(watchForNight(club, n)) : ['- **YouTube:** no recorded link.']))
    }
    const cis = CI.filter(x => x.after === d.id)
    if (cis.length) {
      out.push('', '**Check-ins that answer this conversation (between scenes, one a day, read once)**', '')
      for (const x of cis) { stats.checkIns++; stats.lines++; out.push(`- \`${x.id}\` · ${castNameOf(x.who)} · after ${q(x.choice ? x.choice.join(' / ') : 'any choice')}${x.wait ? ` · at least ${x.wait} weeks later` : ''}${x.fond ? ` · fondness ${x.fond}+` : ''}: ${q(said(`ci.${x.id}`, age))}${x.fx?.length ? ` → ${fxList(x.fx, age)}` : ''}`) }
    }
    return out
  }

  /* ───────────── a cast book meeting ───────────── */
  function meetingBlock(c: CastEntry): string[] {
    stats.meetings++; stats.scenes++
    const age = c.from, s = `hood.scene.cb-${c.id}`, name = castNameOf(c.id), place = PLACE_OF[c.at] ?? c.at
    const out: string[] = ['', `### Age ${c.from}–${c.to} · ${name} — ${said(`${s}.title`, age)} \`cb-${c.id}\``, '', `*${KIND_WORD.meeting} · ${said(`hood.cb.${c.id}.role`, age)} · ${placeName(place, age)} · there from age ${c.from} to ${c.to} · ${c.kind}${c.club ? `, ${c.club} only` : ''} · pressed Use beside him: the meeting once, then a gesture that remembers it*`]
    const dir = direct({kind: 'meeting', stage: stageOf(age), age, place, placeName: placeName(place, age), realPlace: realPlace(place), day: 'any', giver: name, want: c.want, hands: c.hands, hook: c.say, turn: c.say,
      choices: c.picks.map(p => ({label: p.label, reply: p.after})), lines: 1, changes: c.picks.map(p => `${p.label}: fondness ${p.aff}, trust ${p.trust}`), club, year: yearAt(age)})
    out.push('', '**Direction**', '', ...directionLines(dir), '')
    out.push(`- **What he wants today:** ${said(`hood.cb.${c.id}.want`, age)}`, `- **His hands:** ${said(`hood.cb.${c.id}.hands`, age)}`, `- **Warms to:** ${said(`hood.cb.${c.id}.warms`, age)} · **Cools at:** ${said(`hood.cb.${c.id}.cools`, age)}`, `- **Seen before a word:** ${said(`${s}.see`, age, {name})}`, '', `> ${said(`${s}.say`, age)}`, '')
    stats.lines++
    for (const p of c.picks) { stats.choices++; out.push(`- **${said(`${s}.${p.id}`, age)}** \`${p.id}\` → ${q(said(`${s}.${p.id}.after`, age))} · fondness ${p.aff >= 0 ? '+' : ''}${p.aff}, trust ${p.trust >= 0 ? '+' : ''}${p.trust} · later: ${q(said(`hood.cb.${c.id}.stay.${p.id}`, age))}`) }
    printed.add(`${s}.kicker`)
    return out
  }

  /* ───────────── THE WORKER's conversation graph ───────────── */
  type WCond = Record<string, unknown>
  function wkCond(c: WCond | undefined): string {
    if (!c) return 'always'
    return Object.entries(c).map(([k, v]) => {
      const o = v as Record<string, unknown>
      switch (k) {
        case 'flag': return `has ${code(String(v))}`
        case 'notFlag': return `not ${code(String(v))}`
        case 'flagIs': return `${code(String(o.flag))} is ${code(String(o.value))}`
        case 'all': return `all of (${(v as WCond[]).map(wkCond).join('; ')})`
        case 'any': return `any of (${(v as WCond[]).map(wkCond).join('; ')})`
        case 'none': return `none of (${(v as WCond[]).map(wkCond).join('; ')})`
        case 'minAgorot': return `holds at least ${Math.ceil(Number(v) / 1500)} coins`
        case 'hasItem': return `has ${code(String(v))}`
        case 'lacksItem': return `has no ${code(String(v))}`
        case 'relationshipMemory': return `${speaker(String(o.who), 20)} remembers ${evName(String(o.eventId))}`
        case 'relationship': case 'bond': return `close to ${speaker(String(o.who), 20)}`
        default: return `THE WORKER’s own ${code(k)} (its clock or engine: never true in the hood)`
      }
    }).join(' and ')
  }
  type WFx = Effect | {rel: string; axis: 'aff' | 'trust' | 'cool'; n: number}
  const wkFx = (fx: readonly WFx[] | undefined, age: number): string => (fx ?? []).map(e => 'rel' in e ? `${speaker(e.rel, age) || e.rel}: ${e.axis === 'cool' ? 'cooler' : `${e.axis === 'aff' ? 'fondness' : 'trust'} ${e.n >= 0 ? '+' : ''}${e.n}`}` : fxText(e, age)).join(' · ')
  function workerBlock(conv: string, t: (typeof WORKER.talks)[string]): string[] {
    stats.worker++; stats.scenes++
    const age = t.from, place = t.giver === 'chain' ? 'home' : dramaPlace(t.giver), giver = t.giver === 'chain' ? null : t.giver.startsWith('at:') ? null : speaker(t.giver, age)
    const nameKey = `wk.${conv}|name`, title = probe(nameKey, age); printed.add(nameKey)
    const clock = sceneClock({day: 'any', place, missionKind: 'side'})
    const out = ['', `#### ${title ? `${title} · ` : ''}\`${conv}\` · age ${t.from}${t.to !== t.from ? `–${t.to}` : ''}${yearAt(age) ? ` (${yearAt(age)})` : ''}`, '',
      `*${t.giver === 'chain' ? 'Reached only from another conversation (its `goto`)' : giver ? `With ${giver}` : `At ${placeName(place, age)}`} · source THE WORKER \`${t.src}\`${t.port ? ' · plays on every club' : ' · this club only'} · one a day per person and place; each branch once, the first that holds*`, '',
      `*Direction: ${t.giver === 'chain' ? 'continues the scene before it, same place, same light' : `wide on ${realPlace(place) ?? placeName(place, age)} at ${clockLabel(clock)} (${dayPart(clock)}), medium on ${giver ?? 'the place'} for the lines, close on the line before the choice, hold on the listener after it`}; ambience under the words, no music.*`]
    t.b.forEach((b: WBranch, i: number) => {
      out.push('', `- **Branch ${i + 1}** — when: ${wkCond(b.when as WCond | undefined)}${b.pres ? ` · he lives it: ${b.pres}` : ''}`)
      for (const [who, key] of b.lines ?? []) { stats.lines++; const sp = speaker(who, age); out.push(`  > ${sp ? `**${sp}:** ${q(said(key, age))}` : `*${said(key, age)}*`}`) }
      for (const key of b.toasts ?? []) { stats.lines++; out.push(`  > *${said(key, age)}*`) }
      if (b.fx?.length) out.push(`  - On opening: ${wkFx(b.fx as WFx[], age)}`)
      if (b.act) { const x = actInfo(b.act, age); out.push(`  - Mini-game: ${q(x.title)} (\`${b.act}\`) — ${x.goal}`) }
      if (b.next) out.push(`  - Then: \`${b.next}\``)
      for (const c of (b.choices ?? []) as WChoice[]) {
        stats.choices++
        out.push(`  - **${said(c.key, age)}** \`${c.id}\`${c.when ? ` (only when ${wkCond(c.when as WCond)})` : ''}${c.fx?.length ? ` → ${wkFx(c.fx as WFx[], age)}` : ''}${c.pres ? ` · he lives it: ${c.pres}` : ''}${c.act ? ` · mini-game ${q(actInfo(c.act, age).title)}` : ''}${c.next ? ` · then \`${c.next}\`` : ''}`)
        for (const key of c.toasts ?? []) { stats.lines++; out.push(`    > *${said(key, age)}*`) }
      }
    })
    return out
  }

  /* ───────────── the life, in order ───────────── */
  const spineIx = new Map<string, number>(); LIFE_SPINE.forEach((slot, i) => slot.forEach(id => spineIx.set(id, i)))
  const orderIx = new Map<string, number>(); LIFE_MISSIONS.forEach((m, i) => orderIx.set(m.id, i))
  type Item = {age: number; rank: number; ix: number; out: () => string[]}
  const items: Item[] = [
    ...MINE.map(m => ({age: m.age, rank: spineIx.has(m.id) ? 1 : CORE.includes(m.id) ? 0 : 2, ix: spineIx.get(m.id) ?? (CORE.includes(m.id) ? CORE.indexOf(m.id) : orderIx.get(m.id)!), out: () => missionBlock(m)})),
    ...DR.map((d, i) => ({age: d.from, rank: 3, ix: i, out: () => dramaBlock(d)})),
    ...CB.map((c, i) => ({age: c.from, rank: 4, ix: i, out: () => meetingBlock(c)})),
  ].sort((a, b) => a.age - b.age || a.rank - b.rank || a.ix - b.ix)

  const body: string[] = []
  let lastAge = -1
  for (const it of items) {
    if (it.age !== lastAge) {
      const st = LIFE_STAGES.find(s => it.age >= s.ages[0] && it.age <= s.ages[1]) ?? LIFE_STAGES[LIFE_STAGES.length - 1]!
      if (lastAge === -1 || stageOf(lastAge) !== st.id) body.push('', `## ${w(`story.stage.${st.id}`, it.age)} (${st.ages[0]}–${st.ages[1]}): ${w(st.question, it.age)}`, '', `*${w(st.theme, it.age)}*`)
      body.push('', `---`, '', `## Age ${it.age}${yearAt(it.age) ? ` · ${yearAt(it.age)}` : ''}`)
      if (lastAge !== -1) { const a = bridgeForAge(lastAge, it.age, false) ?? 'age-jump', bare = bridgeForAge(lastAge, it.age, false, () => false) ?? 'age-jump', worn = bridgeForAge(lastAge, it.age, true) ?? a
        body.push('', `*Time card: ${filmLine(a, it.age)}${bare !== a ? '; in a life with no child, ' + filmLine(bare, it.age) : ''}${worn !== a ? '; when he wears the scarf, ' + filmLine(worn, it.age) : ''}.*`) }
      lastAge = it.age
    }
    body.push(...it.out())
  }
  // the home scenes of the two neighbours
  const nb: string[] = ['', '## The neighbours’ own beats (home scenes)']
  for (const sc of NEIGHBOUR_SCENES) {
    const s = `hood.scene.${sc.id}`, age = sc.from
    nb.push('', `### Age ${sc.from}–${sc.to} · ${said(`${s}.title`, age)} \`${sc.id}\``, '', `*${said(`${s}.kicker`, age)} · ${said(`${s}.see`, age)}${sc.matchday ? ' · matchday' : ''}*`, '', `> ${said(`${s}.say`, age)}`, '')
    for (const p of sc.picks) { stats.choices++; nb.push(`- **${said(`${s}.${p.id}`, age)}** → ${q(said(`${s}.${p.id}.after`, age))}${Object.keys(p.fx).length ? ` · ${Object.entries(p.fx).map(([k, v]) => `${k} ${JSON.stringify(v)}`).join(', ')}` : ''}`) }
    stats.scenes++; stats.lines++
  }

  /* ───────────── player meetings ───────────── */
  const pl: string[] = ['', '## Chance meetings with the club’s own players (templates)', '', 'At the ground, the corner, the kiosk, the pitch or the hall, one day in three, a man from the club’s album cards, only in the years he wore the shirt (past 28, an old player from twelve years before). One meeting a day, a man at most twice. `[the player]` is his name from the album; `[his season]` and `[his record]` come from the connected archive index, only a season already played by that year.', '']
  for (const [band, t] of Object.entries(PLAYER_MEETS)) {
    stats.scenes++
    pl.push(`### ${cap(band)} · at ${t.at.join(', ')}`, '')
    const fill = (s: string) => s.replace(/\{player\}/g, '[the player]').replace(/\{shirt\}/g, '[the season of his shirt]').replace(/\{season\}/g, '[his season]').replace(/\{count\}/g, '[his record that season]')
    const who = (x: string) => x === 'player' ? '[the player]' : x === 'n' ? '' : speaker(x, 30)
    for (const [x, l] of t.lines) { stats.lines++; pl.push(who(x) ? `> **${who(x)}:** ${q(fill(l))}` : `> *${fill(l)}*`) }
    pl.push('')
    for (const [id, label, lines, note] of t.choices) { stats.choices++; pl.push(`- **${fill(label)}** \`${id}\` → ${lines.map(([x, l]) => (who(x) ? `${who(x)}: ${q(fill(l))}` : `*${fill(l)}*`)).join(' ')} · stays: ${q(fill(note))}`); stats.lines += lines.length }
    pl.push('')
  }
  pl.push(`**Who he may meet (THE ALBUM’s cards of this club, ${ctx.cards.length}):** ${ctx.cards.length ? ctx.cards.map(c => `${c.name} (${c.from}–${c.to})`).join(' · ') : 'none on file: no meeting is offered'}.`)

  /* ───────────── decisions, roads, endings ───────────── */
  const dec: string[] = ['', '## Love, money and the life he holds (index)', '', 'These come before any other talk of the person (`LIFE_DECISIONS`); each is written in full in its age above.', '']
  for (const d of LOVE) dec.push(`- Age ${d.from}–${d.to}: **${d.title}** \`${d.id}\` — ${d.choices.map(c => w(choiceKey(d.id, c.id), d.from)).join(' / ')}`)
  const roads: string[] = ['', '## Careers, identities and routes', '', 'A path is a side road, never the spine: what opens it is what he chose earlier (`bio:opens:<code>` or `path:open:<code>`); its stages are scenes written in full in their ages above.', '']
  for (const p of PATHS) roads.push(`- **${w(`story.path.${p.code}`, 30)}** \`${p.code}\` (${p.kind}): ${p.stages.map(id => { const m = LIFE_MISSIONS.find(x => x.id === id); return `age ${m?.age ?? '?'} ${q(titleOf(id))} \`${id}\`` }).join(' → ')}`)
  for (const p of PATHS) printed.add(`story.path.${p.code}`)
  const end: string[] = ['', '## The endings matrix', '', `The last away day: ${BECAME.length} lives × ${COMPANY.length} companies × 3 answers at the door = ${BECAME.length * COMPANY.length * 3} end cards (\`lib/life/hood/story/ending.ts\`: becameOf, companyOf). Always Dad abroad at the end.`, '', '**Who he became**', '']
  for (const b of BECAME) end.push(`- \`${b}\` **${said(`story.end.became.${b}`, 48)}** — ${q(said(`story.end.became.${b}.line`, 48))}`)
  end.push('', '**Who came**', '')
  for (const c of COMPANY) { end.push(`- \`${c}\` ${q(said(`story.end.company.${c}`, 48))}`); if (c === 'dad-child' || c === 'all') end.push(`  - with a godchild: ${q(said(`story.end.company.${c}.god`, 48))}`) }
  end.push('', '**The door**', '')
  for (const g of ['tie', 'hold', 'give']) end.push(`- \`${g}\` ${q(said(`story.end.${g}`, 48))}`)
  end.push('', '**Money, love, children on the card**', '')
  for (const x of WEALTH) end.push(`- money \`${x}\`: ${q(said(`story.end.wealth.${x}`, 48))}`)
  for (const x of LOVE_END) end.push(`- love \`${x}\`: ${q(said(`story.end.love.${x}`, 48))}`)
  for (const x of ['own', 'godchild', 'none']) end.push(`- children \`${x}\`: ${q(said(`story.end.kids.${x}`, 48))}`)
  end.push('', `- The question: ${q(said('story.end.ask', 48))}`, '', '| Became | Company | Door | Card |', '|---|---|---|---|')
  for (const b of BECAME) for (const c of COMPANY) for (const g of ['tie', 'hold', 'give']) end.push(`| ${b} | ${c} | ${g} | ${w(`story.end.became.${b}`, 48)} · ${w(`story.end.company.${c}`, 48)} · ${w(`story.end.${g}`, 48)} |`)

  /* ───────────── THE WORKER ───────────── */
  const wk: string[] = ['', `## THE WORKER’s conversations${isWorker ? ' (the whole graph)' : ' (the ones that are not its club’s alone, with this club’s people)'}`, '',
    `${TALKS.length} conversations, ${TALKS.reduce((n2, [, t]) => n2 + t.b.length, 0)} branches. Each is THERE with its person or at its place, in its years; the first branch whose condition holds plays, once. ${isWorker ? 'Words as THE WORKER’s English adaptation.' : `Lines with a name are filled with this club’s own people (\`fillPorted\`); THE WORKER’s “red” is this club’s ${q(CLUB_COLOUR[club] ?? 'club')}.`}`]
  for (const [conv, t] of [...TALKS].sort((a, b) => a[1].from - b[1].from || a[0].localeCompare(b[0]))) wk.push(...workerBlock(conv, t))

  /* ───────────── every other line (so nothing the club prints is left out) ───────────── */
  const otherClub = (k: string) => k.split('.').some(seg => (LIFE_MISSIONS.some(m => m.id === seg) && !MINE_IDS.has(seg)) || (DRAMAS.some(d => d.id === seg) && !DR.some(d => d.id === seg)))
  // THE WORKER's keeps (`w-*`) are this club's only when a conversation that plays here keeps them
  const keepsHere = new Set<string>([...TALKS.flatMap(([, t]) => t.b.flatMap(b => [...(b.fx ?? []), ...(b.choices ?? []).flatMap(c => c.fx ?? [])])), ...DR.flatMap(d => d.choices.flatMap(c => [...(c.fx ?? []), ...(c.short?.fx ?? [])]))]
    .flatMap(e => ('keep' in e ? [String(e.keep)] : [])))
  const foreignKeep = (k: string) => k.startsWith('story.keep.w-') && !keepsHere.has(k.slice(11))
  const rest = Object.keys(STORY_WORDS).filter(k => !printed.has(k) && !otherClub(k) && !foreignKeep(k)).sort()
  const groups = new Map<string, string[]>()
  for (const k of rest) { const g = k.split('.').slice(0, 2).join('.'); const a = groups.get(g) ?? []; a.push(k); groups.set(g, a) }
  const other: string[] = ['', '## Every other line of the street (narrator, the mini-games’ words, the Box, the week, the cards)', '', 'Every remaining English line the story prints on this club, by family, with its key.']
  for (const [g, ks] of groups) { other.push('', `### \`${g}\``, ''); for (const k of ks) { stats.lines++; other.push(`- \`${k}\`: ${q(w(k, 20))}`) } }

  /* ───────────── the head ───────────── */
  const n0 = names(6), n30 = names(30)
  const cast = [['Him', hero], ['Dad', `${n0.dad}${nm('dad') ? ` (${nm('dad')})` : ''}`], ['Mum', mum], ['His mate', n0.mate!], ['The kiosk', n0.kiosk!], ['The neighbour (childhood)', n0.neighbour!], ['The neighbour (grown)', n30.neighbour!],
    ...CB.map(c => [cap(c.role), `${castNameOf(c.id)} (ages ${c.from}–${c.to})`])]
  const head = [
    `# LIFE — THE MASTER SCRIPT · ${ctx.name}`, '',
    `Generated by \`scripts/life/master/build.ts\` from the code that plays (rule \`docs/rules/life-master-script.md\`). Every line is the game’s own English, with this club’s names; every date, score and competition is the Fitter’s READY archive row as recorded; every YouTube link is the one the watch layer resolves (\`lib/life/watch\`), or “no recorded link”. Do not edit by hand: change the game and run the builder.`, '',
    `- **Club:** ${ctx.name} (\`${club}\`)${ctx.town ? ` · ${ctx.town}` : ''}${ctx.country ? `, ${ctx.country}` : ''}`,
    `- **The life:** born ${ctx.born ?? 'not recorded (no calendar: every chapter is personal)'}; age 6 to the last away day.`,
    `- **The district:** ${ctx.district ? `${ctx.district.name} (real map, ${ctx.district.licence}; from ${ctx.districtFrom})` : 'not built yet (the hood’s street on the city’s real bearing)'}`,
    '', '**Who is who on this club**', '', '| Role | Name |', '|---|---|', ...cast.map(([a, b]) => `| ${a} | ${b} |`), '',
    '**How to read a scene:** heading (age, year, title, id) · how it is offered (who, where, the hour) · when it opens · the director’s block (research manual §3, §4) · the offer, word for word · every way, step by step (who to talk to and what is said, what to fetch where, where to go; the mini-game and where it opens; the challenge) · the turn and its answers · the last word · the moment · the last step · the aftermath and what each choice changes · a match night’s row, its arrival step by step and its link.', '']
  // THE GREAT NIGHTS (story/drama/great.ts): every titled, final, European, derby or record night the archive documents in
  // the years of this life, each played as the build-up and the night, the morning after and, ten years on, the memory
  const gn: string[] = ['', '## The great nights', '', 'One a year at most, the most important, from age six. Only dated, sourced rows the archive marks as won; the date and the result exactly as recorded. Presence is kept as lived and never raised. Each choice opens its mini-game, then the watch card of that night.']
  const builtOut = (b: Built, age: number) => {
    addStoryWords(b.storyWords)
    const d = b.drama, wd = (k: string) => b.words[k] ?? ''
    gn.push('', `#### ${wd(`dr.${d.id}.title`)} · age ${age} · ${b.kind}`, '')
    { const h = entryHook(d); if (h) gn.push(`> **HOOK (${h.kind}):** *${h.text}*`) }
    d.lines.forEach((l, i) => { stats.lines++; const sp = speaker(l.who, age); gn.push(sp ? `> **${sp}:** ${wd(`dr.${d.id}.l${i}`)}` : `> *${wd(`dr.${d.id}.l${i}`)}*`) })
    for (const c of d.choices) {
      stats.choices++; const k = `dr.${d.id}.c.${c.id}`
      gn.push('', `- **${wd(k)}**${c.act ? ` — mini-game: ${code(c.act)}` : ''}${c.needs?.money ? ` (needs ${c.needs.money} coins)` : ''}`)
      c.lines.forEach((l, i) => { const sp = speaker(l.who, age); gn.push(`  - ${sp ? `**${sp}:** ` : ''}${wd(`${k}.l${i}`)}`) })
      if (c.actAfter) gn.push(`  - after the game: clean ${q(c.actAfter.clean)} · scrappy ${q(c.actAfter.scrappy)} · missed ${q(c.actAfter.missed)}`)
      if (c.short) gn.push(`  - if he cannot: **${c.short.label}** — ${c.short.lines.map(l => l.text).join(' ')} (${c.short.note})`)
      gn.push(`  - what stays: ${q(wd(`${k}.note`))} · ${fxList(c.fx, age)}`)
    }
  }
  for (const r of greatRowsOf(ctx.great ?? [])) {
    const y = r.night.on ? Number(r.night.on.slice(0, 4)) : r.night.year, age = ctx.born === null ? null : y - ctx.born
    if (age === null || age < 6) continue
    stats.nights++
    const ans = watchForNight(club, r.night)
    if (ans && (ans.highlights || ans.ourFilm)) stats.nightsWithLink++
    if (ans?.highlights) stats.nightsWithMatch++
    gn.push('', `### ${dayOf(r.night.on!)} · ${r.kind} · ${r.night.title}`, '', `- **Source:** ${r.night.sources.map(x => `${x.title} (${x.publisher}${x.url ? `, ${x.url}` : ''})`).join('; ') || 'the club archive'}`, ...watchLines(ans))
    const st = {age, week: 1, day: 1, money: 10, flags: {}, bonds: {}}
    builtOut(nightDrama(r, st, 'home'), age)
    builtOut(morningDrama(r, {...st, week: 2}, 'kiosk'), age)
    const nd = nightDrama(r, st, 'home').drama.id
    const mem = memoryDrama(r, {...st, age: age + 10, flags: {[`pres:${nd}`]: 'inside'}}, 'ground')
    if (mem) builtOut(mem, age + 10)
  }
  const sections = {life: body, nb, pl, dec, roads, end, wk, other}
  stats.missing = [...missing].sort()
  stats.links = [...links].sort()
  const counts = [`**Counts:** ${stats.scenes} scenes (${stats.missions} missions, ${stats.dramas} conversations, ${stats.meetings} first meetings, ${stats.worker} THE WORKER conversations, ${NEIGHBOUR_SCENES.length} home scenes, ${Object.keys(PLAYER_MEETS).length} player-meeting templates), ${stats.lines} lines, ${stats.choices} choices, ${stats.checkIns} check-ins, ${stats.nights} dated match nights (${stats.nightsWithMatch} with a recorded film of the match itself, ${stats.nightsWithLink} with any recorded film, our film about the club included).${missing.size ? ` ${missing.size} words keys have no words in the game (listed at the end).` : ''}`, '']
  const tail = missing.size ? ['', '## Keys the game prints with no words written', '', ...[...missing].sort().map(k => `- \`${k}\``)] : []
  const main = [...head, ...counts, ...sections.life, ...gn, ...sections.nb, ...sections.pl, ...sections.dec, ...sections.roads, ...sections.end, ...(isWorker ? ['', '## THE WORKER’s conversations', '', `The whole graph is in [hapoel-tel-aviv-worker.md](hapoel-tel-aviv-worker.md).`] : sections.wk), ...sections.other, ...tail].join('\n') + '\n'
  const files: Record<string, string> = {}
  Object.assign(files, split(club, main))
  if (isWorker) Object.assign(files, split(`${club}-worker`, [`# LIFE — THE MASTER SCRIPT · ${ctx.name} · THE WORKER’s conversation graph`, '', 'Generated by `scripts/life/master/build.ts`. Every line of THE WORKER’s 1983–2026 conversations as they play in the hood on this club (`lib/life/hood/story/drama/worker.ts`).', ...sections.wk].join('\n') + '\n'))
  return {files, stats}
}

/** a file over the limit is cut at its section headings into `<name>-part-N.md`; `<name>.md` then lists the parts */
export const PART_BYTES = 3_000_000
export function split(name: string, text: string): Record<string, string> {
  if (Buffer.byteLength(text) <= PART_BYTES) return {[`${name}.md`]: text}
  const lines = text.split('\n'), parts: string[][] = [[]]
  let size = 0
  for (const l of lines) {
    const b = Buffer.byteLength(l) + 1
    if (size + b > PART_BYTES * 0.92 && /^#{2,4} /.test(l)) { parts.push([]); size = 0 }
    parts[parts.length - 1]!.push(l); size += b
  }
  const out: Record<string, string> = {}
  const title = lines[0] ?? `# ${name}`
  out[`${name}.md`] = [title, '', `This script is ${parts.length} files:`, '', ...parts.map((_, i) => `- [Part ${i + 1}](${name}-part-${i + 1}.md)`), ''].join('\n')
  parts.forEach((p, i) => { out[`${name}-part-${i + 1}.md`] = (i ? [`${title} · part ${i + 1}`, '', ...p] : p).join('\n') + (p[p.length - 1] === '' ? '' : '\n') })
  return out
}

/** the people of the street as a PersonId list (exported for the test) */
export const STREET_PEOPLE: readonly PersonId[] = ['dad', 'mate', 'kiosk', 'neighbour']
export {TRACKS}
