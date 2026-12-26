/**
 * LIFE · the hood — THE DIRECTOR'S BLOCK of a scene (GOLD EXTRA research manual §3, the cinematic direction standard;
 * §4, the quest and mini-drama contract). Pure and deterministic: the same scene data, the same block.
 *
 * It invents nothing. Every field is read off the scene as the game plays it: the hour from `daylight.missionStart`, the
 * light from `lightAt` at that hour, the air from `soundScene` and `cityAir`, the giver's want from the cast book, the
 * playable action from the scene's own act or steps, the props from what the scene puts in the Box or in his hands, the
 * reaction from the choices' own reply lines, the handoff from the act, film, bridge or watch card that follows, and the
 * real place (a street, a building) only when the club's district map gives it. Where the data holds nothing, the field
 * says so plainly. The words of the block are the director's (camera, blocking), never a fact about a club, a date, a
 * score or a person.
 *
 * Used by the master script (`scripts/life/master`) and the scene manifest (`scripts/life/restore/manifest.ts`).
 */
import {clockLabel, dayPart, lightAt, missionStart, type DayPart} from '../daylight'
import {soundScene, cityAir} from '../soundScene'
import type {StageId} from './types'

export type SceneKind = 'chapter' | 'shared' | 'small-job' | 'standing' | 'track' | 'local' | 'path' | 'drama' | 'decision' | 'meeting' | 'worker' | 'player' | 'check-in'

/** what the director reads, already resolved to words by the caller (names, lines, act titles) */
export type SceneFacts = {
  kind: SceneKind
  stage: StageId
  age: number
  /** the place id, and its name as the game prints it */
  place: string
  placeName: string
  /** the real place the scene stands in, when the club's district map gives it (a named building, its street) */
  realPlace?: string | null
  day: 'any' | 'matchday'
  /** a mission's kind (the hour depends on it); a conversation is 'side' */
  missionKind?: 'main' | 'side' | 'standing'
  /** its own hour, when the mission has one */
  hour?: number
  /** the chapter's music mood (script chapters) */
  mood?: 'slow' | 'fast' | null
  /** the lines' own moods (dramas) */
  lineMoods?: readonly string[]
  quiet?: boolean
  /** the person who gives it (his name), what he wants today whatever the hero does, his hands before a word (cast book) */
  giver: string | null
  want?: string | null
  hands?: string | null
  /** the hook: the first line the scene opens on */
  hook?: string | null
  /** the collision: the complication's line, or the line the choice comes after */
  turn?: string | null
  /** the playable action: the act he plays (title and goal) and the steps of the way, in words */
  act?: {title: string; goal: string} | null
  steps?: readonly string[]
  /** the things in his hands or in the Box because of this scene, in words */
  props?: readonly string[]
  /** the choices: label and the first line said back (the reaction) */
  choices?: readonly {label: string; reply: string | null; speaker?: string | null}[]
  /** how many opening lines come before the choice, and whether the camera is asked in close on any of them */
  lines?: number
  close?: boolean
  /** what the scene changes, in words (bonds, money, the Box, what opens) */
  changes?: readonly string[]
  /** the dated night under it: only when the Fitter's row is READY */
  night?: {result: 'won' | 'lost' | 'drew' | null} | null
  /** the scene ends at the ground's gate (a physical arrival) */
  toGround?: boolean
  /** what follows: an act, a film, a bridge, the watch card, or the street */
  next?: string | null
  /** the club and the year (the city's own air) */
  club?: string | null
  year?: number | null
}

export type Direction = {
  emotion: string
  wants: string
  changes: string
  action: string
  establishing: string
  blocking: string
  camera: string[]
  prop: string
  lighting: string
  sound: string
  choiceTiming: string
  reaction: string[]
  handoff: string
  /** research manual §4: hook · need · collision · approaches · play · complication · payoff · aftermath */
  contract: {hook: string; need: string; collision: string; approaches: string; play: string; complication: string; payoff: string; aftermath: string}
}

/** the love each stage holds (stages.ts `love`), as the feeling the scene is played for */
const STAGE_FEEL: Readonly<Record<StageId, string>> = {
  child: 'wonder, held by somebody’s hand (love inherited)',
  teen: 'belonging he chooses and has to defend (love chosen)',
  young: 'loyalty that now costs him his own money and time (love carried)',
  adult: 'tenderness and letting go: somebody smaller walks beside him (love handed on)',
}
const KIND_FEEL: Readonly<Record<SceneKind, string>> = {
  chapter: 'A chapter of the spine', shared: 'A shared chapter of every life', 'small-job': 'A small job of the street', standing: 'The week’s standing work',
  track: 'A station of the club’s own history', local: 'The club’s own scene', path: 'A step on a road of his own', drama: 'A conversation that leaves something behind',
  decision: 'A life decision', meeting: 'A first meeting', worker: 'One of THE WORKER’s conversations', player: 'A chance meeting with a man of the club’s album', 'check-in': 'A callback',
}
const MOOD_FEEL: Readonly<Record<string, string>> = {warm: 'warmth', smile: 'a smile', laugh: 'laughter', worried: 'worry', proud: 'pride', surprised: 'surprise', neutral: ''}
const PART: Readonly<Record<DayPart, string>> = {night: 'night', dawn: 'dawn', morning: 'morning', midday: 'midday', afternoon: 'afternoon', sunset: 'the gold hour', dusk: 'dusk', evening: 'evening'}
const H = (h: number, m = 0) => h * 60 + m

