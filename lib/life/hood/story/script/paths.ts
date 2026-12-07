/**
 * LIFE · the hood — THE ADULT PATHS, played: every career (27), identity (26) and route (9) of the master catalog mapped
 * onto the shooting script's scenes (`paths-young.ts`, `paths-adult.ts`, `paths-routes.ts`) and the careers' own stages
 * (`paths-careers.ts`), one model (`paths-model.ts`). Pure.
 *
 * A path's progress is read off the missions lived (`pathProgress`): its stages are done in order once it is open, and a
 * scene lived before the path opened still counts (the catalog's "transferable proof"). What opens a path is an earlier
 * choice: a biography's `bio:opens:<code>`, or a scene's `path:open:<code>`.
 * Every scene is a side mission, never the spine: the life converges on the last away day with Dad whatever paths he
 * took, and that day reads what he holds today (`coveringToday`). Rules: life-story-watch, life-missed-it-and-retry.
 */
import {STAGES, type Mission, type StageId, type StoryState} from '../types'
import {ACTS} from './types'
import {extraDef} from '../../acts/registry'
import {openFlag, type PathDef, type PathScene} from './paths-model'
import {YOUNG_SCENES} from './paths-young'
import {ADULT_SCENES} from './paths-adult'
import {ROUTE_SCENES} from './paths-routes'
import {CAREER_SCENES} from './paths-careers'

export * from './paths-model'

export const PATH_SCENES: readonly PathScene[] = [...YOUNG_SCENES, ...ADULT_SCENES, ...CAREER_SCENES, ...ROUTE_SCENES]

const routeStages = (code: string) => PATH_SCENES.filter(s => s.scenes[0]!.startsWith(`${code}-`)).map(s => s.id)

