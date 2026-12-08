/**
 * LIFE · CINE — the screenplay's big nights as films (pure data, built per night by `cineFilm`).
 *
 * The owner's bar (8.12.2026): "if the screenplay says the father takes him to the ground on his shoulders, the player
 * sees the boy on the father's shoulders, he enters the stand, he sees a match, he sees a GOAL, and you see the
 * celebrations." Each film follows its scene's beats (the screenplay stays with the owner; the digest of each film's
 * beats is in the comment above it): who is there, what he wears, where he stands, what he sees.
 *
 *  · `open`        OPEN.01 · Shoulders — the hook of every life (before F01): the vendor's scarf, two radios, the stranger's
 *                  welcome, the step brushed clean, grass at the child's eye level, the embrace at the goal, lowered at home.
 *  · `first-match` first-noise (6): Dad walks him to the ground; the film takes over at the gate: the turnstile, the climb,
 *                  the breath at the mouth on Dad's shoulders, minutes of match, the goal, the end going up, the lift and
 *                  the hug, full time, the walk home.
 *  · `first-away`  first-away (14): with his friend in the away pen, the home ground all round and silent at the goal.
 *  · `cup-final`   too-dear (15) after CUP.02: follow Dad's rolled programme; a shorter child loses the view and is given
 *                  his place; the night's card only after the final whistle.
 *  · `dream-dies`  stand-through-it (17): "we stay to the end": the goal against in front of their end, the silence, the
 *                  end emptying round the two of them.
 *  · `derby`       their-banner (23): the display, the flares where the club's terraces allow them, the goal, the friend.
 *  · `last-away`   dads-last-away (Dad past sixty) after LAST.01–04: at his pace, the pitch hidden by coats until the
 *                  threshold, "Can you see?", the breath before the first chant, shoulder against shoulder, room made for
 *                  a younger fan. A future night: no score, no ground's name, no competition.
 */
import {SPOT, type V3} from './place'
import {cineNight, type Climax, type Want} from './night'
import {FULL_TIME, NET_T, PLAY_FROM, SHOT_T, matchScript} from './match'
import type {Act, ActorId, CastRow, CineCtx, CineFilm, CineId, CrowdKey, Gest, Mood, Shot} from './types'
import type {GroundKind} from './place'

const W = -Math.PI / 2, E = Math.PI / 2
/** Dad is this much older than him (the hood's father is a man in his early thirties when the boy is six) */
export const DAD_GAP = 26
/** a boy this young is carried on the shoulders to see; older, he stands */
export const RIDE_UNDER = 9
export const CINE_IDS: readonly CineId[] = ['open', 'first-match', 'first-away', 'cup-final', 'dream-dies', 'derby', 'last-away']
/** the chapter each film follows; the hook plays at the start of a life (it shows the night of the first match) */
export const CINE_AFTER: Readonly<Record<CineId, string | null>> = {open: null, 'first-match': 'first-noise', 'first-away': 'first-away', 'cup-final': 'too-dear', 'dream-dies': 'stand-through-it', derby: 'their-banner', 'last-away': 'dads-last-away'}
/** the chapter whose archive night a film shows */
export const CINE_NIGHT: Readonly<Record<CineId, string | null>> = {open: 'first-noise', 'first-match': 'first-noise', 'first-away': 'first-away', 'cup-final': 'too-dear', 'dream-dies': 'stand-through-it', derby: 'their-banner', 'last-away': null}
export const CINE_AGE: Readonly<Record<CineId, number>> = {open: 6, 'first-match': 6, 'first-away': 14, 'cup-final': 15, 'dream-dies': 17, derby: 23, 'last-away': 36}
const WANT: Readonly<Record<CineId, Want>> = {open: 'ours', 'first-match': 'ours', 'first-away': 'ours', 'cup-final': 'ours', 'dream-dies': 'against', derby: 'ours', 'last-away': 'none'}
const GROUND: Readonly<Record<CineId, GroundKind>> = {open: 'home', 'first-match': 'home', 'first-away': 'away', 'cup-final': 'final', 'dream-dies': 'home', derby: 'home', 'last-away': 'away'}
/** whose terraces burn flares, from when (the ultras' ends of the Mediterranean and the Balkans); nowhere else, never before */
export const FLARES_FROM: Readonly<Record<string, number>> = {'hapoel-tel-aviv': 1985, olympiacos: 1980, panathinaikos: 1980, 'aek-athens': 1980, 'partizan-belgrade': 1980, 'zrinjski-mostar': 1995, fenerbahce: 1985, 'al-ahly': 1990, 'hapoel-petah-tikva': 1990, 'maccabi-haifa': 1990}
export const flaresAllowed = (club: string, year: number | null): boolean => { const f = FLARES_FROM[club]; return f !== undefined && (year === null || year >= f) }
/** a film may be skipped after its first second; with reduced motion each shot is one still, held this long */
export const CINE_SKIP_AFTER = 1, CINE_STILL_HOLD = 3.4
/** THE first time at the ground (owner, 8.12.2026): one night, at six, on Dad's shoulders: first-noise's night, filmed whole by
 *  `first-match` (the hook is a flash-forward to the same night). Every other chapter that takes him in is a later night. */
export const FIRST_AT_THE_GROUND = {mission: 'first-noise', film: 'first-match' as CineId, hook: 'open' as CineId, age: 6} as const
export const cineFor = (mission: string): CineId | null => CINE_IDS.find(id => CINE_AFTER[id] === mission) ?? null

const p = (x: number, z: number): readonly [number, number, number] => [0, x, z]
const at = (k: number, x: number, z: number): readonly [number, number, number] => [k, x, z]
const g = (k: number, gest: Gest, mood?: Mood): readonly [number, Gest, Mood?] => (mood ? [k, gest, mood] : [k, gest])
const still = (x: number, z: number, face: Act['face'], ...gs: (readonly [number, Gest, Mood?])[]): Act => ({path: [p(x, z)], face, g: gs.length ? gs : [g(0, 'still')]})
const S = SPOT.stand
/** where the two stand in the end: he beside the mouth, the one with him a step nearer it */
const HERO_AT = [S[0], S[2]] as const, WITH_AT = [S[0], S[2] - 0.62] as const
const v = (x: number, y: number, z: number): V3 => [x, y, z]

type B = {c: Climax; comp: ActorId; ride: boolean}

