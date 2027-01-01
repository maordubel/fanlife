/**
 * LIFE · the hood — AFTER IT WORKED (rule life-the-win-is-seen; owner, 27.12.2026: "after every successful act see the hero
 * enjoy it … the respect he gets from his friends the moment he shows them the spoils"). Pure: which success is shown, what he
 * holds up, who comes round him and what is said; and the three little films it is played as, on the same street, in the same
 * picture, never on a card. The words are the mission's own last line (`story.m.<id>.done`): it is said by the one who asked.
 *
 * never: after something missed, over a film or a whistle that
 * has just told it, over a preparation (its own table answers it), twice.
 */
import type {Film, FilmActor, FilmCam, FilmPose, Geo, Shot, V} from './film'
import type {PhotoId} from '../photographs'
import type {HandThing} from './speech/handover'
import {WINS} from './wins'

/** what is held up besides the things that pass between hands: a sheet two arms wide, theirs (no club's colours) and ours */
export type WonThing = HandThing | 'camera' | 'papers' | 'slip' | 'sticker' | 'loot' | 'banner' | /** the sheet of two boys with one word on it */ 'shout' | /** the same, one letter the wrong way round */ 'shout-odd'
export type WonMood = /** arms, noise, everybody round him */ 'cheer' | /** a hand on the shoulder, a smile */ 'warm' | /** somebody stands next to him */ 'quiet'
export type Won = {/** it is his for the first time, and is filmed as that (firsts.ts) */ got?: Got; thing: WonThing | null; /** the photograph the chapter was about */ photo?: PhotoId; /** held high over his head in both hands (a cloth) */ up: boolean; mood: WonMood; /** friends of his own who come round (0 … 4) */ pals: number; /** which of them have ground to stand on here (wonRoom); absent: all */ room?: readonly number[]; /** what is said first (null: nothing) */ first: string | null; line: string; /** which of the ways it is filmed */ v: number; /** his height, metres */ tall: number}
export type WonFilmId = 'won-up' | 'won-thing' | 'won-warm'
/** what is looked at in a hand: it is held by its lower edge (rush-render/handThing.ts) */
export const PAGE: ReadonlySet<string> = new Set(['photo', 'note', 'card', 'ticket', 'stub', 'envelope', 'newspaper', 'papers', 'slip', 'sticker', 'slice', 'book', 'cassette'])
/** what a thing in the picture is: his success, the season's real shirt held by its shoulders, a packet of stickers and the one in it */
export type FilmThing = {id: WonThing | /** a plain wooden stool, on its three legs */ 'stool' | 'kit' | 'packet' | /** the other game's ball, orange */ 'hoop' | /** half of one, from the grocer's */ 'loaf' | /** one thin slice of it: a newspaper can be read through it */ 'slice' | /** a note folded in two */ 'slip' | /** one of the album's, with its white edge */ 'sticker' | /** a supporter's tall hat, in rings of the club: it stands on its brim */ 'hat' | /** the same, passed along the other way up, with coins in it */ 'hatful' | /** two coats on the ground, a goal's width apart */ 'coats' | /** a telephone of the pocket, dark glass on one side */ 'phone' | /** a camera with a strap */ 'camera' | /** a few sheets of A4, one not quite on the other */ 'papers'; /** held up (0 … 1); a packet: how far it is torn */ up: number; /** whose hands it is in (absent: his) */ of?: 'hero' | 'other'; /** it is in the hand that stands at `at`: a page, a photograph or a ticket is held by its lower edge, or the fist is all there is to see */ held?: true; /** it lies here, in nobody's hand */ at?: {x: number; y: number; z: number}; /** the card is out of the packet this far (0 … 1) */ card?: number; /** which way a thing on the ground is turned */ turn?: number; /** one more in the picture, in nobody's hand (`at`) */ also?: FilmThing}

