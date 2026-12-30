/**
 * LIFE · the hood — THE ANSWER IS DONE (rule life-the-answer-is-done; owner, 27.12.2026: "there is no direct link between pressing a
 * choice and an act that happens in the game"). A turn is seen (turns.ts), its last picture waits while he is asked, and the answer
 * he presses is what happens next in that same picture: he takes the note, he gives the little one his hand, he tells her. One
 * shot, from where everybody stands, by the lens that was already there; no words, he has just read them. Pure.
 */
import type {Film, FilmActor, FilmCam, FilmPose, Geo, Shot, V} from './film'
import {FAMILY_ANSWERS, type FamilyAnswerId} from './family-turns'
import {TABLE_ANSWERS} from './table-turns'
import {add, at3, ease, faceTo, mix, tallOf} from './triumph'
import {along, BIG, clapping, points, runAt, viewer, OLD_A, SONG_ROW, scarfUp, placed, behind, beside, besideTall, chestOf, facing, handBy, hatAt, hatOn, headOf, holds, hop, hush, MAN, sip, strayAt, tugging} from './stand-turns'
import {ASKER, AT_FOOT, COACH_BENCH, COACH_LINE, FAR_BOY, HIS_BALL, KITMAN, PASSER, ballAt, eye, folder, hand, shirtHeld, spot, turned, writes} from './team-turns'
import {AT_HIS, CRATE, DAD_GOES, GOAL, KEEPS_ORDER, SELLER, coinAt, crateAt, inPalm, rushes, showsIt, LAUGHER, MUM_BY, GIVES, TAKES, PAL, RAFI, boxAt, boxHeld, caller, coats, crowdOf, emptyHands, hatWay, hatful, keeper, laugher, lookers, outside, pal, palmful, paper, paperUp} from './young-turns'
import {goldIn, heldOut, holder, sheetBy, sheetIn, friendBy, lastCard, nearHand, over, wireUp, TURN_FILMS, TURN_SHOTS, type TurnFilmId} from './turns'

type More = FilmActor & {who: string}
type Pic = {hero: FilmActor; other: FilmActor; more: More[]; cam: FilmCam; thing?: ReturnType<Shot['at']>['thing']}

const spin = (from: number, to: number): number => Math.atan2(Math.sin(to - from), Math.cos(to - from))
/** he turns from the way he faces toward `to`, `k` of it */
const round = (from: number, to: number, k: number): number => from + spin(from, to) * k
const calm = <A extends FilmActor>(a: A): A => ({...a, pose: {...a.pose, speed: 0, speak: 0, panting: false}})
const does = <A extends FilmActor>(a: A, pose: FilmPose, o: Partial<FilmActor> = {}): A => ({...a, ...o, pose: {...a.pose, ...pose}})
const side = (g: Geo, k: number): V => add(g.H, g.a, k)
/** a point from one to another, a little over the line between them */
const carried = (a: V, ya: number, b: V, yb: number, k: number, up = 0.05) => at3({x: mix(a.x, b.x, k), z: mix(a.z, b.z, k)}, mix(ya, yb, k) + up * Math.sin(Math.PI * k))
const who = (p: Pic, id: string): More => p.more.find(m => m.who === id)!
const put = (p: Pic, m: More): More[] => p.more.map(x => (x.who === m.who ? m : x))
/** the lens goes round to where the act is seen, about what it looks at, in one move and no straight line through anybody */
const swing = (was: FilmCam, to: FilmCam, k: number): FilmCam => {
  // (a lens that was on something far off is taken as looking just as far as it will: the same picture, and a short way round)
  const far = Math.hypot(was.lx - was.x, was.lz - was.z), near = Math.min(1, Math.hypot(to.lx - to.x, to.lz - to.z) / (far || 1)), from = {...was, lx: mix(was.x, was.lx, near), ly: mix(was.y, was.ly, near), lz: mix(was.z, was.lz, near)}
  const e = ease(k), l = {x: mix(from.lx, to.lx, e), z: mix(from.lz, to.lz, e)}, a0 = Math.atan2(from.x - from.lx, from.z - from.lz), a1 = Math.atan2(to.x - to.lx, to.z - to.lz), r = mix(Math.hypot(from.x - from.lx, from.z - from.lz), Math.hypot(to.x - to.lx, to.z - to.lz), e), a = a0 + spin(a0, a1) * e
  return {...from, x: l.x + Math.sin(a) * r, y: mix(from.y, to.y, e), z: l.z + Math.cos(a) * r, lx: l.x, ly: mix(from.ly, to.ly, e), lz: l.z, fov: mix(from.fov, to.fov, e), ...(to.near ? {near: mix(from.near ?? 0.05, to.near, e * e)} : {})} }
/** over his shoulder, and he is in the picture: `b` behind him, `s` to the lens's side */
const wide = (g: Geo, b: number, s: number, y: number, out: number, ly: number, fov: number): FilmCam => { const p = add(add(g.H, g.d, -b), g.a, s), l = add(g.H, g.d, out); return {x: p.x, y: y * tallOf(g), z: p.z, lx: l.x, ly, lz: l.z, fov: g.tall ? fov : fov - 15} }
/** beside the two of them, `d` apart, with the hands between them open to it */
const duo = (g: Geo, d: number, y: number, ly: number, fov = 58): FilmCam => { const l = add(g.H, g.d, d / 2), p = add(add(l, g.a, 1.3), g.d, -1.45); return {x: p.x, y, z: p.z, lx: l.x, ly, lz: l.z, fov: g.tall ? fov : fov - 15} }
/** in the flat, from the side the light comes in: her down by him, and both faces. A room is full: the chair between the lens and them is not in the picture (seen 28.12.2026: her face behind the back of a chair) */
const atHome = (g: Geo, out: number, y: number, ly: number): FilmCam => { const l = add(g.H, g.d, out), p = add(add(l, g.a, 1.5), g.d, -0.4); return {x: p.x, y, z: p.z, lx: l.x, ly, lz: l.z, fov: g.tall ? 58 : 44, near: 1.1} }
/** the two of them by the set, one behind the other as a tall screen wants it: from behind him, a little to the lens's side */
const both = (g: Geo, b: number, s: number): FilmCam => { const T = tallOf(g), p = add(add(g.H, g.d, -b), g.a, s), l = add(add(g.H, g.d, 0.55), g.a, -0.08); return {x: p.x, y: 1.06 * T, z: p.z, lx: l.x, ly: 1.04 * T, lz: l.z, fov: g.tall ? 58 : 44} }
/** on his face, as he looks that way */
const face1 = (g: Geo, u: V, out: number, side1: number, fov = 44): FilmCam => { const T = tallOf(g), p = add(add(g.H, u, out), {x: -u.z, z: u.x}, side1); return {x: p.x, y: 0.92 * T, z: p.z, lx: g.H.x, ly: 0.78 * T, lz: g.H.z, fov: g.tall ? fov : fov - 12} }
/** the lens leans in on whom it is about */
const lean = (c: FilmCam, k: number, by = 0.12): FilmCam => { const e = ease(k) * by; return {...c, x: mix(c.x, c.lx, e), y: mix(c.y, c.ly, e), z: mix(c.z, c.lz, e)} }

/** the picture the question was asked in, a step back and turned to the two of them */
const both2 = (p: Pic, g: Geo, k: number): FilmCam => { const c = p.cam, m = mix2(g.H, p.other, 0.46), y = mix(c.y, c.ly, -0.12); return swing(c, {...c, x: mix(c.x, m.x, -0.2), y, z: mix(c.z, m.z, -0.2), lx: m.x, lz: m.z}, k / 0.5) }
type Say = (p: Pic, k: number, g: Geo) => Partial<Pic>
/** one shot, out of the picture the turn ended on */
const done = (id: TurnFilmId, dur: number, f: Say, o: Partial<Shot> = {}): Shot => ({dur, glide: true, ...o, at: (k, g) => {
  const l = TURN_SHOTS[id].shots.at(-1)!.at(1, g), p: Pic = {hero: calm(l.hero), other: calm(l.other), more: (l.more ?? []).filter((m): m is More => !!m.who).map(calm), cam: l.cam, thing: l.thing}
  return {...p, cam: lean(p.cam, k), ...f(p, k, g)} }})

/** is the lens's side his right? */
const handOn = nearHand
/* what a hand does, over and over */
/** beside the two of them on the pavement */
const laced = (g: Geo): FilmCam => { const l = add(g.H, g.d, 0.95), q = add(add(l, g.a, 1.7), g.d, -0.75); return {x: q.x, y: 0.95, z: q.z, lx: l.x, ly: 0.45, lz: l.z, fov: g.tall ? 58 : 42} }
const palm = (g: Geo, to: V, out: number, y: number) => at3(add(g.H, dir(g.H, to), out), y * tallOf(g))
const dir = (a: V, b: V): V => { const x = b.x - a.x, z = b.z - a.z, n = Math.hypot(x, z) || 1; return {x: x / n, z: z / n} }