/** at the barrier: the two of them (he on Dad's shoulders when small), looking at the pitch */
function pair(b: B, hero: (readonly [number, Gest, Mood?])[], comp: (readonly [number, Gest, Mood?])[]): Partial<Record<ActorId, Act>> {
  if (b.ride) return {dad: still(HERO_AT[0], HERO_AT[1], W, ...comp), hero: {path: [p(HERO_AT[0], HERO_AT[1])], face: W, g: hero}}
  return {hero: still(HERO_AT[0], HERO_AT[1], W, ...hero), [b.comp]: still(WITH_AT[0], WITH_AT[1], W, ...comp)}
}
/** what he does, up on the shoulders or on his feet */
const rideG = (b: B, gest: Gest, mood?: Mood) => (b.ride ? [g(0, 'ride', mood), g(0.01, gest, mood)] : [g(0, gest, mood)])

/** the breath: from the dark of the tunnel up past his head to the whole ground under the lights */
function reveal(b: B, dur = 6.5): Shot {
  // from behind them in the tunnel's mouth, the light beyond; the lens rises past his shoulder and the ground opens under it
  const lead: ActorId = b.ride ? 'dad' : 'hero', y = b.ride ? [1.6, 2.0, 2.15] : [0.95, 1.35, 1.5]
  return {beat: 'reveal', dur, still: 0.85,
    cam: [{at: 0, eye: {of: lead, d: v(2.6, y[0]!, 0.25)}, look: {of: lead, d: v(-3, y[0]! + 0.5, 0)}, fov: 50}, {at: 0.5, eye: {of: lead, d: v(1.7, y[1]!, 0.3)}, look: {of: 'centre', d: v(14, 2, 2)}, fov: 56}, {at: 1, eye: {of: lead, d: v(1.25, y[2]!, 0.2)}, look: {of: 'centre', d: v(4, 0, 1.5)}, fov: 62}],
    acts: b.ride ? {dad: {path: [at(0, 67.6, 0.2), at(0.6, 67.1, 0.4), at(1, 67.0, 0.4)], face: W, g: [g(0, 'carry', 'proud')]}, hero: {path: [p(67.6, 0.2)], face: W, g: [g(0, 'ride', 'surprised'), g(0.55, 'look', 'surprised')]}}
      : {hero: {path: [at(0, 68.2, 0.3), at(0.6, 67.2, 0.5), at(1, 67.0, 0.5)], face: W, g: [g(0, 'walk', 'surprised'), g(0.6, 'look', 'surprised')]}, [b.comp]: {path: [at(0, 68.9, -0.4), at(0.7, 67.8, -0.5), at(1, 67.6, -0.5)], face: W, g: [g(0, 'walk', 'warm'), g(0.7, 'still', 'proud')]}},
    crowd: [[0, 'sing']], bed: {name: 'amb-stadium', level: 0.7}, cues: [[0.2, 'reveal'], [1.6, 'swell']], lines: [[2.2, 'cine.breath']]}
}
/** the match from high in the end: the whole pitch, the floodlights, open play */
const wide = (from: number, dur = 5, crowd: CrowdKey[] = [[0, 'sing']]): Shot => ({beat: 'play', dur, match: [from, from + dur], still: 0.5,
  cam: [{at: 0, eye: {of: v(79, 15.5, 12)}, look: {of: 'centre', d: v(-4, 0, 2)}, fov: 42}, {at: 1, eye: {of: v(78, 15, 5)}, look: {of: 'centre', d: v(-2, 0, 0)}, fov: 39}], acts: {}, crowd, bed: {name: 'amb-stadium', level: 0.6}, cues: [[1.2, 'clap']]})
/** the match close, at the touchline, running with the ball */
const close = (from: number, dur = 4.5): Shot => ({beat: 'play', dur, match: [from, from + dur], hand: 0.2, still: 0.5,
  cam: [{at: 0, eye: {of: 'ball', d: v(-5, 1.6, 15)}, look: {of: 'ball', d: v(0, 0.7, 0)}, fov: 30}, {at: 1, eye: {of: 'ball', d: v(-4, 1.7, 14)}, look: {of: 'ball', d: v(0, 0.7, 0)}, fov: 28}], acts: {}, crowd: [[0, 'sing']], bed: {name: 'amb-stadium', level: 0.55}, cues: [[0.6, 'kick']]})