/** the first of its kind in his life: put on him (a shirt, a scarf), or held to his chest */
export type Got = 'shirt' | 'scarf' | 'dear'
type Row = {got?: Got; thing?: WonThing; /** which photograph it is, when the chapter was about one (these films are everybody's: their name does not tell) */ photo?: PhotoId; /** what it is after this answer to the turn */ or?: Readonly<Record<string, WonThing>>; pals?: number; mood?: WonMood; first?: string; line?: string; /** only this way he went has it */ way?: string; /** it is shown before that evening's match, not after it */ before?: true; /** only this answer to the turn has it */ choice?: string; /** the job itself ended without him in it: nobody comes running */ unless?: readonly [flag: string, value: string]}
/** the successes with something to show for them, or with friends to show it to */
export const WON: Readonly<Record<string, Row>> = {
  // childhood
  'open-radio': {thing: 'aerial'}, 'open-wall': {mood: 'cheer', pals: 2}, 'first-noise': {thing: 'scarf', got: 'scarf'}, 'half-a-loaf': {}, 'm02-left-foot': {thing: 'ball', mood: 'cheer', pals: 3},
  'old-photo': {thing: 'photo', photo: 'shoulders'}, 'six-short': {thing: 'shirt', got: 'shirt'}, 'f01-drawer': {thing: 'photo', photo: 'fence', got: 'dear'}, 'f02-colour': {thing: 'scarf'}, 'lost-ball': {thing: 'ball', mood: 'cheer', pals: 2},
  'm05-gold': {thing: 'card'}, 'm06-double-knot': {thing: 'boots', mood: 'cheer', pals: 2}, 'the-way-in': {thing: 'stub', got: 'dear'}, 'monday-colours': {mood: 'cheer', pals: 3, unless: ['act:colours:lit', 'none']}, 'the-window': {thing: 'ball', pals: 2},
  'missing-square': {thing: 'book', pals: 2}, 'm04-last-square': {thing: 'card', mood: 'cheer', pals: 3}, 'the-banner': {thing: 'shout', or: {'leave-it': 'shout-odd'}, mood: 'cheer', pals: 3, before: true}, 'the-photo': {thing: 'photo', pals: 2}, 'the-box': {thing: 'box', got: 'dear'},
  'kit-albums': {thing: 'book', pals: 1}, 'kit-practice-shirt': {thing: 'shirt', pals: 2}, 'train-third-run': {thing: 'ball', mood: 'cheer', pals: 2}, 'train-two-names': {thing: 'note', mood: 'cheer', pals: 2}, 'm08-dust-pitch': {thing: 'ball', pals: 2},
  'cup-school-bag': {pals: 2}, 'f07-holder': {thing: 'book', pals: 1}, 'radio-aerial': {thing: 'aerial'}, 'hta-how-many': {thing: 'stub', pals: 2}, 'hpt-scarf': {thing: 'scarf'}, 'pao-first-to-see': {thing: 'newspaper'},
  'street-the-name': {thing: 'card'}, 'draw-jackets-cup': {thing: 'cup', mood: 'cheer', pals: 3}, 'home-red-wall': {thing: 'brush', mood: 'cheer', pals: 3}, 'bio-maker': {thing: 'scarf', pals: 2},
  // the crew
  'the-wall': {mood: 'cheer', pals: 4}, 'gang-gate': {mood: 'cheer', pals: 3}, 'gang-results': {thing: 'newspaper', mood: 'cheer', pals: 3}, 'know-in-time': {thing: 'newspaper'}, 'first-away': {thing: 'ticket', mood: 'cheer', pals: 3},
  'dads-hero': {thing: 'poster', got: 'dear'}, 'too-dear': {thing: 'ticket', mood: 'cheer', pals: 2}, 'the-arts-page': {thing: 'newspaper', pals: 2}, 'shirt-swap': {thing: 'shirt'}, 'the-end': {thing: 'banner', mood: 'cheer', pals: 4}, 'the-road': {thing: 'note', mood: 'cheer', pals: 4},
  'the-room': {thing: 'card'}, 'the-same-step': {thing: 'cup'}, 'm09-wind': {thing: 'flag', mood: 'cheer', pals: 3}, 'm10-rival-bus': {mood: 'cheer', pals: 3}, 'm11-wall': {thing: 'brush', mood: 'cheer', pals: 3},
  'display-one-letter': {thing: 'banner', mood: 'cheer', pals: 3}, 'display-second-half': {thing: 'banner', mood: 'cheer', pals: 4}, 'loyal-paint': {thing: 'brush', pals: 3}, 'home-encore': {pals: 2}, 'bio-music': {pals: 2},
  // theirs, brought home: he shows it, and from now on they make room for him
  'arc-a-raid': {thing: 'loot', mood: 'cheer', pals: 4, before: true, way: 'slip', first: 'film.triumph.raid.1', line: 'film.triumph.raid.2'},
  'their-banner': {thing: 'loot', mood: 'cheer', pals: 4, before: true, choice: 'run', first: 'film.triumph.banner.1'},
  // grown
  'own-seat': {thing: 'card'}, 'away-abroad': {thing: 'coin', pals: 3}, 'the-coach': {thing: 'note', pals: 3}, 'the-promise': {thing: 'ticket', pals: 1}, 'the-new-gate': {thing: 'ticket'}, 'train-last-sub': {thing: 'ball', mood: 'cheer', pals: 3},
  'crowd-sings-late': {thing: 'megaphone', mood: 'cheer', pals: 4}, 'print-line': {thing: 'scarf', mood: 'cheer', pals: 2}, 'print-cutoff': {thing: 'poster', pals: 2}, 'the-key': {thing: 'key', got: 'dear'}, 'intl-scarf': {thing: 'scarf', pals: 2}, 'm17-two-circles': {},
  // and the chapters of the grown life, a line each
  ...WINS,
}
/** what it cost is what it is about: nobody lifts his arms here, whatever the night was */
export const QUIET: ReadonlySet<string> = new Set(['the-steps', 'stand-through-it', 'gang-after-loss', 'raj-after-a-loss', 'the-drift', 'the-far-job', 'the-empty-seat', 'dads-last-away', 'dads-cupboard', 'dads-stories', 'other-half', 'grounded', 'the-only-bus', 'f12-face', 'handed-on', 'the-shutters', 'hall-last-hands', 'the-news', 'badge-duty', 'scout-bad-day', 'rubber-band'])