/** the catalog's 27 careers, 26 identities and 9 routes, each with its stages (entry → defining moment → exit or turn) */
export const PATHS: readonly PathDef[] = [
  /* careers · A on the pitch */
  {code: 'JOB01', kind: 'career', stages: ['train-third-run', 'train-two-names', 'train-last-sub']},
  {code: 'JOB02', kind: 'career', stages: ['coach-cones', 'coach-rotate', 'coach-step-back']},
  {code: 'JOB26', kind: 'career', stages: ['train-third-run', 'scout-bad-day', 'scout-report']},
  /* B media, documentation, sound */
  {code: 'JOB03', kind: 'career', stages: ['player-no-bench', 'player-live', 'press-shorter']},
  {code: 'JOB04', kind: 'career', stages: ['player-live', 'radio-clean-channel', 'radio-late-sub']},
  {code: 'JOB08', kind: 'career', stages: ['press-cropped', 'photo-refusal', 'photo-reunion']},
  {code: 'JOB09', kind: 'career', stages: ['press-cropped', 'crowd-the-work', 'crowd-the-ticket']},
  {code: 'JOB17', kind: 'career', stages: ['press-shorter', 'fanzine-letter', 'fanzine-proof']},
  {code: 'JOB27', kind: 'career', stages: ['press-cropped', 'doc-rebuild', 'doc-screening']},
  {code: 'JOB11', kind: 'career', stages: ['home-encore', 'home-two-bars', 'crowd-sings-late']},
  {code: 'JOB24', kind: 'career', stages: ['home-encore', 'home-two-bars', 'musician-paid-set']},
  /* C matchday, public duty, travel */
  {code: 'JOB05', kind: 'career', stages: ['kit-practice-shirt', 'kit-dry-top', 'kit-close-the-bag']},
  {code: 'JOB06', kind: 'career', stages: ['home-the-seat', 'steward-spots', 'steward-escort']},
  {code: 'JOB07', kind: 'career', stages: ['badge-duty', 'badge-yellow-lid', 'badge-after-shift']},
  {code: 'JOB12', kind: 'career', stages: ['loyal-taxi', 'away-the-list', 'travel-last-rider']},
  {code: 'JOB15', kind: 'career', stages: ['away-other-table', 'liaison-explain', 'liaison-verify']},
  {code: 'JOB22', kind: 'career', stages: ['intl-names', 'intl-scarf', 'intl-two-languages']},
  /* D craft, retail, community */
  {code: 'JOB10', kind: 'career', stages: ['home-red-wall', 'print-line', 'print-cutoff']},
  {code: 'JOB13', kind: 'career', stages: ['kit-bag', 'kiosk-reserved', 'kiosk-till']},
  {code: 'JOB14', kind: 'career', stages: ['hall-last-hands', 'civic-leaflet', 'organiser-shift']},
  {code: 'JOB16', kind: 'career', stages: ['draw-the-window', 'curator-hanger', 'curator-opening']},
  {code: 'JOB19', kind: 'career', stages: ['civic-leaflet', 'civic-their-money', 'bus-one-vote']},
  /* E commerce, agency, the two summits */
  {code: 'JOB18', kind: 'career', stages: ['bus-minimum-order', 'bus-saturday', 'bus-envelope', 'bus-the-offer']},
  {code: 'JOB23', kind: 'career', stages: ['agent-rank', 'agent-big-number', 'agent-last-chair']},
  {code: 'JOB25', kind: 'career', stages: ['bus-the-offer', 'sponsor-patch', 'sponsor-second']},
  {code: 'JOB20', kind: 'career', stages: ['bus-the-offer', 'bus-one-vote', 'bus-below-the-line']},
  /* Hapoel Tel Aviv only: the founding chair (FOUND.01–03 are the club group's) */
  {code: 'JOB21', kind: 'career', stages: ['hall-guarantor', 'hall-on-air', 'hall-small-to-sew', 'hall-sixteen']},

  /* identities · 1 everyday and family */
  {code: 'T01', kind: 'identity', stages: ['r-reg-s1', 'r-reg-s2', 'r-reg-s4']},
  {code: 'T02', kind: 'identity', stages: ['home-the-seat', 'return-quiet', 'r-reg-s4']},
  {code: 'T03', kind: 'identity', stages: ['home-a-sentence', 'r-dist-s1', 'r-dist-s3']},
  {code: 'T04', kind: 'identity', stages: ['return-empty-corner', 'return-quiet', 'r-dist-s4']},
  {code: 'T18', kind: 'identity', stages: ['home-small-boots', 'street-two-homes', 'coach-step-back']},
  {code: 'T20', kind: 'identity', stages: ['home-a-sentence', 'home-two-keys', 'street-two-witnesses']},
  {code: 'T23', kind: 'identity', stages: ['home-small-boots', 'street-two-homes', 'home-second-lid']},
  /* 2 collectors, historians, chroniclers */
  {code: 'T05', kind: 'identity', stages: ['street-the-name', 'night-four-ways', 'press-cropped']},
  {code: 'T06', kind: 'identity', stages: ['kit-bag', 'kit-albums', 'draw-jackets-cup']},
  {code: 'T07', kind: 'identity', stages: ['kit-practice-shirt', 'kit-wear-it', 'draw-the-window']},
  {code: 'T08', kind: 'identity', stages: ['draw-jackets-cup', 'draw-the-window', 'curator-opening']},
  {code: 'T17', kind: 'identity', stages: ['home-two-bars', 'crowd-sings-late', 'r-create-s4']},
  /* 3 terrace, crew, civic */
  {code: 'T09', kind: 'identity', stages: ['loyal-taxi', 'away-the-list', 'away-exits']},
  {code: 'T10', kind: 'identity', stages: ['away-other-table', 'away-somewhere', 'r-abroad-s4']},
  {code: 'T11', kind: 'identity', stages: ['home-red-wall', 'display-one-letter', 'r-ter-s2']},
  {code: 'T12', kind: 'identity', stages: ['home-two-bars', 'crowd-sings-late', 'r-ter-s3']},
  {code: 'T13', kind: 'identity', stages: ['display-wrong-end', 'display-whose-idea', 'display-lift-home']},
  {code: 'T14', kind: 'identity', stages: ['display-one-letter', 'display-second-half', 'crowd-sings-late']},
  {code: 'T15', kind: 'identity', stages: ['display-second-half', 'crowd-sings-late', 'r-ter-s4']},
  {code: 'T16', kind: 'identity', stages: ['hall-the-door', 'hall-last-hands', 'civic-leaflet']},
  {code: 'T19', kind: 'identity', stages: ['press-cropped', 'civic-leaflet', 'crowd-the-work']},
  {code: 'T22', kind: 'identity', stages: ['press-shorter', 'civic-their-money', 'life-the-song']},
  {code: 'T26', kind: 'identity', stages: ['display-lift-home', 'away-other-table', 'life-the-song']},
  /* 4 geography, hardship, recovery (no harm is ever rewarded; never closes Dad's invitation) */
  {code: 'T21', kind: 'identity', stages: ['life-adaptor', 'r-abroad-s1', 'r-abroad-s2']},
  {code: 'T24', kind: 'identity', stages: ['home-return-shift', 'life-three-chairs', 'life-tuesday']},
  {code: 'T25', kind: 'identity', stages: ['life-three-chairs', 'life-tuesday', 'street-two-homes']},

  /* routes */
  ...(['R-REG', 'R-TER', 'R-WAY', 'R-CREATE', 'R-STORY', 'R-COMM', 'R-ABROAD', 'R-DIST', 'R-OWNER'] as const).map(code => ({code, kind: 'route' as const, stages: routeStages(code)})),
  /* the two turns (crew → duty, crew → boardroom) are crossovers: they open JOB07 and JOB20 */
  {code: 'TURN', kind: 'route', stages: ['turn-to-duty', 'turn-boardroom']},
  /* LIFE.01–04: relocation, estrangement, hardship and repair */
  {code: 'LIFE', kind: 'route', stages: ['life-adaptor', 'life-the-song', 'life-three-chairs', 'life-tuesday']},
]