/** the attack coming toward them, from behind the two of them in the end */
function build(b: B, theirs = false): Shot {
  const lead: ActorId = b.ride ? 'dad' : 'hero'
  return {beat: 'buildup', dur: 5.5, match: [4.6, 10.1], still: 0.7,
    cam: [{at: 0, eye: {of: lead, d: v(3.6, b.ride ? 2.5 : 1.3, 1.8)}, look: {of: 'ball'}, fov: 46}, {at: 1, eye: {of: lead, d: v(3.0, b.ride ? 2.4 : 1.25, 1.4)}, look: {of: 'ball'}, fov: 42}],
    acts: pair(b, rideG(b, 'look', 'surprised'), [g(0, b.ride ? 'carry' : 'still', 'neutral')]),
    crowd: theirs ? [[0, 'tense', 'sing'], [0.55, 'tense', 'rise']] : [[0, 'sing'], [0.55, 'rise']], bed: {name: 'crowd-real-build', level: 0.6}, cues: [[3, theirs ? 'hush' : 'swell']]}
}
/** the shot, from behind the net: the net goes, or the ball goes over the bar, or the cross is cleared */
function net(c: Climax): Shot {
  const from = c === 'whistle' || c === 'play' ? 8.6 : SHOT_T - 0.5, dur = 3.6
  const beat = c === 'goal' ? 'goal' : c === 'against' ? 'against' : c === 'miss' ? 'miss' : 'play'
  const hit = NET_T - from
  return {beat, dur, match: [from, from + dur], still: c === 'goal' || c === 'against' ? Math.min(0.95, (hit + 0.15) / dur) : 0.55, shake: c === 'goal' ? {at: hit, k: 0.6} : undefined,
    cam: [{at: 0, eye: {of: v(56.2, 1.15, -2.4)}, look: {of: v(47, 0.9, 2.2)}, fov: 46}, {at: 1, eye: {of: v(56.0, 1.15, -2.1)}, look: {of: v(50, 0.9, 2.3)}, fov: 42}], acts: {},
    crowd: c === 'goal' ? [[0, 'rise'], [hit / dur, 'erupt']] : c === 'against' ? [[0, 'tense', 'rise'], [hit / dur, 'silence', 'erupt']] : [[0, 'rise'], [0.5, 'sing']],
    bed: {name: 'crowd-real-build', level: 0.5}, cues: c === 'goal' ? [[0.5, 'kick'], [hit, 'roar']] : c === 'against' ? [[0.5, 'kick'], [hit, 'groan']] : c === 'miss' ? [[0.5, 'kick'], [hit, 'groan']] : [[1.3, 'kick']],
    lines: c === 'goal' ? [[hit + 0.2, 'cine.goal']] : c === 'against' ? [[hit + 0.3, 'cine.against']] : []}
}
/** the end going up: looking up at it from the pitch, the scorer and his team in the corner below, the two of them in it */
function erupt(b: B, dur = 5.5): Shot {
  const lead: ActorId = b.ride ? 'dad' : 'hero'
  return {beat: 'erupt', dur, match: [NET_T + 0.5, NET_T + 0.5 + dur], hand: 0.35, still: 0.45,
    // from the row in front of them, a little below: the two of them in it, every arm round them up
    cam: [{at: 0, eye: {of: lead, d: v(-3.6, b.ride ? 1.2 : 0.5, -1.5)}, look: {of: lead, d: v(0, b.ride ? 2.0 : 1.4, 0)}, fov: 46}, {at: 1, eye: {of: lead, d: v(-3.1, b.ride ? 1.4 : 0.6, -1.1)}, look: {of: lead, d: v(0, b.ride ? 2.1 : 1.45, 0)}, fov: 41}],
    acts: pair(b, rideG(b, 'arms', 'laugh'), [g(0, b.ride ? 'carry' : 'arms', 'laugh')]),
    crowd: [[0, 'erupt']], bed: {name: 'crowd-real-goal', level: 0.8}, cues: [[0.3, 'swell']], lines: [[0.6, 'cine.roar']]}
}
/** the one with him, close: a father lifts him and holds him (a small boy), a friend or a son is hugged */
function embrace(b: B, line: string | null, dur = 5): Shot {
  const lead: ActorId = b.ride ? 'dad' : 'hero', after = b.c === 'goal'
  const acts = b.ride ? {dad: still(HERO_AT[0], HERO_AT[1], W, g(0, 'lift', 'laugh'), g(0.5, 'hug', 'proud')), hero: {path: [p(HERO_AT[0], HERO_AT[1])], face: W, g: [g(0, 'lifted', 'laugh'), g(0.5, 'hugged', 'laugh')]}}
    : {hero: still(HERO_AT[0], HERO_AT[1], W + 0.5, g(0, 'arms', 'laugh'), g(0.35, 'hug', 'laugh')), [b.comp]: still(WITH_AT[0], WITH_AT[1] + 0.12, W - 0.5, g(0, 'arms', 'laugh'), g(0.35, 'hug', 'proud'))}
  return {beat: b.ride ? 'lift' : 'hug', dur, match: after ? [NET_T + 6, NET_T + 6 + dur] : [18.4, 18.4 + dur], still: 0.7,
    cam: [{at: 0, eye: {of: lead, d: v(-2.6, b.ride ? 1.8 : 1.5, 1.9)}, look: {of: lead, d: v(0, b.ride ? 2.0 : 1.5, -0.3)}, fov: 36}, {at: 1, eye: {of: lead, d: v(-2.2, b.ride ? 1.7 : 1.5, 1.6)}, look: {of: lead, d: v(0, b.ride ? 1.7 : 1.5, -0.3)}, fov: 33}],
    acts, crowd: [[0, after ? 'erupt' : 'sing'], [0.6, 'sing']], bed: {name: after ? 'crowd-real-goal' : 'crowd-real-final', level: 0.6}, lines: line ? [[dur * 0.45, line]] : []}
}
/** full time: the end from the pitch, the whistle, and the night's card on the glass (as recorded, or nothing) */
const fullTime = (dur = 3.6, mood: CrowdKey = [0, 'sing']): Shot => ({beat: 'card', dur, card: true, still: 0.6, match: [FULL_TIME, FULL_TIME + dur],
  cam: [{at: 0, eye: {of: v(38, 5, 0)}, look: {of: v(70, 7, 2)}, fov: 44}, {at: 1, eye: {of: v(40, 5.6, 1)}, look: {of: v(70, 7.5, 2)}, fov: 40}], acts: {}, crowd: [mood], bed: {name: 'crowd-real-final', level: 0.5}, cues: [[0.2, 'whistle']]})
/** the whistle in a night without our goal: play goes on, the whistle, the end applauds */
const whistle = (b: B): Shot => ({beat: 'whistle', dur: 4.5, match: [16.5, 21], still: 0.6, cam: [{at: 0, eye: {of: v(46, 3.5, 22)}, look: {of: 'centre', d: v(24, 0, -4)}, fov: 42}, {at: 1, eye: {of: v(46, 3.8, 19)}, look: {of: 'centre', d: v(26, 0, -2)}, fov: 40}],
  acts: {}, crowd: [[0, 'tense'], [0.35, 'sing']], bed: {name: 'crowd-real-final', level: 0.55}, cues: [[1.5, 'whistle'], [1.8, 'clap']], lines: [[1.7, 'cine.whistle']]})