export type WonAsk = {id: string; kind: string; way: string; choice: string | null; /** its last line, in the player's language: said by somebody (in quotes), or a caption about it */ said: string | undefined; tall: number; /** its match is still to be played, or has just been lived: that night has its own films (match-stays.ts) */ night: boolean; /** how many have been shown (the pictures take turns) */ nth: number; /** what his life holds by then */ flags?: Readonly<Record<string, unknown>>}
/** what is shown after this success; null: nothing (a job of the week, a preparation, a line nobody says) */
export function wonAfter(a: WonAsk): Won | null {
  if (a.kind === 'standing') return null
  const row0 = WON[a.id], row = row0 && (!row0.way || row0.way === a.way) && (!row0.choice || row0.choice === a.choice) ? row0 : null
  // (what he went for and did not bring is not shown, and nobody talks of it as if he had)
  if ((row0 && !row) || (a.night && !row0?.before)) return null
  if (row?.unless && a.flags?.[row.unless[0]] === row.unless[1]) return null
  const line = row?.line ?? `story.m.${a.id}.done`
  if (!row?.line && !/^[“«„"]/.test(a.said ?? '')) return null
  const mood: WonMood = QUIET.has(a.id) ? 'quiet' : row?.mood ?? 'warm', thing = (a.choice ? row?.or?.[a.choice] : null) ?? row?.thing ?? null
  return {...(row?.got ? {got: row.got} : {}), ...(row?.photo ? {photo: row.photo} : {}), thing, up: mood !== 'quiet' && isCloth(thing), mood, pals: mood === 'quiet' ? 0 : row?.pals ?? 0, first: row?.first ?? null, line, v: a.nth % 4, tall: a.tall}
}
export const isCloth = (t: WonThing | null): boolean => isSheet(t) || t === 'scarf'
/** as wide as he is, and it hangs lower than a head is high: it is held out before him, not over his head */
export const isSheet = (t: WonThing | null): boolean => t === 'loot' || t === 'banner' || t === 'flag' || t === 'shout' || t === 'shout-odd'
/** a printed line's own spoken words: what stands round the quote marks is told, and here it is seen */
export const saidOnly = (s: string): string => (s.match(/[“«„][^”»]*[”»]/g) ?? [s]).join(' ')
/** how many successes have been shown in this life */
export const WON_COUNT = 'won:shown'
export const wonFilm = (w: Won): WonFilmId | `got-${Got}` => (w.got ? `got-${w.got}` as const : w.up || w.mood === 'cheer' ? 'won-up' : w.thing ? 'won-thing' : 'won-warm')
export const WON_FILM_IDS: readonly WonFilmId[] = ['won-up', 'won-thing', 'won-warm']
/** the friends who come round: bodies of his own age in the club's colours */
export const PAL = 'pal:'

/* ───────────── the picture ───────────── */

export const ease = (k: number) => { const q = Math.max(0, Math.min(1, k)); return q * q * (3 - 2 * q) }
export const mix = (a: number, b: number, k: number) => a + (b - a) * k
export const add = (a: V, b: V, n: number): V => ({x: a.x + b.x * n, z: a.z + b.z * n})
export const faceTo = (from: V, to: V) => Math.atan2(to.x - from.x, to.z - from.z)
export const at3 = (p: V, y: number) => ({x: p.x, y, z: p.z})
const NONE: Won = {thing: null, up: false, mood: 'warm', pals: 0, first: null, line: '', v: 0, tall: 1.76}
const won = (g: Geo): Won => g.won ?? NONE
/** where the friends stand: behind his shoulders and round the two of them, never between him and the lens (`a` is the lens's side) */
const PALS: readonly {d: number; a: number}[] = [{d: -0.44, a: -0.56}, {d: 0.42, a: -0.72}, {d: 1.02, a: -0.8}, {d: -0.12, a: -1.22}]
export const palAt = (g: Pick<Geo, 'H' | 'd' | 'a'>, i: number): V => add(add(g.H, g.d, PALS[i]!.d), g.a, PALS[i]!.a)
/** the one who asked stands an arm away from him: where he is, when he has just been talked to, else he comes over */
export const nearOne = (g: Pick<Geo, 'H' | 'K' | 'd'>): V => { const far = Math.hypot(g.K.x - g.H.x, g.K.z - g.H.z); return add(g.H, g.d, Math.max(0.82, Math.min(1.02, far))) }
/** the picture of them all: from the open side, as wide as an upright phone needs */
const LENS = 3.7
export const wide = (g: Geo, out: number, turn: number, y: number, ly: number, tallM: number): FilmCam => { const m = add(g.H, g.d, 0.2), p = add(add(m, g.a, out * Math.cos(turn)), g.d, out * Math.sin(turn))
  return {x: p.x, y, z: p.z, lx: m.x, ly, lz: m.z, fov: Math.min(64, 2 * Math.atan((g.tall ? tallM : tallM * 0.8) / 2 / out) * 180 / Math.PI)} }
const side = (g: Geo) => (won(g).v % 2 ? 1 : -1)
/** somebody comes over: `k` 0 … 1 of the way, walking until he is there */
const comes = (from: V, to: V, k: number, sec: number): {p: V; speed: number; face: number} => { const e = ease(k), dist = Math.hypot(to.x - from.x, to.z - from.z), v = dist / sec * 6 * k * (1 - k); return {p: {x: mix(from.x, to.x, e), z: mix(from.z, to.z, e)}, speed: k >= 0.98 || dist < 0.2 ? 0 : v, face: dist < 0.2 ? 0 : faceTo(from, to)} }

const GATHER = 1.7
/** the friends, on their way (`k` < 1) or round him */
const pals = (g: Geo, k: number, pose: (i: number) => FilmPose): (FilmActor & {who: string})[] => (won(g).room ?? Array.from({length: Math.min(PALS.length, won(g).pals)}, (_, i) => i)).map(i => {
  const to = palAt(g, i), late = Math.max(0, Math.min(1, (k * GATHER - 0.12 * i) / (GATHER - 0.4))), c = comes(add(add(to, g.a, -2.6), g.d, (i % 2 ? 1 : -1) * 0.9), to, late, GATHER - 0.4)
  return {who: PAL + i, ...c.p, face: c.speed ? c.face : faceTo(to, g.H), pose: c.speed ? {speed: c.speed, mood: 'warm', joy: 0.7} : pose(i)} })
export const theOther = (g: Geo, k: number, pose: FilmPose): FilmActor => { const to = nearOne(g), far = Math.hypot(g.K.x - g.H.x, g.K.z - g.H.z), c = far > 1.3 ? comes(add(g.H, g.d, Math.min(3.4, far)), to, k * 1.15 > 1 ? 1 : k * 1.15, GATHER) : {p: to, speed: 0, face: 0}
  return {...c.p, face: c.speed ? c.face : faceTo(to, g.H), pose: c.speed ? {speed: c.speed, mood: 'warm'} : pose} }

const hand = (g: Geo) => won(g).tall / 1.78
/** both hands up with a cloth between them, facing the lens: a scarf over his head, a flag or a wide sheet under his chin (over his head it would hide the face it is about) */
const raised = (g: Geo, k: number, sway: number): Pick<FilmPose, 'handR' | 'handL' | 'grip'> => { const s = hand(g), e = ease(k), f = g.a, sheet = isSheet(won(g).thing), half = (sheet ? 0.42 : 0.34) * s, y = mix(0.95 * s, (sheet ? 1.38 : 1.98) * s, e), n = mix(0.3 * s, (sheet ? 0.32 : 0.1) * s, e), c = add(g.H, f, n)
  // (his right hand is on the lens's left: he looks into it)
  const r = {x: -f.z, z: f.x}
  return {handR: at3(add(c, r, half), y + sway), handL: at3(add(c, r, -half), y - sway), grip: 1} }
/** a small thing in front of him, turned to them */
const shown = (g: Geo, k: number): Pick<FilmPose, 'handR' | 'grip'> => { const s = hand(g), e = ease(k), to = add(add(g.H, g.d, 0.3 * s + 0.06), g.a, 0.2 * s); return {handR: at3(to, mix(0.85 * s, 1.24 * s, e)), grip: 0.7} }
/** how tall he is, metres */
export const tallOf = (g: Geo): number => won(g).tall
export const eyesOf = (g: Geo) => at3(g.H, 0.93 * won(g).tall)

/** the first picture is the game's own: the lens leaves it softly while they come over */
const gather: Shot = {dur: GATHER, glide: true, at: (k, g) => { const w = won(g), s = hand(g), q = side(g)
  return {thing: w.thing ? {id: w.thing, up: 0} : null, cam: wide(g, LENS, 0.3 * q, 1.5, 0.98, 3.6),
    hero: {...g.H, face: k < 0.55 && !w.up ? faceTo(g.H, g.K) : w.up ? Math.atan2(g.a.x, g.a.z) : faceTo(g.H, g.K), pose: {mood: w.mood === 'quiet' ? 'neutral' : 'warm', joy: 0.7, ...(w.thing ? w.up ? raised(g, 0, 0) : shown(g, 0) : {})}},
    other: theOther(g, k, {mood: w.mood === 'quiet' ? 'warm' : 'proud', look: eyesOf(g)}), more: pals(g, k, () => ({mood: 'warm', joy: 0.7, look: at3(g.H, 1.1 * s)}))} }}

/** one lens to the end: a shot opens on the very picture the one before it left */
const lens = (a: FilmCam, b: FilmCam, k: number): FilmCam => ({x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), z: mix(a.z, b.z, k), lx: mix(a.lx, b.lx, k), ly: mix(a.ly, b.ly, k), lz: mix(a.lz, b.lz, k), fov: mix(a.fov, b.fov, k)})
const from = (s: Shot, g: Geo) => s.at(1, g)
export const flow = (list: readonly Shot[]): Shot[] => list.map((s, i) => !i ? s : {...s, at: (k: number, g: Geo) => { const f = s.at(k, g), was = from(list[i - 1]!, g), e = ease(k / 0.42); if (e >= 1) return f
  const hand = (n: 'handR' | 'handL') => { const p = was.hero.pose[n], q = f.hero.pose[n], h = ease(k / 0.25); return p && q ? {x: mix(p.x, q.x, h), y: mix(p.y, q.y, h), z: mix(p.z, q.z, h)} : q }
  return {...f, cam: lens(was.cam, f.cam, e), hero: {...f.hero, pose: {...f.hero.pose, handR: hand('handR'), handL: hand('handL')}}} }})
const UP: Film = {with: 'mate', after: null, shots: flow([gather,
  // up it goes, and so do they
  {dur: 2.3, glide: true, cue: 'clap', captionBy: g => won(g).first, at: (k, g) => { const w = won(g), q = side(g), e = ease(k * 2.6), jump = Math.sin(k * 21) * 0.03 * e
    return {thing: w.thing ? {id: w.thing, up: e} : null, cam: wide(g, mix(LENS, 3.3, ease(k)), mix(0.3, 0.12, ease(k)) * q, mix(1.5, 1.36, ease(k)), 1.0, 3.5),
      hero: {...g.H, face: Math.atan2(g.a.x, g.a.z), pose: {mood: 'laugh', joy: 1, lookDown: -0.08, ...(w.up ? raised(g, k * 2.6, jump) : w.thing ? shown(g, k * 2.6) : {celebrate: true})}},
      other: theOther(g, 1, {mood: 'laugh', joy: 1, gesture: 'cheer', look: at3(g.H, 1.9 * hand(g))}), more: pals(g, 1, i => ({mood: 'laugh', joy: 1, celebrate: k * 2.3 > 0.25 + 0.16 * i, look: at3(g.H, 1.9 * hand(g))}))} }},
  // near: the hand on his shoulder, and the face of the one it is for
  {dur: 2.9, glide: true, captionBy: g => won(g).line, at: (k, g) => { const w = won(g), q = side(g), s = hand(g), down = 1 - ease((k - 0.15) * 2.4)
    return {thing: w.thing ? {id: w.thing, up: w.up ? Math.max(0.12, down) : 1} : null, cam: near(g, k, q),
      hero: {...g.H, face: k < 0.4 ? Math.atan2(g.a.x, g.a.z) : faceTo(g.H, add(add(g.H, g.a, 0.9), g.d, 0.7)), pose: {mood: 'laugh', joy: 1, ...(w.up ? raised(g, Math.max(0.12, down), 0) : w.thing ? shown(g, 1) : {})}},
      other: theOther(g, 1, {mood: 'proud', joy: 1, reach: 'shoulder', bend: s < 0.85 ? 0.12 : 0, look: eyesOf(g)}), more: pals(g, 1, i => ({mood: 'laugh', joy: 1, gesture: i % 2 ? 'thumb' : null, celebrate: i % 2 === 0 && k < 0.5, look: eyesOf(g)}))} }},
])}
/** his face and the one beside him, a little from below when he is small and never from above */
const near = (g: Geo, k: number, q: number): FilmCam => { const w = won(g), y = 0.86 * w.tall, m = add(g.H, g.d, 0.3), out = mix(2.75, 2.45, ease(k)), t = 0.14 * q, p = add(add(m, g.a, out * Math.cos(t)), g.d, out * Math.sin(t)), top = Math.max(w.tall, 1.7)
  return {x: p.x, y: y + 0.16, z: p.z, lx: m.x, ly: (y + top) / 2 - 0.34, lz: m.z, fov: g.tall ? 55 : 42} }

const THING: Film = {with: 'mate', after: null, shots: flow([gather,
  {dur: 2.8, glide: true, cue: 'keep', captionBy: g => won(g).line, at: (k, g) => { const w = won(g), q = side(g), s = hand(g), it = shown(g, 1).handR!, back = ease((k - 0.62) * 3)
    return {thing: w.thing ? {id: w.thing, up: 1} : null, cam: near(g, k, q),
      hero: {...g.H, face: faceTo(g.H, g.K), pose: {mood: k > 0.45 ? 'laugh' : 'warm', joy: 0.9, ...shown(g, k * 3), look: k < 0.45 ? it : at3(nearOne(g), 1.6)}},
      other: theOther(g, 1, {mood: k > 0.35 ? 'proud' : 'surprised', joy: 0.8, bend: s < 0.85 ? 0.16 * (1 - back) : 0, look: k < 0.5 ? it : eyesOf(g), reach: k > 0.6 ? 'shoulder' : null}), more: pals(g, 1, i => ({mood: k > 0.3 ? 'laugh' : 'surprised', joy: 0.9, look: it, bend: 0.1, gesture: k > 0.55 && i === 0 ? 'thumb' : null}))} }},
])}
export const THING_SHOTS: readonly Shot[] = THING.shots
/** four ways of saying well done with no words: they take turns, so two evenings running are not one picture */
const KINDLY: readonly FilmPose[] = [{reach: 'shoulder'}, {gesture: 'thumb'}, {gesture: 'ruffle'}, {reach: 'shoulder', bend: 0.1}]
const WARM: Film = {with: 'mate', after: null, shots: flow([{...gather, dur: 1.3}, {dur: 2.5, glide: true, cue: 'keep', captionBy: g => won(g).line, at: (k, g) => { const w = won(g), quiet = w.mood === 'quiet', kind = KINDLY[quiet ? 0 : w.v === 2 && w.tall > 1.45 ? 1 : w.v]!
  return {thing: null, cam: near(g, k, side(g)), hero: {...g.H, face: faceTo(g.H, g.K), pose: {mood: quiet ? (k > 0.7 ? 'warm' : 'neutral') : k > 0.4 ? 'laugh' : 'warm', joy: quiet ? 0.3 : 0.9, look: at3(nearOne(g), 1.6)}},
    other: theOther(g, 1, {mood: quiet ? 'warm' : 'proud', joy: quiet ? 0.3 : 0.8, look: eyesOf(g), ...(k > 0.2 ? kind : {})}), more: pals(g, 1, () => ({mood: 'laugh', joy: 0.8, look: eyesOf(g)}))} }}])}
export const WON_FILMS: Readonly<Record<WonFilmId, Film>> = {'won-up': UP, 'won-thing': THING, 'won-warm': WARM}

/**
 * Where there is room for it: the side of the two of them the lens can stand on, and how many friends have ground to stand on.
 * `stands` is the street's own word on where a body can be. Null: nowhere (a stairwell, a doorway): then it is not played.
 */
export function wonRoom(hero: V, who: V, pals: number, stands: (x: number, z: number) => boolean): {toward: V; pals: number[]} | null {
  const far = Math.hypot(who.x - hero.x, who.z - hero.z), d = far < 0.05 ? {x: 1, z: 0} : {x: (who.x - hero.x) / far, z: (who.z - hero.z) / far}
  let best: {toward: V; pals: number[]; n: number} | null = null
  for (const s of [1, -1]) {
    const a = {x: -d.z * s, z: d.x * s}, g = {H: hero, K: who, d, a}, m = add(hero, d, 0.34), k = nearOne(g)
    if (!stands(k.x, k.z)) continue
    // the lens and the way to it
    if (![1.2, 2.2, 3, LENS].every(n => { const p = add(m, a, n); return stands(p.x, p.z) })) continue
    const there = Array.from({length: pals}, (_, i) => i).filter(i => { const p = palAt(g, i); return stands(p.x, p.z) })
    if (!best || there.length > best.n) best = {toward: add(hero, a, 10), pals: there, n: there.length}
  }
  return best && {toward: best.toward, pals: best.pals}
}
