/**
 * LIFE · THE CANON LEDGER (work plan 19.12.2026, wave 3 item 9: "one row per reachable node per club … conflicts marked
 * for the owner, never invented").
 *
 *   node --import tsx scripts/life/story/ledger.ts              writes docs/life/ledger/<club>.md and ledger.json
 *   node --import tsx scripts/life/story/ledger.ts --baseline   also records today's blocked nodes and dangling reads
 *
 * Mechanical only. It reads the story data that plays (the director's missions, the club tracks, the screenplay's chapters,
 * the dramas, the street scenes, the acts registry, the words and the he/el tables), walks it with the master script's own
 * club scope (`scripts/life/master/render.ts → clubScope`, no second walker), and says for every mission a club's life can
 * hold: where it stands in the story, the question its offer asks, the verb, the reaction, what it opens, who reads it
 * back later, and its status:
 *   implemented  every gate it needs can be set, its place exists, every on-screen line is written, a way has steps
 *   mapped       in the data, nothing blocks it, but no way with steps (nothing to do in the street)
 *   blocked      a flag it needs is set by nothing, a place that does not exist, or an on-screen line with no words
 * and, apart from the status, `walked`: reached by one of the seeded lives the director plays (the same director the game
 * runs; dramas and street scenes are not played in the walk, so a node gated on one of them is not walked).
 * `played` (a human playtest) is not recorded in the repository and is never claimed here.
 * Nothing is written for the story itself: a missing line, a conflict or a beat that needs a decision is listed, and
 * the content questions go to docs/life/ledger/OWNER-QUESTIONS.md (written by hand).
 */
import {existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync} from 'node:fs'
import path from 'node:path'
import {MISSIONS, SPINE, accept, endDay, isFinished, newLife, nextMissions, resolve, type StoryState} from '@/lib/life/hood/story/director'
import type {Cond, Effect, Mission, StoryStep} from '@/lib/life/hood/story/types'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {HOOD_WORDS} from '@/lib/life/hood/words'
import {BEFORE_SAME_AGE, CORE} from '@/lib/life/hood/story/order'
import {TRACKS, trackOfMission, trackFlag, withTrack, stationId} from '@/lib/life/hood/story/tracks'
import {CHILDHOOD, CHILDHOOD_SIDES, STANDING} from '@/lib/life/hood/story/childhood'
import {TEEN, TEEN_SIDES, TEEN_STANDING} from '@/lib/life/hood/story/teen'
import {YOUNG, YOUNG_SIDES, YOUNG_STANDING} from '@/lib/life/hood/story/young'
import {ADULT, ADULT_SIDES, ADULT_STANDING} from '@/lib/life/hood/story/adult'
import {GROWN_MISSIONS} from '@/lib/life/hood/story/grownup'
import {HEISTS, isPrep, wordFlag, tableFlag, wasFlag} from '@/lib/life/hood/story/heist'
import {chapterOf, localOf, actAfterSay, LOCALS, BIO_MISSIONS, CARD_MISSIONS, PATH_MISSIONS, CHAPTERS, CHAPTERS_LATE, FOUND, FAMEND, MODULES, BIOS} from '@/lib/life/hood/story/script'
import {ARCS} from '@/lib/life/hood/story/script/arcs'
import {pathSceneOf} from '@/lib/life/hood/story/script/paths'
import {ACTS} from '@/lib/life/hood/story/script/types'
import {challengeFor} from '@/lib/life/hood/story/challenge/table'
import {wayAct} from '@/lib/life/hood/story/way-acts'
import {GIVERS, byOf, giverKeys} from '@/lib/life/hood/story/givers'
import {MOMENTS, momentFlag} from '@/lib/life/hood/story/moments'
import {DRAMAS, dramaFlag} from '@/lib/life/hood/story/drama'
import type {Drama} from '@/lib/life/hood/story/drama/types'
import {ALL_SCENES, ECHOES, sceneFlag} from '@/lib/life/hood/scenes'
import {CAST_BOOK, CAST_SCENES} from '@/lib/life/hood/castBook'
import {VENUES} from '@/lib/life/hood/places/venue'
import {clubLang} from '@/lib/life/hood/lang'
import {extraIds} from '@/lib/life/hood/acts/registry'
import '@/lib/life/hood/acts/acts'
import {SCENE_ACTS} from '@/lib/life/hood/acts/scenes'
import {clubScope} from '@/scripts/life/master/render'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'

export const OUT_DIR = 'docs/life/ledger'
export const BASELINE_FILE = path.join(OUT_DIR, 'baseline.json')
const RELEASE_YEAR = 2026
const LAST_AGE = 60
/** the places the street has (lib/life/hood/types.ts → PlaceId) and the people who stand in it (PersonId) */
const PLACES: ReadonlySet<string> = new Set(['home', 'kiosk', 'corner', 'school', 'pitch', 'ground', 'hall', 'club-store', 'fanlife-store', ...VENUES])
const PEOPLE: ReadonlySet<string> = new Set(['dad', 'mate', 'kiosk', 'neighbour'])
/** the acts the engine plays itself (acts.ts → newAct); the rest register in registry.ts */
const BUILTIN_ACTS = ['radio-dial', 'first-touch', 'drawer-pull', 'coin-count', 'packet-open', 'terrace-echo', 'last-bus']
/** how many seeded lives the director plays per club, and the most turns one life may take */
const LIVES = 6, TURNS = 1400