/** the walk home: the two of them away from the lights, the lens ahead of them */
function walkHome(b: B, lines: [number, string][]): Shot {
  const lead: ActorId = b.ride ? 'dad' : 'hero'
  const acts: Partial<Record<ActorId, Act>> = b.ride
    ? {dad: {path: [at(0, 95, 1.2), at(1, 102.5, 1.2)], face: E, g: [g(0, 'carry', 'warm')]}, hero: {path: [p(95, 1.2)], face: E, g: [g(0, 'ride', 'warm'), g(0.55, 'down', 'warm')]}}
    : {hero: {path: [at(0, 95, 1.2), at(1, 102, 1.2)], face: E, g: [g(0, 'walk', 'warm')]}, [b.comp]: {path: [at(0, 95.1, 1.82), at(1, 102.1, 1.82)], face: E, g: [g(0, 'walk', 'warm'), g(0.5, 'shoulder', 'warm')]}}
  return {beat: 'walk-home', dur: 6, light: 'night', still: 0.5, // from across the street, a little ahead: the two of them against the lit houses (the ground's sign is behind the lens's shoulder, never cut in half)
    cam: [{at: 0, eye: {of: lead, d: v(3.0, b.ride ? 1.5 : 1.3, -4.6)}, look: {of: lead, d: v(0, b.ride ? 1.7 : 1.3, 0.3)}, fov: 40}, {at: 1, eye: {of: lead, d: v(2.6, b.ride ? 1.55 : 1.35, -4.2)}, look: {of: lead, d: v(0, b.ride ? 1.7 : 1.3, 0.3)}, fov: 38}],
    acts, crowd: [[0, 'leave']], bed: {name: 'crowd-real-after', level: 0.4}, lines}
}
/** up the tunnel's steps toward the light: hand in hand (a small boy), side by side, or at an old man's pace */
function climb(b: B, line: string | null, pace = 1): Shot {
  const x1 = 70.6 + (1 - pace) * 4
  const acts: Partial<Record<ActorId, Act>> = {hero: {path: [at(0, 79, 0.45), at(1, x1, 0.45)], face: W, g: [g(0, b.ride ? 'held' : 'walk', 'surprised')]}, [b.comp]: {path: [at(0, 79.3, -0.5), at(1, x1 + 0.3, -0.5)], face: W, g: [g(0, b.ride ? 'hold' : 'walk', 'warm')]}}
  return {beat: 'climb', dur: 5.5, still: 0.6, cam: [{at: 0, eye: {of: 'hero', d: v(2.6, 0.95, -0.2)}, look: {of: 'hero', d: v(-6, 1.6, -0.25)}, fov: 58}, {at: 1, eye: {of: 'hero', d: v(2.4, 0.95, -0.2)}, look: {of: 'hero', d: v(-6, 1.9, -0.25)}, fov: 56}],
    acts, crowd: [[0, 'sing']], bed: {name: 'amb-stadium', level: 0.35}, cues: [[0.1, 'step'], [1.1, 'step'], [2.1, 'step']], lines: line ? [[0.5, line]] : []}
}

function climaxShots(b: B, hugLine: string | null): Shot[] {
  if (b.c === 'goal') return [build(b), net('goal'), erupt(b), embrace(b, hugLine)]
  if (b.c === 'whistle' || b.c === 'play') return [build(b), net(b.c), whistle(b), embrace({...b, c: 'whistle'}, hugLine)]
  return [build(b), net(b.c), whistle(b)]
}