export const pathByCode = (code: string): PathDef | null => PATHS.find(p => p.code === code) ?? null
const SCENE_BY_ID = new Map(PATH_SCENES.map(s => [s.id, s]))
export const pathSceneOf = (id: string): PathScene | null => SCENE_BY_ID.get(id) ?? null

/** is the path open to him: a biography or a scene opened it (a route with no opener — R-REG — is open to everyone) */
export function pathOpen(s: Pick<StoryState, 'flags'>, code: string): boolean {
  const p = pathByCode(code)
  if (!p) return false
  if (s.flags[`bio:opens:${code}`] || s.flags[openFlag(code)]) return true
  const first = SCENE_BY_ID.get(p.stages[0]!)
  return !first?.open || first.open.some(f => !!s.flags[f])
}
/** how many of its stages are behind him, in order (0: not entered) */
export const pathProgress = (s: Pick<StoryState, 'done'>, code: string): number => {
  const p = pathByCode(code); if (!p) return 0
  let n = 0; while (n < p.stages.length && s.done.includes(p.stages[n]!)) n++
  return n
}
export type PathRank = 'entered' | 'trusted' | 'held'
/** the catalog's three ranks: Apprentice (entered), Trusted (the defining moment), Responsible (held: every stage) */
export function pathRank(s: Pick<StoryState, 'done'>, code: string): PathRank | null {
  const p = pathByCode(code), n = pathProgress(s, code)
  return !p || n === 0 ? null : n >= p.stages.length ? 'held' : n === 1 ? 'entered' : 'trusted'
}
/** every path he has entered, with its rank, in the catalog's order */
export const pathsOf = (s: Pick<StoryState, 'done'>): {code: string; kind: PathDef['kind']; rank: PathRank}[] =>
  PATHS.flatMap(p => { const r = pathRank(s, p.code); return r ? [{code: p.code, kind: p.kind, rank: r}] : [] })
/**
 * What he holds today, for the last away day with Dad (LAST.02: "the occupation he is actually covering today"): the
 * career he holds that he entered last, else the one he is on; null for a quiet fan (who packs a sandwich).
 */
export function coveringToday(s: Pick<StoryState, 'done'>): string | null {
  const careers = pathsOf(s).filter(p => p.kind === 'career')
  const last = (code: string) => Math.max(...pathByCode(code)!.stages.map(id => s.done.indexOf(id)))
  const held = careers.filter(p => p.rank === 'held'), pool = held.length ? held : careers
  return pool.sort((a, b) => last(b.code) - last(a.code))[0]?.code ?? null
}

/* ─────────── the scenes as missions of the life ─────────── */
const stageAt = (age: number): StageId => (STAGES.find(x => age >= x.ages[0] && age <= x.ages[1]) ?? STAGES[STAGES.length - 1]!).id
const say = (id: string, k: string) => (k.startsWith('story.') ? k : `story.s.${id}.${k}`)

export function pathMission(p: PathScene): Mission {
  const steps = (st: PathScene['ways'][number][1]) => st.map(x => (x.do === 'talk' ? {...x, say: say(p.id, x.say)} : x))
  const not = [`story:done:${p.until}`]
  return {
    id: p.id, kind: 'side', stage: stageAt(p.age), age: p.age, giver: p.giver[1], place: p.place, day: p.day ?? 'any',
    needs: {has: [...(p.after ? [`story:done:${p.after}`] : []), ...(p.has ?? [])], not, ...(p.open?.length ? {any: p.open} : {})},
    approaches: p.ways.map(([id, st, fx, needs]) => ({id, steps: steps(st), effects: [...(fx ?? [])], ...(needs ? {needs} : {})})),
    complication: {choices: p.turn.map(([id, fx]) => ({id, effects: fx}))},
    converge: p.end ? steps([p.end])[0]! : {do: 'talk', who: p.giver[1], say: say(p.id, 'end')},
    aftermath: p.aftermath, template: null, episode: null,
    fail: !p.fail || p.fail === 'none' ? {kind: 'none', words: ''} : {kind: p.fail, words: `story.miss.${p.id}`, hint: `story.miss.${p.id}.hint`},
  }
}

export const PATH_MISSIONS: readonly Mission[] = PATH_SCENES.map(pathMission)

/** the act a scene's line opens: only an act the game has (the first seven, or one registered in `acts/registry.ts`) */
const ACT_BY_SAY: ReadonlyMap<string, string> = new Map(PATH_SCENES.flatMap(p => Object.entries(p.acts ?? {}).map(([k, a]) => [say(p.id, k), a] as const)))
export const pathActs = (): ReadonlyMap<string, string> => ACT_BY_SAY
export function pathActAfterSay(line: string | null | undefined): (typeof ACTS)[number] | null {
  const a = line ? ACT_BY_SAY.get(line) : undefined
  return a && ((ACTS as readonly string[]).includes(a) || extraDef(a)) ? (a as (typeof ACTS)[number]) : null
}