/* ───────────── types ───────────── */
export type Status = 'implemented' | 'mapped' | 'blocked'
export type Row = {
  order: number
  id: string
  kind: string
  stage: string
  age: number
  year: number | null
  place: string
  giver: string
  day: 'any' | 'matchday'
  /** where it is written: the file, and the screenplay / registry ids it plays */
  source: string
  lines: string[]
  /** the emotional question: the offer, word for word (null: NEEDS-QUESTION) */
  question: string | null
  verbs: string[]
  acts: string[]
  reaction: {aftermath: string | null; keeps: string[]; flags: string[]}
  next: string[]
  callbacks: string[]
  /** the turn's answer is read back later (null: no turn) */
  turnEchoes: boolean | null
  /** the fork it is one side of (a life lives one side) */
  fork: string | null
  status: Status
  blocked: string[]
  walked: boolean
  missingWords: string[]
  /** on-screen lines with no line in the club's language table (null: the club reads English) */
  untranslated: number | null
}
export type ClubLedger = {
  club: string
  born: number
  lang: string
  rows: Row[]
  dramas: number
  counts: {nodes: number; implemented: number; mapped: number; blocked: number; walked: number; miniGames: number; matchdayByDecade: Record<string, number>; noQuestion: number; untranslated: number; onScreen: number}
  gaps: string[]
}
export type Ledger = {
  clubs: ClubLedger[]
  deadFlags: string[]
  danglingReads: {flag: string; readBy: string[]}[]
  /** read only as one alternative of an `any` whose other alternative can be set: never on, never a hole */
  dormant: string[]
  noHook: string[]
  missingWords: {id: string; keys: string[]}[]
  actsUnregistered: {act: string; by: string[]}[]
  actsWithoutScene: string[]
  duplicates: {what: string; ids: string[]}[]
  wants: {who: string; issue: string}[]
  orphanLocals: {id: string; club: string}[]
  /** a club the owner parked (decision 1, 19.12.2026): its scenes stay written, no track, not a hole */
  parked: {club: string; reads: string[]; scenes: string[]}[]
  /** who asks for the missions (givers.ts): asker → missions, and the top four's share */
  givers: {spread: Record<string, number>; topFour: number; total: number}
}

/* ───────────── small helpers ───────────── */
const words = (k: string): string | undefined => STORY_WORDS[k] ?? HOOD_WORDS[k]
const one = (s: string) => s.replace(/\s+/g, ' ').trim()
const condFlags = (c: Cond | undefined): string[] => [...(c?.has ?? []), ...(c?.not ?? []), ...(c?.any ?? [])]
const fxFlags = (fx: readonly Effect[] | undefined): string[] => (fx ?? []).flatMap(e => ('flag' in e ? [e.flag] : []))
const fxReads = (fx: readonly Effect[] | undefined): string[] => (fx ?? []).flatMap(e => ('flag' in e && e.when ? [e.when[0]] : 'keep' in e && e.ifFlag ? [e.ifFlag[0]] : []))
const fxKeeps = (fx: readonly Effect[] | undefined): string[] => (fx ?? []).flatMap(e => ('keep' in e ? [e.keep] : []))
/** every effect a mission can land, and the flags the director itself writes when it ends */
function missionSets(m: Mission): string[] {
  const fx = [...m.aftermath, ...m.approaches.flatMap(a => a.effects), ...(m.complication?.choices ?? []).flatMap(c => c.effects), ...(m.close?.choices ?? []).flatMap(c => c.effects)]
  return [...new Set([...fxFlags(fx), `story:how:${m.id}`, ...(m.complication ? [`story:met:${m.id}`] : []), ...(m.kind === 'standing' ? [] : [`story:done:${m.id}`]), ...MOMENTS.filter(x => x.mission === m.id).map(x => momentFlag(x.mission))])]
}
function missionReads(m: Mission): string[] {
  return [...condFlags(m.needs), ...m.approaches.flatMap(a => condFlags(a.needs)), ...fxReads([...m.aftermath, ...m.approaches.flatMap(a => a.effects), ...(m.complication?.choices ?? []).flatMap(c => c.effects), ...(m.close?.choices ?? []).flatMap(c => c.effects)])]
}
/** a drama's condition reads `keep:<id>` (the Box) and `bond:<who>` (a bond) apart from flags (drama/index.ts) */
const dramaFlagReads = (d: Drama): string[] => [...condFlags(d.needs), ...d.choices.flatMap(c => [...condFlags(c.needs), ...fxReads(c.fx), ...fxReads(c.short?.fx)])].filter(f => !f.startsWith('keep:') && !f.startsWith('bond:'))
const dramaSets = (d: Drama): string[] => [dramaFlag(d.id), ...d.choices.flatMap(c => [...fxFlags(c.fx), ...fxFlags(c.short?.fx), ...(c.mem ? [`mem:${d.who}:${c.mem}`] : []), ...(c.presence || c.short?.presence ? [`pres:${d.id}`] : []), ...(c.presence === 'inside' || c.short?.presence === 'inside' ? ['pres:inside'] : [])])]
const dramaKeeps = (d: Drama): string[] => d.choices.flatMap(c => [...fxKeeps(c.fx), ...fxKeeps(c.short?.fx)])
const sceneSets = (s: {id: string; picks: readonly {fx: {flag?: [string, string | boolean]}}[]}): string[] => [sceneFlag(s.id), ...s.picks.flatMap(p => (p.fx.flag ? [p.fx.flag[0]] : []))]

/** the on-screen lines of a mission (play.ts: the menu title, the offer, each way, the turn, the last word; job.ts: again/done; the aftermath card; every line said on a step; the miss card) */
export function screenKeys(m: Mission): string[] {
  const k = `story.m.${m.id}`
  const says = (s: StoryStep) => (s.do === 'talk' ? [s.say] : [])
  return [...new Set([
    `${k}.title`, `${k}.offer`, `${k}.again`, `${k}.done`, `${k}.aftermath`,
    ...m.approaches.map(a => `${k}.a.${a.id}`),
    ...(m.complication ? [`${k}.c`, ...m.complication.choices.map(c => `${k}.c.${c.id}`)] : []),
    ...(m.close ? [`${k}.z`, ...m.close.choices.map(c => `${k}.z.${c.id}`)] : []),
    ...(m.quiet && m.kind === 'main' ? [`${k}.skip`] : []),
    ...m.approaches.flatMap(a => a.steps.flatMap(says)), ...says(m.converge),
    ...(m.fail && m.fail.kind !== 'none' ? [m.fail.words, ...(m.fail.hint ? [m.fail.hint] : [])] : []),
  ].filter(Boolean))]
}