/** OPEN.01 — the hook. No control but skip. */
function open(c: Climax): Shot[] {
  const b: B = {c, comp: 'dad', ride: true}
  return [
    // the street, long lens: the two coming up toward the lens, the boy riding high; Dad ducks under the vendor's hanging scarf
    {beat: 'shoulders', dur: 5, light: 'dusk', still: 0.8, cam: [{at: 0, eye: {of: v(106.5, 1.5, -1.4)}, look: {of: 'dad', d: v(0, 2.0, 0)}, fov: 24}, {at: 1, eye: {of: v(107.2, 1.5, -1.5)}, look: {of: 'dad', d: v(0, 2.1, 0)}, fov: 26}],
      acts: {dad: {path: [at(0, 125, -3.9), at(1, 118.2, -3.9)], face: W, g: [g(0, 'carry', 'warm'), g(0.72, 'bend', 'smile'), g(0.95, 'carry', 'smile')]}, hero: {path: [p(125, -3.9)], face: W, g: [g(0, 'ride', 'smile'), g(0.72, 'down', 'smile'), g(0.95, 'ride', 'laugh')]}, vendor: still(SPOT.vendor[0] + 0.3, SPOT.vendor[2] - 0.8, 0.2, g(0, 'point', 'smile'))},
      crowd: [[0, 'murmur']], bed: {name: 'crowd-real-murmur', level: 0.5}, lines: [[0.4, 'cine.open.1']]},
    // a radio at a stranger's ear; behind him, the two go past
    {beat: 'radio', dur: 3.2, light: 'dusk', still: 0.5, cam: [{at: 0, eye: {of: 'radio', d: v(-2.2, 1.6, 1.0)}, look: {of: 'radio', d: v(0, 1.55, 0)}, fov: 34}, {at: 1, eye: {of: 'radio', d: v(-2.0, 1.6, 0.9)}, look: {of: 'radio', d: v(0, 1.55, 0)}, fov: 33}],
      acts: {radio: still(113.2, -1.0, W + 0.6, g(0, 'radio', 'neutral')), dad: {path: [at(0, 117.6, -3.9), at(1, 115.2, -3.9)], face: W, g: [g(0, 'carry', 'smile')]}, hero: {path: [p(117.6, -3.9)], face: W, g: [g(0, 'ride', 'smile')]}},
      crowd: [[0, 'murmur']], bed: {name: 'crowd-real-murmur', level: 0.5}, cues: [[0.1, 'radio']], lines: [[0.3, 'cine.open.2']]},
    // the stranger's welcome, from beside Dad: the boy up there, the man looking up at him
    {beat: 'welcome', dur: 5, light: 'dusk', still: 0.75, cam: [{at: 0, eye: {of: 'stranger', d: v(0.7, 1.75, -1.0)}, look: {of: 'hero', d: v(0, 0.45, 0)}, fov: 44}, {at: 1, eye: {of: 'stranger', d: v(0.6, 1.75, -0.85)}, look: {of: 'hero', d: v(0, 0.45, 0)}, fov: 42}],
      acts: {dad: {path: [at(0, 113.6, -3.9), at(1, 112.4, -3.9)], face: W, g: [g(0, 'carry', 'warm'), g(0.3, 'carry', 'laugh')]}, hero: {path: [p(113.6, -3.9)], face: W, g: [g(0, 'ride', 'surprised'), g(0.55, 'ride', 'smile')]}, stranger: {path: [p(110.9, -5.0)], face: E + 0.5, eyes: 'hero', g: [g(0, 'still', 'smile'), g(0.55, 'point', 'laugh')]}},
      crowd: [[0, 'murmur']], bed: {name: 'crowd-real-murmur', level: 0.5}, lines: [[0.2, 'cine.open.3'], [1.5, 'cine.open.4'], [2.8, 'cine.open.5']]},
    // his face, up there, from below
    {beat: 'shoulders', dur: 3.6, light: 'dusk', still: 0.5, cam: [{at: 0, eye: {of: 'hero', d: v(-1.7, -0.15, 0.8)}, look: {of: 'hero', d: v(0, 0.55, 0)}, fov: 32}, {at: 1, eye: {of: 'hero', d: v(-1.5, -0.1, 0.7)}, look: {of: 'hero', d: v(0, 0.55, 0)}, fov: 31}],
      acts: {dad: {path: [at(0, 110.5, -3.9), at(1, 109.4, -3.9)], face: W, g: [g(0, 'carry', 'laugh')]}, hero: {path: [p(110.5, -3.9)], face: W, g: [g(0, 'ride', 'laugh')]}},
      crowd: [[0, 'murmur']], bed: {name: 'crowd-real-murmur', level: 0.5}, lines: [[0.2, 'cine.open.6'], [1.9, 'cine.open.7']]},
    // the gate: from behind, low; the lights over the wall
    {beat: 'gate', dur: 4.5, light: 'dusk', still: 0.6, cam: [{at: 0, eye: {of: 'dad', d: v(6.0, 1.1, 0.5)}, look: {of: 'dad', d: v(-10, 3.4, -0.2)}, fov: 54}, {at: 1, eye: {of: 'dad', d: v(5.2, 1.2, 0.45)}, look: {of: 'dad', d: v(-10, 3.8, -0.2)}, fov: 52}],
      acts: {dad: {path: [at(0, 96, -1.2), at(1, 89.6, -0.3)], face: W, g: [g(0, 'carry', 'proud')]}, hero: {path: [p(96, -1.2)], face: W, g: [g(0, 'ride', 'surprised'), g(0.4, 'look', 'surprised')]}},
      crowd: [[0, 'murmur'], [0.5, 'sing']], bed: {name: 'amb-stadium', level: 0.45}, cues: [[1.6, 'swell']]},
    // inside: a hand brushes the concrete step clean; the boy at his side, at the height of the step
    {beat: 'step', dur: 3.8, still: 0.6, cam: [{at: 0, eye: {of: 'dad', d: v(-1.7, 0.5, 0.7)}, look: {of: 'dad', d: v(-0.3, 0.45, 0.2)}, fov: 46}, {at: 1, eye: {of: 'dad', d: v(-1.55, 0.5, 0.65)}, look: {of: 'dad', d: v(-0.3, 0.45, 0.2)}, fov: 44}],
      acts: {dad: still(S[0], S[2] - 0.5, W + 0.2, g(0, 'bend', 'warm')), hero: still(S[0] + 0.15, S[2] + 0.2, W - 0.3, g(0, 'look', 'surprised'))},
      crowd: [[0, 'sing']], bed: {name: 'amb-stadium', level: 0.55}, cues: [[0.4, 'page']]},
    // the first sight of the grass, at the child's own eye level
    {beat: 'reveal', dur: 4, still: 0.7, cam: [{at: 0, eye: {of: 'hero', d: v(0.7, 1.08, 0.3)}, look: {of: 'centre', d: v(20, 0, 2)}, fov: 52}, {at: 1, eye: {of: 'hero', d: v(0.62, 1.1, 0.28)}, look: {of: 'centre', d: v(8, 0, 1)}, fov: 58}],
      acts: {hero: still(S[0] + 0.15, S[2] + 0.2, W, g(0, 'look', 'surprised')), dad: still(S[0], S[2] - 0.55, W, g(0, 'still', 'proud'))},
      crowd: [[0, 'sing']], bed: {name: 'amb-stadium', level: 0.7}, cues: [[0.2, 'reveal']], lines: [[1.2, 'cine.breath']]},
    ...(c === 'goal' ? [net('goal'), embrace(b, 'cine.open.embrace', 4.6)] : [whistle(b), embrace({...b, c: 'whistle'}, 'cine.open.embrace', 4.6)]),
    // home: lowered at his door, the ticket creased in his fist
    {beat: 'home', dur: 4.6, light: 'night', card: true, still: 0.5, cam: [{at: 0, eye: {of: 'hero', d: v(2.0, 1.15, -0.35)}, look: {of: 'hero', d: v(-0.4, 0.95, -0.1)}, fov: 40}, {at: 1, eye: {of: 'hero', d: v(1.8, 1.15, -0.3)}, look: {of: 'hero', d: v(-0.4, 0.95, -0.1)}, fov: 38}],
      acts: {hero: still(SPOT.home[0] + 0.3, SPOT.home[2] + 1.15, Math.PI, g(0, 'still', 'warm')), dad: still(SPOT.home[0] - 0.4, SPOT.home[2] + 1.3, Math.PI - 0.5, g(0, 'shoulder', 'warm'))},
      crowd: [[0, 'leave']], cues: [[0.1, 'door']], lines: [[0.4, 'cine.open.8']]},
  ]
}

/** the scarf goes on: close on the two of them under the stand, Dad's hands at his neck, the scarf not there and then there (`SCARF_ON` of the shot) */
export const SCARF_ON = 0.45
function scarfOn(): Shot {
  // in profile, the two of them face to face: Dad steps round in front of him and takes it round his neck; the boy looks up at him
  const hx = 83.6, hz = 0.9, mx = hx - 0.18
  return {beat: 'scarf', dur: 4.6, still: 0.7, light: 'dusk',
    cam: [{at: 0, eye: {of: v(mx + 0.25, 1.3, hz + 2.6)}, look: {of: v(mx, 1.0, hz)}, fov: 40}, {at: 1, eye: {of: v(mx + 0.2, 1.15, hz + 2.0)}, look: {of: v(mx, 0.95, hz)}, fov: 34}],
    acts: {hero: {path: [p(hx, hz)], face: W, g: [g(0, 'look', 'surprised'), g(SCARF_ON + 0.1, 'still', 'smile')], eyes: 'dad'},
      dad: {path: [at(0, hx - 0.3, hz - 1.0), at(0.3, hx - 0.5, hz - 0.12), at(1, hx - 0.5, hz - 0.12)], face: 'hero', g: [g(0, 'walk', 'warm'), g(0.3, 'shoulder', 'proud')]}},
    crowd: [[0, 'murmur']], bed: {name: 'amb-stadium', level: 0.3}, cues: [[SCARF_ON * 4.6, 'stamp-new']], lines: [[0.3, 'cine.first-match.scarf.1'], [SCARF_ON * 4.6 + 0.4, 'cine.first-match.scarf.2']]}
}