/** the hour a scene is set at: a mission's own (`missionStart`); a conversation at its place's hour */
export const sceneClock = (f: Pick<SceneFacts, 'day' | 'place' | 'missionKind' | 'hour'>): number => missionStart({day: f.day, place: f.place, kind: f.missionKind ?? 'side', hour: f.hour})

/** a line in quotation marks, unless it is already one whole quotation */
export const q = (t: string): string => (/^“[^“]*$/.test(t) ? (t.endsWith('”') ? t : `${t}”`) : `“${t}”`)
const compass = (az: number): string => ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round((((az % 360) + 360) % 360) / 45) % 8]!
const pct = (x: number) => `${Math.round(x * 100)}%`
export const quote = (s: string, n = 90): string => { const t = s.replace(/\s+/g, ' ').trim(); return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t }

/** the light of an hour, from `lightAt` */
export function lightingOf(clock: number): string {
  const L = lightAt(clock), part = dayPart(clock)
  const sun = L.sunGlow > 0.2 ? `the sun ${Math.round(L.sunEl)}° up in the ${compass(L.sunAz)}` : L.stars > 0.5 ? 'the moon, stars out' : `a low sky, the sun ${Math.round(L.sunEl)}° up`
  const lamps = L.lit >= 0.75 ? 'lamps, windows and the floodlight banks lit' : L.lit > 0.25 ? 'the first lamps and windows coming on' : 'nothing lit yet: daylight only'
  return `${PART[part]} (${clockLabel(clock)}): ${sun}; ${lamps}; exposure ${L.exposure.toFixed(2)}${L.wet > 0.6 ? ', the road holding the light' : ''}.`
}

/** what is heard at an hour and a place, from `soundScene` and the city's own air (`cityAir`) */
export function soundOf(o: {clock: number; place: string; day: 'any' | 'matchday'; club?: string | null; year?: number | null; talking: boolean}): string {
  const s = soundScene({clock: o.clock, toGround: o.place === 'ground' ? 0 : 300, matchday: o.day === 'matchday', speed: 0, sprinting: false, covered: false, talking: o.talking})
  const air = cityAir({club: o.club ?? null, year: o.year ?? null, clock: o.clock, covered: false})
  const parts = [`the street’s air (${s.street.name}, ${pct(s.street.level)})`]
  if (s.ground) parts.push(o.place === 'ground' ? `the crowd bed full at the gate (${pct(s.ground.level)})` : `the crowd far off, growing with every step toward the ground (${pct(s.ground.level)} here)`)
  else if (o.day === 'matchday' && o.clock < H(16)) parts.push('no crowd yet: it gathers from the gold hour')
  if (air.bed) parts.push(`the city’s ${air.bed} under it`)
  if (air.calls.length) parts.push(`now and then: ${air.calls.join(', ')}`)
  return `${parts.join('; ')}. The words over the ambience, no music under them; music only at the release.`
}

const CONVERSATION: ReadonlySet<SceneKind> = new Set(['drama', 'decision', 'worker', 'player', 'meeting', 'check-in'])