/* ───────────── where a mission is written ───────────── */
const SOURCE: Map<string, string> = (() => {
  const s = new Map<string, string>()
  const put = (list: readonly {id: string}[], file: string) => { for (const m of list) if (!s.has(m.id)) s.set(m.id, file) }
  put([...CHILDHOOD, ...CHILDHOOD_SIDES, ...STANDING], 'story/childhood.ts'); put([...TEEN, ...TEEN_SIDES, ...TEEN_STANDING], 'story/teen.ts')
  put([...YOUNG, ...YOUNG_SIDES, ...YOUNG_STANDING], 'story/young.ts'); put([...ADULT, ...ADULT_SIDES, ...ADULT_STANDING], 'story/adult.ts')
  put(GROWN_MISSIONS, 'story/grownup.ts'); put(CHAPTERS, 'story/script/chapters.ts'); put(CHAPTERS_LATE, 'story/script/chapters-late.ts')
  put(BIO_MISSIONS, 'story/script/bio.ts'); put(CARD_MISSIONS, 'story/script/cards.ts'); put(PATH_MISSIONS, 'story/script/paths*.ts')
  put(LOCALS, 'story/script/clubs.ts'); put([FAMEND, ...FOUND], 'story/script/found.ts'); put(MODULES, 'story/script/modules.ts'); put(ARCS, 'story/script/arcs.ts')
  for (const t of TRACKS) for (const st of t.stations) s.set(stationId(t, st), `story/tracks/${t.club}.ts`)
  return s
})()
function sourceOf(m: Mission): {file: string; lines: string[]} {
  const t = trackOfMission(m.id)
  const file = SOURCE.get(m.id) ?? (m.prep ? 'story/heist.ts' : t ? `story/tracks/${t.club}.ts (wall.ts)` : 'story/?')
  const ch = chapterOf(m.id), ps = pathSceneOf(m.id), lo = localOf(m.id)
  const lines = [...(ch?.scenes ?? []), ...(lo ? [lo.code, ...lo.scenes] : []), ...(ps ? [String((ps as {code?: string}).code ?? ps.id)] : []), ...(m.episode ? [`episode ${m.episode}`] : []), ...(m.template ? [`template ${m.template}`] : [])]
  if (t) { const st = t.stations.find(x => stationId(t, x) === m.id); if (st) lines.unshift(`${t.key}#${st.n} (${st.year}, ${st.where})`) }
  return {file: `lib/life/hood/${file}`, lines: [...new Set(lines)]}
}
const kindOf = (m: Mission): string => trackOfMission(m.id) ? 'track' : localOf(m.id) ? 'local' : CORE.includes(m.id) ? 'shared' : pathSceneOf(m.id) ? 'path' : m.prep ? 'big-night-week' : m.kind === 'main' ? 'chapter' : m.kind === 'standing' ? 'standing' : 'small-job'

