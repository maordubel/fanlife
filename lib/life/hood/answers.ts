/**
 * LIFE · the hood — THE ANSWER IS DONE (rule life-the-answer-is-done; owner, 27.12.2026: "there is no direct link between pressing a
 * choice and an act that happens in the game"). A turn is seen (turns.ts), its last picture waits while he is asked, and the answer
 * he presses is what happens next in that same picture: he takes the note, he gives the little one his hand, he tells her. One
 * shot, from where everybody stands, by the lens that was already there; no words, he has just read them. Pure.
 */
import type {Film, FilmActor, FilmCam, FilmPose, Geo, Shot, V} from './film'
import {add, at3, ease, faceTo, mix, tallOf} from './triumph'
import {TURN_FILM_IDS, TURN_FILMS, TURN_SHOTS, type TurnFilmId} from './turns'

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
/** the lens leans in on whom it is about */
const lean = (c: FilmCam, k: number, by = 0.12): FilmCam => { const e = ease(k) * by; return {...c, x: mix(c.x, c.lx, e), y: mix(c.y, c.ly, e), z: mix(c.z, c.lz, e)} }

type Say = (p: Pic, k: number, g: Geo) => Partial<Pic>
/** one shot, out of the picture the turn ended on */
const done = (id: TurnFilmId, dur: number, f: Say, o: Partial<Shot> = {}): Shot => ({dur, glide: true, ...o, at: (k, g) => {
  const l = TURN_SHOTS[id].shots.at(-1)!.at(1, g), p: Pic = {hero: calm(l.hero), other: calm(l.other), more: (l.more ?? []).filter((m): m is More => !!m.who).map(calm), cam: l.cam, thing: l.thing}
  return {...p, cam: lean(p.cam, k), ...f(p, k, g)} }})

/* what a hand does, over and over */
const palm = (g: Geo, to: V, out: number, y: number) => at3(add(g.H, dir(g.H, to), out), y * tallOf(g))
const dir = (a: V, b: V): V => { const x = b.x - a.x, z = b.z - a.z, n = Math.hypot(x, z) || 1; return {x: x / n, z: z / n} }

