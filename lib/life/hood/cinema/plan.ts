/**
 * LIFE · CINEMA — the layer that makes the whole game play like the screenplay book (owner, 15.12.2026: "think as a
 * gamer who lives a film while he plays"). Every mission of every club passes the same six beats, and each beat has a
 * device from the five films the book is braided from:
 *
 *  · MEET     the first time a person speaks to him: a freeze frame, the name, one line (City of God, Trainspotting)
 *  · CHAPTER  a chapter of the life's spine is taken: its card, "Chapter n — The story of …" (City of God)
 *  · ACT      a mini-game opens and closes: the cut of its family (families.ts)
 *  · TURN     the complication: the narrator's voice, years later (Forrest Gump)
 *  · KEEP     the aftermath: the narrator says what was kept (Forrest Gump)
 *  · HEAD     after a chapter or a real night: a documentary inset, the person today, one line (The Last Dance)
 *  · ROAD     the first step on a road (a route, a career): its title over the street
 *  · STAGE    a new part of the life: the act's title and the narrator's opening (the book's act openers)
 *
 * Pure: the host asks, this answers with cuts; it never reads the picture. A cut never takes the controls (it plays over
 * the game, pointer events pass through) and is skippable; a head is a corner inset he can walk on under.
 */
import {LIFE_SPINE} from '../story/stages'
import type {StageId} from '../story/types'
import type {Said} from '../saidThing'
import {familyOf, type Family} from './families'
import {firstPerson, isSpeech} from './firstPerson'
import {voiceable, voiceId, type VoiceRole} from './voice'
import {GATE, type GateCall, type GatePhase} from './gate'

export type HeadWho = 'dad' | 'mum' | 'mate' | 'kiosk' | 'neighbour' | 'elder'
export type CinemaCut =
  | {id: string; k: 'meet'; who: string; /** one of the cast book's people: his name and who he is, said once */ name?: string; role?: string}
  | {id: string; k: 'chapter'; n: number; mission: string}
  | {id: string; k: 'act'; family: Family; dir: 'in' | 'out'}
  | {id: string; k: 'vo'; text: string; role: VoiceRole; voice: string | null; quiet?: boolean}
  | {id: string; k: 'head'; who: HeadWho; line: string; text: string; voice: string | null}
  | {id: string; k: 'road'; road: string; /** the thing the road's name is about, drawn on its card */ thing?: Said; /** a match day's ride, not a road of the story: its small word */ small?: string}
  | {id: string; k: 'stage'; stage: StageId; n: number; text: string; voice: string | null}
  | {id: string; k: 'take'; mission: string; kicker: string | null}
  /** a threshold beat with one verb (gate.ts): the ticket shown and torn, the stairs, the wall, the clock, his father's or his friends' end */
  | {id: string; k: 'gate'; phase: GatePhase; half: boolean; mission: string; gate: string | null; cry?: string}

/** how long each kind of cut stays (ms); a voiced cut stays at least as long as its voice */
export const CUT_MS: Readonly<Record<CinemaCut['k'], number>> = {meet: 2600, chapter: 2600, act: 1400, vo: 5200, head: 6500, road: 2600, stage: 5600, take: 2300, gate: GATE.ms}

/** the spine's chapters in order: chapter n is the n-th slot (a fork's four ways share one chapter) */
const CHAPTER: ReadonlyMap<string, number> = new Map(LIFE_SPINE.flatMap((slot, i) => slot.map(id => [id, i + 1] as const)))
export const chapterOf = (mission: string): number | null => CHAPTER.get(mission) ?? null
export const CHAPTERS = LIFE_SPINE.length

let seq = 0
const cid = (k: string) => `${k}:${Date.now().toString(36)}:${(seq++).toString(36)}`
const hash = (s: string) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h }

/** the first time a person of the street speaks to him in this life */
/** (his father and his mother are nobody he meets: they were there first. The rest are met once) */
export const meetCut = (who: string, met: ReadonlySet<string>, cast: {name: string; role: string} | null = null): CinemaCut | null =>
  cast ? (met.has(who) || who === 'rachel' ? null : {id: cid('meet'), k: 'meet', who, ...cast, /* (one who is called by what he is, the coach, is not told twice) */ role: cast.role === cast.name ? '' : cast.role}) :
  (['mate', 'kiosk', 'neighbour', 'elder'] as readonly string[]).includes(who) && !met.has(who) ? {id: cid('meet'), k: 'meet', who: who as HeadWho} : null