/* ───────────── the engine's own code: which flags it writes and reads outside the data ───────────── */
const CODE_DIRS = ['lib/life', 'components/clubs/life', 'app/clubs']
function codeFiles(dir: string, out: string[] = []): string[] {
  if (!existsSync(dir)) return out
  for (const f of readdirSync(dir)) {
    const p = path.join(dir, f)
    if (statSync(p).isDirectory()) codeFiles(p, out)
    else if (/\.(ts|tsx)$/.test(f) && !/words[^/]*\.ts$/.test(f)) out.push(p)
  }
  return out
}
/** the code with the data's conditions taken out (a read in `has: [...]` is not a write) and its setters (`flag: '…'`) apart */
type Corpus = {literals: Set<string>; files: {file: string; literals: Set<string>}[]; templates: RegExp[]}
function loadCorpus(): Corpus {
  const texts = CODE_DIRS.flatMap(d => codeFiles(d)).sort().map(file => ({file, text: readFileSync(file, 'utf8').replace(/\b(has|not|any)\s*:\s*\[[^\]]*\]/g, '').replace(/\b(when|ifFlag)\s*:\s*\[[^\]]*\]/g, '').replace(/\bflag\s*:\s*(['"`])[^'"`$]*\1/g, '')}))
  // every short literal that could be a flag, per file
  const files = texts.map(({file, text}) => ({file, literals: new Set([...text.matchAll(/(['"`])([a-z][a-z0-9:_.-]*)\1/g)].map(m => m[2]!))}))
  const literals = new Set(files.flatMap(f => [...f.literals]))
  const tpl = new Set<string>()
  for (const f of texts) for (const m of f.text.matchAll(/`([a-z][a-z0-9-]*:(?:[^`$]|\$\{[^}]*\})*)`/g)) if (m[1]!.includes('${')) tpl.add(m[1]!)
  const templates = [...tpl].sort().map(t => new RegExp(`^${t.split(/\$\{[^}]*\}/).map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[^:]+')}$`))
  return {literals, files, templates}
}

/** engine tables that list every mission (an act per way, a challenge per way, the miss card, the order): naming a mission there is not reading it back */
const NOT_CALLBACKS: ReadonlySet<string> = new Set(['way-acts.ts', 'table.ts', 'miss.ts', 'order.ts', 'index.ts', 'types.ts'])

/* ───────────── build ───────────── */
const T = (m: string) => { if (process.env.LEDGER_TIME) console.log(m, Math.round(performance.now())) }
export function buildLedger(): Ledger {
  T('start')
  const corpus = loadCorpus()
  T('corpus')
  const memo = <T>(fn: (f: string) => T) => { const c = new Map<string, T>(); return (f: string): T => { if (!c.has(f)) c.set(f, fn(f)); return c.get(f)! } }
  const inCode = (f: string) => corpus.literals.has(f)
  const codeFilesOf = memo(f => corpus.files.filter(x => x.literals.has(f)).map(x => path.basename(x.file)))
  const byTemplate = memo(f => corpus.templates.some(r => r.test(f)))

  /* the flags the data can set anywhere, and who reads which */
  const SCENES_ALL = [...ALL_SCENES, ...CAST_SCENES]
  const staticSets = new Set<string>([...MISSIONS.flatMap(missionSets), ...DRAMAS.flatMap(dramaSets), ...SCENES_ALL.flatMap(sceneSets), ...TRACKS.map(t => trackFlag(t.club)),
    ...HEISTS.flatMap(h => [wordFlag(h.night), tableFlag(h.night), wasFlag(h.night)])])
  const readers = new Map<string, Set<string>>()
  const addRead = (f: string, by: string) => { const s = readers.get(f) ?? new Set(); s.add(by); readers.set(f, s) }
  for (const m of MISSIONS) for (const f of missionReads(m)) addRead(f, m.id)
  for (const d of DRAMAS) for (const f of dramaFlagReads(d)) addRead(f, `drama:${d.id}`)
  for (const s of SCENES_ALL) for (const f of s.needs ?? []) addRead(f, `scene:${s.id}`)
  for (const e of ECHOES) addRead(e.flag, `echo:${e.id}`)
  /** the `any` lists: an alternative nothing sets is dormant (paths list a biography's opener and a scene's opener side by side), dangling only when no alternative can be set */
  const anyLists: {flags: string[]; by: string}[] = [
    ...MISSIONS.flatMap(m => [m.needs, ...m.approaches.map(a => a.needs)].filter(c => c?.any?.length).map(c => ({flags: c!.any!, by: m.id}))),
    ...DRAMAS.flatMap(d => [d.needs, ...d.choices.map(c => c.needs)].filter(c => c?.any?.length).map(c => ({flags: c!.any!.filter(f => !f.startsWith('keep:') && !f.startsWith('bond:')), by: `drama:${d.id}`}))),
  ]
  const anyOnly = (f: string, by: string) => anyLists.some(l => l.by === by && l.flags.includes(f)) && ![...MISSIONS.filter(m => m.id === by).flatMap(m => [m.needs, ...m.approaches.map(a => a.needs)]), ...DRAMAS.filter(d => `drama:${d.id}` === by).flatMap(d => [d.needs, ...d.choices.map(c => c.needs)])].some(c => [...(c?.has ?? []), ...(c?.not ?? [])].includes(f))
  /** a family whose members are exactly the ids the data names: a read outside them is a typo, never "set by code" */
  const PRECISE = /^(story:done:|story:how:|story:met:|dr:|pres:|mem:|scene:|track:[a-z-]+$|heist:|bio:opens:|path:open:|moment:)/
  const settable = memo(f => staticSets.has(f) || (!PRECISE.test(f) && (inCode(f) || byTemplate(f))))
  const live = (by: string, f: string) => !anyOnly(f, by) || anyLists.filter(l => l.by === by && l.flags.includes(f)).every(l => !l.flags.some(settable))
  /** the owner parked these clubs' own scenes (OWNER-QUESTIONS 1, 19.12.2026): no track yet, kept, not a hole */
  const PARKED = new Set(['dinamo-zagreb', 'union-berlin'])
  const parkedRead = (f: string) => /^track:/.test(f) && PARKED.has(f.slice(6))
  const danglingReads = [...readers].filter(([f]) => !settable(f) && !parkedRead(f)).map(([flag, by]) => ({flag, readBy: [...by].filter(b => live(b, flag)).sort()})).filter(d => d.readBy.length).sort((a, b) => a.flag.localeCompare(b.flag))
  const dormant = [...readers].filter(([f]) => !settable(f)).filter(([f, by]) => [...by].some(b => !live(b, f))).map(([f]) => f).sort()
  const DANGLING = new Set(danglingReads.map(d => d.flag))
  const deadFlags = [...staticSets].filter(f => !readers.has(f) && !inCode(f) && !byTemplate(f) && !/^(story:how:|story:met:|story:done:|dr:|pres:|scene:)/.test(f)).sort()

  /* the acts */
  const registered = new Set([...BUILTIN_ACTS, ...extraIds()])
  const actUse = new Map<string, Set<string>>()
  const useAct = (a: string, by: string) => { const s = actUse.get(a) ?? new Set(); s.add(by); actUse.set(a, s) }
  const actsOf = (m: Mission): string[] => {
    const out = new Set<string>()
    for (const a of m.approaches) {
      const w = wayAct(m, a.id); if (w) out.add(w.act)
      for (const s of a.steps) if (s.do === 'talk') { const x = actAfterSay(s.say); if (x) out.add(x) }
      const c = challengeFor(m, a.id); if (c?.kind === 'play') out.add(`skill:${c.skill}`)
    }
    if (m.id.endsWith('-wall')) out.add('wall')
    return [...out]
  }
  for (const m of MISSIONS) for (const a of actsOf(m)) if (!a.startsWith('skill:') && a !== 'wall') useAct(a, m.id)
  for (const d of DRAMAS) for (const c of d.choices) if (c.act) useAct(c.act, `drama:${d.id}`)
  for (const a of ACTS) if (!actUse.has(a)) actUse.set(a, new Set())
  const actsUnregistered = [...actUse].filter(([a]) => !registered.has(a)).map(([act, by]) => ({act, by: [...by].sort()}))
  const sceneActs = new Set(SCENE_ACTS())
  const actsWithoutScene = [...registered].filter(a => !sceneActs.has(a)).sort()

  /* the words */
  const missingWords = MISSIONS.map(m => ({id: m.id, keys: screenKeys(m).filter(k => words(k) === undefined)})).filter(x => x.keys.length)
  const MISSING = new Map(missingWords.map(x => [x.id, x.keys]))
  const noHook = MISSIONS.filter(m => words(`story.m.${m.id}.offer`) === undefined).map(m => m.id)

  /* duplicates: the same title or the same offer said by two missions of one life */
  const dupOf = (what: string, key: (m: Mission) => string | undefined) => {
    const by = new Map<string, string[]>()
    for (const m of MISSIONS) { const v = m.prep ? undefined : key(m); if (!v) continue; const a = by.get(v) ?? []; a.push(m.id); by.set(v, a) }
    return [...by].filter(([, ids]) => ids.length > 1).map(([v, ids]) => ({what: `${what}: “${one(v)}”`, ids}))
  }
  // two missions one life can meet (a club's own scenes never meet another club's); a big night's week is one template by design (heist.ts)
  const scopes = TRACKS.map(t => new Set(clubScope(t.club).MINE.map(m => m.id)))
  const inOneLife = (d: {what: string; ids: string[]}) => [...new Set(scopes.map(sc => d.ids.filter(id => sc.has(id))).filter(x => x.length > 1).map(x => JSON.stringify(x)))].map(x => ({what: d.what, ids: JSON.parse(x) as string[]}))
  const duplicates = [...dupOf('same title', m => words(`story.m.${m.id}.title`)), ...dupOf('same offer', m => words(`story.m.${m.id}.offer`)),
    ...dupOf('same beat (age, giver, place, act)', m => { const a = actsOf(m).filter(x => !x.startsWith('skill:')); return m.kind === 'standing' || m.prep || !a.length ? undefined : `${m.age} · ${byOf(m)} · ${m.place} · ${a.sort().join('+')}` })]
    .flatMap(inOneLife).sort((a, b) => a.what.localeCompare(b.what) || a.ids.join().localeCompare(b.ids.join()))

  /* the characters' wants (castBook.ts): one want, said once */
  const wantCount = new Map<string, number>()
  for (const c of CAST_BOOK) wantCount.set(one(c.want), (wantCount.get(one(c.want)) ?? 0) + 1)
  const wants: Ledger['wants'] = []
  for (const c of CAST_BOOK) {
    const w = one(c.want)
    if (!w) wants.push({who: c.id, issue: 'no want written'})
    else if (/ — and |; | and also |, and for /.test(w)) wants.push({who: c.id, issue: `two wants in one line: “${w}”`})
    else if ((wantCount.get(w) ?? 0) > 1) wants.push({who: c.id, issue: `the same want as another person: “${w}”`})
  }
  // every one who asks for a mission (givers.ts) has a want, a tic and a voice on file: the street's four in story words, the cast in the cast book
  const givers = new Map<string, number>()
  for (const m of MISSIONS) givers.set(byOf(m), (givers.get(byOf(m)) ?? 0) + 1)
  for (const [who, n] of [...givers].sort()) {
    const g = GIVERS.find(x => x.id === who)
    const k = g ? giverKeys(who) : undefined
    if (!k) wants.push({who, issue: `gives ${n} missions; not in givers.ts`})
    else for (const [part, key] of Object.entries(k)) if (!words(key)) wants.push({who, issue: `gives ${n} missions; no ${part} line (${key})`})
  }
  const spread = Object.fromEntries([...givers].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])))
  const total = MISSIONS.length, topFour = [...givers.values()].sort((a, b) => b - a).slice(0, 4).reduce((a, b) => a + b, 0)

  /* the club's own scenes written for a club with no track: no life on that club starts with its flag */
  const tracked = new Set(TRACKS.map(t => t.club))
  const orphanLocals = LOCALS.filter(c => !tracked.has(c.club) && !PARKED.has(c.club)).map(c => ({id: c.id, club: c.club}))
  const parked = [...PARKED].sort().map(club => ({club, reads: [...readers.keys()].filter(f => f === `track:${club}`), scenes: LOCALS.filter(c => c.club === club).map(c => c.id)}))

  /* who reads a flag back (later nodes and the engine) */
  const callbacksOf = (m: Mission): string[] => {
    const out = new Set<string>()
    for (const f of missionSets(m)) {
      if (f === `story:how:${m.id}` || f === `story:met:${m.id}`) { for (const r of readers.get(f) ?? []) out.add(r); continue }
      for (const r of readers.get(f) ?? []) if (r !== m.id) out.add(r)
      if (!/^story:(done|how|met):/.test(f) && inCode(f)) for (const file of codeFilesOf(f)) out.add(`code:${file}`)
    }
    // the engine files that name the mission itself (a memory, an ending, a film): not the tables that only list every mission
    const own = path.basename(sourceOf(m).file)
    for (const file of codeFilesOf(m.id)) if (!NOT_CALLBACKS.has(file) && file !== own) out.add(`code:${file}`)
    return [...out].sort()
  }
  /** the turn's answer is read back by something later (a node, the engine), or by the answer's own flags */
  const turnEchoes = (m: Mission): boolean | null => {
    if (!m.complication) return null
    const fl = [...new Set(m.complication.choices.flatMap(c => fxFlags(c.effects)))]
    return fl.some(f => readers.has(f) || inCode(f) || byTemplate(f)) || readers.has(`story:met:${m.id}`) || inCode(`story:met:${m.id}`)
  }

  T('global')
  /* ───────────── per club ───────────── */
  const he_ = he as Record<string, string>, el_ = el as Record<string, string>
  const clubs: ClubLedger[] = TRACKS.map(t => {
    const club = t.club, lang = clubLang(club), table = lang === 'he' ? he_ : lang === 'el' ? el_ : null
    const {MINE, DR} = clubScope(club)
    /* the fixpoint: what a life on this club can come to hold */
    const F = new Set<string>([trackFlag(club)])
    const keeps = new Set<string>()
    const R = new Set<string>(), Rd = new Set<string>()
    const ok = (f: string) => F.has(f) || (!PRECISE.test(f) && !staticSets.has(f) && settable(f))
    const holdsC = (c: Cond | undefined) => (c?.has ?? []).every(f => (f.startsWith('keep:') ? keeps.has(f.slice(5)) : f.startsWith('bond:') ? true : ok(f))) && (!c?.any?.length || c.any.some(ok))
    const placeOk = (m: Mission) => PLACES.has(m.place) && [...m.approaches.flatMap(a => a.steps), m.converge].every(s => (s.do === 'talk' ? PEOPLE.has(s.who) : PLACES.has(s.at)))
    for (let changed = true; changed;) {
      changed = false
      for (const m of MINE) {
        if (R.has(m.id) || m.age > LAST_AGE || !placeOk(m) || !holdsC(m.needs) || !m.approaches.some(a => holdsC(a.needs))) continue
        R.add(m.id); changed = true
        for (const f of missionSets(m)) F.add(f)
        for (const k of fxKeeps([...m.aftermath, ...m.approaches.flatMap(a => a.effects), ...(m.complication?.choices ?? []).flatMap(c => c.effects), ...(m.close?.choices ?? []).flatMap(c => c.effects)])) keeps.add(k)
      }
      for (const d of DR) {
        if (Rd.has(d.id) || !holdsC(d.needs) || !(d.after ?? []).every(id => R.has(id))) continue
        Rd.add(d.id); changed = true
        for (const f of dramaSets(d)) F.add(f)
        for (const k of dramaKeeps(d)) keeps.add(k)
      }
      // the kitchen table of a big night's week is talked at, not a mission: its flags are there once the night can be reached (play.ts)
      for (const h of HEISTS) if (R.has(h.night)) for (const f of [wordFlag(h.night), tableFlag(h.night), wasFlag(h.night)]) if (!F.has(f)) { F.add(f); changed = true }
      for (const s of SCENES_ALL) { if ((s.needs ?? []).every(ok)) for (const f of sceneSets(s)) if (!F.has(f)) { F.add(f); changed = true } }
    }
    T(`fix ${club}`)
    /* the seeded lives */
    const walked = walk(club)
    T(`walk ${club}`)
    /* the order of the story: by age; the spine and the shared chapters in their written order; a track in its own order */
    const spineIx = new Map(SPINE.flatMap((slot, i) => slot.map(id => [id, i] as const)))
    const coreIx = new Map(CORE.map((id, i) => [id, i]))
    const trackIx = new Map(t.stations.map((s, i) => [stationId(t, s), i]))
    const rank = (m: Mission) => spineIx.get(m.id) ?? coreIx.get(m.id) ?? trackIx.get(m.id) ?? 999
    const kindRank: Record<string, number> = {chapter: 0, shared: 1, track: 2, local: 3, path: 4, 'small-job': 5, 'big-night-week': 6, standing: 7}
    const first = (m: Mission) => (BEFORE_SAME_AGE.has(m.id) ? 0 : 1)
    // a big night's prep stands just before its night (the director offers it only while the night is ahead); its Monday after the night's own chain
    const byId = new Map(MINE.map(m => [m.id, m]))
    const anchor = (m: Mission) => (isPrep(m) && byId.get(m.prep!)) || m
    const ordered = MINE.slice().sort((x, y) => { const a = anchor(x), b = anchor(y); return a.age - b.age || first(a) - first(b) || kindRank[kindOf(a)]! - kindRank[kindOf(b)]! || rank(a) - rank(b) || (a === x ? 1 : 0) - (b === y ? 1 : 0) || x.id.localeCompare(y.id) })
    /* what opens on what */
    const opens = new Map<string, Set<string>>()
    for (const m of MINE) for (const f of [...condFlags(m.needs).filter(f => (m.needs?.has ?? []).includes(f) || (m.needs?.any ?? []).includes(f))]) for (const src of MINE) if (src.id !== m.id && missionSets(src).includes(f)) { const s = opens.get(src.id) ?? new Set(); s.add(m.id); opens.set(src.id, s) }
    const rows: Row[] = ordered.map((m, i) => {
      const st = t.stations.find(x => stationId(t, x) === m.id)
      const year = st ? st.year : t.born + m.age <= RELEASE_YEAR ? t.born + m.age : null
      const keys = screenKeys(m), miss = MISSING.get(m.id) ?? []
      const blocked: string[] = []
      if (m.age > LAST_AGE) blocked.push(`age ${m.age} is past the life`)
      if (!placeOk(m)) blocked.push('a place or a person that is not in the street')
      for (const f of [...(m.needs?.has ?? [])]) if (!f.startsWith('keep:') && !ok(f)) blocked.push(DANGLING.has(f) ? `needs ${f}: set by nothing` : `needs ${f}: not set on this club's life`)
      if (m.needs?.any?.length && !m.needs.any.some(ok)) blocked.push(`needs one of ${m.needs.any.join(', ')}: none can be set`)
      if (!m.approaches.some(a => holdsC(a.needs))) blocked.push('no way can open')
      if (miss.length) blocked.push(`${miss.length} on-screen line(s) with no words`)
      if (!blocked.length && !R.has(m.id)) blocked.push('waits on a node that is blocked')
      const hasSteps = m.approaches.some(a => holdsC(a.needs) && a.steps.length > 0)
      const status: Status = blocked.length ? 'blocked' : hasSteps ? 'implemented' : 'mapped'
      const offer = words(`story.m.${m.id}.offer`)
      const acts = actsOf(m)
      const src = sourceOf(m)
      const next = [...(opens.get(m.id) ?? [])].sort()
      if (m.kind === 'main') { const ix = spineIx.get(m.id); const nx = ix !== undefined ? SPINE[ix + 1] : undefined; if (nx) for (const id of nx) if (!next.includes(id)) next.unshift(id) }
      const fx = [...m.aftermath, ...(m.complication?.choices ?? []).flatMap(c => c.effects), ...(m.close?.choices ?? []).flatMap(c => c.effects)]
      return {
        order: i + 1, id: m.id, kind: kindOf(m), stage: m.stage, age: m.age, year, place: m.place, giver: st ? `${st.giver[0]} (${st.giver[1]})` : chapterOf(m.id)?.giver ? `${chapterOf(m.id)!.giver[0]} (${m.giver})` : byOf(m) !== m.giver ? `${byOf(m)} (${m.giver})` : m.giver, day: m.day,
        source: src.file, lines: src.lines,
        question: offer === undefined ? null : one(offer),
        verbs: m.approaches.map(a => { const c = challengeFor(m, a.id), w = wayAct(m, a.id); return `${a.id}${w ? ` [${w.act}]` : ''}${c ? ` (${c.kind}${c.kind === 'play' ? `:${c.skill}` : ''})` : ''}${a.needs ? ' *gated*' : ''}` }),
        acts,
        reaction: {aftermath: words(`story.m.${m.id}.aftermath`) === undefined ? null : one(words(`story.m.${m.id}.aftermath`)!), keeps: [...new Set(fxKeeps(fx))], flags: [...new Set(fxFlags(fx))]},
        next, callbacks: callbacksOf(m), turnEchoes: turnEchoes(m), fork: m.fork ?? null, status, blocked, walked: walked.has(m.id), missingWords: miss,
        untranslated: table ? keys.filter(k => words(k) !== undefined && words(k)!.trim() && table[k] === undefined).length : null,
      }
    })
    const ids = new Set(rows.map(r => r.id))
    const street = wants.filter(w => w.issue.startsWith('gives '))
    const decade: Record<string, number> = {}
    for (const r of rows) if (r.day === 'matchday' && r.status !== 'blocked') { const d = r.year === null ? 'undated' : `${Math.floor(r.year / 10) * 10}s`; decade[d] = (decade[d] ?? 0) + 1 }
    const counts = {
      nodes: rows.length, implemented: rows.filter(r => r.status === 'implemented').length, mapped: rows.filter(r => r.status === 'mapped').length, blocked: rows.filter(r => r.status === 'blocked').length,
      walked: rows.filter(r => r.walked).length, miniGames: rows.filter(r => r.status !== 'blocked' && r.acts.some(a => !a.startsWith('skill:'))).length,
      matchdayByDecade: Object.fromEntries(Object.entries(decade).sort()), noQuestion: rows.filter(r => r.question === null).length,
      untranslated: rows.reduce((n, r) => n + (r.untranslated ?? 0), 0), onScreen: rows.reduce((n, r) => n + screenKeys(MINE.find(m => m.id === r.id)!).length, 0),
    }
    return {club, born: t.born, lang, rows, dramas: DR.length, counts, gaps: gapsOf(rows, counts, lang, [
      ...duplicates.filter(d => d.ids.every(id => ids.has(id))).map(d => ({w: 95, cat: 'duplicate', t: `two beats one life meets twice: ${d.ids.map(x => `\`${x}\``).join(' and ')} (${d.what})`})),
      ...(street.length ? [{w: 75, cat: 'want', t: `${[...new Set(street.map(x => x.who))].join(', ')} ask for missions with a line missing (one want, tic, voice per giver: rule life-story-variety)`}] : []),
    ])}
  })
  return {clubs, deadFlags, danglingReads, dormant, noHook, missingWords, actsUnregistered, actsWithoutScene, duplicates, wants, orphanLocals, parked, givers: {spread, topFour, total}}
}

/** the top gaps by what the player meets: a blocked spine chapter first, then blocked club nights, then the rest */
type Gap = {w: number; cat: string; t: string}
function gapsOf(rows: Row[], c: ClubLedger['counts'], lang: string, extra: Gap[]): string[] {
  type G = Gap
  const g: G[] = [...extra]
  const weight = (r: Row) => (r.kind === 'chapter' || r.kind === 'shared' ? 100 : r.kind === 'track' || r.kind === 'local' ? 80 : r.kind === 'path' ? 50 : 30)
  const big = (r: Row) => r.status !== 'blocked' && (r.kind === 'chapter' || r.kind === 'shared' || r.kind === 'track')
  for (const r of rows) if (r.status === 'blocked') g.push({w: weight(r) + 100, cat: 'blocked', t: `BLOCKED ${r.kind} \`${r.id}\` (age ${r.age}): ${r.blocked.join('; ')}`})
  for (const r of rows) if (r.status !== 'blocked' && r.question === null) g.push({w: weight(r) + 50, cat: 'question', t: `NEEDS-QUESTION: \`${r.id}\` has no offer line`})
  for (const r of rows) if (big(r) && !r.walked && !r.fork) g.push({w: weight(r) + 20, cat: 'walk', t: `no seeded life reached ${r.kind} \`${r.id}\` (age ${r.age})`})
  for (const r of rows) if (big(r) && r.turnEchoes === false) g.push({w: weight(r), cat: 'turn', t: `the turn in ${r.kind} \`${r.id}\` (age ${r.age}) leaves no flag anything reads later (only bonds or reputation move)`})
  for (const r of rows) if (big(r) && !r.callbacks.length) g.push({w: weight(r) - 10, cat: 'callback', t: `nothing later reads back ${r.kind} \`${r.id}\` (age ${r.age})`})
  for (const r of rows) if (big(r) && !r.acts.some(a => !a.startsWith('skill:'))) g.push({w: weight(r) - 20, cat: 'act', t: `no mini-game in ${r.kind} \`${r.id}\` (age ${r.age})`})
  if (c.untranslated) g.push({w: 90, cat: 'lang', t: `${c.untranslated} of ${c.onScreen} on-screen lines have no ${lang} line (English shows)`})
  g.sort((a, b) => b.w - a.w || a.t.localeCompare(b.t))
  // at most three of a kind, then how many more of that kind there are
  const out: string[] = [], per = new Map<string, number>(), total = new Map<string, number>()
  for (const x of g) total.set(x.cat, (total.get(x.cat) ?? 0) + 1)
  for (const x of g) { const n = per.get(x.cat) ?? 0; if (n >= 3) continue; per.set(x.cat, n + 1); out.push(x.t + (n === 2 && total.get(x.cat)! > 3 ? ` (and ${total.get(x.cat)! - 3} more of this kind)` : '')) }
  return out.slice(0, 10)
}

/* ───────────── the seeded lives (the director the game runs) ───────────── */
const rng = (seed: number) => { let s = (seed >>> 0) || 1; return () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return (s >>> 8) / 16777216 } }
function walk(club: string): Set<string> {
  const seen = new Set<string>()
  for (let life = 0; life < LIVES; life++) {
    const r = rng(7919 * (life + 1) + club.length * 104729)
    let s: StoryState = withTrack(newLife(), club), idle = 0
    for (let turn = 0; turn < TURNS && idle < 120; turn++) {
      const offers = nextMissions(s).filter(o => o.approaches.length)
      if (!offers.length) break
      if (r() < 0.06) { s = endDay(s).state; continue }
      // mostly the thing no life has done yet; otherwise any
      const fresh = offers.filter(o => !seen.has(o.mission.id) && o.why !== 'standing')
      const pool = fresh.length && r() < 0.85 ? fresh : offers
      const o = pool[Math.floor(r() * pool.length)]!
      const a = o.approaches[Math.floor(r() * o.approaches.length)]!
      s = accept(s, o.mission.id, a.id)
      const cs = o.mission.complication?.choices ?? []
      s = resolve(s, cs.length ? cs[Math.floor(r() * cs.length)]!.id : undefined).state
      if (seen.has(o.mission.id)) idle = isFinished(s) ? idle + 1 : idle; else { seen.add(o.mission.id); idle = 0 }
    }
  }
  return seen
}

/* ───────────── render ───────────── */
const cell = (s: string | null | undefined) => (s ?? '—').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ')
const clip = (s: string | null, n = 140) => (s === null ? null : s.length > n ? `${s.slice(0, n - 1)}…` : s)
export function renderLedger(l: Ledger): Record<string, string> {
  const files: Record<string, string> = {}
  const shared = [
    `- **Dangling reads** (a flag read, set by nothing): ${l.danglingReads.length}`, `- **Dead flags** (set, read by nothing in the data or the code): ${l.deadFlags.length}`,
    `- **Missions with no hook line** (no \`.offer\`): ${l.noHook.length}`, `- **Missions with on-screen lines with no words:** ${l.missingWords.length}`,
    `- **Acts referenced but not registered:** ${l.actsUnregistered.length}${l.actsUnregistered.length ? ` (${l.actsUnregistered.map(a => a.act).join(', ')})` : ''}`,
    `- **Duplicate / overlapping beats:** ${l.duplicates.length}`, `- **Characters with no single clear want:** ${l.wants.length}`,
    `- **Who asks:** ${Object.keys(l.givers.spread).length} people ask for ${l.givers.total} missions; the top four ask ${l.givers.topFour} (${Math.round(100 * l.givers.topFour / l.givers.total)}%)`,
    `- **Parked by the owner** (written, no track yet, not a hole): ${l.parked.map(p => `${p.club} (${p.scenes.join(', ')})`).join('; ') || 'none'}`,
  ]
  for (const c of l.clubs) {
    const k = c.counts
    const md = [`# LIFE canon ledger — ${c.club}`, '', `*Generated by \`scripts/life/story/ledger.ts\` from the story data that plays. Do not edit by hand. Born ${c.born} on this track; the screen reads ${c.lang}.*`, '',
      '## Summary', '',
      `| nodes | implemented | mapped | blocked | walked by a seeded life | with a mini-game | conversations (dramas) | no question |`, '|---|---|---|---|---|---|---|---|',
      `| ${k.nodes} | ${k.implemented} | ${k.mapped} | ${k.blocked} | ${k.walked} | ${k.miniGames} | ${c.dramas} | ${k.noQuestion} |`, '',
      `**Matchday nodes by decade** (the calendar year of his age on this track; a station carries its own night's year; a written chapter's real night is the Fitter's, not this): ${Object.entries(k.matchdayByDecade).map(([d, n]) => `${d} ${n}`).join(' · ') || 'none'}.`, '',
      `**On-screen lines:** ${k.onScreen}${c.lang === 'en' ? '' : `, ${k.untranslated} with no ${c.lang} line (English shows)`}.`, '',
      '**Top 10 gaps by player impact**', '', ...c.gaps.map((g, i) => `${i + 1}. ${g}`), '',
      '**Across every club** (details in `ledger.json`)', '', ...shared, '',
      '**How to read a row:** order · id · kind · age (year) · place · giver · source (file; screenplay / registry ids) · the question (the offer, word for word; NEEDS-QUESTION when none) · the verb (ways: `[act]` the mini-game, `(challenge)`, *gated* a way that needs something) · the reaction (aftermath, what is kept, flags) · next (what it opens) · callbacks (later nodes and engine files that read it back) · status (walked: a seeded life reached it).', '',
      '## The ledger', '',
      '| # | id | kind | age (year) | place | giver | source | question | verb | reaction | next | callbacks | status |', '|---|---|---|---|---|---|---|---|---|---|---|---|---|',
      ...c.rows.map(r => `| ${r.order} | \`${r.id}\` | ${r.kind} | ${r.age}${r.year ? ` (${r.year})` : ''} | ${r.place} | ${cell(r.giver)} | ${cell(r.source.replace('lib/life/hood/', ''))}${r.lines.length ? `<br>${cell(r.lines.join(', '))}` : ''} | ${r.question === null ? '— **NEEDS-QUESTION**' : cell(clip(r.question))} | ${cell(r.verbs.join('<br>'))} | ${cell(clip(r.reaction.aftermath, 100))}${r.reaction.keeps.length ? `<br>keeps: ${r.reaction.keeps.join(', ')}` : ''}${r.reaction.flags.length ? `<br>flags: ${cell(r.reaction.flags.slice(0, 6).join(', '))}${r.reaction.flags.length > 6 ? ' …' : ''}` : ''} | ${cell(r.next.slice(0, 6).join(', ') || '—')}${r.next.length > 6 ? ' …' : ''} | ${cell(r.callbacks.slice(0, 6).join(', ') || '—')}${r.callbacks.length > 6 ? ` … (${r.callbacks.length})` : ''} | **${r.status}**${r.walked ? ' · walked' : ''}${r.blocked.length ? `<br>${cell(r.blocked.join('; '))}` : ''} |`), '']
    files[`${c.club}.md`] = md.join('\n')
  }
  // a node is the same mission on every club: written once under `nodes`; a club's row keeps what is its own
  const CLUB_FIELDS = ['order', 'id', 'year', 'next', 'status', 'blocked', 'walked', 'untranslated'] as const
  const nodes: Record<string, Omit<Row, typeof CLUB_FIELDS[number]>> = {}
  for (const c of l.clubs) for (const r of c.rows) if (!nodes[r.id]) { const {order: _o, id: _i, year: _y, next: _n, status: _s, blocked: _b, walked: _w, untranslated: _u, ...rest} = r; nodes[r.id] = rest }
  const json = {...l, nodes: Object.fromEntries(Object.entries(nodes).sort(([a], [b]) => a.localeCompare(b))), clubs: l.clubs.map(c => ({...c, rows: c.rows.map(r => Object.fromEntries(CLUB_FIELDS.map(f => [f, r[f]])))}))}
  files['ledger.json'] = `${JSON.stringify(json).replace(/\},\{"order"/g, '},\n{"order"').replace(/\},"([a-z0-9-]+)":\{"kind"/g, '},\n"$1":{"kind"')}\n`
  return files
}

/** what the test holds against the baseline: blocked nodes (club/id) and dangling reads */
export const baselineOf = (l: Ledger) => ({blocked: l.clubs.flatMap(c => c.rows.filter(r => r.status === 'blocked').map(r => `${c.club}/${r.id}`)).sort(), dangling: l.danglingReads.map(d => d.flag).sort()})

if (process.argv[1] && /ledger\.ts$/.test(process.argv[1])) {
  const l = buildLedger()
  mkdirSync(OUT_DIR, {recursive: true})
  for (const [f, t] of Object.entries(renderLedger(l))) writeFileSync(path.join(OUT_DIR, f), t)
  if (process.argv.includes('--baseline')) writeFileSync(BASELINE_FILE, `${JSON.stringify(baselineOf(l), null, 1)}\n`)
  for (const c of l.clubs) console.log(`${c.club}: ${c.counts.nodes} nodes, ${c.counts.implemented} implemented, ${c.counts.mapped} mapped, ${c.counts.blocked} blocked, ${c.counts.walked} walked, ${c.counts.miniGames} with a mini-game`)
  console.log(`dangling ${l.danglingReads.length} · dead ${l.deadFlags.length} · no hook ${l.noHook.length} · missing words ${l.missingWords.length} · acts unregistered ${l.actsUnregistered.length} · duplicates ${l.duplicates.length} · wants ${l.wants.length} · orphan locals ${l.orphanLocals.length} · givers ${Object.keys(l.givers.spread).length} (top four ${l.givers.topFour}/${l.givers.total})`)
}