function firstMatch(c: Climax): Shot[] {
  const b: B = {c, comp: 'dad', ride: true}
  return [
    // the last of the street, in the crowd, up on Dad's shoulders: the lens walks backwards ahead of them
    {beat: 'shoulders', dur: 5, light: 'dusk', still: 0.5, cam: [{at: 0, eye: {of: 'dad', d: v(-4.6, 1.0, 1.4)}, look: {of: 'hero', d: v(0, 0.35, 0)}, fov: 40}, {at: 1, eye: {of: 'dad', d: v(-3.8, 1.1, 1.1)}, look: {of: 'hero', d: v(0, 0.4, 0)}, fov: 38}],
      acts: {dad: {path: [at(0, 99, -1.2), at(1, 92.6, -0.7)], face: W, g: [g(0, 'carry', 'warm')]}, hero: {path: [p(99, -1.2)], face: W, g: [g(0, 'ride', 'smile'), g(0.5, 'look', 'surprised')]}},
      crowd: [[0, 'murmur']], bed: {name: 'crowd-real-murmur', level: 0.55}, lines: [[0.4, 'cine.first-match.1']]},
    // the gate and the turnstile: he goes under the bar first, Dad through the next one
    {beat: 'turnstile', dur: 4.6, still: 0.45, cam: [{at: 0, eye: {of: v(82.0, 1.15, 0.95)}, look: {of: v(87.5, 1.0, 0.55)}, fov: 50}, {at: 1, eye: {of: v(82.3, 1.15, 0.95)}, look: {of: v(86.5, 0.95, 0.6)}, fov: 48}],
      acts: {hero: {path: [at(0, 87.6, 0.9), at(0.2, 87.4, 0.9), at(0.75, 84.4, 0.9), at(1, 83.9, 1.0)], face: W, g: [g(0, 'walk', 'surprised')]}, dad: {path: [at(0, 88.8, -0.9), at(0.45, 88.4, -0.9), at(1, 85.0, -0.9)], face: W, g: [g(0, 'walk', 'smile')]}},
      crowd: [[0, 'murmur']], bed: {name: 'amb-stadium', level: 0.35}, cues: [[0.9, 'click'], [2.8, 'click']], lines: [[0.4, 'cine.first-match.2']]},
    // AT THE GROUND, inside the gate: he came without it; Dad takes the scarf from his own neck and puts it round his
    // (sync, 8.12.2026: the first scarf is the first match's, so he is not seen in it before this; reveal.ts → REVEALS.scarf)
    scarfOn(),
    climb(b, 'cine.first-match.3'),
    reveal(b),
    wide(-30), close(-12),
    ...climaxShots(b, 'cine.first-match.4'),
    fullTime(3.4),
    walkHome(b, [[0.4, 'cine.first-match.5'], [2.6, 'cine.first-match.6']]),
  ]
}

function firstAway(c: Climax): Shot[] {
  const b: B = {c, comp: 'mate', ride: false}
  return [
    climb(b, 'cine.first-away.1'),
    reveal(b, 6),
    wide(-26, 5, [[0, 'sing', 'sing']]),
    ...(c === 'goal' ? [build(b), net('goal'), {...erupt(b), crowd: [[0, 'erupt', 'silence']] as CrowdKey[], lines: [[0.6, 'cine.first-away.2']] as [number, string][]}, embrace(b, null, 4)] : [build(b), net(c), whistle(b)]),
    {...fullTime(3.6, [0, 'sing', 'leave']), lines: [[0.8, 'cine.first-away.3']]},
  ]
}

function cupFinal(c: Climax): Shot[] {
  const b: B = {c, comp: 'dad', ride: false}
  return [
    // follow Dad by his rolled programme, up the steps in the crush
    {...climb(b, null), acts: {hero: {path: [at(0, 79, 0.45), at(1, 71, 0.45)], face: W, g: [g(0, 'walk', 'surprised')]}, dad: {path: [at(0, 77.4, -0.3), at(1, 69.6, -0.3)], face: W, g: [g(0, 'programme', 'warm')]}},
      cam: [{at: 0, eye: {of: 'hero', d: v(1.6, 1.55, 0.2)}, look: {of: 'dad', d: v(0, 2.2, 0)}, fov: 46}, {at: 1, eye: {of: 'hero', d: v(1.5, 1.55, 0.25)}, look: {of: 'dad', d: v(0, 2.3, 0)}, fov: 44}],
      lines: [[0.2, 'cine.cup-final.1'], [2.2, 'cine.cup-final.2'], [3.4, 'cine.cup-final.3']]},
    reveal(b, 5.5),
    // a shorter child loses the view: he gives him his place and stands behind
    {beat: 'room', dur: 5, still: 0.75, match: [-20, -15], cam: [{at: 0, eye: {of: 'hero', d: v(-2.2, 1.4, 1.6)}, look: {of: 'hero', d: v(0, 1.0, -0.3)}, fov: 38}, {at: 1, eye: {of: 'hero', d: v(-2.0, 1.4, 1.4)}, look: {of: 'hero', d: v(0.2, 1.0, -0.3)}, fov: 36}],
      acts: {hero: {path: [at(0, HERO_AT[0], HERO_AT[1]), at(0.45, HERO_AT[0], HERO_AT[1]), at(0.8, HERO_AT[0] + 0.75, HERO_AT[1] + 0.15)], face: W, g: [g(0, 'still', 'neutral'), g(0.3, 'point', 'warm'), g(0.7, 'still', 'proud')]}, kid: {path: [at(0, HERO_AT[0] + 0.7, HERO_AT[1] + 0.5), at(0.45, HERO_AT[0] + 0.6, HERO_AT[1] + 0.4), at(0.8, HERO_AT[0], HERO_AT[1] + 0.1)], face: W, g: [g(0, 'look', 'worried'), g(0.8, 'look', 'laugh')]}, dad: still(WITH_AT[0], WITH_AT[1], W, g(0, 'programme', 'warm'))},
      crowd: [[0, 'sing', 'sing']], bed: {name: 'amb-stadium', level: 0.6}, lines: [[2.6, 'cine.cup-final.4']]},
    wide(-12, 4.5, [[0, 'sing', 'sing']]),
    ...(c === 'goal' ? [net('goal'), {...erupt(b), crowd: [[0, 'erupt', 'silence']] as CrowdKey[]}, embrace(b, null, 4)] : [net(c), whistle(b)]),
    // the card only now, after the final whistle
    {...fullTime(4.2, [0, 'sing', 'leave']), lines: [[1, 'cine.cup-final.5']]},
  ]
}