/** the director's block for a scene */
export function direct(f: SceneFacts): Direction {
  const clock = sceneClock(f), part = dayPart(clock)
  const moods = [...new Set((f.lineMoods ?? []).map(m => MOOD_FEEL[m]).filter(Boolean))]
  const feel = [STAGE_FEEL[f.stage], f.quiet ? 'grief, kept quiet and never forced' : null,
    f.day === 'matchday' ? 'the build toward kick-off' : null,
    f.night?.result === 'won' ? 'release when the night is won' : f.night?.result === 'lost' ? 'hurt, carried home together' : f.night?.result === 'drew' ? 'a night left unfinished' : null,
    f.mood === 'fast' ? 'urgency' : f.mood === 'slow' ? 'patience' : null, moods.length ? moods.join(' and ') : null].filter(Boolean)
  const small = f.age < 12
  const choices = f.choices ?? []
  const listen = choices.some(c => c.reply)
  const steps = f.steps ?? []
  const where = f.realPlace ? `${f.placeName} (${f.realPlace})` : f.placeName
  const year = f.year ? ` · ${f.year}` : ''
  const hook = f.hook ? `${q(quote(f.hook))}` : 'none written'
  const reply = choices.find(c => c.reply)?.reply ?? null
  return {
    emotion: `${feel.join('; ')}. ${KIND_FEEL[f.kind]}.`,
    wants: f.want ? `${f.giver ?? 'The giver'}: ${f.want}` : f.giver ? `${f.giver} gives it: ${hook}` : 'Nobody gives it: the place does.',
    changes: f.changes?.length ? f.changes.join(' · ') : 'nothing material: what he chose is remembered',
    action: f.act ? `He plays ${q(f.act.title)}: ${f.act.goal}.${steps.length ? ` Before it: ${steps.join(' → ')}.` : ''}` : steps.length ? steps.join(' → ') : choices.length ? `He chooses: ${choices.map(c => c.label).join(' / ')}` : 'He walks up and listens.',
    establishing: `Wide on ${where}, ${PART[part]}, ${clockLabel(clock)}${f.year ? `, ${f.year}` : ''}. Slate: ${f.realPlace ?? f.placeName} · ${PART[part]} · ${clockLabel(clock)}${year}.`,
    blocking: `${f.giver ? `${f.giver} at ${f.placeName}${f.hands ? `: ${f.hands.replace(/\.\s*$/, '')}` : ''}` : `The scene is ${f.placeName} itself`}; he comes in from the street side${steps.length ? ' and moves by his own steps' : ''}; nobody walks him there.`,
    camera: [
      `Wide: ${where} at ${clockLabel(clock)}${f.day === 'matchday' ? ', the street walking toward the ground' : ''}${small ? '; framed from his height (under twelve)' : ''}.`,
      `Medium: ${f.giver ? `${f.giver} and him, a two-shot at the hook` : 'him alone in the place, the picture telling it'}${steps.length ? '; medium on each step he walks' : ''}.`,
      `Close: on the turning point${f.turn ? ` (${q(quote(f.turn, 70))})` : ''}${f.close ? ', and on every line the script marks close' : ''}.`,
      ...(listen ? [`Hold on ${f.giver ?? 'the listener'} after each choice: the reply is the payoff, the face before the words.`] : []),
      ...(f.act ? [`During ${q(f.act.title)} the camera does not move: precision input.`] : []),
    ],
    prop: f.props?.length ? f.props.join(' · ') : 'none in his hands: the faces carry it',
    lighting: lightingOf(clock),
    sound: soundOf({clock, place: f.place, day: f.day, club: f.club, year: f.year, talking: true}),
    choiceTiming: CONVERSATION.has(f.kind)
      ? `${choices.length} choice${choices.length === 1 ? '' : 's'} after ${f.lines ?? 0} line${f.lines === 1 ? '' : 's'}, on the last one; leaving is always open.`
      : `The offer at ${f.giver ?? 'the giver'} (the ways to do it are picked there); the turn after his first step, told as narration${choices.length ? ` (${choices.length} answers)` : ' (none written)'}; then the one last step.`,
    reaction: choices.length ? choices.map(c => `${c.label} → ${c.reply ? `${c.speaker ? `${c.speaker}: ` : ''}${q(quote(c.reply, 110))}` : 'no line: the aftermath card says it'}`) : ['the aftermath card says what stayed'],
    handoff: f.next ? `${f.next}. Then control returns in the street at ${f.placeName}.` : `Control returns in the street at ${f.placeName}; the next person with something for him is marked.`,
    contract: {
      hook,
      need: f.want ? `${f.giver ?? 'the giver'} wants: ${f.want}` : f.hook ? `${f.giver ?? 'the giver'} asks it` : 'in its lines',
      collision: f.turn ? `${q(quote(f.turn))}` : 'none written',
      approaches: steps.length ? `${steps.length} step${steps.length === 1 ? '' : 's'} in the first way` : choices.length ? `${choices.length} answers` : 'none',
      play: f.act ? `${f.act.title}: ${f.act.goal}` : steps.length ? 'the walk and the talk of his own steps' : 'the conversation',
      complication: choices.length ? choices.map(c => c.label).join(' / ') : 'none',
      payoff: reply ? `${q(quote(reply))}` : 'the aftermath card',
      aftermath: f.changes?.length ? f.changes.slice(0, 4).join(' · ') : 'remembered by the life',
    },
  }
}

/** the block as Markdown lines (the master script and the manifest print it the same way) */
export function directionLines(d: Direction): string[] {
  return [
    `- **Intended emotion:** ${d.emotion}`,
    `- **Who wants what:** ${d.wants}`,
    `- **What changes:** ${d.changes}`,
    `- **Playable action:** ${d.action}`,
    `- **Establishing shot:** ${d.establishing}`,
    `- **Blocking:** ${d.blocking}`,
    `- **Camera plan:** ${d.camera.join(' ')}`,
    `- **Important prop:** ${d.prop}`,
    `- **Lighting:** ${d.lighting}`,
    `- **Sound:** ${d.sound}`,
    `- **Choice timing:** ${d.choiceTiming}`,
    `- **Outcome reaction:** ${d.reaction.join(' · ')}`,
    `- **Handoff back to gameplay:** ${d.handoff}`,
    `- **Contract (§4):** hook ${d.contract.hook} · need: ${d.contract.need} · collision ${d.contract.collision} · approaches: ${d.contract.approaches} · play: ${d.contract.play} · complication: ${d.contract.complication} · payoff ${d.contract.payoff} · aftermath: ${d.contract.aftermath}`,
  ]
}