const BALL_R = 0.11, MUM = 1.66
/** a step back from the counter, so that both he and Mum stay in it */
const atCounter = (p: Pic, g: Geo, k: number): FilmCam => { const q = spot(g, 0.95, 2.05), l = spot(g, 0.2, -0.36); return swing(p.cam, {x: q.x, y: 1.3, z: q.z, lx: l.x, ly: 1.12, lz: l.z, fov: g.tall ? 58 : 43}, k / 0.5) }
/** from behind him: the man over the counter on one side of him, Mum on the other */
const toBoth = (p: Pic, g: Geo, k: number): FilmCam => { const q = spot(g, -1.75, 1.0), l = spot(g, 0.7, -0.3); return swing(p.cam, {x: q.x, y: 1.22 * tallOf(g), z: q.z, lx: l.x, ly: 0.86 * tallOf(g), lz: l.z, fov: g.tall ? 60 : 45}, k / 0.55) }
/** and from the box: the two of them, and what is between them */
const overBox = (p: Pic, g: Geo, k: number): FilmCam => swing(p.cam, eye(g, 1.42, 0.66, 1.05, spot(g, 0.6, 0.02), 0.74 * tallOf(g), 58), k / 0.5)
const SHOTS = {
  /* the ball that was taken */
  // after him: he is twice as big, and he goes
  'turn-ball/back-with-me': done('turn-ball', 1.9, (p, k, g) => { const u = dir(g.H, p.other), go = ease((k - 0.15) / 0.85), at = add(g.H, u, 1.7 * go), o = add(p.other, dir(g.H, p.other), 1.5 * k), T = tallOf(g), q = add(add(at, u, -1.9), g.a, 0.45)
    // (the lens goes with him: he is what the answer is about, not the boy he leaves behind)
    return {cam: swing(p.cam, {x: q.x, y: 1.12 * T, z: q.z, lx: at.x + u.x * 1.2, ly: 0.66 * T, lz: at.z + u.z * 1.2, fov: g.tall ? 58 : 44}, k / 0.7), hero: does(p.hero, {speed: k > 0.15 ? 2.6 : 0, mood: 'neutral', bend: 0.12, look: at3(o, 1.2)}, {...at, face: round(p.hero.face, faceTo(g.H, o), ease(k / 0.2))}), other: does(p.other, {speed: 1.9}, o)} }, {cue: 'step'}),
  // he does not run: he looks at the left foot, and he has it
  'turn-ball/his-left-foot': done('turn-ball', 2.3, (p, k, g) => ({cam: swing(p.cam, face1(g, g.d, 1.0, (g.a.x * -g.d.z + g.a.z * g.d.x > 0 ? 1 : -1) * 1.1), k / 0.62), hero: does(p.hero, {mood: k > 0.6 ? 'smile' : 'neutral', bend: 0.2 * ease(k / 0.4), look: at3(add(p.other, dir(p.other, g.H), 0.2), 0.12)}, {face: round(p.hero.face, faceTo(g.H, p.other), ease(k / 0.3))})})),
  // the orange one comes to him, low, off the ground once
  'turn-ball/with-efi': done('turn-ball', 2.0, (p, k, g) => { const B = who(p, 'boy:1'), h = add(B, dir(B, g.H), 0.24), T = tallOf(g), to = add(g.H, dir(g.H, B), 0.3), q = Math.max(0, Math.min(1, (k - 0.25) / 0.4)), y = q < 0.55 ? mix(0.7, 0.13, (q / 0.55) ** 2) : mix(0.13, 0.62 * T, 1 - (1 - (q - 0.55) / 0.45) ** 2), hold = k > 0.62
    return {cam: swing(p.cam, wide(g, 1.7, 0.24, 1.3, 1.7, 0.72, 58), k / 0.5), thing: {id: 'hoop', up: 0, at: at3({x: mix(h.x, to.x, q), z: mix(h.z, to.z, q)}, y)}, more: put(p, does(B, {handR: k < 0.3 ? at3(h, 0.75) : null, mood: 'smile'})),
      hero: does(p.hero, {mood: hold ? 'smile' : 'surprised', look: at3(hold ? B : to, hold ? 1.1 : y), handR: at3(add(to, g.a, 0.11), 0.62 * T), handL: at3(add(to, g.a, -0.11), 0.62 * T)})} }, {marks: [{at: 0.9, cue: 'bounce'}]}),

  /* the crossing */
  // the long way round: along the wall, against all of them
  'turn-jam/run': done('turn-jam', 1.9, (p, k, g) => { const u = {x: -g.a.x, z: -g.a.z}, go = ease((k - 0.2) / 0.8), T = tallOf(g), l = add(g.H, u, 0.9), q = add(add(g.H, g.a, 1.35), g.d, -0.35)
    return {cam: swing(p.cam, {x: q.x, y: 1.25 * T, z: q.z, lx: l.x, ly: 0.7 * T, lz: l.z, fov: g.tall ? 58 : 44}, k / 0.8), hero: does(p.hero, {mood: 'neutral', speed: k > 0.2 ? 3 : 0, bend: 0.1, lookDown: 0}, {...add(g.H, u, 1.8 * go), face: round(p.hero.face, Math.atan2(u.x, u.z), ease(k / 0.25))})} }, {cue: 'step', open: true}),
  // the neighbour has come up beside him: he looks up, and a hand goes into a hand
  'turn-jam/ask': done('turn-jam', 2.3, (p, k, g) => { const T = tallOf(g), N = add(add(g.H, g.a, 0.62), g.d, mix(-1.9, 0.06, ease(k / 0.45))), turn = faceTo(g.H, N), e = ease((k - 0.45) / 0.3), mid = add(add(g.H, g.a, 0.32), g.d, 0.12)
    const eye = add(add(g.H, g.d, -2.0), g.a, 0.1), l = add(add(g.H, g.d, 0.4), g.a, 0.34)
    return {cam: swing(p.cam, {x: eye.x, y: 1.2, z: eye.z, lx: l.x, ly: 0.98, lz: l.z, fov: g.tall ? 60 : 46}, k / 0.5), hero: does(p.hero, {mood: k > 0.6 ? 'smile' : 'worried', lookDown: 0, look: at3(N, 1.6), speak: k > 0.3 && k < 0.55 ? 0.8 : 0, [handOn(g) ? 'handR' : 'handL']: at3(mid, mix(0.45 * T, 0.86, e))}, {face: round(p.hero.face, turn, 0.7 * ease(k / 0.4))}),
      more: [...p.more, {who: 'neighbour', ...N, face: Math.atan2(g.d.x, g.d.z) - (handOn(g) ? -1 : 1) * 0.5 * ease(k / 0.5), pose: {speed: k < 0.43 ? 1.8 : 0, mood: 'warm', look: at3(g.H, 0.9 * T), [handOn(g) ? 'handL' : 'handR']: e > 0 ? at3(mid, mix(0.8, 0.88, e)) : null, grip: 0.5}}]} }, {open: true}),

  /* nineteen */
  'turn-count/dad': done('turn-count', 1.7, (p, k, g) => { const e = ease(k / 0.6); return {cam: swing(p.cam, face1(g, {x: g.a.x * 0.98 + g.d.x * 0.18, z: g.a.z * 0.98 + g.d.z * 0.18}, 1.95, 0, 46), k / 0.6), thing: null, hero: does(p.hero, {kneel: 1 - e, mood: 'neutral', look: null, lookDown: -0.05, handL: e > 0.35 ? null : p.hero.pose.handL, handR: e > 0.35 ? null : p.hero.pose.handR, grip: 1})} }, {cue: 'coin'}),
  'turn-count/owe': done('turn-count', 1.9, (p, k, g) => { const T = tallOf(g), e = ease(k / 0.55), f = {x: Math.sin(p.hero.face), z: Math.cos(p.hero.face)}, c = add(add(g.H, f, mix(0.24, 0.3, e)), {x: -f.z, z: f.x}, 0.02)
    return {cam: swing(p.cam, face1(g, {x: g.a.x * 0.98 + g.d.x * 0.18, z: g.a.z * 0.98 + g.d.z * 0.18}, 1.95, 0, 46), k / 0.6), hero: does(p.hero, {kneel: 1 - e, mood: 'smile', look: at3(add(g.H, f, 3), 1.5), handL: null, handR: at3(c, mix(0.33, 0.68, e) * T), grip: 0.4, speak: k > 0.6 ? 0.6 : 0})} }),
  'turn-count/wardrobe': done('turn-count', 1.9, (p, k, g) => { const e = ease(k / 0.6); return {cam: swing(p.cam, face1(g, {x: g.a.x * 0.98 + g.d.x * 0.18, z: g.a.z * 0.98 + g.d.z * 0.18}, 1.95, 0, 46), k / 0.6), thing: null, hero: does(p.hero, {kneel: 1 - e, mood: 'neutral', look: null, lookDown: 0.3, handL: null, handR: null, gesture: k > 0.62 ? 'shrug' : null})} }),

  /* slow on his left */
  // to the wall and round him: the ball goes there first
  'turn-left/return-pass': done('turn-left', 1.9, (p, k, g) => { const B = who(p, 'boy:2'), from = p.thing!.at!, q = ease((k - 0.35) / 0.5), to = add(B, dir(B, g.H), 0.34), go = ease(k / 0.35), u = dir(g.H, p.other)
    return {cam: swing(p.cam, wide(g, 1.55, 0.3, 1.4, 1.5, 0.55, 60), k / 0.4), thing: {id: 'ball', up: 0, at: at3({x: mix(from.x, to.x, q), z: mix(from.z, to.z, q)}, BALL_R)}, hero: does(p.hero, {speed: k < 0.35 ? 2.4 : 0, mood: 'neutral', bend: 0.12, look: at3(k < 0.4 ? {x: from.x, z: from.z} : B, 0.3)}, {...add(g.H, u, 0.75 * go), face: round(p.hero.face, faceTo(g.H, k < 0.4 ? p.other : B), ease(k / 0.3))}),
      other: does(p.other, {mood: k > 0.45 ? 'surprised' : 'neutral', look: at3(k > 0.4 ? B : g.H, 0.4)}), more: put(p, does(B, {bend: 0.2, handR: null, look: at3(to, 0.1)}))} }, {marks: [{at: 0.7, cue: 'bounce'}]}),
  // on his left side, where the foot is slow, and it is his
  'turn-left/his-left': done('turn-left', 1.9, (p, k, g) => { const from = p.thing!.at!, u = dir(g.H, {x: from.x, z: from.z}), go = ease(k / 0.45), at = add(g.H, u, 0.85 * go), back = ease((k - 0.5) / 0.4), mine = add(at, u, 0.36)
    return {cam: swing(p.cam, wide(g, 1.55, 0.3, 1.4, 1.5, 0.55, 60), k / 0.4), thing: {id: 'ball', up: 0, at: at3({x: mix(from.x, mine.x, back), z: mix(from.z, mine.z, back)}, BALL_R)}, hero: does(p.hero, {speed: k < 0.45 ? 2.4 : 0, bend: 0.16, mood: k > 0.6 ? 'smile' : 'neutral', look: at3({x: from.x, z: from.z}, 0.2)}, {...at, face: round(p.hero.face, Math.atan2(u.x, u.z), ease(k / 0.25))}), other: does(p.other, {mood: k > 0.5 ? 'surprised' : 'neutral', look: at3(at, 0.3)})} }, {marks: [{at: 0.9, cue: 'bounce'}]}),
  'turn-left/orange-ball': done('turn-left', 1.8, (p, k, g) => ({cam: swing(p.cam, wide(g, 1.6, 0.3, 1.25, 1.4, 0.75, 58), k / 0.5), hero: does(p.hero, {mood: 'warm', look: null, gesture: k > 0.3 && k < 0.8 ? 'wave' : null}, {face: round(p.hero.face, Math.atan2(g.a.x, g.a.z), ease((k - 0.45) / 0.5))}), more: put(p, does(who(p, 'boy:2'), {bend: 0, handR: null, gesture: k > 0.55 ? 'shrug' : null}))})),

  /* the first queue: half a ticket */
  // he keeps his place: both hands on what is left of it, and the queue takes him one step nearer
  'turn-queue/wait': done('turn-queue', 2.3, (p, k, g) => { const T = tallOf(g), go = 0.34 * ease((k - 0.35) / 0.5), on = (v: V): V => add(v, g.d, go), h = add(add(g.H, g.d, 0.2 + go), g.a, 0.02), moves = k > 0.35 && k < 0.85
    return {cam: swing(p.cam, {...face1(g, {x: g.a.x * 0.9 + g.d.x * 0.42, z: g.a.z * 0.9 + g.d.z * 0.42}, 1.3, 0, 52), lz: g.H.z + g.d.z * 0.34, lx: g.H.x + g.d.x * 0.34}, k / 0.8), hero: does(p.hero, {mood: 'neutral', speed: moves ? 0.6 : 0, look: at3(add(g.H, g.d, 4), 1.6), handR: at3(add(h, g.a, 0.05), 0.68 * T), handL: at3(add(h, g.a, -0.05), 0.68 * T), grip: 0.8}, on(g.H)),
      more: p.more.map(m => (m.who === 'man:4' ? does(m, {handL: null, handR: null, look: at3(on(g.H), 0.9 * T), mood: 'worried'}) : does(m, {speed: moves ? 0.6 : 0, mood: 'neutral'}, on(m))))} }),
  // a gap no grown man would see: down, and through it
  'turn-queue/squeeze': done('turn-queue', 1.8, (p, k, g) => { const T = tallOf(g), go = 1.4 * ease((k - 0.15) / 0.8), at = add(g.H, g.d, go), low = ease(k / 0.3)
    return {cam: swing(p.cam, over(g, 1.35, 0.3, 1.2, add(g.H, g.d, 1.7), 0.75 * T, g.tall ? 60 : 46), k / 0.55), hero: does(p.hero, {mood: 'smile', speed: k > 0.15 && k < 0.95 ? 2.2 : 0, bend: 0.32 * low, look: null, lookDown: 0.1}, at),
      more: p.more.map(m => does(m, {handL: null, handR: null, ...(k > 0.45 ? {look: at3(at, 0.8 * T), mood: 'surprised' as const} : {})}))} }, {cue: 'step', open: true}),

  /* the wire: his arm, her arm, or the ladder of the whole street outside */
  // he is not letting go: the other hand comes up under the first, and it stops shaking
  'turn-wire/higher': done('turn-wire', 2.2, (p, k, g) => { const T = tallOf(g), e = ease(k / 0.45), h = wireUp(g, k * 2.2, 1 - 0.95 * e), up = {...h, y: h.y + 0.05 * e}
    return {cam: swing(p.cam, both(g, 1.18, 0.62), k / 0.8), hero: does(p.hero, {mood: k > 0.6 ? 'smile' : 'neutral', handR: up, handL: at3(add({x: h.x, z: h.z}, g.a, -0.05), mix(0.75 * T, up.y - 0.07, e)), look: up, joy: 0.5, grip: 1}), other: does(p.other, {mood: 'proud', gesture: k > 0.5 ? 'thumb' : null, look: at3(g.H, 0.95 * T)})} }),
  // she comes round by the lens's side and stands beyond him, her face to the picture; she has it, and he is where he wanted to be: beside him, over the voice
  // (seen 28.12.2026: she had come straight past the lens, and her back was the whole picture)
  'turn-wire/mum-holds': done('turn-wire', 2.8, (p, k, g) => { const T = tallOf(g), h0 = wireUp(g, 0, 0.6), w = ease(k / 0.36), M = add(add(g.H, g.a, mix(1.7, 0.74, w)), g.d, mix(-1.5, 0.7, w)), q = ease((k - 0.34) / 0.16), wide = ease(k / 0.5), hers = at3(add(add(M, g.d, -0.24), g.a, 0.06), 1.5), at = carried({x: h0.x, z: h0.z}, h0.y, {x: hers.x, z: hers.z}, hers.y, q, 0.02), go = ease((k - 0.54) / 0.36), D = p.other, to = add(add(D, g.d, -0.12), g.a, 0.5), him = {x: mix(g.H.x, to.x, go), z: mix(g.H.z, to.z, go)}, free = k > 0.5, hold = handOn(g) ? 'handL' : 'handR'
    // (the lens draws back as she comes, and looks between the two of them: she on its side, Dad on the other)
    const L = both(g, mix(1.18, 1.6, wide), 0.7), mid = add(add(g.H, g.d, 1.1), g.a, mix(0.1, 0.36, wide))
    return {thing: {id: 'aerial', up: 0, at}, cam: swing(p.cam, {...L, lx: mid.x, lz: mid.z}, k / 0.6), hero: does(p.hero, {mood: free ? 'smile' : 'worried', speed: go > 0 && go < 1 ? 1.4 : 0, look: free ? at3(D, 1.5) : k > 0.22 ? at3(M, 1.5) : at, handR: free ? null : at3({x: h0.x, z: h0.z}, h0.y - 0.02), speak: k < 0.25 ? 0.9 : 0}, him),
      other: does(D, {mood: 'warm', bend: 0.2 * go, look: at3(him, 0.92 * T), gesture: k > 0.66 ? 'shoulder' : null}), more: [...p.more, {who: 'mum', ...M, face: k < 0.3 ? Math.atan2(g.d.x - 0.45 * g.a.x, g.d.z - 0.45 * g.a.z) : round(Math.atan2(g.d.x - 0.45 * g.a.x, g.d.z - 0.45 * g.a.z), faceTo(M, g.H), ease((k - 0.3) / 0.16)), pose: {speed: k < 0.34 ? 1.7 : 0, mood: 'warm', look: k < 0.52 ? at3(g.H, 0.95 * T) : at3(him, 0.9 * T), [hold]: k > 0.3 ? at3({x: at.x, z: at.z}, q > 0 ? at.y : mix(1.1, at.y, ease((k - 0.3) / 0.04))) : null, grip: 1}}]} }),
  // the whole street is out there: the wire goes to Dad, and he is gone past the lens
  'turn-wire/save-it': done('turn-wire', 2.4, (p, k, g) => { const T = tallOf(g), D = p.other, h0 = wireUp(g, 0, 0.6), w = ease(k / 0.3), near = {x: mix(D.x, g.H.x + g.d.x * 0.74 - g.a.x * 0.02, w), z: mix(D.z, g.H.z + g.d.z * 0.74 - g.a.z * 0.02, w)}, q = ease((k - 0.28) / 0.18), out = {x: -g.d.x, z: -g.d.z}, his = at3(add(add(near, out, 0.3), g.a, 0.22), 1.42), at = carried({x: h0.x, z: h0.z}, h0.y, {x: his.x, z: his.z}, his.y, q, 0.02), go = ease((k - 0.5) / 0.5), him = add(add(g.H, g.a, -0.42 * go), g.d, -0.62 * go), hold = handOn(g) ? 'handL' : 'handR'
    return {thing: {id: 'aerial', up: 0, at}, cam: swing(p.cam, both(g, 1.32, 0.6), k / 0.5), hero: does(p.hero, {mood: 'smile', joy: 0.6, speed: go > 0 && go < 1 ? 1.9 : 0, look: go > 0 ? null : at, handR: k < 0.46 ? at3({x: h0.x, z: h0.z}, h0.y - 0.02) : null, handL: null, speak: k < 0.3 ? 0.8 : 0}, {...him, face: round(p.hero.face, Math.atan2(-g.d.x - 0.5 * g.a.x, -g.d.z - 0.5 * g.a.z), go > 0 ? ease((k - 0.46) / 0.2) : 0)}),
      other: does(D, {speed: k < 0.3 ? 1.4 : 0, mood: k > 0.6 ? 'smile' : 'warm', bend: 0, look: k < 0.5 ? at : at3(him, 0.9 * T), [hold]: k > 0.12 ? at3({x: at.x, z: at.z}, q > 0 ? at.y : mix(1.1, at.y, ease((k - 0.12) / 0.14))) : null, grip: 1}, {...near, face: faceTo(near, g.H)})} }),

  /* the card he has not got */
  // whatever the price is: half of what is in his own hand goes over, and the one card comes back
  'turn-swap/her-price': done('turn-swap', 2.6, (p, k, g) => { const T = tallOf(g), B = holder(g), a = heldOut(g, 0), out = ease((k - 0.05) / 0.25), cross = ease((k - 0.36) / 0.32), mine = at3(add(g.H, g.d, 0.3), 0.76 * T), mid = {x: mix(a.x, mine.x, cross), y: mix(a.y, mine.y, cross) + 0.05 * Math.sin(Math.PI * cross), z: mix(a.z, mine.z, cross)}, pay = at3(add(add(g.H, g.d, mix(0.22, 0.62, out)), g.a, 0.14), mix(0.66, 0.74, out) * T)
    return {thing: {id: 'sticker', up: 0, at: mid}, cam: swing(p.cam, over(g, 0.7, 0.75, 0.96, add(g.H, g.d, 0.55), 0.8 * T, g.tall ? 56 : 42), k / 0.5), hero: does(p.hero, {mood: k > 0.66 ? 'smile' : 'worried', look: mid, [handOn(g) ? 'handR' : 'handL']: k < 0.72 ? pay : null, [handOn(g) ? 'handL' : 'handR']: cross > 0.55 ? mid : at3(add(g.H, g.d, 0.26), 0.7 * T), grip: 0.6}), more: put(p, does(who(p, 'boy:4'), {mood: 'laugh', joy: 0.8 * cross, look: k < 0.7 ? pay : at3(g.H, 0.92 * T), handR: cross < 0.55 ? mid : null, handL: k > 0.3 && k < 0.8 ? at3(add({x: pay.x, z: pay.z}, g.d, 0.08), pay.y) : null, grip: 0.7}, B))} }, {cue: 'page'}),
  // the square stays empty, and it is the other one who is left holding it
  'turn-swap/leave-it': done('turn-swap', 2.2, (p, k, g) => { const T = tallOf(g), q = ease((k - 0.45) / 0.4), low = ease((k - 0.5) / 0.35), c = heldOut(g, 0), at = {x: c.x, y: c.y - 0.16 * low, z: c.z}
    return {thing: {id: 'sticker', up: 0, at}, cam: lean(p.cam, k, 0.06), hero: does(p.hero, {mood: k < 0.4 ? 'neutral' : 'smile', bend: 0, speak: k > 0.12 && k < 0.36 ? 0.7 : 0, look: k < 0.5 ? at3(holder(g), 0.92 * T) : null, gesture: k > 0.4 ? 'shrug' : null}, {face: p.hero.face + 0.9 * q * (handOn(g) ? 1 : -1)}), more: put(p, does(who(p, 'boy:4'), {mood: low > 0.4 ? 'surprised' : 'smile', joy: 0, look: at3(g.H, 0.92 * T), handR: at, speak: 0}))} }),

  /* one card, two hands held out for it */
  // to his friend: it goes across, and the little one's hand comes down
  'turn-last/to-him': done('turn-last', 2.5, (p, k, g) => { const T = tallOf(g), F = friendBy(g), K = who(p, 'kid'), a = lastCard(g), q = ease((k - 0.2) / 0.32), b = at3(add(F, dir(F, g.H), 0.36), 0.7 * T), at = {x: mix(a.x, b.x, q), y: mix(a.y, b.y, q) + 0.04 * Math.sin(Math.PI * q), z: mix(a.z, b.z, q)}, sad = ease((k - 0.45) / 0.25), h = handOn(g) ? 'handR' : 'handL'
    return {thing: {id: 'sticker', up: 0, at}, cam: swing(p.cam, over(g, 1.55, 0.95, 1.0, add(add(g.H, g.d, 0.9), g.a, 0.1), 0.74 * T, g.tall ? 60 : 46), k / 0.6), hero: does(p.hero, {mood: k > 0.7 ? 'worried' : 'smile', look: k < 0.6 ? at : at3(K, 0.98), [h]: q < 0.96 ? at : null}), other: does(p.other, {mood: q > 0.6 ? 'laugh' : 'smile', joy: 0.8 * q, look: k < 0.62 ? at : at3(g.H, 0.92 * T), handR: at, grip: 0.7}), more: put(p, does(K, {mood: sad > 0.3 ? 'worried' : 'smile', joy: 0, bend: 0.14 * sad, look: sad > 0.6 ? at3(add(K, dir(K, g.H), 0.6), 0.2) : at, handR: sad > 0.7 ? null : at3(add(K, dir(K, g.H), mix(0.24, 0.14, sad)), mix(0.86, 0.5, sad))}))} }),
  // his word: he bends down to him, and it is the best day of that one's week
  'turn-last/to-the-kid': done('turn-last', 2.6, (p, k, g) => { const T = tallOf(g), K = who(p, 'kid'), a = lastCard(g), q = ease((k - 0.15) / 0.32), b = at3(add(K, dir(K, g.H), 0.22), 0.8), glad = ease((k - 0.5) / 0.2), y = mix(b.y, 1.0, glad), at = {x: mix(a.x, b.x, q), y: mix(a.y, y, q), z: mix(a.z, b.z, q)}, h = handOn(g) ? 'handR' : 'handL'
    return {thing: {id: 'sticker', up: 0, at}, cam: swing(p.cam, over(g, 1.55, 0.95, 1.0, add(add(g.H, g.d, 0.9), g.a, 0.1), 0.74 * T, g.tall ? 60 : 46), k / 0.6), hero: does(p.hero, {mood: 'smile', joy: 0.4 * glad, bend: 0.06 + 0.2 * ease(k / 0.35), look: k < 0.5 ? at : at3(K, 0.98), [h]: q < 0.96 ? at : null}, {face: round(p.hero.face, faceTo(g.H, K), ease(k / 0.35))}), other: does(p.other, {mood: k > 0.55 ? 'smile' : 'surprised', look: at3(K, 1.0), handR: k > 0.45 ? null : p.other.pose.handR}), more: put(p, does(K, {mood: glad > 0.3 ? 'laugh' : 'smile', joy: glad, look: k < 0.75 ? at : at3(g.H, 0.9 * T), handR: q > 0.4 ? at : K.pose.handR, grip: 0.7}))} }, {cue: 'page'}),
  // against his own chest, and the two of them are left with their hands out
  'turn-last/keep': done('turn-last', 2.2, (p, k, g) => { const T = tallOf(g), K = who(p, 'kid'), a = lastCard(g), q = ease((k - 0.12) / 0.35), at = {x: mix(a.x, add(g.H, g.d, 0.2).x, q), y: a.y + 0.02 * T * q, z: mix(a.z, add(g.H, g.d, 0.2).z, q)}, saw = ease((k - 0.4) / 0.25), h = handOn(g) ? 'handR' : 'handL', o = handOn(g) ? 'handL' : 'handR'
    return {thing: {id: 'sticker', up: 0, at}, cam: swing(p.cam, over(g, 1.55, 0.95, 1.0, add(add(g.H, g.d, 0.9), g.a, -0.04), 0.74 * T, g.tall ? 60 : 46), k / 0.6), hero: does(p.hero, {mood: 'neutral', bend: 0, look: k < 0.55 ? at : at3(K, 0.98), [h]: at, [o]: k > 0.3 ? at3(add(add(g.H, g.d, 0.23), g.a, -0.05), at.y - 0.03) : null}), other: does(p.other, {mood: saw > 0.4 ? 'worried' : 'smile', joy: 0, look: at3(g.H, 0.92 * T), handR: saw > 0.8 ? null : at3(add(friendBy(g), dir(friendBy(g), g.H), mix(0.42, 0.2, saw)), mix(0.68, 0.5, saw) * T)}), more: put(p, does(K, {mood: saw > 0.4 ? 'worried' : 'smile', joy: 0, look: at3(g.H, 0.92 * T), handR: saw > 0.8 ? null : at3(add(K, dir(K, g.H), mix(0.24, 0.14, saw)), mix(0.86, 0.5, saw))}))} }),

  /* one letter that looks the other way */
  // the sheet comes down between the two of them, and his hand goes over it the way it should have gone
  'turn-sheet/start-again': done('turn-sheet', 2.4, (p, k, g) => { const T = tallOf(g), low = ease((k - 0.05) / 0.4), step = 0.42 * ease((k - 0.08) / 0.4), at = add(g.H, g.d, step), B = sheetBy(g), t = Math.max(0, k - 0.5) / 0.5, w = 0.15 * T, on = at3(add(add(B, g.d, -0.25 * T), g.a, w * Math.cos(t * 7)), mix(0.5, 0.42, ease(t)) * T)
    return {thing: {id: 'shout-odd', up: 0, of: 'other'}, cam: swing(p.cam, wide(g, 0.75, 0.95, 0.98, 0.8, 0.62 * T, 56), k / 0.55), hero: does(p.hero, {mood: k > 0.55 ? 'smile' : 'neutral', bend: 0.22 * low, speed: k > 0.08 && k < 0.44 ? 0.9 : 0, look: on, [handOn(g) ? 'handR' : 'handL']: k > 0.42 ? on : null, grip: 0.4}, at), other: does(p.other, {mood: k > 0.6 ? 'smile' : 'worried', joy: 0.4 * ease((k - 0.6) / 0.3), bend: mix(0.12, 0.2, low), look: k < 0.42 ? at3(B, 0.6 * T) : on, ...sheetIn(g, 1 - low)})} }, {cue: 'page'}),
  // a thumb, and up it goes again: it is theirs
  'turn-sheet/leave-it': done('turn-sheet', 2.2, (p, k, g) => { const T = tallOf(g), yes = ease((k - 0.42) / 0.2), sway = 0.03 * T * Math.sin(k * 19) * yes
    return {thing: {id: 'shout-odd', up: 0, of: 'other'}, cam: swing(p.cam, wide(g, 1.05, 0.75, 1.02, 0.9, 0.76 * T, 58), k / 0.6), hero: does(p.hero, {mood: 'laugh', joy: 0.5 + 0.4 * yes, bend: 0, speak: k > 0.1 && k < 0.34 ? 0.7 : 0, look: at3(sheetBy(g), 0.9 * T), gesture: k > 0.18 ? 'thumb' : null}), other: does(p.other, {mood: k > 0.4 ? 'laugh' : 'worried', joy: yes, bend: 0.12 * (1 - yes), look: at3(g.H, 0.92 * T), speak: k > 0.62 ? 0.7 : 0, ...sheetIn(g, 1 + 0.16 * yes, sway)})} }),

  /* where gold is hidden, and who was there */
  // two hands on one half of a ticket
  'turn-gold/invite': done('turn-gold', 2.3, (p, k, g) => { const T = tallOf(g), c = goldIn(g), q = ease((k - 0.15) / 0.3), at = {x: c.x + g.d.x * 0.12 * q, y: c.y + 0.05 * q, z: c.z + g.d.z * 0.12 * q}
    return {thing: {id: 'stub', up: 0, at}, cam: swing(p.cam, {...over(g, 0.95, 0.8, 1.02, add(add(g.H, g.d, 0.62), g.a, 0), 0.95 * T, g.tall ? 60 : 46), near: 0.9}, k / 0.7), hero: does(p.hero, {mood: k > 0.5 ? 'smile' : 'neutral', handR: {...at, x: at.x - g.d.x * 0.05, z: at.z - g.d.z * 0.05}, look: k < 0.7 ? at : at3(p.other, 1.5), speak: k > 0.1 && k < 0.35 ? 0.6 : 0}), other: does(p.other, {mood: k > 0.4 ? 'proud' : 'warm', handR: {x: at.x + g.d.x * mix(0.1, 0.045, q), y: at.y + 0.09 * (1 - q), z: at.z + g.d.z * mix(0.1, 0.045, q)}, grip: mix(0.25, 0.8, q), look: k < 0.7 ? at : at3(g.H, 0.92 * T)})} }, {cue: 'click'}),
  // his, and nobody's business: it goes to his own chest, and the hand in the air goes home
  'turn-gold/alone': done('turn-gold', 2.1, (p, k, g) => { const T = tallOf(g), c = goldIn(g), q = ease((k - 0.1) / 0.4), at = {x: c.x - g.d.x * 0.09 * q, y: c.y + 0.02 * q, z: c.z - g.d.z * 0.09 * q}, was = p.other.pose.handR!
    return {cam: lean(p.cam, k, 0.08), hero: does(p.hero, {mood: 'neutral', handR: at, handL: k > 0.12 ? at3(add({x: at.x, z: at.z}, g.a, -0.06), at.y - 0.02) : null, grip: 0.9, look: k < 0.6 ? at : at3(p.other, 1.5)}, {face: p.hero.face + 0.35 * q * (handOn(g) ? -1 : 1)}), other: does(p.other, {bend: mix(0.3, 0.04, q), mood: k > 0.55 ? 'smile' : 'warm', handR: k > 0.7 ? null : {x: mix(was.x, p.other.x + g.d.x * -0.24, q), y: mix(was.y, 1.0, q), z: mix(was.z, p.other.z + g.d.z * -0.24, q)}, look: at3(g.H, 0.92 * T)})} }),
  // she comes in with her hands still wet, and now three of them know
  'turn-gold/tell-mum': done('turn-gold', 2.8, (p, k, g) => { const T = tallOf(g), c = goldIn(g), up = ease((k - 0.42) / 0.25), e = ease((k - 0.08) / 0.42), M = add(add(g.H, g.a, mix(1.7, 0.16, e)), g.d, mix(0.66, -0.52, e)), at = {x: c.x + g.a.x * 0.12 * up, y: c.y + 0.1 * up, z: c.z + g.a.z * 0.12 * up}
    return {cam: swing(p.cam, {...at3(add(add(g.H, g.d, 0.92), g.a, 0.9), T), lx: g.H.x - 0.1 * g.d.x, ly: 1.04 * T, lz: g.H.z - 0.1 * g.d.z, fov: g.tall ? 62 : 48}, k / 0.5), hero: does(p.hero, {mood: 'smile', handR: at, grip: 0.7, speak: k < 0.3 ? 0.9 : 0, look: at3(M, 1.5)}, {face: round(p.hero.face, faceTo(g.H, M), 0.3 * ease((k - 0.45) / 0.3))}), other: does(p.other, {bend: 0.1, handR: null, mood: k > 0.4 ? 'laugh' : 'warm', look: at3(M, 1.5)}),
      more: [...p.more, {who: 'mum', ...M, face: round(Math.atan2(g.d.x, g.d.z), faceTo(M, g.H), 0.7 * ease((k - 0.45) / 0.25)), pose: {speed: k > 0.08 && k < 0.5 ? 1.6 : 0, mood: k > 0.6 ? 'smile' : 'warm', bend: 0.2 * up, look: k > 0.4 ? {x: at.x, y: at.y, z: at.z} : at3(g.H, 0.9 * T)}}]} }),

  /* half a loaf: he tells her, and she is down by his knee */
  'turn-loaf/all-of-it': done('turn-loaf', 2.4, (p, k, g) => { const M = who(p, 'mum'), e = ease((k - 0.35) / 0.4), T = tallOf(g), near = add(g.H, dir(g.H, M), mix(1.65, 0.72, ease((k - 0.25) / 0.35))), cheek = add(g.H, dir(g.H, M), 0.1)
    return {cam: swing(p.cam, atHome(g, 0.36, 1.05, 0.9), k / 0.6), hero: does(p.hero, {speak: k < 0.5 ? 0.7 : 0, mood: k > 0.6 ? 'warm' : 'worried', look: at3(near, mix(0.93 * MUM, 0.82 * MUM, e))}),
      more: put(p, does(M, {speed: k > 0.25 && k < 0.6 ? 1.2 : 0, /* she bends to him: down on her knees her skirt stood out round her like a sail (seen 28.12.2026) */ bend: 0.34 * e, mood: 'warm', look: at3(g.H, 0.88 * T), handL: null, handR: e > 0.5 ? at3(add(cheek, {x: -g.d.z, z: g.d.x}, 0.09), 0.88 * T) : null}, near))} }),

  /* the news, and her brow: the radio is his to give */
  'turn-news/release': done('turn-news', 2.4, (p, k, g) => { const T = tallOf(g), M = {...who(p, 'mum'), ...add(g.H, g.d, mix(1.65, 1.02, ease(k / 0.4)))}, r = {x: -g.d.z, z: g.d.x}, a = add(g.H, g.d, 0.26 + 0.2 * ease(k / 0.35)), b = add(M, g.d, -0.26), q = ease((k - 0.42) / 0.28), c = {x: mix(a.x, b.x, q), z: mix(a.z, b.z, q)}, y = mix(0.72 * T, 0.68 * MUM, q), held = k > 0.42
    return {cam: swing(p.cam, {...over(g, 1.3, 0.8, 1.05, add(g.H, g.d, 0.36), 1.02, g.tall ? 60 : 44), near: 0.8}, k / 0.6), thing: {id: 'radio', up: 0, at: at3(c, y)}, hero: does(p.hero, {mood: 'warm', look: k > 0.6 ? at3(M, 0.93 * MUM) : at3(c, y), handR: k < 0.68 ? at3(add(c, r, 0.08), y - 0.02) : null, handL: k < 0.6 ? at3(add(c, r, -0.08), y - 0.04) : null, grip: 0.7}),
      more: put(p, does(M, {speed: k < 0.38 ? 1.1 : 0, mood: k > 0.55 ? 'smile' : 'neutral', look: at3(k < 0.75 ? c : g.H, k < 0.75 ? y : 0.9 * T), handR: held ? at3(add(c, r, -0.09), y) : null, handL: held ? at3(add(c, r, 0.09), y - 0.03) : null, grip: 0.6}))} }),
  // one finger: one sentence, and it is in his face (from her side of the room: it is her he says it to)
  'turn-news/last-line': done('turn-news', 2.4, (p, k, g) => { const T = tallOf(g), r = {x: -g.d.z, z: g.d.x}, c = add(add(g.H, g.d, 0.2), r, 0.17)
    return {cam: swing(p.cam, {...face1(g, g.d, 1.25, (g.a.x * -g.d.z + g.a.z * g.d.x > 0 ? 1 : -1) * 0.75, 46), near: 0.9}, k / 0.66), hero: does(p.hero, {mood: 'smile', speak: k > 0.3 && k < 0.75 ? 0.8 : 0, handR: at3(c, mix(0.7, 0.96, ease(k / 0.35)) * T), handL: null, grip: 0.6}), more: put(p, does(who(p, 'mum'), {mood: k > 0.6 ? 'smile' : 'neutral'}))} }),
  // both of them on the one radio while the man on it is still talking
  'turn-news/together': done('turn-news', 2.4, (p, k, g) => { const M = who(p, 'mum'), T = tallOf(g), near = add(g.H, dir(g.H, M), mix(1.65, 0.74, ease(k / 0.45))), mid = add(g.H, dir(g.H, M), 0.36), e = ease((k - 0.35) / 0.35)
    return {cam: swing(p.cam, atHome(g, 0.36, 1.05, 0.9), k / 0.6), thing: {id: 'radio', up: 0, at: at3(mid, 0.8 * T)}, hero: does(p.hero, {mood: 'smile', joy: 0.4, look: at3(mid, 0.85 * T), handR: at3(add(mid, dir(M, g.H), 0.08), 0.78 * T), handL: at3(add(mid, dir(M, g.H), 0.08), 0.74 * T), grip: 0.8}), more: put(p, does(M, {speed: k < 0.45 ? 1.2 : 0, bend: 0.32 * e, mood: 'warm', look: at3(mid, 0.85 * T), handL: null, handR: e > 0.6 ? at3(add(mid, dir(g.H, M), 0.08), 0.8 * T) : null}, near))} }, {cue: 'murmur'}),

  /* what fell out of the drawer */
  'turn-drawer/hold': done('turn-drawer', 2.2, (p, k, g) => { const T = tallOf(g), h = p.other.pose.handR!, mine = add(g.H, dir(g.H, p.other), 0.24), q = ease((k - 0.3) / 0.35), at = carried({x: h.x, z: h.z}, h.y, mine, 0.66 * T, q, 0.03)
    return {cam: both2(p, g, k), thing: {id: 'photo', up: 0, at: {...at, y: at.y + 0.05}}, hero: does(p.hero, {bend: 0.05, mood: 'surprised', handR: q > 0 ? at : at3(mix2(mine, h, 0.7 * ease(k / 0.3)), mix(0.6 * T, h.y, 0.8)), look: at, grip: 0.7}), other: does(p.other, {handR: q > 0.95 ? null : at, look: at3(g.H, 0.9 * T), mood: 'smile'})} }),
  'turn-drawer/who': done('turn-drawer', 2.0, (p, k, g) => { const T = tallOf(g), h = p.other.pose.handR!, e = ease(k / 0.35)
    return {cam: both2(p, g, k), hero: does(p.hero, {handR: at3(mix2(add(g.H, dir(g.H, p.other), 0.22), h, 0.82 * e), mix(0.6 * T, h.y - 0.02, e)), look: k < 0.55 ? h : at3(p.other, 1.6), speak: k > 0.3 && k < 0.6 ? 0.6 : 0, grip: 0.8}), other: does(p.other, {look: k < 0.6 ? h : at3(g.H, 0.9 * T), speak: k > 0.7 ? 0.5 : 0})} }),
  'turn-drawer/won': done('turn-drawer', 2.0, (p, k, g) => { const T = tallOf(g), e = ease((k - 0.5) / 0.3)
    return {cam: both2(p, g, k), hero: does(p.hero, {bend: 0, look: at3(p.other, 1.62), joy: 0.4, mood: k > 0.6 ? 'smile' : 'surprised', speak: k > 0.1 && k < 0.4 ? 0.7 : 0}), other: does(p.other, {look: at3(g.H, 0.92 * T), mood: k > 0.5 ? 'laugh' : 'smile', bend: 0.2 - 0.1 * e})} }),

  /* a boy and a knot */
  'turn-lace/help': done('turn-lace', 2.3, (p, k, g) => { const B = who(p, 'boy:3'), go = ease(k / 0.4), at = add(g.H, dir(g.H, B), 0.62 * go), e = ease((k - 0.3) / 0.3), r = {x: -g.d.z, z: g.d.x}, c = add(B, dir(B, g.H), 0.26), pull = Math.abs(Math.sin(k * 14))
    return {cam: swing(p.cam, laced(g), k / 0.55), hero: does(p.hero, {speed: k < 0.38 ? 1.3 : 0, kneel: e, bend: 0.12 * e, mood: 'warm', look: at3(c, 0.1), ...(e > 0.7 ? {handR: at3(add(c, r, 0.03 + 0.05 * pull), 0.12 + 0.04 * pull), handL: at3(add(c, r, -0.03 - 0.05 * pull), 0.12 + 0.04 * pull), grip: 0.7} : {})}, at), more: put(p, does(B, {handR: null, handL: null, mood: k > 0.5 ? 'warm' : 'surprised', look: at3(c, 0.1)}))} }),
  'turn-lace/show': done('turn-lace', 2.4, (p, k, g) => { const B = who(p, 'boy:3'), go = ease(k / 0.4), at = add(g.H, dir(g.H, B), 0.55 * go), e = ease((k - 0.3) / 0.3), r = {x: -g.d.z, z: g.d.x}, c = add(B, dir(B, g.H), 0.26), pull = k > 0.6 ? Math.abs(Math.sin(k * 12)) : 0
    return {cam: swing(p.cam, laced(g), k / 0.55), hero: does(p.hero, {speed: k < 0.38 ? 1.3 : 0, kneel: e, mood: 'smile', look: at3(c, 0.1), ...(e > 0.7 ? {handR: at3(add(add(c, r, 0.08), dir(B, g.H), 0.12), 0.24), grip: 0.8} : {})}, at), more: put(p, does(B, {look: at3(c, 0.1), mood: k > 0.75 ? 'smile' : 'neutral', handR: at3(add(c, r, 0.03 + 0.08 * pull), 0.12 + 0.06 * pull), handL: at3(add(c, r, -0.03 - 0.08 * pull), 0.12 + 0.06 * pull)}))} }),
  // sorry, and gone: the small one looks after him
  'turn-lace/go': done('turn-lace', 1.7, (p, k, g) => { const u = {x: -g.a.x, z: -g.a.z}, T = tallOf(g)
    return {cam: swing(p.cam, wide(g, 1.0, 0.7, 1.2, 1.0, 0.45, 62), k / 0.5), hero: does(p.hero, {mood: 'worried', bend: 0, look: null, speak: k < 0.4 ? 0.8 : 0, speed: k > 0.4 ? 2.4 : 0, handR: k < 0.45 ? at3(add(add(g.H, g.d, 0.2), {x: -g.d.z, z: g.d.x}, 0.18), 1.0 * T) : null}, {...add(g.H, u, 1.2 * ease((k - 0.35) / 0.65)), face: round(p.hero.face, Math.atan2(u.x, u.z), ease((k - 0.35) / 0.25))}), more: put(p, does(who(p, 'boy:3'), {handR: null, handL: null, look: at3(g.H, 0.9 * T)}))} }, {cue: 'step'}),

  /* a folded note */
  'turn-note/run-it': done('turn-note', 2.0, (p, k, g) => { const T = tallOf(g), h = p.other.pose.handR!, mine = add(g.H, dir(g.H, p.other), 0.24), q = ease((k - 0.3) / 0.3), at = carried({x: h.x, z: h.z}, h.y, mine, 0.6 * T, q, 0.02)
    return {cam: swing(p.cam, duo(g, 1.05, 1.3, 1.02), k / 0.42), thing: k < 0.9 ? {id: 'slip', up: 0, at: {...at, y: at.y + 0.04}} : null, hero: does(p.hero, {mood: 'neutral', look: k < 0.7 ? at : at3(p.other, 1.5), handR: q > 0 ? (k < 0.9 ? at : null) : at3(mix2(mine, h, 0.6 * ease(k / 0.3)), 0.62 * T), grip: 0.8}), other: does(p.other, {handR: q > 0.9 ? null : at, bend: 0, mood: k > 0.6 ? 'smile' : 'neutral'})} }, {marks: [{at: 0.75, cue: 'page'}]}),
  // no: the hand with the note goes back, and he is looked at a moment longer
  'turn-note/say-no': done('turn-note', 2.1, (p, k, g) => { const h = p.other.pose.handR!, f = dir(p.other, g.H), b = add(add(p.other, f, 0.14), {x: -f.z, z: f.x}, 0.16), e = ease((k - 0.45) / 0.35)
    return {thing: {id: 'slip', up: 0, of: 'other'}, hero: does(p.hero, {mood: 'neutral', gesture: k > 0.08 && k < 0.6 ? 'shrug' : null, look: at3(p.other, 1.45), speak: k > 0.15 && k < 0.4 ? 0.6 : 0}), other: does(p.other, {bend: 0, handR: at3(mix2({x: h.x, z: h.z}, b, e), mix(h.y, 0.84, e)), mood: 'neutral'}, {face: round(p.other.face, p.other.face + 1.3, ease((k - 0.75) / 0.25))})} }),

  /* the other lot */
  // his friend is beside him, and the two of them laugh first
  'turn-stare/laugh': done('turn-stare', 2.7, (p, k, g) => { const B = who(p, 'boy:1'), m = add(add(g.H, g.a, -0.68), g.d, mix(-1.1, 0.08, ease(k / 0.4))), T = tallOf(g)
    // (from over the other one's shoulder: it is the two of them he has to look at)
    const l = add(add(g.H, g.a, -0.3), g.d, 0.1), q = add(add(g.H, g.a, 0.62), g.d, 2.05)
    return {cam: swing(p.cam, {x: q.x, y: 1.0 * T, z: q.z, lx: l.x, ly: 0.82 * T, lz: l.z, fov: g.tall ? 56 : 42}, k / 0.72), hero: does(p.hero, {mood: 'laugh', joy: 1, look: null, speak: k > 0.15 ? 0.7 : 0}), more: [...put(p, does(B, {bend: 0, mood: k > 0.4 ? 'surprised' : 'smile', look: at3(k > 0.55 ? m : g.H, 0.92 * T)})), {who: 'mate', ...m, face: faceTo(m, B), pose: {speed: k < 0.38 ? 1.8 : 0, mood: 'laugh', joy: 1, speak: k > 0.45 ? 0.7 : 0}}]} }),
  // not a word: it is the other one whose eyes go down first
  'turn-stare/stand': done('turn-stare', 2.6, (p, k, g) => { const B = who(p, 'boy:1'), T = tallOf(g), e = ease((k - 0.45) / 0.2), off = ease((k - 0.68) / 0.32), f = B.face
    return {cam: swing(p.cam, duo(g, 1.15, 0.98 * T, 0.8 * T), k / 0.5), hero: does(p.hero, {mood: 'neutral', bend: 0}), more: put(p, does(B, {bend: 0, speak: 0, mood: e > 0.5 ? 'neutral' : 'smile', look: e > 0.5 ? null : at3(g.H, 0.92 * T), lookDown: 0.35 * e, speed: off > 0.05 ? 1.1 : 0}, {...add(B, g.d, 0.7 * off), face: round(f, f + Math.PI, off)}))} }),

  /* the little one */
  'turn-small/hand': done('turn-small', 2.3, (p, k, g) => { const K = who(p, 'kid'), T = tallOf(g), mid = side(g, 0.33), e = ease((k - 0.35) / 0.3), r = {x: -g.d.z, z: g.d.x}, right = r.x * g.a.x + r.z * g.a.z > 0, at = at3(add(mid, g.d, 0.1), 0.66), y = mix(1.0, 0.66, e)
    return {hero: does(p.hero, {mood: 'smile', look: at3(K, 0.95), [right ? 'handR' : 'handL']: at3(add(mid, g.d, 0.1), mix(0.5 * T, 0.67, ease(k / 0.35))), grip: 0.6}), more: put(p, does(K, {mood: e > 0.6 ? 'smile' : 'worried', look: at3(g.H, 0.9 * T), handR: right ? (e > 0.95 ? null : at3(add(K, r, 0.14), y)) : {...at, y}, handL: right ? {...at, y} : (e > 0.95 ? null : at3(add(K, r, -0.14), y)), ...(e > 0 ? {} : {handR: K.pose.handR, handL: K.pose.handL}), grip: 0.6 * e}))} }),
  // the first line of the song, bent down to him, and he has it
  'turn-small/song': done('turn-small', 2.6, (p, k, g) => { const K = who(p, 'kid'), T = tallOf(g), e = ease((k - 0.4) / 0.25), r = {x: -g.d.z, z: g.d.x}
    return {hero: does(p.hero, {mood: 'smile', joy: 0.6, bend: 0.24 * ease(k / 0.3), look: at3(K, 0.98), speak: 0.35 + 0.5 * Math.abs(Math.sin(k * 11))}), more: put(p, does(K, {mood: e > 0.5 ? 'laugh' : 'surprised', joy: e, speak: k > 0.6 ? 0.35 + 0.5 * Math.abs(Math.sin(k * 11)) : 0, look: at3(g.H, 0.85 * T), handR: e > 0.9 ? null : at3(add(K, r, mix(0.13, 0.17, e)), mix(1.0, 0.5, e)), handL: e > 0.9 ? null : at3(add(K, r, -mix(0.13, 0.17, e)), mix(1.0, 0.5, e))}))} }, {cue: 'clap'}),

  /* yes, and not yet */
  'turn-two/check': done('turn-two', 2.0, (p, k, g) => { const T = tallOf(g), r = {x: -g.d.z, z: g.d.x}, e = ease(k / 0.3), y = mix(0.5, 0.66, e) * T, B = who(p, 'boy:2')
    return {hero: does(p.hero, {mood: 'neutral', look: at3(B, 0.95 * T), handR: at3(add(add(g.H, g.d, 0.42 * e), r, 0.26), y), handL: at3(add(add(g.H, g.d, 0.42 * e), r, -0.26), y), grip: 0, speak: k > 0.2 && k < 0.5 ? 0.6 : 0}), more: put(p, does(B, {mood: k > 0.5 ? 'warm' : 'worried', look: at3(g.H, 0.95 * T)}))} }, {cue: 'crowd-hush'}),
  'turn-two/shout': done('turn-two', 2.0, (p, k, g) => ({hero: does(p.hero, {mood: 'laugh', joy: 1, celebrate: k > 0.12, speak: 1, look: null}), more: p.more.map(m => (m.who === 'boy:2' ? does(m, {mood: 'worried', lookDown: 0.3 * ease(k * 2), look: null}) : m.who === 'boy:1' ? does(m, {celebrate: true, mood: 'laugh', look: at3(g.H, 1.4)}) : m))}), {cue: 'roar', roar: 0.7}),

  /* the pane */
  // a hand, and it is between the two of them
  'turn-window/keep-quiet': done('turn-window', 2.1, (p, k, g) => { const m = p.other, T = tallOf(g), u = dir(g.H, m), d = Math.hypot(m.x - g.H.x, m.z - g.H.z), e = ease(k / 0.35), shake = k > 0.4 ? 0.025 * Math.sin(k * 24) : 0
    return {hero: does(p.hero, {mood: k > 0.5 ? 'smile' : 'neutral', look: at3(m, 0.92 * T), handR: at3(add(g.H, u, d * mix(0.3, 0.48, e)), (0.6 + shake) * T), grip: 0.8}, {face: round(p.hero.face, faceTo(g.H, m), ease(k / 0.2))}), other: does(m, {mood: k > 0.5 ? 'smile' : 'worried', look: at3(g.H, 0.92 * T), handR: at3(add(m, dir(m, g.H), d * mix(0.3, 0.48, e)), (0.6 + shake) * T), grip: 0.8}, {face: round(m.face, faceTo(m, g.H), ease(k / 0.2))})} }),
  // he turns for home, and his friend understands where to
  'turn-window/tell-dad': done('turn-window', 2.1, (p, k, g) => { const f = {x: -g.d.x, z: -g.d.z}, T = tallOf(g), go = ease((k - 0.55) / 0.45)
    return {hero: does(p.hero, {mood: 'neutral', lookDown: 0.2, look: null, speed: k > 0.55 ? 1.4 : 0}, {...add(g.H, f, 0.9 * go), face: round(p.hero.face, Math.atan2(f.x, f.z), ease((k - 0.25) / 0.35))}), other: does(p.other, {mood: 'surprised', look: at3(g.H, 0.92 * T), gesture: k > 0.55 ? 'shrug' : null})} }),

  /* he was there */
  'turn-stub/cover': done('turn-stub', 2.1, (p, k, g) => { const h = p.other.pose.handR!, e = ease((k - 0.5) / 0.35)
    return {cam: both2(p, g, k), hero: does(p.hero, {mood: 'neutral', look: null, lookDown: 0.35 * ease(k / 0.3), gesture: k > 0.25 && k < 0.7 ? 'shrug' : null}), other: does(p.other, {mood: 'neutral', look: at3(g.H, 0.95 * tallOf(g)), handR: {...h, y: mix(h.y, 0.98, e)}})} }),
  // all of it, out loud; and the hand that held the ticket out is on his shoulder
  'turn-stub/truth': done('turn-stub', 2.6, (p, k, g) => { const T = tallOf(g), e = ease((k - 0.42) / 0.3), h = p.other.pose.handR!, near = add(g.H, g.d, mix(1.05, 0.72, ease((k - 0.35) / 0.3)))
    return {cam: both2(p, g, k), thing: k < 0.45 ? p.thing : null, hero: does(p.hero, {mood: k > 0.6 ? 'warm' : 'worried', look: at3(p.other, 1.6), speak: k < 0.45 ? 0.35 + 0.4 * Math.abs(Math.sin(k * 16)) : 0}),
      other: does(p.other, {mood: k > 0.5 ? 'warm' : 'neutral', look: at3(g.H, 0.95 * T), speed: k > 0.35 && k < 0.6 ? 0.8 : 0, handR: k < 0.45 ? {...h, y: mix(h.y, 1.0, ease((k - 0.25) / 0.2))} : null, reach: e > 0.1 ? 'shoulder' : null}, near)} }),

  /* ── on the step, while the match goes on behind them (stand-turns.ts) ── */
  /* the last kick: nothing in a face or a hand tells how it ended */
  'turn-kick/tell-it': done('turn-kick', 2.3, (p, k, g) => { const T = tallOf(g), C = beside(g), q = mix(0.12, 0.85, ease(k / 0.35)), e = ease((k - 0.3) / 0.3)
    return {cam: swing(p.cam, behind(g, 1.8, -0.1, 1.0 * T, 0.2, 0.33, 0.84 * besideTall(g), 57), k / 0.7), hero: does(p.hero, {mood: 'neutral', look: headOf(C, besideTall(g)), [handBy(facing(g, q), g.H, C)]: at3(mix2(g.H, C, mix(0.3, 0.72, e)), mix(0.6 * T, 0.8 * besideTall(g), e)), grip: 0.2, speak: k > 0.5 && k < 0.9 ? 0.7 : 0}, {face: facing(g, q)}), other: does(p.other, {lookDown: mix(0.46, 0.12, ease((k - 0.55) / 0.3))})} }, {roar: 0.05}),
  'turn-kick/let-him-hear': done('turn-kick', 2.4, (p, k, g) => ({cam: swing(p.cam, behind(g, 1.9, 0.33, 1.05 * tallOf(g), 5, 0.33, 0.62 * tallOf(g), 56), k / 0.9), hero: does(p.hero, {mood: 'worried', look: null, lookDown: 0}, {face: facing(g, 0)}), other: does(p.other, {lookDown: mix(0.46, 0.05, ease((k - 0.35) / 0.4))})}), {roar: 0.03, cue: 'crowd-hush'}),
  // two backs to it: the hands hold on to each other
  'turn-kick/turn-away': done('turn-kick', 2.4, (p, k, g) => { const T = tallOf(g), q = mix(0.12, 2, ease(k / 0.5)), mid = mix2(g.H, beside(g), 0.5), e = ease((k - 0.5) / 0.3)
    return {cam: swing(p.cam, behind(g, 1.75, 0.33, 1.02 * T, 0, 0.33, 0.84 * T, 54), k / 0.75), hero: does(p.hero, {mood: 'worried', look: null, lookDown: 0.3 * ease(k / 0.5), ...(e > 0 ? {[handBy(facing(g, 2), g.H, beside(g))]: at3(mix2(add(g.H, g.a, 0.2), mid, e), 0.52 * T), grip: 0.8} : {})}, {face: facing(g, q)}), other: does(p.other, {lookDown: 0.4})} }, {roar: 0.05}),

  /* the word that stopped at him */
  'turn-word/pass-it-now': done('turn-word', 2.2, (p, k, g) => { const T = tallOf(g), C = beside(g), q = mix(0.15, 0.9, ease(k / 0.35)), e = ease((k - 0.25) / 0.3)
    return {cam: swing(p.cam, behind(g, 1.75, -0.1, 1.2, 0.3, 0.42, 0.86 * T + 0.06, 54), k / 0.6), hero: does(p.hero, {mood: 'surprised', lookDown: 0, look: headOf(C, besideTall(g)), speak: k > 0.4 ? 0.7 : 0, ...(e > 0.4 ? hush(g.H, facing(g, q), T) : {})}, {face: facing(g, q)}), other: does(p.other, {celebrate: false, joy: 1 - ease((k - 0.5) / 0.3), speak: k < 0.4 ? 0.6 : 0, mood: k > 0.6 ? 'surprised' : 'laugh', bend: (T < 1.6 ? 0.28 : 0.1) * e, look: k > 0.3 ? headOf(g.H, T) : null}, {face: facing(g, -0.85 * e)})} }, {cue: 'murmur', roar: 0.6}),
  // he shuts his mouth on it, and looks at the grass
  'turn-word/at-the-whistle': done('turn-word', 2.1, (p, k, g) => ({cam: swing(p.cam, behind(g, 2.3, 0.33, 1.3, 6, 0.33, 0.85, 58), k / 0.9), hero: does(p.hero, {mood: 'neutral', speak: 0, look: at3(add(g.H, g.d, 9), 0.3), handR: chestOf(g, 0, 0.72), handL: null, grip: 0.9}, {face: facing(g, 0)}), more: p.more.map(m => (m.who === 'man:0' && k < 0.6 ? does(m, {celebrate: true, look: null}) : m))}), {roar: 0.7}),
  // a second radio, between two heads
  'turn-word/check-it': done('turn-word', 2.4, (p, k, g) => { const T = tallOf(g), C = beside(g), e = ease((k - 0.1) / 0.35), q = mix(0.15, 0.75, ease(k / 0.35)), m = add(mix2(g.H, C, mix(0.75, 0.5, e)), g.d, 0.17), y = mix(0.55 * T, 0.88 * T, e), hand = handBy(facing(g, -0.75 * e), C, m)
    return {cam: swing(p.cam, behind(g, 1.6, 0.3, 1.15, 0.2, 0.33, 0.85 * T, 52), k / 0.6), thing: {id: 'radio', up: 0, at: at3(m, y)}, hero: does(p.hero, {mood: k > 0.75 ? 'surprised' : 'neutral', lookDown: 0, look: at3(m, y)}, {face: facing(g, q)}), other: does(p.other, {celebrate: false, joy: 0.2, mood: 'neutral', bend: (T < 1.6 ? 0.3 : 0.08) * e, look: at3(m, y), [hand]: at3(m, y - 0.03), grip: 0.8}, {face: facing(g, -0.75 * e)})} }, {cue: 'murmur', roar: 0.45}),

  /* he sees it for the two of them */
  // Dad's finger, and the boy's hand that puts it there
  'turn-tall/his-hand': done('turn-tall', 2.5, (p, k, g) => { const T = tallOf(g), D = beside(g), q = facing(g, 0.85), f = {x: Math.sin(q), z: Math.cos(q)}, c = add(add(g.H, f, 0.27), g.d, 0.02), e = ease((k - 0.25) / 0.35), y = 0.68 * T, mine = handBy(q, g.H, add(g.H, g.d, -1)), its = mine === 'handR' ? 'handL' : 'handR', palmR = 'handR'
    return {cam: swing(p.cam, behind(g, 1.35, -0.05, 1.3, 0.05, 0.33, 0.86, 54), k / 0.55), thing: {id: 'note', up: 0}, hero: does(p.hero, {mood: 'smile', look: k < 0.7 ? at3(c, y) : headOf(D, MAN), [palmR]: at3(c, y), [its === palmR ? mine : its]: at3(mix2(c, D, 0.35), y + 0.04), grip: 0.6}, {face: q}),
      other: does(p.other, {mood: e > 0.6 ? 'smile' : 'neutral', bend: 0.24 * e, look: at3(c, y), [handBy(facing(g, -0.8), D, add(D, g.d, 1))]: at3(mix2(D, c, mix(0.35, 0.86, e)), mix(1.0, y + 0.05, e)), grip: 0.3}, {face: facing(g, -0.8 * ease(k / 0.35))})} }, {roar: 0.45}),
  'turn-tall/whole-page': done('turn-tall', 2.3, (p, k, g) => { const T = tallOf(g), D = beside(g), q = facing(g, 0.85), f = {x: Math.sin(q), z: Math.cos(q)}, qd = facing(g, -0.8), fd = {x: Math.sin(qd), z: Math.cos(qd)}, a = add(g.H, f, 0.24), b = add(D, fd, 0.24), m = mix2(a, b, 0.5), e = ease((k - 0.12) / 0.35), over1 = k > 0.5, u = ease((k - 0.5) / 0.35)
    return {cam: swing(p.cam, behind(g, 1.4, 0.05, 1.3, 0.1, 0.34, 1.0, 54), k / 0.55), thing: {id: 'note', up: 0, of: over1 ? 'other' : 'hero'}, hero: does(p.hero, {mood: over1 ? 'smile' : 'neutral', look: over1 ? headOf(D, MAN) : at3(m, 0.9), handR: over1 ? null : at3(mix2(a, m, e), mix(0.68 * T, 0.9, e)), grip: 0.7}, {face: q}),
      other: does(p.other, {mood: u > 0.6 ? 'warm' : 'neutral', bend: 0.18 * e * (1 - u), look: over1 && u > 0.7 ? at3(b, 1.2) : at3(m, 0.9), handR: over1 ? at3(mix2(m, b, u), mix(0.9, 1.2, u)) : at3(mix2(b, m, e), mix(1.0, 0.92, e)), grip: 0.7}, {face: facing(g, -0.8 * ease(k / 0.3))})} }, {roar: 0.45, marks: [{at: 1.15, cue: 'page'}]}),

  /* a hat */
  // as high as his toes go, and there it is
  'turn-hat/stand': done('turn-hat', 2.3, (p, k, g) => { const T = tallOf(g), e = ease((k - 0.15) / 0.35), D = beside(g), hand = handBy(facing(g, -0.7), D, g.H), wob = 0.02 * Math.sin(k * 13) * e
    return {cam: swing(p.cam, behind(g, 2.15, 0.22, 2.12, 6, 0.3, 0.75, 58), k / 0.75), thing: hatOn(hatAt(g, 1)), hero: does(p.hero, {mood: k > 0.55 ? 'laugh' : 'worried', joy: 0.8, look: k > 0.45 ? at3(add(g.H, g.d, 9), 0.6) : headOf(hatAt(g, 1), 1.95)}, {...add(g.H, g.a, wob), up: 0.13 * e}), other: does(p.other, {mood: 'warm', bend: 0.1 * e, look: headOf(g.H, T), [hand]: at3(add(g.H, g.a, 0.17), 0.66 * T + 0.1 * e), grip: 0.6}, {face: facing(g, -0.7 * ease(k / 0.3))})} }, {roar: 0.55}),
  // the man holds his hat on, and under his elbow there is a whole pitch: two heads in one gap
  'turn-hat/sit': done('turn-hat', 2.4, (p, k, g) => { const T = tallOf(g), e = ease((k - 0.12) / 0.38), M = hatAt(g, 1), f = facing(g, 0), hand = handBy(f, M, add(M, g.a, 1))
    return {cam: swing(p.cam, behind(g, 1.75, 0.36, 0.86 * T, 5, 0.3, 0.55, 58), k / 0.7), thing: hatOn(M), hero: does(p.hero, {mood: k > 0.55 ? 'smile' : 'neutral', kneel: 0.42 * e, bend: 0.2 * e, look: at3(add(g.H, g.d, 9), 0.3)}, {...add(g.H, g.a, 0.1 * e)}), other: does(p.other, {mood: 'smile', joy: 0.6, kneel: 0.6 * ease((k - 0.35) / 0.35), bend: 0.2 * ease((k - 0.35) / 0.35), look: at3(add(g.H, g.d, 9), 0.3)}, {face: facing(g, 0)}), more: p.more.map(m => does(m, {[hand]: at3(add(M, g.a, 0.17), mix(1.0, 1.84, e)), grip: 0.6}))} }, {roar: 0.55}),

  /* one of theirs, at his face */
  // it stops in his hands, and he looks for whose it was
  'turn-stray/note': done('turn-stray', 2.3, (p, k, g) => { const T = tallOf(g), q = Math.min(1, k / 0.22), b0 = strayAt(g, 1), h = add(g.H, g.d, mix(0.3, 0.26, ease((k - 0.22) / 0.2))), b = at3({x: mix(b0.x, h.x, q), z: mix(b0.z, h.z, q)}, mix(b0.y, 0.7 * T, q)), up = ease((k - 0.45) / 0.3)
    return {cam: swing(p.cam, behind(g, 1.95, -0.2, 1.06 * T, 0.6, 0.36, 0.78 * T, 60), k / 0.6), thing: {id: 'ball', up: 0, at: b}, hero: does(p.hero, {mood: k > 0.45 ? 'laugh' : 'surprised', joy: 0.8, look: k > 0.5 ? at3(add(g.H, g.d, 9), 1.4) : b, handR: at3(add({x: mix(h.x, b.x, k < 0.22 ? 0.4 : 1), z: mix(h.z, b.z, k < 0.22 ? 0.4 : 1)}, g.a, handOn(g) ? 0.11 : -0.11), 0.7 * T), handL: at3(add({x: mix(h.x, b.x, k < 0.22 ? 0.4 : 1), z: mix(h.z, b.z, k < 0.22 ? 0.4 : 1)}, g.a, handOn(g) ? -0.11 : 0.11), 0.7 * T)}),
      other: does(p.other, {mood: up > 0.4 ? 'laugh' : 'worried', joy: 1, kneel: 0.45 * (1 - up), bend: 0.3 * (1 - up), celebrate: k > 0.75, look: k < 0.75 ? b : null}, {face: facing(g, -0.6 * up)}), more: p.more.map(m => does(m, {kneel: 0.4 * (1 - up), bend: 0.3 * (1 - up), mood: 'smile', look: b}))} }, {marks: [{at: 0.5, cue: 'bounce'}], cue: undefined, roar: 0.5}),
  // over all of them, and one after another they come up to see whom it got
  'turn-stray/let-go': done('turn-stray', 2.2, (p, k, g) => { const T = tallOf(g), q = Math.min(1, k / 0.42), b0 = strayAt(g, 1), u = add(b0, g.d, -4.4 * q), b = at3(u, b0.y + 0.62 * Math.sin(Math.min(1, q * 1.7) * Math.PI / 2) - 1.0 * Math.max(0, q - 0.6)), dn = ease(k / 0.14) * (1 - ease((k - 0.55) / 0.25)), up = ease((k - 0.62) / 0.25)
    return {cam: swing(p.cam, behind(g, 2.0, -0.35, 1.0 * T, 0.5, 0.36, 0.72 * T, 60), k / 0.5), thing: {id: 'ball', up: 0, at: b}, hero: does(p.hero, {mood: up > 0.4 ? 'laugh' : 'surprised', joy: 0.9, kneel: 0.62 * dn, bend: 0.35 * dn, look: up > 0.4 ? headOf(beside(g), besideTall(g)) : null, lookDown: 0.4 * dn}, {face: facing(g, 0.8 * up)}),
      other: does(p.other, {mood: up > 0.3 ? 'laugh' : 'worried', joy: 0.9, kneel: 0.45 * (1 - up), bend: 0.3 * (1 - up), look: up > 0.4 ? headOf(g.H, T) : null}, {face: facing(g, -0.8 * up)}), more: p.more.map(m => does(m, {kneel: 0.4 * (1 - up), bend: 0.3 * (1 - up), look: null}))} }, {cue: 'swell', roar: 0.45}),

  /* did you see it */
  // with both his hands: from there, over there, and in
  'turn-saw/did-you': done('turn-saw', 2.6, (p, k, g) => { const T = tallOf(g), q = 0.9, f = facing(g, q), fv = {x: Math.sin(f), z: Math.cos(f)}, w = ease((k - 0.18) / 0.4), c = add(g.H, fv, 0.27), own = handBy(f, g.H, add(g.H, g.d, 1)), up1 = k > 0.62
    return {cam: swing(p.cam, behind(g, 1.95, 0.2, 1.1 * T, 0.12, 0.23, 0.98 * T, 60), k / 0.5), hero: does(p.hero, {mood: 'laugh', joy: 1, speak: k > 0.12 && k < 0.85 ? 0.7 : 0, look: k < 0.6 ? at3(add(g.H, g.d, 9), 0.7) : headOf(beside(g), 1.5), [own]: at3(add(add(c, g.d, mix(-0.12, 0.24, w)), fv, -0.06 * w), mix(0.5, 1.02, w) * T), grip: 0.1}, {face: f}),
      other: does(p.other, {mood: up1 ? 'laugh' : 'smile', joy: 1, speak: 0, look: up1 ? headOf(g.H, T) : at3(add(c, g.d, mix(-0.12, 0.24, w)), mix(0.5, 1.02, w) * T), handR: null, handL: null, celebrate: k > 0.8}, {}), more: p.more.map(m => does(m, {celebrate: false}))} }, {roar: 0.55}),
  // his, for now: he looks at the grass, and Dad lets him have it
  'turn-saw/quiet': done('turn-saw', 2.3, (p, k, g) => { const T = tallOf(g), e = ease(k / 0.4), up = ease((k - 0.3) / 0.35)
    return {cam: swing(p.cam, behind(g, 2.0, 0.26, 1.1 * T, 3, 0.24, 0.72 * T, 60), k / 0.8), hero: does(p.hero, {mood: 'smile', joy: 0.5, look: at3(add(g.H, g.d, 9), 0.3)}, {face: facing(g, 0.9 * (1 - e))}), other: does(p.other, {mood: 'warm', speak: 0, kneel: (T < 1.5 ? 0.32 : 0) * (1 - up), bend: 0.24 * (1 - up), ...(k < 0.35 ? holds(g) : {handR: null, handL: null, [handBy(facing(g, -0.5), beside(g), g.H)]: at3(add(g.H, g.a, 0.05), 0.82 * T), grip: 0.4}), look: k < 0.75 ? headOf(g.H, T) : at3(add(g.H, g.d, 9), 0.3)}, {face: facing(g, mix(-1, -0.45, up))}), more: p.more.map(m => does(m, {celebrate: false}))} }, {roar: 0.5}),

  /* two minutes of the break left */
  // he is all right. He is fine. No, thank you, he does not want a sip
  'turn-loo/first-half': done('turn-loo', 2.5, (p, k, g) => { const T = tallOf(g), e = ease(k / 0.25), off = ease((k - 0.3) / 0.25) * (1 - ease((k - 0.75) / 0.2)), C = beside(g), q = facing(g, -0.8 * ease((k - 0.15) / 0.2)), m = mix2(C, g.H, 0.5), no = k > 0.5 && k < 0.8 ? 0.28 * Math.sin((k - 0.5) * 40) : 0
    return {cam: swing(p.cam, behind(g, 1.8, 0.24, 1.02 * T, 0.5, 0.24, 0.8 * T, 60), k / 0.6), thing: {id: 'cup', up: 0, of: 'other'}, hero: does(p.hero, {mood: 'worried', kneel: 0.03, bend: 0, look: null, lookDown: -0.03}, {...hop(g, 2.7 + k * 2.5, 0.5), face: facing(g, 0.7 * (1 - e)) + no}), other: does(p.other, {mood: 'smile', bend: 0.12 * off, look: headOf(g.H, T), handR: at3(mix2(add(C, {x: Math.sin(q), z: Math.cos(q)}, 0.26), m, off), mix(0.68 * besideTall(g), 0.82 * T, off)), grip: 0.7}, {face: q})} }, {roar: 0.35}),
  // along the step, and nobody has ever gone up it faster
  'turn-loo/the-queue': done('turn-loo', 2.0, (p, k, g) => { const T = tallOf(g), go = ease((k - 0.1) / 0.9) * 2.3, at = add(g.H, g.a, -go), C = beside(g)
    return {cam: swing(p.cam, behind(g, 2.5, 0.1, 1.15 * T, 0.2, -1.85, 0.62 * T, 60), k / 0.8), thing: {id: 'cup', up: 0, of: 'other'}, hero: does(p.hero, {speed: k > 0.1 ? 2.8 : 0, kneel: 0, bend: 0.14, mood: 'worried', look: null}, {...at, face: round(p.hero.face, facing(g, -1), ease(k / 0.18))}), other: does(p.other, {mood: k > 0.4 ? 'laugh' : 'surprised', look: headOf(at, T), ...sip(g, facing(g, -0.8), 0.66, 0)}, {face: facing(g, -0.8 * ease(k / 0.3)), ...C})} }, {cue: 'step', roar: 0.35}),

  /* his scarf, and whose view it is */
  // down, and folded: now the two of them can see
  'turn-cough/sorry': done('turn-cough', 2.4, (p, k, g) => { const T = tallOf(g), M = who(p, 'man:5'), e = ease(k / 0.45), n = 0.16 * Math.sin(Math.PI * ease((k - 0.35) / 0.3))
    return {thing: {id: 'scarf', up: 0}, hero: does(p.hero, {mood: k > 0.55 ? 'smile' : 'worried', bend: n, look: headOf(M, 1.83), speak: k > 0.3 && k < 0.6 ? 0.5 : 0, ...scarfUp(g, g.H, -1.75, mix(0.86, 0.56, e), mix(0.27, 0.16, e), 0.16)}), more: put(p, does(M, {mood: k > 0.5 ? 'smile' : 'neutral', joy: 0.5, gesture: k > 0.5 ? 'thumb' : null}))} }, {roar: 0.45}),
  // up again, higher: the man behind has two hands, and nothing to do with them
  'turn-cough/shrug': done('turn-cough', 2.4, (p, k, g) => { const T = tallOf(g), M = who(p, 'man:5'), t = ease((k - 0.18) / 0.35), q = -1.75 * (1 - t)
    return {thing: {id: 'scarf', up: 0}, hero: does(p.hero, {mood: 'smile', joy: 0.8, look: k < 0.2 ? headOf(M, 1.83) : null, bend: k < 0.2 ? 0.05 : 0, speak: k > 0.6 ? 0.6 : 0, ...scarfUp(g, g.H, q, mix(0.86, 1.2, t), 0.27, 0.1)}, {face: facing(g, q)}), more: put(p, does(M, {mood: k > 0.4 ? 'worried' : 'neutral', gesture: k > 0.45 ? 'shrug' : null, look: at3(g.H, 1.2 * T), lookDown: 0}))} }, {roar: 0.55}),

  /* the song that fell over */
  // a hand in the air: wait for them. And they finish it, and it holds
  'turn-early/finish': done('turn-early', 2.5, (p, k, g) => { const T = tallOf(g), f = facing(g, -0.75), up = ease(k / 0.25), n = {x: Math.sin(f), z: Math.cos(f)}, on = k > 0.45
    return {cam: swing(p.cam, along(g, 1.8, 2.0, 1.56, -0.8, 1.18), k / 0.8), hero: does(p.hero, {mood: on ? 'smile' : 'neutral', joy: 0.5, look: headOf(who(p, 'man:1'), 1.8), handR: k < 0.6 ? at3(add(g.H, n, 0.2), mix(0.7, 1.2, up) * T) : null, grip: 0}, {face: f}), other: does(p.other, {mood: 'smile', joy: 0.5}),
      more: p.more.map(q => { const i = SONG_ROW.findIndex(m => m.who === q.who), late = i === 2; return i < 0 ? q : does(q, {mood: on ? 'laugh' : 'neutral', joy: 0.8, look: null, speak: late ? (k > 0.25 ? 0.9 : 0) : on ? 0.7 : 0, celebrate: late ? k > 0.3 : k > 0.6}, {face: round(q.face, facing(g, 0), late ? ease((k - 0.1) / 0.3) : ease((k - 0.5) / 0.35))}) })} }, {roar: 0.5, cue: 'swell'}),
  // both arms up, and the next one is on before anybody can be sorry for this one
  'turn-early/cut': done('turn-early', 2.4, (p, k, g) => { const t = ease(k / 0.3), row = SONG_ROW.map(m => m.who)
    return {cam: swing(p.cam, along(g, 2.15, 2.0, 1.66, -0.7, 1.12), k / 0.7), hero: does(p.hero, {mood: 'laugh', joy: 1, look: null, celebrate: k > 0.12, speak: k > 0.15 ? 1 : 0}, {face: facing(g, -0.75 * (1 - t))}), other: does(p.other, {mood: 'laugh', joy: 1, look: null, celebrate: k > 0.35, speak: k > 0.35 ? 0.8 : 0}, {face: round(p.other.face, facing(g, 0), ease((k - 0.2) / 0.3))}),
      more: p.more.map(q => { const i = row.indexOf(q.who), s = 0.3 + i * 0.12; return i < 0 ? q : does(q, {mood: 'laugh', joy: 1, look: null, celebrate: k > s + 0.1, speak: k > s ? 0.8 : 0}, {face: round(q.face, facing(g, 0), ease((k - s) / 0.25))}) })} }, {roar: 0.85, cue: 'swell'}),

  /* come, he waves */
  // he looks at him, his arms by his sides, and his mouth stays shut. The big one shrugs, and sings on
  'turn-wave/crew': done('turn-wave', 2.4, (p, k, g) => { const B = who(p, 'big'), T = tallOf(g)
    return {hero: does(p.hero, {mood: 'neutral', look: headOf(B, BIG), speak: 0}, {face: facing(g, -0.85)}), more: put(p, does(B, {mood: k > 0.35 ? 'smile' : 'laugh', joy: 0.6, look: k < 0.75 ? headOf(g.H, T) : null, handR: null, handL: null, gesture: k > 0.35 && k < 0.75 ? 'shrug' : null, speak: k > 0.7 ? 0.8 : 0}, {face: round(B.face, facing(g, 0.35), ease((k - 0.7) / 0.3))}))} }, {roar: 0.7}),
  // his back to him, and the green in front
  'turn-wave/others': done('turn-wave', 2.4, (p, k, g) => { const B = who(p, 'big'), t = ease((k - 0.05) / 0.4), low = ease((k - 0.35) / 0.3)
    return {cam: swing(p.cam, along(g, 1.85, 1.7, 1.42, -0.55, 1.18), k / 0.8), hero: does(p.hero, {mood: 'neutral', look: null, lookDown: 0.06}, {face: facing(g, mix(-0.85, 0.12, t))}), more: put(p, does(B, {mood: low > 0.5 ? 'neutral' : 'laugh', joy: 0.8 * (1 - low), speak: low > 0.5 ? 0 : 0.7, handR: null, handL: null, look: headOf(g.H, tallOf(g))}))} }, {roar: 0.6}),

  /* who is coming off */
  // a name, and an arm toward the line. They straighten up: that is all they wanted
  'turn-board/sure': done('turn-board', 2.4, (p, k, g) => { const T = tallOf(g), up = ease(k / 0.2), line = add(add(g.H, g.d, 12), g.a, 2), heard = ease((k - 0.4) / 0.3)
    return {hero: does(p.hero, {mood: 'laugh', joy: 0.8, bend: 0, look: null, speak: k > 0.12 && k < 0.6 ? 0.9 : 0, handR: null, handL: null, ...points(g, g.H, facing(g, 0), T, line, up)}), other: does(p.other, {mood: heard > 0.5 ? 'laugh' : 'surprised', joy: 0.8 * heard, look: heard > 0.5 ? at3(line, 1.1) : headOf(g.H, T)}, {face: facing(g, -0.5 * (1 - heard))}),
      more: p.more.map((q, i) => does(q, {mood: heard > 0.5 ? 'smile' : 'surprised', bend: 0.3 * (1 - ease((k - 0.4 - i * 0.08) / 0.3)), look: heard > 0.5 ? at3(line, 1.1) : headOf(g.H, T)}))} }, {roar: 0.45}),
  // two open hands. A row of long faces, and one hand on his shoulder
  'turn-board/wait': done('turn-board', 2.4, (p, k, g) => { const T = tallOf(g), heard = ease((k - 0.4) / 0.3)
    return {hero: does(p.hero, {mood: 'smile', bend: 0, look: k > 0.55 ? headOf(p.other, besideTall(g)) : null, speak: k < 0.35 ? 0.7 : 0, handR: null, handL: null, gesture: k > 0.08 && k < 0.6 ? 'shrug' : null}), other: does(p.other, {mood: heard > 0.5 ? 'laugh' : 'neutral', joy: 0.4 * heard, look: headOf(g.H, T), ...(k > 0.5 ? {[handBy(p.other.face, p.other, g.H)]: at3(add(g.H, g.a, 0.12), mix(0.6, 0.83, ease((k - 0.5) / 0.25)) * T), grip: 0.4} : {})}),
      more: p.more.map((q, i) => does(q, {mood: 'neutral', bend: 0.3 * (1 - ease((k - 0.4 - i * 0.1) / 0.3)), lookDown: 0.15 * heard, look: heard > 0.5 ? null : headOf(g.H, T)}))} }, {roar: 0.35}),

  /* these minutes */
  // back to the grass, the two of them, and a hand on his shoulder
  'turn-stay/minutes': done('turn-stay', 2.5, (p, k, g) => { const T = tallOf(g), t = ease(k / 0.35), h = ease((k - 0.35) / 0.3), D = p.other
    return {cam: swing(p.cam, behind(g, 2.15, 0.33, 1.42, 9, 0.33, 0.35, 58), k / 0.85), hero: does(p.hero, {mood: 'worried', look: null, lookDown: 0.04}, {face: round(p.hero.face, facing(g, 0), t)}), other: does(D, {mood: 'warm', bend: 0, look: null, lookDown: 0.05, ...(h > 0.05 ? {[handBy(facing(g, 0), D, g.H)]: at3(add(add(g.H, g.a, mix(0.3, 0.1, h)), g.d, -0.05), mix(0.7, 0.84, h) * T), grip: 0.4} : {})}, {face: round(D.face, facing(g, 0), t)})} }, {roar: 0.55, cue: 'swell'}),
  // he looks where they went, and at his shoes. Dad has seen it, and says nothing
  'turn-stay/home': done('turn-stay', 2.4, (p, k, g) => { const T = tallOf(g), t = ease((k - 0.05) / 0.35), dn = ease((k - 0.5) / 0.3)
    return {cam: swing(p.cam, behind(g, 1.95, 0.45, 1.25, 0.4, 0.26, 0.98, 58), k / 0.8), hero: does(p.hero, {mood: 'neutral', look: k < 0.5 ? headOf(who(p, 'man:0'), MAN) : null, lookDown: 0.35 * dn}, {face: round(p.hero.face, facing(g, -0.7), t)}), other: does(p.other, {mood: 'warm', bend: 0.08, look: headOf(g.H, T)})} }, {roar: 0.35}),

  /* the clap that came along the step */
  // his hands stay down. It goes on over his head, to the one beside him
  'turn-clap/carry-on': done('turn-clap', 2.4, (p, k, g) => { const on = ease((k - 0.3) / 0.25), C = p.other
    return {cam: swing(p.cam, behind(g, 2.15, 0.35, 1.44, 0.5, 0.12, 1.08, 58), k / 0.8), hero: does(p.hero, {mood: 'smile', joy: 0.3, look: k < 0.45 ? headOf(who(p, 'man:0'), MAN) : headOf(C, besideTall(g))}, {face: round(p.hero.face, facing(g, 0.35), ease((k - 0.3) / 0.4))}), other: does(C, {mood: 'laugh', joy: 0.8, look: null, ...clapping(C, facing(g, -0.2), besideTall(g), 2.4 * k, on)}, {face: round(C.face, facing(g, -0.2), ease(k / 0.4))}),
      more: p.more.map(q => does(q, {look: null, ...clapping(q, q.face, 1.78, 5.1 + 2.4 * k)}))} }, {roar: 0.6, cue: 'clap'}),
  // he takes it, and turns with it to the one beside him, who takes it from him
  'turn-clap/next-row': done('turn-clap', 2.5, (p, k, g) => { const T = tallOf(g), a = ease(k / 0.2), b = ease((k - 0.5) / 0.2), C = p.other, fh = round(p.hero.face, facing(g, 0.8), ease((k - 0.2) / 0.35)), fc = round(C.face, facing(g, -0.2), ease((k - 0.5) / 0.3))
    return {cam: swing(p.cam, behind(g, 2.05, 0.35, 1.4, 0.4, 0.2, 1.06, 58), k / 0.8), hero: does(p.hero, {mood: 'laugh', joy: 1, look: k > 0.3 ? headOf(C, besideTall(g)) : null, ...clapping(g.H, fh, T, 2.5 * k, a)}, {face: fh}), other: does(C, {mood: 'laugh', joy: 0.9, look: headOf(g.H, T), ...clapping(C, fc, besideTall(g), 2.5 * k, b)}, {face: fc}),
      more: p.more.map(q => does(q, {look: null, ...clapping(q, q.face, 1.78, 5.1 + 2.5 * k)}))} }, {roar: 0.7, cue: 'clap'}),

  /* the run */
  // a nod, and his own arm out to where the gap was
  'turn-run/saw-too': done('turn-run', 2.4, (p, k, g) => { const T = tallOf(g), nod = 0.22 * Math.max(0, Math.sin(k * 14)) * (1 - ease((k - 0.4) / 0.1)), up = ease((k - 0.38) / 0.25), r = runAt(g, 0.62), f = round(p.hero.face, facing(g, 0.1), ease((k - 0.35) / 0.3))
    return {cam: swing(p.cam, behind(g, 2.0, 0.2, 1.1 * T, 5, 0.36, 0.55, 58), k / 0.85), hero: does(p.hero, {mood: 'laugh', joy: 0.8, lookDown: nod, look: k < 0.35 ? null : r, speak: k > 0.45 && k < 0.8 ? 0.8 : 0, ...(up > 0.05 ? points(g, g.H, f, T, r, up) : {})}, {face: f}), other: does(p.other, {mood: 'laugh', joy: 1, look: k > 0.5 ? r : headOf(g.H, T)}, {face: round(p.other.face, facing(g, -0.15), ease((k - 0.45) / 0.35))})} }, {roar: 0.45}),
  // his eyes stay on the grass, and a corner of his mouth goes up. His friend looks, and shrugs
  'turn-run/alone': done('turn-run', 2.3, (p, k, g) => { const T = tallOf(g), t = ease(k / 0.35)
    return {hero: does(p.hero, {mood: k > 0.4 ? 'smile' : 'neutral', look: runAt(g, 0.8)}, {face: round(p.hero.face, facing(g, 0.05), t)}), other: does(p.other, {mood: 'neutral', joy: 0, gesture: k > 0.4 && k < 0.8 ? 'shrug' : null, look: k < 0.75 ? headOf(g.H, T) : null}, {face: round(p.other.face, facing(g, -0.3), ease((k - 0.7) / 0.3))})} }, {roar: 0.4}),

  /* two versions of one goal kick */
  // a hand on it: both of them stand
  'turn-version/both': done('turn-version', 2.4, (p, k, g) => { const T = tallOf(g), C = p.other, m = mix2(g.H, C, 0.5), y = 0.62 * T, e = ease((k - 0.1) / 0.3), sh = k > 0.45 && k < 0.85 ? 0.03 * Math.sin((k - 0.45) * 40) : 0, fh = facing(g, 1), fc = facing(g, -1), one = {x: Math.sin(fh), z: Math.cos(fh)}, two = {x: Math.sin(fc), z: Math.cos(fc)}
    return {hero: does(p.hero, {mood: 'laugh', joy: 0.7 * e, bend: 0.12 * (1 - e), look: headOf(C, besideTall(g)), handR: at3(mix2(add(g.H, one, 0.18), m, e), mix(0.55 * T, y, e) + sh), grip: 0.6}), other: does(C, {mood: 'laugh', joy: 0.7 * e, bend: 0.12 * (1 - e), look: headOf(g.H, T), handR: at3(mix2(add(C, two, 0.18), m, e), mix(0.55 * T, y, e) + sh), grip: 0.6})} }, {roar: 0.15, cue: 'keep'}),
  // a wave of the hand, and two backs that look at an empty pitch
  'turn-version/drop': done('turn-version', 2.4, (p, k, g) => { const t = ease((k - 0.2) / 0.4)
    return {cam: swing(p.cam, behind(g, 2.05, 0.33, 1.1 * tallOf(g), 7, 0.33, 0.4, 58), k / 0.85), hero: does(p.hero, {mood: 'neutral', bend: 0.12 * (1 - t), gesture: k < 0.4 ? 'shrug' : null, look: null, lookDown: 0.06 * t}, {face: round(p.hero.face, facing(g, 0), t)}), other: does(p.other, {mood: 'neutral', bend: 0.12 * (1 - t), look: null, lookDown: 0.06 * t}, {face: round(p.other.face, facing(g, 0), ease((k - 0.4) / 0.4))})} }, {roar: 0.12}),

  /* the other end's song */
  // ours: his arms, his friend's, and the ones beside them
  'turn-song/ours': done('turn-song', 2.4, (p, k, g) => { const t = ease(k / 0.35)
    return {cam: swing(p.cam, behind(g, 2.45, 0.33, 1.42, 6, 0.33, 0.95, 58), k / 0.75), hero: does(p.hero, {mood: 'laugh', joy: 1, look: null, celebrate: k > 0.15, speak: k > 0.15 ? 1 : 0}, {face: round(p.hero.face, facing(g, 0), t)}), other: does(p.other, {mood: 'laugh', joy: 1, look: null, handR: null, grip: 0, celebrate: k > 0.28, speak: k > 0.28 ? 0.9 : 0}, {face: round(p.other.face, facing(g, 0), t)}),
      more: p.more.map((q, i) => does(q, {mood: 'laugh', joy: 1, look: null, celebrate: k > 0.45 + 0.12 * i, speak: k > 0.4 + 0.12 * i ? 0.8 : 0}))} }, {roar: 0.85, cue: 'swell'}),
  // theirs, to the end: he listens, and his friend's head goes with it, against his will
  'turn-song/theirs': done('turn-song', 2.5, (p, k, g) => { const t = ease(k / 0.4), n = 0.12 * Math.max(0, Math.sin(k * 15)) * ease((k - 0.45) / 0.2)
    return {cam: swing(p.cam, behind(g, 2.3, 0.33, 1.38, 6, 0.33, 1.25, 56), k / 0.8), hero: does(p.hero, {mood: 'neutral', look: null, lookDown: -0.06}, {face: round(p.hero.face, facing(g, 0), t)}), other: does(p.other, {mood: k > 0.55 ? 'smile' : 'neutral', joy: 0, look: null, handR: null, grip: 0, lookDown: n}, {face: round(p.other.face, facing(g, 0), ease((k - 0.15) / 0.4))})} }, {roar: 0.5, cue: 'crowd'}),

  /* the place he kept */
  // a hand on the arm that held it
  'turn-kept/kept-it': done('turn-kept', 2.3, (p, k, g) => { const C = p.other, e = ease((k - 0.08) / 0.3), pat = k > 0.45 && k < 0.8 ? 0.03 * Math.abs(Math.sin((k - 0.45) * 20)) : 0, sh = add(C, g.a, -0.17)
    return {hero: does(p.hero, {mood: 'laugh', joy: 0.6, speak: k < 0.4 ? 0.7 : 0, look: headOf(C, besideTall(g)), [handBy(p.hero.face, g.H, C)]: at3(mix2(add(g.H, g.a, 0.2), sh, e), mix(0.6, 0.79, e) * besideTall(g) + pat), grip: 0.3}), other: does(C, {mood: 'laugh', joy: 0.7 * e, look: headOf(g.H, tallOf(g))})} }, {roar: 0.5, cue: 'keep'}),
  // his shoulders go up. The other's smile goes, and they both look at the grass
  'turn-kept/no-matter': done('turn-kept', 2.4, (p, k, g) => { const t = ease((k - 0.45) / 0.35), u = ease((k - 0.55) / 0.35)
    return {cam: swing(p.cam, behind(g, 2.05, 0.33, 1.1 * tallOf(g), 5, 0.33, 0.6, 58), (k - 0.3) / 0.7), hero: does(p.hero, {mood: 'neutral', gesture: k < 0.45 ? 'shrug' : null, look: k > 0.4 ? null : headOf(p.other, besideTall(g))}, {face: round(p.hero.face, facing(g, 0), t)}), other: does(p.other, {mood: k > 0.2 ? 'neutral' : 'smile', look: u > 0.3 ? null : headOf(g.H, tallOf(g)), lookDown: 0.12 * u}, {face: round(p.other.face, facing(g, 0), u)})} }, {roar: 0.45}),

  /* one picture */
  // he waves him in. He comes, he stands between them, and there are three
  'turn-photo/other-end': done('turn-photo', 2.8, (p, k, g) => { const M = who(p, 'man:0'), at = add(add(g.H, g.a, 0.3), g.d, -0.62), e = ease((k - 0.12) / 0.5), P = mix2(M, at, e), in3 = k > 0.68, eye = viewer(g, 2.15)
    return {cam: swing(p.cam, behind(g, -2.45, 0.33, 1.5, -0.2, 0.33, 1.08, 58), k / 0.6), hero: does(p.hero, {mood: 'laugh', joy: 1, gesture: k < 0.35 ? 'wave' : null, celebrate: in3, look: k > 0.5 ? eye : headOf(P, MAN)}, {face: round(p.hero.face, facing(g, 0), ease((k - 0.35) / 0.3))}), other: does(p.other, {mood: 'laugh', joy: 1, look: k > 0.5 ? eye : headOf(P, MAN), celebrate: in3, handR: null, handL: null}, {face: round(p.other.face, facing(g, 0), ease((k - 0.3) / 0.35))}),
      more: put(p, {...M, ...P, face: facing(g, 0), pose: {speed: k > 0.12 && k < 0.6 ? 1.1 : 0, mood: 'laugh', joy: 0.9, celebrate: in3, look: eye}})} }, {roar: 0.15, cue: 'click'}),
  // the two of them. He goes back to rolling up what he held
  'turn-photo/just-us': done('turn-photo', 2.4, (p, k, g) => { const t = ease(k / 0.35), eye = viewer(g, 2.1)
    return {cam: swing(p.cam, behind(g, -2.1, 0.33, 1.42, 0, 0.33, 1.0, 56), k / 0.7), hero: does(p.hero, {mood: 'laugh', joy: 0.9, look: t > 0.5 ? eye : null, gesture: k > 0.45 ? 'thumb' : null}, {face: round(p.hero.face, facing(g, 0.15), t)}), other: does(p.other, {mood: k > 0.4 ? 'smile' : 'neutral', joy: 0.4, look: t > 0.5 ? eye : null, handR: null, handL: null}, {face: round(p.other.face, facing(g, -0.15), t)}),
      more: put(p, does(who(p, 'man:0'), {mood: 'neutral', look: null, lookDown: 0.35 * ease((k - 0.2) / 0.4)}, {face: round(who(p, 'man:0').face, facing(g, -1.4), ease((k - 0.2) / 0.5))}))} }, {roar: 0.12, cue: 'click'}),

  /* the same place */
  // a hand on it
  'turn-next/same-place': done('turn-next', 2.4, (p, k, g) => { const T = tallOf(g), D = beside(g), m = mix2(g.H, D, 0.42), y = 0.62 * T, e = ease((k - 0.12) / 0.35), shake = k > 0.5 && k < 0.85 ? 0.03 * Math.sin((k - 0.5) * 40) : 0, fh = facing(g, 0.95), fd = facing(g, -0.95)
    return {cam: swing(p.cam, behind(g, 1.8, 0.28, 1.02 * T, 0.2, 0.25, 0.86 * T, 58), k / 0.6), hero: does(p.hero, {mood: k > 0.4 ? 'smile' : 'neutral', joy: 0.6, look: headOf(D, MAN), handR: at3(mix2(add(g.H, {x: Math.sin(fh), z: Math.cos(fh)}, 0.16), m, e), y + shake), grip: 0.6}, {face: round(p.hero.face, fh, ease(k / 0.3))}), other: does(p.other, {mood: 'warm', joy: 0.6, bend: (T < 1.5 ? 0.2 : 0.06) * e, look: headOf(g.H, T), handR: at3(mix2(add(D, {x: Math.sin(fd), z: Math.cos(fd)}, 0.2), m, e), mix(0.9, y, e) + shake), grip: 0.6}, {face: round(p.other.face, fd, ease(k / 0.3))})} }, {roar: 0.2}),
  // we will see, he says, exactly the way Dad says it
  'turn-next/see': done('turn-next', 2.3, (p, k, g) => { const T = tallOf(g), D = beside(g), up = ease((k - 0.45) / 0.3)
    return {cam: swing(p.cam, behind(g, 2.05, 0.28, 1.06 * T, 0.6, 0.27, 0.9 * T, 58), k / 0.8), hero: does(p.hero, {mood: 'smile', gesture: k < 0.5 ? 'shrug' : null, look: k < 0.45 ? headOf(D, MAN) : null, lookDown: 0.05}, {face: facing(g, 0.7 * (1 - up))}), other: does(p.other, {mood: k > 0.3 ? 'laugh' : 'warm', joy: 0.7, look: headOf(g.H, T), ...(up > 0.05 ? {[handBy(facing(g, -0.75), D, g.H)]: at3(mix2(D, g.H, mix(0.35, 0.96, up)), mix(1.0, 1.0 * T + 0.02 * Math.sin(k * 30), up)), grip: 0.2} : {})})} }, {roar: 0.2}),

  /* her place at the rail, and a back as wide as the two of them */
  // a finger on that back; and the back turns round, and goes
  'turn-place/hold': done('turn-place', 2.8, (p, k, g) => { const T = tallOf(g), C = beside(g), B = placed(g), tap = ease(k / 0.16), seen = ease((k - 0.2) / 0.14), go = ease((k - 0.42) / 0.36), M = add(B, g.a, 1.5 * go), S = add(C, g.d, 0.66 * ease((k - 0.62) / 0.34))
    return {cam: swing(p.cam, behind(g, 2.1, -0.1, 1.12, 0.6, 0.42, 1.12, 58), k / 0.7), hero: does(p.hero, {mood: k > 0.62 ? 'smile' : 'worried', look: k < 0.6 ? headOf(M, MAN) : headOf(S, MAN), speak: k > 0.18 && k < 0.42 ? 0.9 : 0, [handBy(facing(g, 0.2), g.H, C)]: k < 0.2 ? at3(add(mix2(g.H, B, mix(0.2, 0.62, tap)), g.d, -0.04), mix(0.6 * T, 0.98, tap)) : null, grip: 0.2}, {face: facing(g, mix(0.2, 0.75, ease((k - 0.6) / 0.25)))}),
      other: does(p.other, {speed: k > 0.62 && k < 0.95 ? 0.9 : 0, mood: k > 0.4 ? 'proud' : 'warm', look: k < 0.6 ? headOf(M, MAN) : k > 0.86 ? headOf(g.H, T) : null}, {...S, face: facing(g, -0.25 * (1 - go))}),
      more: p.more.map(m => (m.who === 'man:4' ? does(m, {speed: go > 0.02 && go < 0.98 ? 1.2 : 0, mood: k > 0.34 ? 'warm' : 'neutral', look: k > 0.24 && k < 0.6 ? headOf(g.H, T) : null}, {...M, face: facing(g, seen * (go > 0.02 ? mix(1.75, 1, ease((k - 0.42) / 0.12)) * (1 - ease((k - 0.76) / 0.2)) : 1.75))}) : m))} }, {roar: 0.45}),
  // nobody is told anything: half a step from him, and there is room for three
  'turn-place/share': done('turn-place', 2.5, (p, k, g) => { const T = tallOf(g), C = beside(g), B = placed(g), aside = ease((k - 0.12) / 0.32), mine = ease((k - 0.3) / 0.42), hers = ease((k - 0.42) / 0.42), M = add(B, g.a, 0.86 * aside), H = add(add(g.H, g.d, 0.66 * mine), g.a, -0.16 * mine), S = add(add(C, g.d, 0.66 * hers), g.a, -0.04 * hers)
    return {cam: swing(p.cam, behind(g, 1.8, 0.2, 1.14, 0.7, 0.27, 1.06, 60), k / 0.75), hero: does(p.hero, {speed: mine > 0.02 && mine < 0.98 ? 0.8 : 0, mood: k > 0.55 ? 'smile' : 'neutral', joy: 0.4 * mine, look: k < 0.3 ? headOf(M, MAN) : k > 0.75 ? headOf(S, MAN) : null, speak: k < 0.16 ? 0.7 : 0}, {...H, face: facing(g, mix(0.2, k > 0.7 ? 0.45 : 0, ease(k / 0.3)))}),
      other: does(p.other, {speed: hers > 0.02 && hers < 0.98 ? 0.8 : 0, mood: 'smile', look: k > 0.8 ? headOf(H, T) : null}, {...S, face: facing(g, 0)}), more: p.more.map(m => (m.who === 'man:4' ? does(m, {speed: aside > 0.02 && aside < 0.98 ? 0.8 : 0, mood: 'smile', look: k > 0.14 && k < 0.6 ? headOf(g.H, T) : null}, {...M, face: facing(g, -0.6 * aside * (1 - ease((k - 0.62) / 0.25)))}) : m))} }, {roar: 0.5}),

  /* his row, or his own */
  'turn-rows/his-row': done('turn-rows', 2.7, (p, k, g) => { const T = tallOf(g), u = ease(k / 0.72), a = 1.86 * u, d = -0.62 * Math.sin(Math.PI * Math.min(1, a / 1.86)), at = add(add(g.H, g.a, a), g.d, d), N = who(p, 'neighbour'), there = ease((k - 0.72) / 0.25)
    return {cam: swing(p.cam, behind(g, 2.35, 0.9, 1.05 * T, 0.4, mix(0.6, 1.5, u), 0.72 * T, 58), k / 0.36), hero: does(p.hero, {speed: k < 0.7 ? 1.3 : 0, mood: 'smile', look: null}, {...at, face: facing(g, mix(0.95, 0, there))}), more: p.more.map(m => (m.who === 'neighbour' ? does(N, {mood: 'smile', look: headOf(at, T), handL: null, handR: null, gesture: there > 0.5 ? 'thumb' : null}, {face: facing(g, mix(-0.8, 0.7, ease((k - 0.3) / 0.4)))}) : m.who === 'man:6' ? does(m, {gesture: null, mood: 'smile', look: headOf(at, T)}) : m))} }, {cue: 'step', roar: 0.35}),
  'turn-rows/with-mates': done('turn-rows', 2.5, (p, k, g) => { const T = tallOf(g), u = ease(k / 0.8), at = add(g.H, g.a, -2.05 * u)
    return {cam: swing(p.cam, behind(g, 2.3, 0.3, 1.05 * T, 0.3, -2.4, 0.76 * T, 58), k / 0.8), hero: does(p.hero, {speed: k < 0.78 ? 2 : 0, mood: 'laugh', joy: 1, celebrate: k > 0.84, look: null}, {...at, face: facing(g, mix(-0.95, -0.7, ease((k - 0.75) / 0.2)))}), more: p.more.map(m => (m.who === 'mate' ? does(m, {gesture: k > 0.7 ? 'cheer' : 'wave', look: headOf(at, T)}) : m.who.startsWith('pal:') ? does(m, {celebrate: k > 0.6, look: headOf(at, T)}) : m))} }, {cue: 'step', roar: 0.6}),

  /* an old man, and a coat on a warm night */
  // he says he is ill, and looks it
  'turn-coat/fever': done('turn-coat', 2.4, (p, k, g) => { const T = tallOf(g), q = -0.6, f = facing(g, q), brow = at3(add(g.H, {x: Math.sin(f), z: Math.cos(f)}, 0.13), 0.96 * T), e = ease((k - 0.05) / 0.3)
    return {hero: does(p.hero, {mood: 'worried', bend: 0.12 * e, handR: e > 0.5 ? brow : chestOf(g, q, mix(0.76, 0.92, e)), grip: 0.2, speak: k > 0.3 && k < 0.6 ? 0.5 : 0, look: k < 0.6 ? headOf(add(g.H, g.a, OLD_A), MAN) : null, lookDown: 0.25}), other: does(p.other, {mood: k > 0.55 ? 'laugh' : 'worried', look: null, lookDown: k > 0.55 ? 0.35 : 0}, {face: facing(g, mix(-0.3, 0.25, ease((k - 0.45) / 0.3)))}), more: p.more.map(m => (m.who === 'man:6' ? does(m, {mood: k > 0.4 ? 'surprised' : 'neutral', bend: 0, look: headOf(g.H, T)}, {...add(m, g.a, -0.28 * ease((k - 0.45) / 0.35))}) : m))} }, {roar: 0.25}),
  // one, and no more than one
  'turn-coat/one-button': done('turn-coat', 2.4, (p, k, g) => { const T = tallOf(g), q = -0.6, e = ease((k - 0.15) / 0.3), t = tugging(g, q, mix(0.03, 0.1, e), 0.74)
    return {hero: does(p.hero, {mood: k > 0.65 ? 'smile' : 'worried', look: k < 0.55 ? null : headOf(add(g.H, g.a, OLD_A), MAN), lookDown: 0.4, ...(k < 0.75 ? t : {handR: null, handL: null})}), more: p.more.map(m => (m.who === 'man:6' ? does(m, {mood: k > 0.55 ? 'smile' : 'neutral', bend: 0, look: k > 0.8 ? null : at3(g.H, 0.78 * T)}, {face: facing(g, mix(0.95, 0.1, ease((k - 0.72) / 0.28)))}) : m))} }, {roar: 0.25, marks: [{at: 0.7, cue: 'click'}]}),

  /* he cannot see it */
  // an arm under his, and he has their heads under him
  'turn-rise/hold-on': done('turn-rise', 2.5, (p, k, g) => { const T = tallOf(g), C = beside(g), e = ease((k - 0.3) / 0.35), q = mix(0.9, 0.55, e), grip1 = mix2(C, g.H, 0.26)
    return {cam: swing(p.cam, behind(g, 2.0, 0.2, 1.0 * T, 3, 0.4, 0.82 * T, 58), k / 0.8), hero: does(p.hero, {mood: e > 0.6 ? 'laugh' : 'neutral', kneel: 0.2 * ease(k / 0.2) * (1 - e), look: headOf(C, T), [handBy(facing(g, q), g.H, C)]: at3(grip1, mix(0.55, 0.66, e) * T), grip: 0.8}, {face: facing(g, q)}), other: does(p.other, {kneel: 0.32 * (1 - e), bend: 0.05, mood: e > 0.6 ? 'laugh' : 'surprised', joy: e, look: at3(add(C, g.d, 9), 0.6), lookDown: 0}, {up: 0.16 * e, face: facing(g, 0)})} }, {roar: 0.7, cue: 'swell'}),
  // his own place at the rail, and the back of a friend who has never been to one
  'turn-rise/give-place': done('turn-rise', 2.6, (p, k, g) => { const T = tallOf(g), C = beside(g), e = ease(k / 0.45), n = ease((k - 0.2) / 0.55), H = add(add(g.H, g.a, -0.12 * e), g.d, -0.62 * e), F = add(add(C, g.a, -0.5 * n), g.d, 0.22 * n)
    return {cam: swing(p.cam, behind(g, 2.4, 0.42, 1.08 * T, 3, 0.12, 0.72 * T, 58), k / 0.7), hero: does(p.hero, {speed: k < 0.4 ? 0.9 : 0, mood: 'warm', look: headOf(F, T), gesture: k > 0.7 ? 'thumb' : null}, {...H, face: facing(g, mix(0.9, 0.2, n))}), other: does(p.other, {speed: k > 0.2 && k < 0.72 ? 0.9 : 0, kneel: 0.32 * (1 - ease(k / 0.35)), bend: 0, joy: n, mood: n > 0.7 ? 'laugh' : 'surprised', look: at3(add(F, g.d, 9), 0.6), lookDown: 0}, {...F, face: facing(g, 0)}), more: p.more.map(m => (m.who === 'man:0' ? {...m, ...add(m, g.a, -0.35 * n)} : m))} }, {roar: 0.7, cue: 'swell'}),

  /* one button left */
  'turn-button/hold-breath': done('turn-button', 2.3, (p, k, g) => { const T = tallOf(g), e = ease(k / 0.35)
    return {hero: does(p.hero, {mood: 'neutral', look: null, lookDown: mix(0.5, -0.12, e), bend: -0.06 * e, ...(k < 0.6 ? tugging(g, 0.95, mix(0.12, 0.03, e)) : {handR: null, handL: null})}), other: does(p.other, {mood: 'laugh', joy: 0.8, look: k < 0.6 ? at3(g.H, 0.62 * T) : headOf(g.H, T), bend: 0.12 * ease((k - 0.5) / 0.3)})} }, {roar: 0.25}),
  'turn-button/leave-open': done('turn-button', 2.3, (p, k, g) => { const T = tallOf(g), e = ease((k - 0.1) / 0.2)
    return {hero: does(p.hero, {mood: k > 0.25 ? 'laugh' : 'surprised', joy: e, look: k > 0.3 ? headOf(beside(g), besideTall(g)) : null, lookDown: 0.4, ...(k < 0.5 ? tugging(g, 0.95, mix(0.12, 0.3, e)) : {handR: null, handL: null})}), other: does(p.other, {mood: 'laugh', joy: 1, look: at3(g.H, 0.62 * T), bend: 0.2 * ease((k - 0.25) / 0.3)})} }, {roar: 0.3, marks: [{at: 0.4, cue: 'coin'}]}),

  /* two ends of one ground */
  'turn-ends/stay-your-end': done('turn-ends', 2.3, (p, k, g) => ({cam: swing(p.cam, behind(g, 2.5, 0.33, 1.15 * tallOf(g), 7, 0.33, 0.5 * tallOf(g), 58), k / 0.9), hero: does(p.hero, {mood: 'warm', look: null, lookDown: 0.05}, {face: facing(g, mix(0.55, 0, ease(k / 0.5)))}), other: does(p.other, {mood: 'warm', look: null}, {face: facing(g, mix(-0.5, 0, ease((k - 0.2) / 0.5)))})}), {roar: 0.3}),
  // along the barrier, and one look back
  'turn-ends/cross-at-the-whistle': done('turn-ends', 2.6, (p, k, g) => { const T = tallOf(g), u = ease((k - 0.3) / 0.7), at = add(g.H, g.a, -1.9 * u), off = ease((k - 0.22) / 0.2)
    return {cam: swing(p.cam, behind(g, 2.6, 0.55, 1.1 * T, 0.6, -1.3, 0.72 * T, 58), (k - 0.1) / 0.85), hero: does(p.hero, {speed: k > 0.32 ? 1.7 : 0, mood: 'smile', look: k < 0.3 ? headOf(beside(g), besideTall(g)) : null, gesture: k < 0.28 ? 'wave' : null}, {...at, face: facing(g, mix(0.55, -1, off))}), other: does(p.other, {mood: 'warm', look: headOf(at, T), gesture: k > 0.45 ? 'wave' : null}, {face: facing(g, -0.7)})} }, {cue: 'step', roar: 0.35}),

  /* one corner of the kitchen */
  'turn-hook/kitchen-wall': done('turn-hook', 2.4, (p, k, g) => { const T = tallOf(g), M = who(p, 'mum'), r = {x: -g.d.z, z: g.d.x}, wall = at3(add(add(g.H, g.d, 2.4), g.a, -1.1), 1.7), e = ease((k - 0.45) / 0.3), c = add(add(g.H, g.d, 0.36), r, 0.12)
    return {cam: swing(p.cam, over(g, 1.2, 0.75, 1.0, add(g.H, g.d, 0.6), 1.24, g.tall ? 60 : 44), k / 0.65), thing: {id: 'stub', up: 0}, hero: does(p.hero, {mood: k > 0.6 ? 'smile' : 'neutral', look: k < 0.35 ? wall : headOf(M, MUM), speak: k > 0.12 && k < 0.5 ? 0.7 : 0, handR: at3(c, mix(0.6, 0.76, ease(k / 0.3)) * T), grip: 0.7}), more: put(p, does(M, {mood: e > 0.5 ? 'smile' : 'neutral', look: k > 0.35 && k < 0.6 ? wall : headOf(g.H, T), ...(e > 0.3 ? {handR: null, handL: null} : {})}))} }),
  // his own room, and hers stays where it was: her arms come undone
  'turn-hook/his-room': done('turn-hook', 2.4, (p, k, g) => { const T = tallOf(g), M0 = who(p, 'mum'), M = add(g.H, g.d, mix(1.65, 0.78, ease((k - 0.25) / 0.4))), e = ease((k - 0.6) / 0.25), r = {x: -g.d.z, z: g.d.x}
    return {cam: swing(p.cam, over(g, 1.2, 0.8, 1.0, add(g.H, g.d, 0.36), 1.28, g.tall ? 60 : 44), k / 0.65), thing: {id: 'stub', up: 0}, hero: does(p.hero, {mood: 'warm', look: headOf(M, MUM), handR: at3(add(g.H, g.d, 0.17), mix(0.6, 0.72, ease(k / 0.3)) * T), grip: 0.8, speak: k > 0.1 && k < 0.35 ? 0.6 : 0}), more: put(p, does(M0, {speed: k > 0.25 && k < 0.62 ? 1.1 : 0, mood: 'warm', look: headOf(g.H, T), handL: null, handR: e > 0 ? at3(add(add(g.H, g.d, 0.1), r, -0.16), mix(0.7, 0.84, e) * T) : null, grip: 0.2}, M))} }),

  /* the bench: a boy is down, and he stopped at him */
  // the top is off before anybody says a word, and he is up by the line
  'turn-bench/ready': done('turn-bench', 2.4, (p, k, g) => { const C = COACH_BENCH(g), T = tallOf(g), off = ease(k / 0.28) * (1 - ease((k - 0.36) / 0.2)), u = dir(g.H, C), go = ease((k - 0.42) / 0.45), at = add(g.H, u, 0.95 * go), f = faceTo(at, C), nod = ease((k - 0.5) / 0.2)
    return {cam: swing(p.cam, eye(g, 0.95, 0.12, 1.06, C, 1.28, 58), k / 0.6), hero: does(p.hero, {mood: k > 0.55 ? 'smile' : 'neutral', speed: go > 0.02 && go < 0.98 ? 1.3 : 0, look: at3(C, 1.62), ...(off > 0.05 ? {handR: hand(at, f, 0.16, 0.12, mix(0.62, 0.86, off) * T), handL: hand(at, f, 0.16, -0.12, mix(0.62, 0.86, off) * T), grip: 0.7} : {handR: null, handL: null})}, {...at, face: f}),
      other: does(p.other, {mood: nod > 0.5 ? 'warm' : 'neutral', lookDown: 0.1 * Math.sin(nod * Math.PI), handR: nod > 0.02 ? hand(C, p.other.face, mix(0.2, 0.42, nod), 0.16, mix(0.9, 1.22, nod)) : null, palm: true}, {face: turned(p.other.face, faceTo(C, at), 1)})} }),
  // he does not move, and it is long; then the hand calls him
  'turn-bench/patient': done('turn-bench', 2.4, (p, k, g) => { const C = COACH_BENCH(g), T = tallOf(g), call = ease((k - 0.48) / 0.16), u = dir(g.H, C), go = ease((k - 0.7) / 0.3)
    return {cam: swing(p.cam, eye(g, 0.95, 0.2, 1.06, C, 1.28, 56), k / 0.7), hero: does(p.hero, {mood: call > 0.5 ? 'smile' : 'worried', look: call > 0.3 || k < 0.12 ? at3(C, 1.62) : at3(add(g.H, u, 0.7), 0.2), speed: go > 0.02 && go < 0.98 ? 1 : 0}, {...add(g.H, u, 0.4 * go)}),
      other: does(p.other, {mood: call > 0.5 ? 'warm' : 'neutral', speak: k > 0.5 && k < 0.7 ? 0.7 : 0, handR: call > 0.02 ? hand(C, p.other.face, mix(0.2, 0.3, call), 0.22, (mix(0.8, 1.3, call) + 0.05 * Math.sin(k * 26) * call)) : null, palm: true})} }),
  /* it came faster */
  // the simple ball, first time: gone before anybody is near him
  'turn-first/clean': done('turn-first', 2.3, (p, k, g) => { const q = ease((k - 0.24) / 0.36), a = AT_FOOT(g), P = PASSER(g), b = add(P, g.d, -0.34), at = {x: mix(a.x, b.x, q), z: mix(a.z, b.z, q)}, C = COACH_LINE(g), f = p.other.face
    return {cam: swing(p.cam, eye(g, 1.5, 0.3, 1.05, spot(g, 2.2, 0.42), 0.82, 60), k / 0.45), thing: ballAt(at), hero: does(p.hero, {mood: k > 0.62 ? 'smile' : 'neutral', bend: 0.24 * ease(k / 0.2) * (1 - ease((k - 0.45) / 0.3)), look: at3(at, 0.2)}, {face: turned(p.hero.face, faceTo(g.H, P), ease(k / 0.2))}),
      other: does(p.other, {...writes(g, f, k * 2.3, k < 0.6 ? 1 : 0), mood: k > 0.7 ? 'warm' : 'neutral'}), more: put(p, does(who(p, 'boy:2'), {mood: q > 0.8 ? 'smile' : 'neutral', bend: 0.18 * q, look: at3(at, 0.2)}))} }, {marks: [{at: 0.6, cue: 'bounce'}]}),
  // round his standing foot, up over his heel: it looked so good at home
  'turn-first/loose': done('turn-first', 2.6, (p, k, g) => { const a = AT_FOOT(g), q = Math.max(0, Math.min(1, (k - 0.26) / 0.5)), to = spot(g, 2.2, -0.75), at = {x: mix(a.x, to.x, q), z: mix(a.z, to.z, q)}, up = 1.15 * 4 * q * (1 - q) * (q < 1 ? 1 : 0), C = COACH_LINE(g), shut = ease((k - 0.7) / 0.2), f = p.other.face
    return {cam: swing(p.cam, eye(g, 1.75, 0.2, 1.08, spot(g, 1.7, 0.2), 0.86, 62), k / 0.45), thing: ballAt(at, up), hero: does(p.hero, {mood: k > 0.55 ? 'worried' : 'smile', bend: 0.18, look: at3(at, 0.1 + up)}, {face: turned(p.hero.face, faceTo(g.H, to), ease((k - 0.3) / 0.35) * 0.8)}),
      other: does(p.other, {...writes(g, f, shut > 0.1 ? 0 : k * 2.6, k < 0.75 ? 1 : 0), mood: 'neutral'}, {}), more: put(p, does(who(p, 'boy:2'), {mood: 'surprised', look: at3(at, 0.1 + up)}))} }, {marks: [{at: 0.65, cue: 'bounce'}, {at: 2, cue: 'bounce'}]}),
  /* again, same run */
  // he is off before the ball, and the ball is there before him
  'turn-again/again': done('turn-again', 2.3, (p, k, g) => { const a = AT_FOOT(g), end = spot(g, 4.0, 0.72), q = ease((k - 0.22) / 0.58), at = {x: mix(a.x, end.x, q), z: mix(a.z, end.z, q)}, go = ease((k - 0.05) / 0.85), M = {x: mix(p.other.x, spot(g, 3.6, 0.9).x, go), z: mix(p.other.z, spot(g, 3.6, 0.9).z, go)}, run = faceTo(p.other, spot(g, 3.6, 0.9))
    return {cam: swing(p.cam, eye(g, 1.5, 0.34, 1.06, spot(g, 2.8, 0.5), 0.85, 58), k / 0.5), thing: ballAt(at), hero: does(p.hero, {mood: 'smile', bend: 0.2 * ease(k / 0.18) * (1 - ease((k - 0.4) / 0.3)), look: at3(at, 0.2), gesture: null}), other: does(p.other, {speed: go < 0.97 ? 2.2 : 0, mood: 'laugh', look: at3(at, 0.2), handR: null}, {...M, face: turned(p.other.face, run, ease(k / 0.25))})} }, {marks: [{at: 0.55, cue: 'bounce'}]}),
  // everybody looks where the friend is running, and it goes the other way
  'turn-again/switch': done('turn-again', 2.3, (p, k, g) => { const a = AT_FOOT(g), B = FAR_BOY(g), end = add(B, dir(B, g.H), 0.34), q = ease((k - 0.24) / 0.5), at = {x: mix(a.x, end.x, q), z: mix(a.z, end.z, q)}, T = tallOf(g)
    return {cam: swing(p.cam, eye(g, 1.55, 0.62, 1.06, spot(g, 2.6, -0.02), 0.85, 58), k / 0.5), thing: ballAt(at), hero: does(p.hero, {mood: 'smile', bend: 0.2 * ease(k / 0.2) * (1 - ease((k - 0.42) / 0.3)), look: at3(at, 0.2)}, {face: turned(p.hero.face, faceTo(g.H, B), ease(k / 0.25))}),
      other: does(p.other, {mood: q > 0.4 ? 'surprised' : 'laugh', look: q > 0.2 ? at3(B, 0.6) : at3(g.H, 0.9 * T), handR: null, gesture: k > 0.6 ? 'shrug' : null}), more: put(p, does(who(p, 'boy:3'), {mood: q > 0.8 ? 'smile' : 'surprised', bend: 0.2 * q, look: at3(at, 0.2)}))} }, {marks: [{at: 0.6, cue: 'bounce'}]}),
  /* one step away */
  // he gives him nothing to go round: a step back, and another, and the other one has to turn
  'turn-stop/held': done('turn-stop', 2.5, (p, k, g) => { const back1 = ease(k / 0.5), at = add(g.H, g.d, -0.42 * back1), fake = 0.4 * Math.sin(Math.min(1, k / 0.5) * Math.PI), away = ease((k - 0.52) / 0.45), M = spot(g, mix(1.62, 2.5, away), 0.18 + fake * 0.6), b0 = HIS_BALL(g), b = {x: mix(b0.x + g.a.x * fake * 0.7, spot(g, 3.0, 0.3).x, away), z: mix(b0.z + g.a.z * fake * 0.7, spot(g, 3.0, 0.3).z, away)}, turn = Math.PI * ease((k - 0.5) / 0.3)
    return {cam: swing(p.cam, eye(g, 1.95, 0.5, 1.05, spot(g, 1.6, 0.2), 0.72, 58), k / 0.5), thing: ballAt(b), hero: does(p.hero, {mood: away > 0.5 ? 'smile' : 'neutral', bend: 0.24 * (1 - 0.6 * away), speed: back1 < 0.95 ? 0.7 : 0, look: at3(b, 0.2)}, {...at}),
      other: does(p.other, {speed: away > 0.02 && away < 0.97 ? 1.6 : 0, mood: k > 0.45 ? 'worried' : 'smile', bend: 0.24 * (1 - away), look: null, lookDown: 0.3}, {...M, face: p.other.face + turn})} }, {marks: [{at: 0.6, cue: 'bounce'}, {at: 1.4, cue: 'bounce'}]}),
  // down on the grass, one leg out: it comes away, to nobody
  'turn-stop/chance': done('turn-stop', 2.4, (p, k, g) => { const down = ease(k / 0.24), slide = ease(k / 0.42), at = add(g.H, dir(g.H, HIS_BALL(g)), 0.42 * slide), q = ease((k - 0.24) / 0.6), b0 = HIS_BALL(g), end = spot(g, 2.3, -0.8), b = {x: mix(b0.x, end.x, q), z: mix(b0.z, end.z, q)}, over1 = ease((k - 0.3) / 0.5), M = spot(g, 1.62, 0.18 + 0.75 * over1)
    return {cam: swing(p.cam, eye(g, 1.9, 0.2, 0.98, spot(g, 1.4, 0.1), 0.6, 62), k / 0.5), thing: ballAt(b, 0.12 * Math.sin(q * Math.PI)), hero: does(p.hero, {mood: 'worried', kneel: down, bend: 0.4 * down, look: at3(b, 0.1), handL: at3(spot(g, 0.32, -0.3), 0.06), grip: 0}, {...at, face: turned(p.hero.face, faceTo(at, end), 0.6 * q)}),
      other: does(p.other, {mood: 'surprised', speed: over1 > 0.02 && over1 < 0.97 ? 1.2 : 0, joy: 0.2, bend: 0.1, look: at3(b, 0.2)}, {...M, face: turned(p.other.face, faceTo(M, end), 0.8 * q)})} }, {marks: [{at: 0.3, cue: 'thud'}, {at: 1.1, cue: 'bounce'}]}),
  /* a loan */
  // over it goes; the hand that takes it is slower than it has to be
  'turn-loan/loan': done('turn-loan', 2.5, (p, k, g) => { const E = KITMAN(g), T = tallOf(g), m0 = p.other, f = m0.face, out = ease(k / 0.34), his = k > 0.46, kept = ease((k - 0.5) / 0.35), hers = (r: number) => hand(E, f, mix(0.44, 0.24, kept), r, mix(0.72 * T, 1.12, kept))
    return {cam: swing(p.cam, eye(g, 1.2, 0.72, 1.03, spot(g, 0.72, 0.06), 1.22, 58), k / 0.5), thing: {id: 'shirt', up: 0, of: his ? 'other' : 'hero'}, hero: does(p.hero, {mood: kept > 0.5 ? 'warm' : 'neutral', look: at3(his ? E : spot(g, 0.5, 0.05), his ? 1.6 : 1.1), ...(his ? {handR: null, handL: null} : shirtHeld(g, mix(0.66, 0.72, out), mix(0.24, 0.44, out)))}),
      other: does(m0, {mood: 'warm', look: kept > 0.6 ? at3(g.H, 0.92 * T) : at3(spot(g, 0.6, 0.06), 1.1), lookDown: 0, handR: hers(0.1), handL: k > 0.3 ? hers(-0.1) : null, grip: his ? 0.6 : 0.1, palm: false})} }),
  // he does not let go of it, and he asks with his face; the other one looks at the shirt a long time
  'turn-loan/keep': done('turn-loan', 2.5, (p, k, g) => { const E = KITMAN(g), T = tallOf(g), m0 = p.other, near = ease(k / 0.35), low = ease((k - 0.25) / 0.3), up = ease((k - 0.74) / 0.2)
    return {cam: swing(p.cam, eye(g, 1.05, 0.68, 1.03, spot(g, 0.85, 0.08), 1.28, 56), k / 0.5), thing: {id: 'shirt', up: 0}, hero: does(p.hero, {mood: up > 0.5 ? 'smile' : 'worried', look: at3(E, 1.62), ...shirtHeld(g, mix(0.66, 0.74, near), mix(0.24, 0.17, near))}),
      other: does(m0, {mood: up > 0.4 ? 'warm' : 'neutral', look: up > 0.3 ? at3(g.H, 0.92 * T) : at3(spot(g, 0.2, 0), 1.2), handR: low > 0.6 ? null : m0.pose.handR ?? null, palm: low <= 0.6, gesture: up > 0.2 ? 'shrug' : null})} }),
  /* the folder with his name on it */
  // what came after is not in it: it is shut, and for the first time he is listened to
  'turn-folder/after': done('turn-folder', 2.6, (p, k, g) => { const P = ASKER(g), T = tallOf(g), shut = ease((k - 0.12) / 0.3), f = faceTo(g.H, P), t = k * 2.6, on = ease(k / 0.2)
    return {cam: swing(p.cam, eye(g, 1.2, 0.74, 1.0, spot(g, 0.62, 0.08), 1.3, 58), k / 0.6), thing: {id: 'book', up: 0, of: 'other'}, hero: does(p.hero, {mood: 'warm', speak: k > 0.12 ? 0.7 : 0, look: at3(P, 1.6), handR: hand(g.H, f, 0.32, 0.18, mix(0.52, 0.66 + 0.03 * Math.sin(t * 5), on) * T), palm: true}),
      other: does(p.other, {mood: k > 0.5 ? 'warm' : 'neutral', speak: 0, bend: 0.06 * shut, look: at3(g.H, 0.92 * T), ...folder(g, mix(0.15, 1, shut))})} }, {cue: 'page'}),
  // he puts a finger on the line of it that nobody asked him about
  'turn-folder/before': done('turn-folder', 2.6, (p, k, g) => { const P = ASKER(g), T = tallOf(g), f = faceTo(g.H, P), e = ease((k - 0.08) / 0.32), on = spot(g, 0.86, 0.06), low = ease((k - 0.2) / 0.25), up = ease((k - 0.74) / 0.18)
    return {cam: swing(p.cam, eye(g, 1.05, 0.7, 1.0, spot(g, 0.82, 0.08), 1.24, 56), k / 0.6), thing: {id: 'book', up: 0, of: 'other'}, hero: does(p.hero, {mood: 'neutral', bend: 0.12 * e, speak: k > 0.45 && k < 0.85 ? 0.6 : 0, look: at3(on, 1.12), handR: (h => ({x: mix(h.x, on.x, e), y: mix(h.y, 1.16, e), z: mix(h.z, on.z, e)}))(hand(g.H, f, 0.2, 0.16, 0.55 * T)), grip: 0.7}),
      other: does(p.other, {speak: 0, mood: up > 0.5 ? 'surprised' : 'neutral', bend: 0.1 * low * (1 - up), look: up > 0.5 ? at3(g.H, 0.92 * T) : low > 0.4 ? at3(on, 1.1) : at3(g.H, 0.92 * T), ...folder(g, 0.15 * (1 - low))})} }),
  /* his coins, and Mum beside him */
  // this one is his, that one is hers: he shows both of them which
  'turn-bank/honest': done('turn-bank', 2.7, (p, k, g) => { const T = tallOf(g), M = MUM_BY(g), R = RAFI(g), c = palmful(g), mine = ease(k / 0.22), hers = ease((k - 0.45) / 0.25), toM = hand(g.H, faceTo(g.H, M), 0.4, 0, 0.78 * T), toR = hand(g.H, faceTo(g.H, R), 0.42, 0.02, 0.8 * T)
    const h = {x: mix(mix(c.x, toR.x, mine), toM.x, hers), y: mix(mix(c.y, toR.y, mine), toM.y, hers), z: mix(mix(c.z, toR.z, mine), toM.z, hers)}
    return {cam: toBoth(p, g, k), thing: {id: 'coin', up: 0, at: {...h, y: h.y + 0.03}}, hero: does(p.hero, {mood: hers > 0.5 ? 'warm' : 'neutral', bend: 0.02, speak: k > 0.1 && k < 0.75 ? 0.6 : 0, look: hers > 0.5 ? at3(M, 1.5) : at3(R, 1.5), handR: h, handL: null, palm: false, grip: 0.8}, {face: round(faceTo(g.H, R), faceTo(g.H, M), 0.35 + 0.35 * hers)}),
      other: does(p.other, {look: hers > 0.5 ? at3(M, 1.5) : h}), more: put(p, does(who(p, 'mum'), {mood: k > 0.7 ? 'warm' : 'surprised', look: hers > 0.3 ? h : at3(R, 1.5), bend: 0.08 * hers}))} }),
  // his fist shuts on them, and up it goes as if it were full
  'turn-bank/bluff': done('turn-bank', 2.5, (p, k, g) => { const T = tallOf(g), R = RAFI(g), c = palmful(g), up = ease((k - 0.16) / 0.26), to = hand(g.H, faceTo(g.H, R), 0.36, 0.02, 0.93 * T), h = {x: mix(c.x, to.x, up), y: mix(c.y, to.y, up) + 0.02 * Math.sin(k * 40) * (k > 0.45 && k < 0.8 ? 1 : 0), z: mix(c.z, to.z, up)}
    return {cam: toBoth(p, g, k), thing: k < 0.1 ? p.thing : null, hero: does(p.hero, {mood: 'smile', joy: 0.6 * up, bend: 0, look: at3(R, 1.55), handR: h, handL: null, palm: false, grip: 1}, {face: round(p.hero.face, faceTo(g.H, R), ease(k / 0.2))}),
      other: does(p.other, {mood: k > 0.55 ? 'smile' : 'surprised', look: up > 0.5 ? h : at3(g.H, 0.9 * T), bend: 0.05}), more: put(p, does(who(p, 'mum'), {mood: k > 0.4 ? 'warm' : 'surprised', look: k > 0.5 ? at3(R, 1.55) : h}))} }, {marks: [{at: 0.2, cue: 'coins'}, {at: 1.3, cue: 'coins'}]}),
  // he asks her, and one more comes down into his palm
  'turn-bank/ask': done('turn-bank', 2.8, (p, k, g) => { const T = tallOf(g), M = MUM_BY(g), f = faceTo(g.H, M), give = ease((k - 0.38) / 0.26), out = ease(k / 0.24), c = palmful(g), my = hand(g.H, f, 0.3, 0, 0.66 * T), h = {x: mix(c.x, my.x, out), y: mix(c.y, my.y, out), z: mix(c.z, my.z, out)}, from = hand(M, faceTo(M, g.H), 0.16, 0.12, 0.98), drop = {x: mix(from.x, h.x, give), y: mix(from.y, h.y + 0.09, give), z: mix(from.z, h.z, give)}, let1 = ease((k - 0.66) / 0.08)
    return {cam: atCounter(p, g, k), thing: k > 0.14 && k < 0.36 ? null : {id: 'coin', up: 0, at: k < 0.2 ? {...h, y: h.y + 0.035} : {...drop, y: mix(drop.y, h.y + 0.035, let1)}}, hero: does(p.hero, {mood: let1 > 0.5 ? 'smile' : 'neutral', bend: 0, speak: k > 0.08 && k < 0.3 ? 0.6 : 0, look: give > 0.6 ? {...h} : at3(M, 1.55), handR: h, handL: null, palm: true}, {face: round(p.hero.face, f, ease(k / 0.25))}),
      other: does(p.other, {mood: 'warm', look: give > 0.3 ? h : at3(M, 1.5)}), more: put(p, does(who(p, 'mum'), {mood: 'warm', bend: 0.14 * give, look: give > 0.2 ? h : at3(g.H, 0.9 * T), handR: k > 0.28 ? {...drop, y: drop.y + 0.03 + 0.05 * let1} : null, grip: 0.7}))} }, {marks: [{at: 1.95, cue: 'coins'}]}),

  /* two coats for a goal */
  // low, between the coats, before the one in goal is down
  'turn-coats/win': done('turn-coats', 2.6, (p, k, g) => { const T = tallOf(g), t = k * 2.6, back = ease(t / 0.45) * (1 - ease((t - 0.45) / 0.35)), at = spot(g, 0.04 - 0.35 * back + 0.12 * ease((t - 0.8) / 0.3), 0), fly = Math.max(0, Math.min(1, (t - 0.84) / 0.5)), in1 = spot(g, 3.75, -0.55), B = AT_HIS(g), ball = {x: mix(B.x, in1.x, fly), z: mix(B.z, in1.z, fly)}, won = ease((t - 1.45) / 0.4), dive = ease((t - 0.95) / 0.35), K = keeper(g, {}, -0.28 * dive)
    return {thing: coats(g, ball, 0.16 * Math.sin(Math.PI * fly)), cam: swing(p.cam, eye(g, 1.7, 0.42, 1.1, GOAL(g), 0.5, 60), k / 0.3), hero: does(p.hero, {mood: won > 0.2 ? 'smile' : 'neutral', joy: won, celebrate: won > 0.4, speed: t < 0.8 ? 1.2 : 0, look: at3(fly > 0 ? ball : B, 0.2)}, {...at, face: round(p.hero.face, Math.atan2(g.d.x, g.d.z), ease(k / 0.15))}),
      more: p.more.map(m => (m.who === 'boy:1' ? does(K, {bend: 0.22 + 0.3 * dive, mood: won > 0.3 ? 'worried' as const : 'surprised' as const, look: at3(ball, 0.15), handR: at3(spot(g, 3.05, -0.62), mix(0.62, 0.3, dive) * T), handL: null}) : m.who === 'boy:2' ? does(m, {joy: 0.4 + 0.6 * won, mood: 'smile', look: at3(ball, 0.2), celebrate: won > 0.5}) : does(m, {look: at3(ball, 0.2)})))} }, {marks: [{at: 0.84, cue: 'kick'}]}),
  // the ball goes to the two nobody picked, and one of them puts a foot on it
  'turn-coats/outside': done('turn-coats', 2.7, (p, k, g) => { const T = tallOf(g), O = outside(g, 0), t = k * 2.7, roll = Math.max(0, Math.min(1, (t - 0.55) / 0.95)), B = AT_HIS(g), end = add(O, dir(O, g.H), 0.34), q = 1 - (1 - roll) ** 1.6, ball = {x: mix(B.x, end.x, q), z: mix(B.z, end.z, q)}, got = ease((t - 1.5) / 0.35)
    return {thing: coats(g, ball), hero: does(p.hero, {mood: 'smile', look: at3(got > 0.3 ? O : ball, got > 0.3 ? 0.9 * T : 0.15), handR: k > 0.62 ? at3(add(add(g.H, dir(g.H, O), 0.4), g.a, -0.05), 0.82 * T) : null, palm: true}, {face: round(p.hero.face, faceTo(g.H, O), ease(k / 0.2))}),
      more: p.more.map(m => (m.who === 'boy:3' ? does(m, {mood: got > 0.2 ? 'smile' : 'surprised', joy: 0.7 * got, lookDown: 0, look: got > 0.5 ? at3(g.H, 0.9 * T) : at3(ball, 0.15)}, {face: faceTo(O, g.H)}) : m.who === 'boy:4' ? does(m, {mood: got > 0.4 ? 'smile' : 'surprised', joy: 0.5 * got, lookDown: 0, look: at3(ball, 0.15)}, {face: faceTo(m, g.H)}) : does(m, {mood: 'surprised', look: at3(ball, 0.15)})))} }, {marks: [{at: 0.55, cue: 'kick'}]}),
  // he steps off it, one arm up: they play, he counts
  'turn-coats/judge': done('turn-coats', 2.6, (p, k, g) => { const T = tallOf(g), st = ease((k - 0.08) / 0.4), at = spot(g, 0.5 * st, -0.5 * st), up = ease((k - 0.45) / 0.22), C = caller(g, {}), B = AT_HIS(g), end = add(C, dir(C, g.H), 0.36), r = ease((k - 0.5) / 0.4), ball = {x: mix(B.x, end.x, r), z: mix(B.z, end.z, r)}, f = Math.atan2(g.d.x, g.d.z)
    return {thing: coats(g, ball), cam: swing(p.cam, eye(g, 2.0, 0.35, 1.12, spot(g, 2.2, -0.26), 0.62, 62), k / 0.5), hero: does(p.hero, {mood: 'neutral', speed: k > 0.08 && k < 0.46 ? 1 : 0, speak: k > 0.6 && k < 0.85 ? 0.8 : 0, look: at3(GOAL(g), 0.8), handR: up > 0.05 ? hand(at, f, 0.06, 0.16, mix(0.7, 1.24, up) * T) : null, grip: 0.8}, {...at, face: round(p.hero.face, f, ease(k / 0.3))}),
      more: p.more.map(m => (m.who === 'boy:2' ? does(m, {look: at3(ball, 0.2), mood: 'smile', handR: null, joy: 0.5}) : m.who === 'boy:1' ? does(m, {look: at3(ball, 0.2)}) : does(m, {mood: up > 0.5 ? 'warm' : 'neutral', lookDown: 0, look: at3(at, 0.95 * T)})))} }, {marks: [{at: 1.6, cue: 'whistle'}]}),

  /* the man on the paper */
  // one step, and he takes the paper down from between them
  'turn-laugh/stand-by-him': done('turn-laugh', 2.5, (p, k, g) => { const T = tallOf(g), step = ease((k - 0.06) / 0.3), down = ease((k - 0.42) / 0.26), at = spot(g, 0.42 * step, 0), up = mix(0.75, 0, down), c = paperUp(g, up)
    return {thing: paper(g, up), cam: swing(p.cam, eye(g, 1.0, 0.66, 1.04, LAUGHER(g), 0.84 * T, 58), k / 0.55), hero: does(p.hero, {mood: 'neutral', bend: 0, speed: k > 0.06 && k < 0.34 ? 0.9 : 0, look: at3(LAUGHER(g), 0.93 * T), handR: step > 0.6 ? {x: c.x, y: c.y + 0.1, z: c.z} : null, grip: 0.7}, {...at, face: faceTo(at, LAUGHER(g))}),
      more: [does(laugher(g, up), {mood: k > 0.4 ? 'worried' : 'surprised', joy: 0, look: k > 0.5 ? at3(at, 0.93 * T) : c}), ...lookers(g, 1, 'surprised')]} }, {marks: [{at: 1.15, cue: 'page'}]}),
  // on the one hand, and on the other
  'turn-laugh/the-man-not-the-job': done('turn-laugh', 2.7, (p, k, g) => { const T = tallOf(g), f = faceTo(g.H, LAUGHER(g)), a1 = ease((k - 0.1) / 0.2), b1 = ease((k - 0.45) / 0.2)
    return {thing: paper(g, 0.75 - 0.35 * b1), cam: swing(p.cam, eye(g, 1.05, 0.72, 1.04, spot(g, 0.8, 0), 0.8 * T, 58), k / 0.5), hero: does(p.hero, {mood: 'neutral', speak: 0.7 * (k > 0.1 && k < 0.8 ? 1 : 0), look: at3(LAUGHER(g), 0.92 * T), handR: hand(g.H, f, 0.3, 0.24, mix(0.5, 0.78 - 0.14 * b1, a1) * T), handL: b1 > 0.05 ? hand(g.H, f, 0.3, -0.24, mix(0.5, 0.7, b1) * T) : null, palm: true}),
      more: [does(laugher(g, 0.75 - 0.35 * b1), {mood: k > 0.6 ? 'neutral' : 'surprised', joy: 0}), ...lookers(g, 1, k > 0.6 ? 'warm' : 'neutral')]} }),
  // it is said, and he does not like the sound of it
  'turn-laugh/say-it': done('turn-laugh', 2.7, (p, k, g) => { const T = tallOf(g), said = ease((k - 0.55) / 0.2), L = LAUGHER(g)
    return {thing: paper(g, 0.75 - 0.6 * said), cam: swing(p.cam, eye(g, 1.15, 0.72, 1.04, spot(g, 0.6, 0.12), 0.82 * T, 60), (k - 0.25) / 0.5), hero: does(p.hero, {mood: 'worried', speak: k > 0.12 && k < 0.5 ? 0.6 : 0, lookDown: 0.45 * said, look: said > 0.4 ? at3(spot(g, 0.5, 0.1), 0.25 * T) : at3(L, 0.92 * T), gesture: said > 0.3 ? 'shrug' : null}),
      more: [does(laugher(g, 0.75 - 0.6 * said), {mood: said > 0.2 ? 'surprised' : 'smile', joy: 0}), ...lookers(g, 1, said > 0.3 ? 'surprised' : 'neutral')]} }),

  /* the box, and two empty hands */
  // held close, and a hand on a shoulder: all of it will be shown
  // a goal is asked for, and shouted back over the shoulder
  'turn-away/a-goal': done('turn-away', 2.6, (p, k, g) => { const T = tallOf(g), N = TAKES(g), n = who(p, 'neighbour'), up = ease((k - 0.05) / 0.2) * (1 - ease((k - 0.6) / 0.25)), wave = ease((k - 0.42) / 0.18)
    return {hero: {...p.hero, face: faceTo(g.H, N), pose: {mood: 'laugh', joy: 0.7 * up, speak: k > 0.1 && k < 0.42 ? 0.9 : 0, look: at3(N, 1.5)}}, other: {...p.other, pose: {...p.other.pose, mood: k > 0.3 ? 'smile' : 'warm', look: at3(g.H, 0.95 * T)}}, more: [{...n, face: faceTo(N, g.H), pose: {mood: 'laugh', joy: 0.6, look: at3(g.H, 0.95 * T), handR: n.pose.handR, grip: 0.7, handL: at3({x: N.x + g.a.x * 0.3, z: N.z + g.a.z * 0.3}, mix(0.9, 1.72 + 0.05 * Math.sin(k * 20), wave)), speak: k > 0.5 && k < 0.85 ? 0.8 : 0}}]} }),
  // why: he looks from the ticket to his father, and his father has no answer to give standing up
  'turn-away/why': done('turn-away', 2.7, (p, k, g) => { const T = tallOf(g), D = GIVES(g), low = ease((k - 0.35) / 0.4)
    return {hero: {...p.hero, face: faceTo(g.H, D), pose: {mood: 'worried', speak: k > 0.05 && k < 0.35 ? 0.7 : 0, look: at3(D, mix(1.6, 1.15, low))}}, other: {...p.other, face: faceTo(D, g.H), pose: {mood: 'warm', kneel: low, look: at3(g.H, 0.93 * T)}}, more: p.more} }),
  'turn-box/keep-all': done('turn-box', 2.6, (p, k, g) => { const T = tallOf(g), P = PAL(g), near = ease((k - 0.05) / 0.3), reach = ease((k - 0.38) / 0.28), b = boxAt(g, mix(0.6, 0.62, near), mix(0.27, 0.2, near)), h = boxHeld(g, mix(0.6, 0.62, near), mix(0.27, 0.2, near)), R = nearHand(g), to = {x: P.x + g.a.x * 0.17 - g.d.x * 0.05, y: 0.78 * T, z: P.z + g.a.z * 0.17 - g.d.z * 0.05}, own = R ? h.handR! : h.handL!, m = {x: mix(own.x, to.x, reach), y: mix(own.y, to.y, reach) + 0.05 * Math.sin(Math.PI * reach), z: mix(own.z, to.z, reach)}
    return {cam: overBox(p, g, k), thing: {id: 'box', up: 0, at: b}, hero: does(p.hero, {mood: 'warm', speak: k > 0.3 && k < 0.7 ? 0.5 : 0, look: at3(P, 0.92 * T), ...h, ...(R ? {handR: m} : {handL: m})}), other: does(p.other, {mood: reach > 0.6 ? 'smile' : 'warm', lookDown: 0, bend: 0, look: at3(g.H, 0.92 * T), handR: k < 0.4 ? p.other.pose.handR ?? null : null, handL: k < 0.4 ? p.other.pose.handL ?? null : null})} }),
  // something of his comes out of it, and it is not his any more
  'turn-box/give-one': done('turn-box', 2.8, (p, k, g) => { const T = tallOf(g), P = PAL(g), b = boxAt(g), h = boxHeld(g), dip = ease((k - 0.05) / 0.18), out = ease((k - 0.26) / 0.18), go = ease((k - 0.46) / 0.24), R = nearHand(g), own = R ? h.handR! : h.handL!, into = {x: b.x, y: b.y + 0.1, z: b.z}, over1 = {x: b.x + g.d.x * 0.06, y: b.y + 0.24, z: b.z + g.d.z * 0.06}, th = at3(add(P, g.d, -0.3), 0.66 * T)
    const c = {x: mix(mix(into.x, over1.x, out), th.x, go), y: mix(mix(into.y, over1.y, out), th.y, go), z: mix(mix(into.z, over1.z, out), th.z, go)}, m = {x: mix(own.x, c.x - g.d.x * 0.05 * dip, dip), y: mix(own.y, c.y, dip), z: mix(own.z, c.z - g.d.z * 0.05 * dip, dip)}, left = ease((k - 0.76) / 0.14), mm = {x: mix(m.x, own.x, left), y: mix(m.y, own.y, left), z: mix(m.z, own.z, left)}, both1 = {handR: at3(add({x: c.x, z: c.z}, g.a, handOn(g) ? -0.05 : 0.05), c.y - 0.03), handL: at3(add({x: c.x, z: c.z}, g.a, handOn(g) ? 0.05 : -0.05), c.y - 0.03)}
    return {cam: overBox(p, g, k), thing: {id: 'box', up: 0, at: b, ...(k > 0.12 ? {also: {id: 'photo' as const, up: 0, at: c}} : {})}, hero: does(p.hero, {mood: 'warm', bend: 0.1 * dip * (1 - go), look: go > 0.6 ? at3(P, 0.92 * T) : c, ...h, ...(R ? {handR: mm} : {handL: mm})}), other: does(p.other, {mood: go > 0.7 ? 'smile' : 'surprised', joy: 0.5 * left, lookDown: 0, bend: 0, look: k > 0.9 ? at3(g.H, 0.92 * T) : c, ...(go > 0.6 ? {...both1, palm: false, grip: 0.6} : {})})} }, {cue: 'page'}),

  /* the hat that came forward */
  // it is in his two hands, and there is nobody to thank but everybody
  'turn-hatful/take-it': done('turn-hatful', 2.7, (p, k, g) => { const T = tallOf(g), f = Math.atan2(g.d.x, g.d.z), from = hatWay(g, 1), low = ease((k - 0.08) / 0.38), to = hand(g.H, f, 0.27, 0, 0.72 * T), h = {x: mix(from.x, to.x, low), y: mix(from.y, to.y, low), z: mix(from.z, to.z, low)}, got = ease(k / 0.14), up = low > 0.8, sweep = mix(-0.5, 0.5, ease((k - 0.5) / 0.45))
    return {thing: hatful(h), cam: swing(p.cam, eye(g, 1.2, 0.6, 1.04, spot(g, 0.8, 0.02), 0.86 * T, 60), k / 0.5), hero: does(p.hero, {mood: up ? 'warm' : 'surprised', look: up ? at3(spot(g, 2.4, sweep), 0.94 * T) : h, bend: 0, handR: got > 0.3 ? hand({x: h.x, z: h.z}, f, -0.02, 0.15, h.y - 0.05) : null, handL: got > 0.3 ? hand({x: h.x, z: h.z}, f, -0.02, -0.15, h.y - 0.05) : null, grip: 0.6}), more: crowdOf(g, h, 1 - low)} }, {marks: [{at: 1.15, cue: 'coins'}]}),
  // back it goes, the way it came, and the voice he has is in his pocket
  'turn-hatful/radio': done('turn-hatful', 2.8, (p, k, g) => { const T = tallOf(g), f = Math.atan2(g.d.x, g.d.z), a0 = hatWay(g, 1), touch = ease(k / 0.16), off = ease((k - 0.2) / 0.3), b0 = hatWay(g, 1 - 0.26 * off), h = {x: b0.x, y: b0.y, z: b0.z}, rad = ease((k - 0.52) / 0.28), R = nearHand(g) ? 1 : -1, ear = {x: g.H.x + g.a.x * 0.13 + g.d.x * 0.05, y: 0.93 * T, z: g.H.z + g.a.z * 0.13 + g.d.z * 0.05}, low = hand(g.H, f, 0.1, 0.2 * R, 0.5 * T), r = {x: mix(low.x, ear.x, rad), y: mix(low.y, ear.y, rad), z: mix(low.z, ear.z, rad)}, push = touch > 0.3 && off < 0.35
    return {thing: {...hatful(h), ...(rad > 0.02 ? {also: {id: 'radio' as const, up: 0, at: r}} : {})}, cam: swing(p.cam, eye(g, 1.2, 0.66, 1.02, spot(g, 0.7, 0.05), 0.9 * T, 60), k / 0.6), hero: does(p.hero, {mood: rad > 0.5 ? 'neutral' : 'warm', look: rad > 0.3 ? at3(spot(g, 1.5, -0.3), 0.8 * T) : h, bend: 0, handR: push ? hand({x: a0.x, z: a0.z}, f, -0.02, 0.14, h.y - 0.05) : R > 0 && rad > 0.02 ? r : null, handL: push ? hand({x: a0.x, z: a0.z}, f, -0.02, -0.14, h.y - 0.05) : R < 0 && rad > 0.02 ? r : null, grip: 0.7}), more: crowdOf(g, h, 1, off > 0.5 ? 'worried' : 'warm')} }, {marks: [{at: 0.7, cue: 'coins'}, {at: 1.9, cue: 'static'}]}),

  /* his size, and not enough */
  // the crate comes up off the ground, and it is an afternoon's work
  'turn-size/work': done('turn-size', 2.7, (p, k, g) => { const T = tallOf(g), C = CRATE(g), turn = ease(k / 0.2), down = ease((k - 0.12) / 0.2) * (1 - ease((k - 0.42) / 0.24)), lift = ease((k - 0.42) / 0.26), at = spot(g, 0.42 * turn, 0.27 * turn), f = faceTo(at, C), up = hand(at, f, 0.3, 0, 0.56 * T), b = {x: mix(C.x, up.x, lift), y: mix(0.09, up.y, lift), z: mix(C.z, up.z, lift)}, on = k > 0.3
    return {cam: swing(p.cam, eye(g, 1.5, 0.3, 1.12, spot(g, 0.9, 0.25), 0.8, 60), k / 0.5), thing: k < 0.32 ? {id: 'kit', up: 0, of: 'other', also: crateAt(g)} : {id: 'box', up: 0, at: b}, hero: does(p.hero, {speed: k > 0.02 && k < 0.18 ? 1 : 0, mood: lift > 0.8 ? 'smile' : 'neutral', palm: false, bend: 0.62 * down, kneel: 0.45 * down, look: lift > 0.8 ? at3(SELLER(g), 1.5) : at3(C, 0.1), handR: on ? hand(b, f, -0.02, 0.14, b.y) : null, handL: on ? hand(b, f, -0.02, -0.14, b.y) : null, grip: 0.6}, {...at, face: round(p.hero.face, f, turn)}),
      other: does(p.other, {mood: lift > 0.5 ? 'smile' : 'warm', look: on ? b : at3(g.H, 0.9 * T), ...(k < 0.32 ? showsIt(g, 1 - ease(k / 0.3)) : {handR: null, handL: null})})} }, {cue: 'step'}),
  // somebody from behind puts a note on the coins, and it is only half a secret
  'turn-size/gift': done('turn-size', 2.8, (p, k, g) => { const T = tallOf(g), c = inPalm(g), come = ease(k / 0.42), M = spot(g, mix(-2.2, 0.3, come), mix(-0.9, -0.68, come)), f = faceTo(M, k < 0.3 ? spot(g, 0.6, -0.6) : g.H), give = ease((k - 0.42) / 0.24), from = hand(M, faceTo(M, g.H), 0.22, 0, 0.62 * T), n = {x: mix(from.x, c.x, give), y: mix(from.y, c.y + 0.07, give), z: mix(from.z, c.z, give)}, let1 = ease((k - 0.74) / 0.12)
    return {cam: swing(p.cam, eye(g, 1.45, 0.62, 1.1, spot(g, 0.65, -0.22), 0.92, 60), k / 0.5), thing: {id: 'kit', up: 0, of: 'other', also: {...crateAt(g), also: k > 0.4 ? {id: 'note', up: 0, at: n} : coinAt(c)}}, hero: does(p.hero, {mood: give > 0.7 ? 'smile' : 'surprised', bend: 0, look: k > 0.7 ? at3(M, 0.92 * T) : k > 0.35 ? n : at3(SELLER(g), 1.4), handR: c, palm: true}, {face: round(p.hero.face, faceTo(g.H, M), 0.35 * ease((k - 0.35) / 0.25))}),
      other: does(p.other, {mood: k > 0.6 ? 'smile' : 'warm', look: k > 0.35 ? n : at3(g.H, 0.9 * T), ...showsIt(g, 1)}), more: [{who: 'mate', ...M, face: f, pose: {mood: 'smile', speed: k < 0.4 ? 2.2 : 0, look: k < 0.7 ? at3(c, c.y) : at3(g.H, 0.92 * T), handR: k > 0.36 ? {x: mix(n.x, from.x, let1), y: mix(n.y + 0.03, from.y, let1), z: mix(n.z, from.z, let1)} : null, grip: 0.6}}]} }, {marks: [{at: 1.9, cue: 'page'}]}),
  // his fingers shut on it, it goes into his pocket, and the shirt goes back
  'turn-size/keep': done('turn-size', 2.5, (p, k, g) => { const T = tallOf(g), c = inPalm(g), f = faceTo(g.H, SELLER(g)), shut = k > 0.18, pk = hand(g.H, f, 0.04, 0.19, 0.47 * T), low = ease((k - 0.28) / 0.34), h = {x: mix(c.x, pk.x, low), y: mix(c.y, pk.y, low), z: mix(c.z, pk.z, low)}, dn = ease((k - 0.5) / 0.4)
    return {cam: swing(p.cam, eye(g, 1.35, 0.66, 1.08, spot(g, 0.75, 0.02), 0.94, 58), k / 0.5), thing: {id: 'kit', up: 0, of: 'other', also: shut ? crateAt(g) : {...crateAt(g), also: coinAt(c)}}, hero: does(p.hero, {mood: low > 0.7 ? 'warm' : 'neutral', bend: 0, look: k < 0.35 ? c : at3(SELLER(g), k > 0.75 ? 1.6 : 1.3), handR: h, palm: !shut, grip: shut ? 1 : 0}), other: does(p.other, {mood: dn > 0.5 ? 'warm' : 'neutral', look: k > 0.3 ? at3(g.H, 0.92 * T) : c, ...showsIt(g, 1 - dn)})} }, {marks: [{at: 1.0, cue: 'coins'}]}),

  /* he is not where he was */
  // in among them, looking for one coat
  'turn-lost/search': done('turn-lost', 2.4, (p, k, g) => { const T = tallOf(g), go = 2.1 * ease(k / 0.8), at = spot(g, go, -0.12 * k), l = spot(g, go + 1.4, -0.1), q = spot(g, go - mix(1.75, 1.6, k), mix(0.75, 0.45, k)), sw = Math.sin(k * 7)
    return {cam: {x: q.x, y: mix(1.3, 1.2, k) * T, z: q.z, lx: l.x, ly: mix(0.74, 0.8, k) * T, lz: l.z, fov: g.tall ? 60 : 45}, hero: does(p.hero, {mood: 'worried', speed: k > 0.04 && k < 0.72 ? 1.7 : 0, speak: k > 0.45 && k < 0.8 ? 0.9 : 0, look: at3(spot(g, go + 2.5, -1.3 * sw), 1.5)}, {...at, face: Math.atan2(g.d.x, g.d.z) + 0.15 * sw}), other: {...DAD_GOES(g, 7), face: p.other.face, pose: {...p.other.pose, speed: 0}}, more: rushes(g, 7 + 2.4 * k)} }, {cue: 'step', open: true}),
  // he does not move from the place, and against all of them one comes back
  'turn-lost/post': done('turn-lost', 2.9, (p, k, g) => { const T = tallOf(g), F = DAD_GOES(g, 7), back1 = Math.min(1, k / 0.7), B = spot(g, 0.72, -0.12), e = 1 - (1 - back1) ** 1.5, D = mix2(F, B, e), here = ease((k - 0.68) / 0.16)
    return {cam: swing(p.cam, eye(g, 1.7, 0.6, 1.24, spot(g, 0.9, -0.08), 0.98, 60), k / 0.6), hero: does(p.hero, {mood: here > 0.4 ? 'smile' : k > 0.35 ? 'surprised' : 'worried', joy: 0.6 * here, look: at3(D, 1.55)}, {face: round(p.hero.face, faceTo(g.H, D), ease(k / 0.3))}), other: {...D, face: faceTo(D, g.H), pose: {mood: here > 0.3 ? 'warm' : 'worried', speed: back1 < 1 ? 2.4 * (1 - 0.6 * back1) : 0, look: at3(g.H, 0.9 * T), bend: 0.3 * here, handR: here > 0.05 ? at3(add(g.H, dir(g.H, D), 0.06), 0.84 * T) : null, handL: here > 0.3 ? at3(add(add(g.H, dir(g.H, D), 0.06), g.a, 0.15), 0.8 * T) : null}}, more: rushes(g, 7 + 2.9 * k)} }, {open: true, marks: [{at: 1.5, cue: 'step'}]}),
  // the one man who is standing still has a voice that carries
  'turn-lost/steward': done('turn-lost', 2.8, (p, k, g) => { const T = tallOf(g), M = KEEPS_ORDER(g), go = ease((k - 0.03) / 0.34), H1 = add(M, dir(M, g.H), 0.95), at = mix2(g.H, H1, go), f = faceTo(at, M), up = ease((k - 0.5) / 0.2), mouth = hand(M, faceTo(M, spot(g, 6, -1)), 0.3, 0.02, 1.58), low = hand(M, faceTo(M, spot(g, 6, -1)), 0.12, 0.2, 0.95), h = {x: mix(low.x, mouth.x, up), y: mix(low.y, mouth.y, up), z: mix(low.z, mouth.z, up)}, l = mix2(at, M, 0.5), q = add(add(l, g.d, -2.1), g.a, -0.55)
    return {cam: swing(p.cam, {x: q.x, y: 1.3 * T, z: q.z, lx: l.x, ly: 1.2, lz: l.z, fov: g.tall ? 60 : 45}, k / 0.55), thing: {id: 'megaphone', up: 0, at: h, turn: 0}, hero: does(p.hero, {mood: 'worried', speed: go > 0.02 && go < 0.98 ? 2.4 : 0, speak: k > 0.36 && k < 0.52 ? 0.8 : 0, look: at3(M, 1.6), handR: k > 0.36 && k < 0.75 ? hand(M, faceTo(M, at), 0.2, 0.12, 1.02) : null, grip: 0.7}, {...at, face: round(p.hero.face, f, ease(k / 0.2))}), other: {...DAD_GOES(g, 7 + 2.8 * k), face: up > 0.8 ? faceTo(DAD_GOES(g, 9), g.H) : p.other.face, pose: {...p.other.pose, speed: 0}},
      more: rushes(g, 7 + 2.8 * k).map(m => (m.who === 'steward' ? {...m, face: round(faceTo(M, at), faceTo(M, spot(g, 6, -1)), up), pose: {...m.pose, look: up > 0.5 ? at3(spot(g, 6, -1), 1.6) : at3(at, 0.9 * T), bend: 0.18 * go * (1 - up), speak: up > 0.8 ? 0.9 : 0, handR: h, grip: 0.8}} : m))} }, {open: true, marks: [{at: 1.95, cue: 'static'}]}),
} satisfies Readonly<Record<string, Shot>>
export type AnswerFilmId = keyof typeof SHOTS | keyof typeof TABLE_ANSWERS | FamilyAnswerId
function mix2(a: V, b: V, k: number): V { return {x: mix(a.x, b.x, k), z: mix(a.z, b.z, k)} }