function dreamDies(c: Climax): Shot[] {
  const b: B = {c, comp: 'dad', ride: false}
  return [
    {...wide(-30, 3.8, [[0, 'tense', 'sing']]), beat: 'play'},
    // everyone already counting: the two of them in the end, Dad's rule
    {beat: 'stay', dur: 4.8, still: 0.6, match: [-20, -15.2], cam: [{at: 0, eye: {of: 'hero', d: v(-2.4, 1.6, 1.0)}, look: {of: 'hero', d: v(0, 1.5, -0.4)}, fov: 36}, {at: 1, eye: {of: 'hero', d: v(-2.2, 1.6, 0.9)}, look: {of: 'hero', d: v(0, 1.5, -0.4)}, fov: 34}],
      acts: {hero: still(HERO_AT[0], HERO_AT[1], W, g(0, 'still', 'worried')), dad: still(WITH_AT[0], WITH_AT[1], W + 0.3, g(0, 'still', 'neutral'))}, crowd: [[0, 'tense', 'sing']], bed: {name: 'amb-stadium', level: 0.5}, lines: [[0.3, 'cine.dream-dies.1']]},
    build(b, true),
    net(c),
    // the silence: the whole end still; below them, the other side's men in the corner of their end
    {beat: 'silence', dur: 5, match: [NET_T + 0.6, NET_T + 5.6], still: 0.6, cam: [{at: 0, eye: {of: v(50, 2.2, -10)}, look: {of: 'hero', d: v(0, 1.2, -1)}, fov: 44}, {at: 1, eye: {of: v(49.4, 2.4, -9)}, look: {of: 'hero', d: v(0, 1.3, -1)}, fov: 40}],
      acts: {hero: still(HERO_AT[0], HERO_AT[1], W, g(0, 'down', 'worried')), dad: still(WITH_AT[0], WITH_AT[1], W, g(0, 'still', 'neutral'))}, crowd: [[0, 'silence', 'erupt']], bed: {name: 'crowd-hush', level: 0.4}, lines: [[0.8, 'cine.silence']]},
    // the end empties round them; Dad's hand on his shoulder; they stay
    {beat: 'stay', dur: 5.4, still: 0.75, match: [NET_T + 8, NET_T + 13.4], cam: [{at: 0, eye: {of: 'hero', d: v(3.4, 2.6, 2.4)}, look: {of: 'hero', d: v(-1, 1.2, -0.3)}, fov: 44}, {at: 1, eye: {of: 'hero', d: v(4.2, 3.4, 3.0)}, look: {of: 'hero', d: v(-1, 1.2, -0.3)}, fov: 46}],
      acts: {hero: still(HERO_AT[0], HERO_AT[1], W, g(0, 'down', 'worried'), g(0.5, 'still', 'neutral')), dad: still(WITH_AT[0], WITH_AT[1], W + 0.2, g(0, 'still', 'neutral'), g(0.3, 'shoulder', 'warm'))}, crowd: [[0, 'leave', 'sing']], bed: {name: 'crowd-real-after', level: 0.35}, lines: [[1.4, 'cine.dream-dies.2']]},
    {...fullTime(4.2, [0, 'leave', 'sing']), lines: [[1.2, 'cine.dream-dies.3']]},
  ]
}

function derby(c: Climax): Shot[] {
  const b: B = {c, comp: 'mate', ride: false}
  return [
    // the display: the end under its colours, from the pitch
    {beat: 'display', dur: 4.4, still: 0.5, cam: [{at: 0, eye: {of: v(44, 2.0, -14)}, look: {of: v(70, 7, 4)}, fov: 50}, {at: 1, eye: {of: v(45, 2.4, -12)}, look: {of: v(70, 7.5, 3)}, fov: 46}], acts: pair(b, [g(0, 'scarf', 'laugh')], [g(0, 'scarf', 'laugh')]),
      crowd: [[0, 'sing', 'sing']], bed: {name: 'chant-derby', level: 0.7}, lines: [[0.6, 'cine.derby.1']]},
    // the two of them in it, scarves up
    {beat: 'chant', dur: 4, still: 0.5, cam: [{at: 0, eye: {of: 'hero', d: v(-2.3, 1.6, 1.2)}, look: {of: 'hero', d: v(0, 1.55, -0.3)}, fov: 38}, {at: 1, eye: {of: 'hero', d: v(-2.0, 1.6, 1.0)}, look: {of: 'hero', d: v(0, 1.55, -0.3)}, fov: 36}], acts: pair(b, [g(0, 'scarf', 'laugh')], [g(0, 'scarf', 'laugh')]),
      crowd: [[0, 'sing', 'sing']], bed: {name: 'chant-derby', level: 0.7}, lines: [[0.4, 'cine.derby.2']]},
    wide(-24, 4.4, [[0, 'sing', 'sing']]),
    ...(c === 'goal' ? [build(b), net('goal'), {...erupt(b), crowd: [[0, 'erupt', 'silence']] as CrowdKey[]}, embrace(b, null, 4)] : [build(b), net(c), whistle(b)]),
    {...fullTime(3.6, [0, 'sing', 'leave']), lines: [[0.8, 'cine.derby.3']]},
  ]
}