/** a spine chapter is taken */
export const chapterCut = (mission: string): CinemaCut | null => { const n = chapterOf(mission); return n ? {id: cid('chapter'), k: 'chapter', n, mission} : null }

/** an act opens or closes */
export const actCut = (act: string, dir: 'in' | 'out'): CinemaCut => ({id: cid('act'), k: 'act', family: familyOf(act), dir})

/** the narrator says a story line (the complication or the aftermath), years later; speech by somebody else stays theirs */
/** `quiet`: a card already carries the words, so the narrator is heard and not captioned (every phrase appears once) */
export function voCut(text: string, typedName: string | null, opts: {under5?: boolean; quiet?: boolean} = {}): CinemaCut | null {
  if (!text || isSpeech(text) || opts.under5) return null
  const t = firstPerson(text)
  return {id: cid('vo'), k: 'vo', text: t, role: 'hero', voice: voiceable(t, typedName) ? voiceId('hero', t) : null, ...(opts.quiet ? {quiet: true} : {})}
}

const HEAD_N: Readonly<Record<HeadWho, number>> = {dad: 5, mum: 3, mate: 4, kiosk: 4, neighbour: 4, elder: 2}
/**
 * The documentary inset after a spine chapter or a real night: who is filmed (the one who gave it, now and then Mum or
 * the old man of the end), and what he says. A lost night gets the words of a lost night. `word` turns a key to text.
 */
export function headCut(m: {id: string; giver: string}, opts: {spine: boolean; night: boolean; lost: boolean}, word: (k: string) => string): CinemaCut | null {
  if (!opts.spine && !opts.night) return null
  const h = hash(m.id)
  let who: HeadWho = (['dad', 'mate', 'kiosk', 'neighbour'] as const).includes(m.giver as 'dad') ? m.giver as HeadWho : 'dad'
  if (opts.spine && h % 5 === 0) who = h % 2 ? 'mum' : 'elder'
  const line = opts.lost ? `cinema.loss.${h % 4}` : `cinema.head.${who}.${(h >>> 3) % HEAD_N[who]}`
  const text = word(line)
  return {id: cid('head'), k: 'head', who, line, text, voice: voiceId(who, text)}
}

/** any other mission taken (owner, 19.12.2026: "every mission sets off with a smart entry"): its title over the street, and the day's match when it has one (the sides, never the score) */
export const takeCut = (mission: string, kicker: string | null): CinemaCut => ({id: cid('take'), k: 'take', mission, kicker})

/** a threshold beat (gate.ts): one verb, the steward does it when he does not */
export const gateCut = (g: GateCall): CinemaCut => ({id: cid('gate'), k: 'gate', phase: g.phase, half: g.half, mission: g.mission, gate: g.gate, ...(g.cry ? {cry: g.cry} : {})})

/** the first step on a road */
export const roadCut = (road: string, thing?: Said | null): CinemaCut => ({id: cid('road'), k: 'road', road, ...(thing ? {thing} : {})})

/** the ride to a ground that is not round the corner: a home night of the seasons his club played across the city */
export const rideCut = (road: string): CinemaCut => ({id: cid('ride'), k: 'road', road, small: 'cinema.ride'})

const STAGE_N: Readonly<Record<StageId, number>> = {child: 1, teen: 2, young: 3, adult: 4}
/** a new part of the life */
export function stageCut(stage: StageId, word: (k: string) => string): CinemaCut {
  const text = word(`cinema.stage.${stage}.vo`)
  return {id: cid('stage'), k: 'stage', stage, n: STAGE_N[stage], text, voice: voiceId('hero', text)}
}

/** how long a cut holds, given how long its voice runs (seconds, when known) */
export const cutMs = (c: CinemaCut, voiceSec: number | null = null): number => Math.max(CUT_MS[c.k], voiceSec ? Math.round(voiceSec * 1000) + 700 : 0)

/** every line the layer can voice for a mission (the build script's list): the turn and the aftermath, narrator first person */
export function missionVoiceLines(id: string, word: (k: string) => string, typedName: string | null = null): {role: VoiceRole; text: string}[] {
  const out: {role: VoiceRole; text: string}[] = []
  for (const k of [`story.m.${id}.c`, `story.m.${id}.aftermath`]) { const t = word(k); if (!t || t === k || isSpeech(t)) continue; const f = firstPerson(t); if (voiceable(f, typedName)) out.push({role: 'hero', text: f}) }
  return out
}