const ALL_SHOTS: Readonly<Record<AnswerFilmId, Shot>> = {...SHOTS, ...TABLE_ANSWERS, ...FAMILY_ANSWERS}
export const ANSWER_IDS = Object.keys(ALL_SHOTS) as AnswerFilmId[]
/** the turn an answer belongs to */
export const turnOfAnswer = (id: string): TurnFilmId => id.slice(0, id.indexOf('/')) as TurnFilmId
export const ANSWER_FILMS = Object.fromEntries(ANSWER_IDS.map(id => [id, {with: TURN_SHOTS[turnOfAnswer(id)].with, after: null, shots: [ALL_SHOTS[id]],
  // (what he walked in it he has walked: the street takes him where the picture left him)
  ends: (g: Geo) => { const h = ALL_SHOTS[id].at(1, g).hero; return {x: h.x, z: h.z, face: h.face} }} satisfies Film])) as Record<AnswerFilmId, Film>
const BY_TURN = new Map<string, AnswerFilmId[]>()
for (const id of ANSWER_IDS) { const t = turnOfAnswer(id), l = BY_TURN.get(t); if (l) l.push(id); else BY_TURN.set(t, [id]) }
/** every answer that has a picture, of one turn */
export const answersTo = (turn: string): readonly AnswerFilmId[] => BY_TURN.get(turn) ?? []
/** the picture of an answer to a mission's turn (`story:answer:<choice>`), if it has one */
export function answerFilm(mission: string | null | undefined, effect: string | null | undefined): AnswerFilmId | null {
  const m = /^story:answer:(.+)$/.exec(effect ?? ''), t = mission ? TURN_FILMS[mission] : undefined, id = m && t ? `${t}/${m[1]}` : null
  return id && id in ANSWER_FILMS ? id as AnswerFilmId : null
}