function lastAway(): Shot[] {
  const b: B = {c: 'play', comp: 'dad', ride: false}
  return [
    // at his pace: he waits a step ahead, Dad's hand comes to his arm
    {beat: 'arrive', dur: 5, light: 'dusk', still: 0.6, cam: [{at: 0, eye: {of: 'hero', d: v(-1.8, 1.5, 2.6)}, look: {of: 'hero', d: v(0.6, 1.4, -0.4)}, fov: 40}, {at: 1, eye: {of: 'hero', d: v(-1.6, 1.5, 2.3)}, look: {of: 'hero', d: v(0.6, 1.4, -0.4)}, fov: 38}],
      acts: {hero: {path: [at(0, 100, 0.4), at(0.4, 98.6, 0.4), at(0.6, 98.6, 0.4), at(1, 96.4, 0.4)], face: W, g: [g(0, 'walk', 'warm'), g(0.4, 'still', 'warm'), g(0.6, 'held', 'warm')]}, dad: {path: [at(0, 101.2, -0.3), at(1, 96.9, -0.3)], face: W, g: [g(0, 'walk', 'warm'), g(0.55, 'hold', 'smile')]}},
      crowd: [[0, 'murmur', 'murmur']], bed: {name: 'crowd-real-murmur', level: 0.45}, lines: [[0.6, 'cine.last-away.1']]},
    // the mouth: coats in front, no pitch yet
    {...climb(b, null, 0.7), lines: [[0.4, 'cine.last-away.2'], [2.0, 'cine.last-away.3'], [3.6, 'cine.last-away.4']]},
    // the threshold: across it, the breath, before the first chant
    {...reveal(b, 6), cues: [[0.2, 'reveal'], [2.6, 'hush']], crowd: [[0, 'tense', 'murmur'], [0.7, 'sing', 'murmur']], lines: [[2.4, 'cine.last-away.5']]},
    // the first chant: shoulder against shoulder
    {beat: 'chant', dur: 5, still: 0.5, match: [-26, -21], cam: [{at: 0, eye: {of: 'hero', d: v(-2.4, 1.6, 1.3)}, look: {of: 'hero', d: v(0, 1.55, -0.3)}, fov: 36}, {at: 1, eye: {of: 'hero', d: v(-2.1, 1.6, 1.1)}, look: {of: 'hero', d: v(0, 1.55, -0.3)}, fov: 34}],
      acts: {hero: still(HERO_AT[0], HERO_AT[1], W, g(0, 'shoulder', 'proud')), dad: still(WITH_AT[0], WITH_AT[1] + 0.12, W, g(0, 'shoulder', 'laugh'))}, crowd: [[0, 'sing', 'murmur']], bed: {name: 'chant-derby', level: 0.6}, lines: [[1.2, 'cine.last-away.6']]},
    wide(-12, 5, [[0, 'sing', 'sing']]),
    // a younger fan cannot see: he makes room
    {beat: 'room', dur: 5, still: 0.8, match: [4, 9], cam: [{at: 0, eye: {of: 'hero', d: v(-2.4, 1.5, 1.8)}, look: {of: 'hero', d: v(0, 1.2, -0.2)}, fov: 40}, {at: 1, eye: {of: 'hero', d: v(-2.2, 1.5, 1.6)}, look: {of: 'hero', d: v(0.2, 1.2, -0.2)}, fov: 38}],
      acts: {hero: {path: [at(0, HERO_AT[0], HERO_AT[1]), at(0.4, HERO_AT[0], HERO_AT[1]), at(0.8, HERO_AT[0] + 0.7, HERO_AT[1] + 0.2)], face: W, g: [g(0, 'still', 'warm'), g(0.3, 'point', 'warm')]}, kid: {path: [at(0, HERO_AT[0] + 0.7, HERO_AT[1] + 0.55), at(0.4, HERO_AT[0] + 0.6, HERO_AT[1] + 0.45), at(0.8, HERO_AT[0], HERO_AT[1] + 0.1)], face: W, g: [g(0, 'look', 'worried'), g(0.8, 'arms', 'laugh')]}, dad: still(WITH_AT[0], WITH_AT[1] + 0.12, W, g(0, 'still', 'proud'))},
      crowd: [[0, 'sing', 'sing']], bed: {name: 'amb-stadium', level: 0.6}},
    walkHome(b, [[0.4, 'cine.last-away.7'], [2.4, 'cine.last-away.8']]),
  ]
}

/** the cast of each film: who is there, how old, what is round their necks */
function castOf(id: CineId, ctx: CineCtx): CastRow[] {
  const age = CINE_AGE[id], dad = (s = true): CastRow => ({id: 'dad', role: 'father', age: age + DAD_GAP, scarf: s})
  // the hook is before every chapter: he has nothing yet (the scarf is first-noise's); after it, the life decides
  // the first match: he comes without it and Dad puts it on him at the ground (`scarfAt`, the scarf shot); the film's cast takes it from there
  const hero: CastRow = {id: 'hero', role: 'hero', age, scarf: id === 'open' ? false : id === 'first-match' ? true : ctx.scarf}
  switch (id) {
    case 'open': return [hero, dad(), {id: 'stranger', role: 'stranger', age: 45, scarf: true}, {id: 'radio', role: 'stranger', age: 55, scarf: false}, {id: 'vendor', role: 'stranger', age: 50, scarf: false}]
    case 'first-match': return [hero, dad()]
    case 'first-away': return [hero, {id: 'mate', role: 'friend', age, scarf: true}]
    case 'cup-final': return [hero, dad(), {id: 'kid', role: 'child', age: 8, scarf: true}]
    case 'dream-dies': return [hero, dad()]
    case 'derby': return [hero, {id: 'mate', role: 'friend', age, scarf: true}]
    case 'last-away': return [{...hero, coat: true}, {...dad(), coat: true}, {id: 'kid', role: 'child', age: 11, scarf: true}]
  }
}

/** the film of a night, as the archive lets it be told */
export function cineFilm(id: CineId, ctx: CineCtx): CineFilm {
  const n = cineNight(WANT[id], ctx.night), c = n.climax
  const shots = id === 'open' ? open(c) : id === 'first-match' ? firstMatch(c) : id === 'first-away' ? firstAway(c) : id === 'cup-final' ? cupFinal(c) : id === 'dream-dies' ? dreamDies(c) : id === 'derby' ? derby(c) : lastAway()
  const si = shots.findIndex(x => x.beat === 'scarf'), scarfT = si < 0 ? null : shots.slice(0, si).reduce((a, x) => a + x.dur, 0) + shots[si]!.dur * SCARF_ON
  const cast = castOf(id, ctx).map(r => (r.id === 'hero' && scarfT !== null ? {...r, scarfAt: scarfT} : r))
  return {id, after: CINE_AFTER[id], want: WANT[id], climax: c, ground: GROUND[id], age: CINE_AGE[id], cast, shots, card: n.card, flares: flaresAllowed(ctx.club, ctx.year ?? n.year)}
}
export const cineLength = (f: CineFilm): number => f.shots.reduce((s, x) => s + x.dur, 0)
/** every words key a film can put on the glass */
export const cineWords = (f: CineFilm): string[] => [...new Set(f.shots.flatMap(s => (s.lines ?? []).map(l => l[1])))]
/** the match a film plays */
export const cineMatch = (f: CineFilm) => matchScript(f.climax)
export {PLAY_FROM}