const BALL_R = 0.11, MUM = 1.66
const SHOTS = {
  /* the ball that was taken */
  // after him: he is twice as big, and he goes
  'turn-ball/back-with-me': done('turn-ball', 1.9, (p, k, g) => { const u = dir(g.H, p.other), go = ease((k - 0.15) / 0.85), at = add(g.H, u, 0.8 * go), o = add(p.other, dir(g.H, p.other), 1.5 * k)
    return {hero: does(p.hero, {speed: k > 0.15 ? 2.6 : 0, mood: 'neutral', bend: 0.12, look: at3(o, 1.2)}, {...at, face: round(p.hero.face, faceTo(g.H, o), ease(k / 0.2))}), other: does(p.other, {speed: 1.9}, o)} }, {cue: 'step'}),
  // he does not run: he looks at the left foot, and he has it
  'turn-ball/his-left-foot': done('turn-ball', 2.0, (p, k, g) => ({hero: does(p.hero, {mood: k > 0.6 ? 'smile' : 'neutral', bend: 0.2 * ease(k / 0.4), look: at3(add(p.other, dir(p.other, g.H), 0.2), 0.12)}, {face: round(p.hero.face, faceTo(g.H, p.other), ease(k / 0.3))})})),
  // the orange one comes to him, low, off the ground once
  'turn-ball/with-efi': done('turn-ball', 2.0, (p, k, g) => { const B = who(p, 'boy:1'), h = add(B, dir(B, g.H), 0.24), T = tallOf(g), to = add(g.H, dir(g.H, B), 0.3), q = Math.max(0, Math.min(1, (k - 0.25) / 0.4)), y = q < 0.55 ? mix(0.7, 0.13, (q / 0.55) ** 2) : mix(0.13, 0.62 * T, 1 - (1 - (q - 0.55) / 0.45) ** 2), hold = k > 0.62
    return {thing: {id: 'hoop', up: 0, at: at3({x: mix(h.x, to.x, q), z: mix(h.z, to.z, q)}, y)}, more: put(p, does(B, {handR: k < 0.3 ? at3(h, 0.75) : null, mood: 'smile'})),
      hero: does(p.hero, {mood: hold ? 'smile' : 'surprised', look: at3(hold ? B : to, hold ? 1.1 : y), handR: at3(add(to, g.a, 0.11), 0.62 * T), handL: at3(add(to, g.a, -0.11), 0.62 * T)})} }, {marks: [{at: 0.9, cue: 'bounce'}]}),

  /* the crossing */
  'turn-jam/run': done('turn-jam', 1.7, (p, k, g) => { const u = {x: g.a.x * 0.94 - g.d.x * 0.34, z: g.a.z * 0.94 - g.d.z * 0.34}, go = ease((k - 0.25) / 0.75)
    return {hero: does(p.hero, {mood: 'neutral', speed: k > 0.25 ? 2.6 : 0, bend: 0.1, lookDown: 0}, {...add(g.H, u, 0.4 * go), face: round(p.hero.face, Math.atan2(u.x, u.z), ease(k / 0.3))})} }, {cue: 'step', open: true}),
  'turn-jam/ask': done('turn-jam', 1.8, (p, k, g) => { const T = tallOf(g), r = side(g, 0.22), turn = Math.atan2(g.a.x, g.a.z)
    return {hero: does(p.hero, {mood: 'worried', lookDown: 0, speak: k > 0.35 && k < 0.8 ? 0.8 : 0, handR: at3(add(r, g.d, 0.12), mix(0.7, 1.12, ease(k / 0.35)) * T + 0.03 * Math.sin(k * 26))}, {face: round(p.hero.face, turn, 0.8 * ease(k / 0.35))})} }, {open: true}),

  /* nineteen */
  'turn-count/dad': done('turn-count', 1.7, (p, k) => { const e = ease(k / 0.6); return {thing: null, hero: does(p.hero, {kneel: 1 - e, mood: 'neutral', look: null, lookDown: -0.05, handL: e > 0.35 ? null : p.hero.pose.handL, handR: e > 0.35 ? null : p.hero.pose.handR, grip: 1})} }, {cue: 'coin'}),
  'turn-count/owe': done('turn-count', 1.9, (p, k, g) => { const T = tallOf(g), e = ease(k / 0.55), f = {x: Math.sin(p.hero.face), z: Math.cos(p.hero.face)}, c = add(g.H, f, mix(0.24, 0.36, e))
    return {hero: does(p.hero, {kneel: 1 - e, mood: 'smile', look: at3(add(g.H, f, 3), 1.5), handL: null, handR: at3(c, mix(0.33, 0.68, e) * T), grip: 0.4, speak: k > 0.6 ? 0.6 : 0})} }),
  'turn-count/wardrobe': done('turn-count', 1.9, (p, k) => { const e = ease(k / 0.6); return {thing: null, hero: does(p.hero, {kneel: 1 - e, mood: 'neutral', look: null, lookDown: 0.3, handL: null, handR: null, gesture: k > 0.62 ? 'shrug' : null})} }),

  /* slow on his left */
  // to the wall and round him: the ball goes there first
  'turn-left/return-pass': done('turn-left', 1.9, (p, k, g) => { const B = who(p, 'boy:2'), from = p.thing!.at!, q = ease((k - 0.35) / 0.5), to = add(B, dir(B, g.H), 0.34), go = ease(k / 0.35), u = dir(g.H, p.other)
    return {thing: {id: 'ball', up: 0, at: at3({x: mix(from.x, to.x, q), z: mix(from.z, to.z, q)}, BALL_R)}, hero: does(p.hero, {speed: k < 0.35 ? 2.4 : 0, mood: 'neutral', bend: 0.12, look: at3(k < 0.4 ? {x: from.x, z: from.z} : B, 0.3)}, {...add(g.H, u, 0.75 * go), face: round(p.hero.face, faceTo(g.H, k < 0.4 ? p.other : B), ease(k / 0.3))}),
      other: does(p.other, {mood: k > 0.45 ? 'surprised' : 'neutral', look: at3(k > 0.4 ? B : g.H, 0.4)}), more: put(p, does(B, {bend: 0.2, handR: null, look: at3(to, 0.1)}))} }, {marks: [{at: 0.7, cue: 'bounce'}]}),
  // on his left side, where the foot is slow, and it is his
  'turn-left/his-left': done('turn-left', 1.9, (p, k, g) => { const from = p.thing!.at!, u = dir(g.H, {x: from.x, z: from.z}), go = ease(k / 0.45), at = add(g.H, u, 0.85 * go), back = ease((k - 0.5) / 0.4), mine = add(at, u, 0.36)
    return {thing: {id: 'ball', up: 0, at: at3({x: mix(from.x, mine.x, back), z: mix(from.z, mine.z, back)}, BALL_R)}, hero: does(p.hero, {speed: k < 0.45 ? 2.4 : 0, bend: 0.16, mood: k > 0.6 ? 'smile' : 'neutral', look: at3({x: from.x, z: from.z}, 0.2)}, {...at, face: round(p.hero.face, Math.atan2(u.x, u.z), ease(k / 0.25))}), other: does(p.other, {mood: k > 0.5 ? 'surprised' : 'neutral', look: at3(at, 0.3)})} }, {marks: [{at: 0.9, cue: 'bounce'}]}),
  'turn-left/orange-ball': done('turn-left', 1.8, (p, k, g) => ({hero: does(p.hero, {mood: 'warm', look: null, gesture: k > 0.3 && k < 0.8 ? 'wave' : null}, {face: round(p.hero.face, Math.atan2(g.a.x, g.a.z), ease((k - 0.45) / 0.5))}), more: put(p, does(who(p, 'boy:2'), {bend: 0, handR: null, gesture: k > 0.55 ? 'shrug' : null}))})),

  /* half a loaf: he tells her, and she is down by his knee */
  'turn-loaf/all-of-it': done('turn-loaf', 2.4, (p, k, g) => { const M = who(p, 'mum'), e = ease((k - 0.35) / 0.4), T = tallOf(g), near = add(g.H, dir(g.H, M), mix(1.65, 0.72, ease((k - 0.25) / 0.35))), cheek = add(g.H, dir(g.H, M), 0.1)
    return {cam: lean({...p.cam, ly: mix(p.cam.ly, 0.95, e)}, k), hero: does(p.hero, {speak: k < 0.5 ? 0.7 : 0, mood: k > 0.6 ? 'warm' : 'worried', look: at3(near, mix(0.93 * MUM, 0.66 * MUM, e))}),
      more: put(p, does(M, {speed: k > 0.25 && k < 0.6 ? 1.2 : 0, kneel: e, mood: 'warm', look: at3(g.H, 0.88 * T), handL: null, handR: e > 0.5 ? at3(add(cheek, {x: -g.d.z, z: g.d.x}, 0.09), 0.88 * T) : null}, near))} }),

  /* the news, and her brow: the radio is his to give */
  'turn-news/release': done('turn-news', 2.0, (p, k, g) => { const M = who(p, 'mum'), T = tallOf(g), a = add(g.H, dir(g.H, M), 0.26), b = add(M, dir(M, g.H), 0.3), q = ease((k - 0.3) / 0.4)
    return {thing: {id: 'radio', up: 0, at: carried(add(a, dir(g.H, M), 0.3 * ease(k / 0.3)), 0.7 * T, b, 0.68 * MUM, q)}, hero: does(p.hero, {mood: 'warm', handR: k < 0.6 ? palm(g, M, 0.26 + 0.3 * ease(k / 0.3), 0.7) : null, handL: null}), more: put(p, does(M, {mood: k > 0.55 ? 'smile' : 'neutral', handR: at3(add(b, dir(M, g.H), 0.12 * (1 - q)), 0.68 * MUM), handL: k > 0.7 ? at3(b, 0.66 * MUM) : null, look: at3(k < 0.7 ? b : g.H, k < 0.7 ? 1.1 : 0.9 * T)}))} }),
  // one finger: one sentence, and it is in his face
  'turn-news/last-line': done('turn-news', 2.0, (p, k, g) => { const M = who(p, 'mum'), T = tallOf(g), r = {x: -g.d.z, z: g.d.x}, c = add(add(g.H, dir(g.H, M), 0.24), r, 0.13)
    return {hero: does(p.hero, {mood: 'smile', speak: k > 0.2 && k < 0.65 ? 0.8 : 0, handR: at3(c, mix(0.7, 0.98, ease(k / 0.3)) * T), handL: at3(add(add(g.H, dir(g.H, M), 0.22), r, -0.05), 0.72 * T), grip: 0.6}), more: put(p, does(M, {mood: k > 0.6 ? 'smile' : 'neutral', bend: 0.06 * ease((k - 0.5) / 0.3)}))} }),
  // both of them on the one radio while the man on it is still talking
  'turn-news/together': done('turn-news', 2.4, (p, k, g) => { const M = who(p, 'mum'), T = tallOf(g), near = add(g.H, dir(g.H, M), mix(1.65, 0.74, ease(k / 0.45))), mid = add(g.H, dir(g.H, M), 0.36), e = ease((k - 0.35) / 0.35)
    return {thing: {id: 'radio', up: 0, at: at3(mid, 0.8 * T)}, hero: does(p.hero, {mood: 'smile', joy: 0.4, look: at3(mid, 0.85 * T), handR: at3(add(mid, dir(M, g.H), 0.08), 0.78 * T), handL: at3(add(mid, dir(M, g.H), 0.08), 0.74 * T), grip: 0.8}), more: put(p, does(M, {speed: k < 0.45 ? 1.2 : 0, kneel: e, mood: 'warm', look: at3(mid, 0.85 * T), handL: null, handR: e > 0.6 ? at3(add(mid, dir(g.H, M), 0.08), 0.8 * T) : null}, near))} }, {cue: 'murmur'}),

  /* what fell out of the drawer */
  'turn-drawer/hold': done('turn-drawer', 2.2, (p, k, g) => { const T = tallOf(g), h = p.other.pose.handR!, mine = add(g.H, dir(g.H, p.other), 0.24), q = ease((k - 0.3) / 0.35), at = carried({x: h.x, z: h.z}, h.y, mine, 0.66 * T, q, 0.03)
    return {thing: {id: 'photo', up: 0, at}, hero: does(p.hero, {bend: 0.05, mood: 'surprised', handR: q > 0 ? at : at3(mix2(mine, h, 0.7 * ease(k / 0.3)), mix(0.6 * T, h.y, 0.8)), look: at, grip: 0.7}), other: does(p.other, {handR: q > 0.95 ? null : at, look: at3(g.H, 0.9 * T), mood: 'smile'})} }),
  'turn-drawer/who': done('turn-drawer', 2.0, (p, k, g) => { const T = tallOf(g), h = p.other.pose.handR!, e = ease(k / 0.35)
    return {hero: does(p.hero, {handR: at3(mix2(add(g.H, dir(g.H, p.other), 0.22), h, 0.82 * e), mix(0.6 * T, h.y - 0.02, e)), look: k < 0.55 ? h : at3(p.other, 1.6), speak: k > 0.3 && k < 0.6 ? 0.6 : 0, grip: 0.8}), other: does(p.other, {look: k < 0.6 ? h : at3(g.H, 0.9 * T), speak: k > 0.7 ? 0.5 : 0})} }),
  'turn-drawer/won': done('turn-drawer', 2.0, (p, k, g) => { const T = tallOf(g), e = ease((k - 0.5) / 0.3)
    return {hero: does(p.hero, {bend: 0, look: at3(p.other, 1.62), joy: 0.4, mood: k > 0.6 ? 'smile' : 'surprised', speak: k > 0.1 && k < 0.4 ? 0.7 : 0}), other: does(p.other, {look: at3(g.H, 0.92 * T), mood: k > 0.5 ? 'laugh' : 'smile', bend: 0.2 - 0.1 * e})} }),

  /* a boy and a knot */
  'turn-lace/help': done('turn-lace', 2.3, (p, k, g) => { const B = who(p, 'boy:3'), go = ease(k / 0.4), at = add(g.H, dir(g.H, B), 0.62 * go), e = ease((k - 0.3) / 0.3), r = {x: -g.d.z, z: g.d.x}, c = add(B, dir(B, g.H), 0.26), pull = Math.abs(Math.sin(k * 14))
    return {hero: does(p.hero, {speed: k < 0.38 ? 1.3 : 0, kneel: e, bend: 0.12 * e, mood: 'warm', look: at3(c, 0.1), ...(e > 0.7 ? {handR: at3(add(c, r, 0.03 + 0.05 * pull), 0.12 + 0.04 * pull), handL: at3(add(c, r, -0.03 - 0.05 * pull), 0.12 + 0.04 * pull), grip: 0.7} : {})}, at), more: put(p, does(B, {handR: null, handL: null, mood: k > 0.5 ? 'warm' : 'surprised', look: at3(c, 0.1)}))} }),
  'turn-lace/show': done('turn-lace', 2.4, (p, k, g) => { const B = who(p, 'boy:3'), go = ease(k / 0.4), at = add(g.H, dir(g.H, B), 0.55 * go), e = ease((k - 0.3) / 0.3), r = {x: -g.d.z, z: g.d.x}, c = add(B, dir(B, g.H), 0.26), pull = k > 0.6 ? Math.abs(Math.sin(k * 12)) : 0
    return {hero: does(p.hero, {speed: k < 0.38 ? 1.3 : 0, kneel: e, mood: 'smile', look: at3(c, 0.1), ...(e > 0.7 ? {handR: at3(add(add(c, r, 0.08), dir(B, g.H), 0.12), 0.24), grip: 0.8} : {})}, at), more: put(p, does(B, {look: at3(c, 0.1), mood: k > 0.75 ? 'smile' : 'neutral', handR: at3(add(c, r, 0.03 + 0.08 * pull), 0.12 + 0.06 * pull), handL: at3(add(c, r, -0.03 - 0.08 * pull), 0.12 + 0.06 * pull)}))} }),
  // sorry, and gone: the small one looks after him
  'turn-lace/go': done('turn-lace', 1.7, (p, k, g) => { const u = {x: -g.a.x, z: -g.a.z}, T = tallOf(g)
    return {hero: does(p.hero, {mood: 'worried', bend: 0, look: null, speak: k < 0.4 ? 0.8 : 0, speed: k > 0.4 ? 2.4 : 0, handR: k < 0.45 ? at3(add(add(g.H, g.d, 0.2), {x: -g.d.z, z: g.d.x}, 0.18), 1.0 * T) : null}, {...add(g.H, u, 0.35 * ease((k - 0.4) / 0.6)), face: round(p.hero.face, Math.atan2(u.x, u.z), ease((k - 0.35) / 0.25))}), more: put(p, does(who(p, 'boy:3'), {handR: null, handL: null, look: at3(g.H, 0.9 * T)}))} }, {cue: 'step'}),

  /* a folded note */
  'turn-note/run-it': done('turn-note', 2.0, (p, k, g) => { const T = tallOf(g), h = p.other.pose.handR!, mine = add(g.H, dir(g.H, p.other), 0.24), q = ease((k - 0.3) / 0.3), at = carried({x: h.x, z: h.z}, h.y, mine, 0.6 * T, q, 0.02)
    return {thing: k < 0.9 ? {id: 'slip', up: 0, at} : null, hero: does(p.hero, {mood: 'neutral', look: k < 0.7 ? at : at3(p.other, 1.5), handR: q > 0 ? (k < 0.9 ? at : null) : at3(mix2(mine, h, 0.6 * ease(k / 0.3)), 0.62 * T), grip: 0.8}), other: does(p.other, {handR: q > 0.9 ? null : at, bend: 0, mood: k > 0.6 ? 'smile' : 'neutral'})} }, {marks: [{at: 0.75, cue: 'page'}]}),
  // no: the hand with the note goes back, and he is looked at a moment longer
  'turn-note/say-no': done('turn-note', 2.1, (p, k, g) => { const h = p.other.pose.handR!, f = dir(p.other, g.H), b = add(add(p.other, f, 0.14), {x: -f.z, z: f.x}, 0.16), e = ease((k - 0.45) / 0.35)
    return {thing: {id: 'slip', up: 0, of: 'other'}, hero: does(p.hero, {mood: 'neutral', gesture: k > 0.08 && k < 0.6 ? 'shrug' : null, look: at3(p.other, 1.45), speak: k > 0.15 && k < 0.4 ? 0.6 : 0}), other: does(p.other, {bend: 0, handR: at3(mix2({x: h.x, z: h.z}, b, e), mix(h.y, 0.84, e)), mood: 'neutral'}, {face: round(p.other.face, p.other.face + 1.3, ease((k - 0.75) / 0.25))})} }),

  /* the other lot */
  // his friend is beside him, and the two of them laugh first
  'turn-stare/laugh': done('turn-stare', 2.2, (p, k, g) => { const B = who(p, 'boy:1'), m = add(add(g.H, g.a, -0.68), g.d, mix(-1.1, 0.08, ease(k / 0.4))), T = tallOf(g)
    return {cam: lean({...p.cam, lx: mix(p.cam.lx, p.cam.lx - g.a.x * 0.2, ease(k)), lz: mix(p.cam.lz, p.cam.lz - g.a.z * 0.2, ease(k))}, k, 0.02), hero: does(p.hero, {mood: 'laugh', joy: 1, look: null, speak: k > 0.15 ? 0.7 : 0}), more: [...put(p, does(B, {bend: 0, mood: k > 0.4 ? 'surprised' : 'smile', look: at3(k > 0.55 ? m : g.H, 0.92 * T)})), {who: 'mate', ...m, face: faceTo(m, B), pose: {speed: k < 0.38 ? 1.8 : 0, mood: 'laugh', joy: 1, speak: k > 0.45 ? 0.7 : 0}}]} }),
  // not a word: it is the other one whose eyes go down first
  'turn-stare/stand': done('turn-stare', 2.6, (p, k, g) => { const B = who(p, 'boy:1'), T = tallOf(g), e = ease((k - 0.45) / 0.2), off = ease((k - 0.68) / 0.32), f = B.face
    return {hero: does(p.hero, {mood: 'neutral', bend: 0}), more: put(p, does(B, {bend: 0, speak: 0, mood: e > 0.5 ? 'neutral' : 'smile', look: e > 0.5 ? null : at3(g.H, 0.92 * T), lookDown: 0.35 * e, speed: off > 0.05 ? 1.1 : 0}, {...add(B, g.d, 0.7 * off), face: round(f, f + Math.PI, off)}))} }),

  /* the little one */
  'turn-small/hand': done('turn-small', 2.3, (p, k, g) => { const K = who(p, 'kid'), T = tallOf(g), mid = side(g, 0.33), e = ease((k - 0.35) / 0.3), r = {x: -g.d.z, z: g.d.x}, right = r.x * g.a.x + r.z * g.a.z > 0, at = at3(add(mid, g.d, 0.1), 0.66), y = mix(1.0, 0.66, e)
    return {hero: does(p.hero, {mood: 'smile', look: at3(K, 0.95), [right ? 'handR' : 'handL']: at3(add(mid, g.d, 0.1), mix(0.5 * T, 0.67, ease(k / 0.35))), grip: 0.6}), more: put(p, does(K, {mood: e > 0.6 ? 'smile' : 'worried', look: at3(g.H, 0.9 * T), handR: right ? (e > 0.95 ? null : at3(add(K, r, 0.14), y)) : {...at, y}, handL: right ? {...at, y} : (e > 0.95 ? null : at3(add(K, r, -0.14), y)), ...(e > 0 ? {} : {handR: K.pose.handR, handL: K.pose.handL}), grip: 0.6 * e}))} }),
  // the first line of the song, bent down to him, and he has it
  'turn-small/song': done('turn-small', 2.6, (p, k, g) => { const K = who(p, 'kid'), T = tallOf(g), e = ease((k - 0.4) / 0.25), r = {x: -g.d.z, z: g.d.x}
    return {hero: does(p.hero, {mood: 'smile', joy: 0.6, bend: 0.24 * ease(k / 0.3), look: at3(K, 0.98), speak: 0.35 + 0.5 * Math.abs(Math.sin(k * 11))}), more: put(p, does(K, {mood: e > 0.5 ? 'laugh' : 'surprised', joy: e, speak: k > 0.6 ? 0.35 + 0.5 * Math.abs(Math.sin(k * 11)) : 0, look: at3(g.H, 0.85 * T), handR: e > 0.9 ? null : at3(add(K, r, mix(0.13, 0.17, e)), mix(1.0, 0.5, e)), handL: e > 0.9 ? null : at3(add(K, r, -mix(0.13, 0.17, e)), mix(1.0, 0.5, e))}))} }, {cue: 'clap'}),

  /* yes, and not yet */
  'turn-two/check': done('turn-two', 2.0, (p, k, g) => { const T = tallOf(g), r = {x: -g.d.z, z: g.d.x}, e = ease(k / 0.3), y = mix(0.55, 0.78, e) * T, B = who(p, 'boy:2')
    return {hero: does(p.hero, {mood: 'neutral', look: at3(B, 0.95 * T), handR: at3(add(add(g.H, g.d, 0.3 * e), r, 0.2), y), handL: at3(add(add(g.H, g.d, 0.3 * e), r, -0.2), y), grip: 0, speak: k > 0.2 && k < 0.5 ? 0.6 : 0}), more: put(p, does(B, {mood: k > 0.5 ? 'warm' : 'worried', look: at3(g.H, 0.95 * T)}))} }, {cue: 'crowd-hush'}),
  'turn-two/shout': done('turn-two', 2.0, (p, k, g) => ({hero: does(p.hero, {mood: 'laugh', joy: 1, celebrate: k > 0.12, speak: 1, look: null}), more: p.more.map(m => (m.who === 'boy:2' ? does(m, {mood: 'worried', lookDown: 0.3 * ease(k * 2), look: null}) : m.who === 'boy:1' ? does(m, {celebrate: true, mood: 'laugh', look: at3(g.H, 1.4)}) : m))}), {cue: 'roar', roar: 0.7}),

  /* the pane */
  // a hand, and it is between the two of them
  'turn-window/keep-quiet': done('turn-window', 2.1, (p, k, g) => { const m = p.other, T = tallOf(g), u = dir(g.H, m), d = Math.hypot(m.x - g.H.x, m.z - g.H.z), e = ease(k / 0.35), shake = k > 0.4 ? 0.025 * Math.sin(k * 24) : 0
    return {hero: does(p.hero, {mood: k > 0.5 ? 'smile' : 'neutral', look: at3(m, 0.92 * T), handR: at3(add(g.H, u, d * mix(0.3, 0.48, e)), (0.6 + shake) * T), grip: 0.8}, {face: round(p.hero.face, faceTo(g.H, m), ease(k / 0.2))}), other: does(m, {mood: k > 0.5 ? 'smile' : 'worried', look: at3(g.H, 0.92 * T), handR: at3(add(m, dir(m, g.H), d * mix(0.3, 0.48, e)), (0.6 + shake) * T), grip: 0.8}, {face: round(m.face, faceTo(m, g.H), ease(k / 0.2))})} }),
  // he turns for home, and his friend understands where to
  'turn-window/tell-dad': done('turn-window', 2.1, (p, k, g) => { const f = {x: -g.d.x, z: -g.d.z}, T = tallOf(g), go = ease((k - 0.55) / 0.45)
    return {hero: does(p.hero, {mood: 'neutral', lookDown: 0.2, look: null, speed: k > 0.55 ? 1.2 : 0}, {...add(g.H, f, 0.4 * go), face: round(p.hero.face, Math.atan2(f.x, f.z), ease((k - 0.25) / 0.35))}), other: does(p.other, {mood: 'surprised', look: at3(g.H, 0.92 * T), gesture: k > 0.55 ? 'shrug' : null})} }),

  /* he was there */
  'turn-stub/cover': done('turn-stub', 2.1, (p, k, g) => { const h = p.other.pose.handR!, e = ease((k - 0.5) / 0.35)
    return {hero: does(p.hero, {mood: 'neutral', look: null, lookDown: 0.35 * ease(k / 0.3), gesture: k > 0.25 && k < 0.7 ? 'shrug' : null}), other: does(p.other, {mood: 'neutral', look: at3(g.H, 0.95 * tallOf(g)), handR: {...h, y: mix(h.y, 0.82, e)}})} }),
  'turn-stub/truth': done('turn-stub', 2.4, (p, k, g) => { const T = tallOf(g), h = p.other.pose.handR!, e = ease((k - 0.45) / 0.3)
    return {hero: does(p.hero, {mood: k > 0.6 ? 'warm' : 'worried', look: at3(p.other, 1.6), speak: k < 0.5 ? 0.35 + 0.4 * Math.abs(Math.sin(k * 16)) : 0}), other: does(p.other, {mood: k > 0.5 ? 'warm' : 'neutral', look: at3(g.H, 0.95 * T), bend: 0.12 * e, handR: {...h, y: mix(h.y, 0.82, e)}})} }),
} satisfies Readonly<Record<string, Shot>>
export type AnswerFilmId = keyof typeof SHOTS
function mix2(a: V, b: V, k: number): V { return {x: mix(a.x, b.x, k), z: mix(a.z, b.z, k)} }

export const ANSWER_IDS = Object.keys(SHOTS) as AnswerFilmId[]
export const ANSWER_FILMS = Object.fromEntries(ANSWER_IDS.map(id => { const turn = TURN_FILM_IDS.find(t => id.startsWith(`${t}/`))!
  // (what he walked in it he has walked: the street takes him where the picture left him)
  return [id, {with: TURN_SHOTS[turn].with, after: null, shots: [SHOTS[id]], ends: (g: Geo) => { const h = SHOTS[id].at(1, g).hero; return {x: h.x, z: h.z, face: h.face} }} satisfies Film] })) as Record<AnswerFilmId, Film>
/** the picture of an answer to a mission's turn (`story:answer:<choice>`), if it has one */
export function answerFilm(mission: string | null | undefined, effect: string | null | undefined): AnswerFilmId | null {
  const m = /^story:answer:(.+)$/.exec(effect ?? ''), t = mission ? TURN_FILMS[mission] : undefined, id = m && t ? `${t}/${m[1]}` : null
  return id && id in ANSWER_FILMS ? id as AnswerFilmId : null
}
