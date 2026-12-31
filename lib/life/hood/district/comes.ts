/**
 * LIFE · the hood — THEY COME TO HIM (owner, 25.12.2026: "characters are active: they walk up to our hero and it starts from
 * there"; rule life-one-yes). Pure.
 *
 * Whoever has something for him does not stand on a mark until a button is pressed beside them. They see him, they walk
 * over, and the talk opens when they stand in front of him. It is the hood's own person (companion.ts → `carry`), so no
 * second figure is ever made; when the talk is over they walk home again, and are put back on their spot only once they are
 * on it or he is too far away to see it. One time per thing they have to say: a "later" is respected, and nobody nags.
 */
import {openGround} from '../../rush/sim'
import {roomAt} from '@/lib/life/hood/places/home'
import {inVenue} from '../places/venue'
import {flatStep} from './flatWay'
import type {Level} from '../../rush/level'
import {carry, carryTo, type Carrier} from '../companion'
import {besideSeat, TABLE, tableOf} from './dadTable'
import type {HoodRun} from '../run'

type P = {x: number; z: number}
/** `pace` a person's own walk (m/s); `near` where a talk begins; `far` past this they set off from round the corner; `give` how long they try */
export const COMES = {pace: 1.75, hurry: 3.4, near: 1.9, far: 26, round: 13, give: 26, seen: 34, rest: 9, clear: 7, lost: 4} as const
export type Comes = {run: HoodRun; who: string; actor: Carrier; x: number; z: number; leg: 'to' | 'with' | 'home'; t: number; stuck: number; side: 1 | -1; /** from across town: the corner they came round, and go back round (their own spot is streets away, past houses) */ corner?: P; /** he runs the whole way: it cannot wait */ quick?: true}

const ground = (level: Level, x: number, z: number) => openGround(level, x, z)

/** is there a wall between the two: one of them is inside a place and the way to the other is not open ground (a talk opened through the front of a flat, half of him in it; 30.12.2026) */
export function walled(level: Level, a: P, b: P): boolean {
  const all = Object.values(level.hood?.venues ?? {}).filter(p => !!p); if (!all.some(p => inVenue(p, a.x, a.z) !== inVenue(p, b.x, b.z))) return false
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.2))
  for (let i = 1; i < n; i++) if (!ground(level, a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n)) return true
  return false
}
/** one stride toward a point, round whatever stands in the way (the smallest turn that is open ground) */
export function stride(open: (x: number, z: number) => boolean, at: P, to: P, len: number, side: 1 | -1 = 1, /** how far ahead the ground must be open; a way already found on the floor of the flat needs no looking ahead */ ahead = 0.7): P | null {
  const d = Math.hypot(to.x - at.x, to.z - at.z); if (d < 1e-6 || len <= 0) return {...at}
  const go = Math.min(len, d), a = Math.atan2(to.x - at.x, to.z - at.z), look = Math.max(go, ahead)
  for (const turn of [0, 0.35, -0.35, 0.75, -0.75, 1.2, -1.2, 1.65, -1.65]) {
    const b = a + turn * side, ux = Math.sin(b), uz = Math.cos(b)
    if (open(at.x + ux * go, at.z + uz * go) && (d < look || open(at.x + ux * look, at.z + uz * look))) return {x: at.x + ux * go, z: at.z + uz * go}
  }
  return null
}

/** does the walk from there really end in front of him: the same strides, walked ahead of time (at the pitch, behind the café and by the station a way that looked open ran into a rail, and nobody ever came; 27.12.2026) */
export function arrives(open: (x: number, z: number) => boolean, from: P, me: P, wall: (a: P, b: P) => boolean = () => false, /** the doorway his way goes through first, room by room */ via: ((at: P) => P) | null = null): boolean {
  let at = from, side: 1 | -1 = 1, still = 0; const far = Math.hypot(me.x - from.x, me.z - from.z)
  for (let i = 0; i < Math.ceil(far * (via ? 8 : 2.2) / 0.4) + (via ? 16 : 8); i++) { if (Math.hypot(me.x - at.x, me.z - at.z) <= COMES.near && !wall(at, me)) return true
    const s = stride(open, at, via ? via(at) : me, via ? 0.2 : 0.4, side, via ? 0 : 0.7); if (s) { at = s; still = 0 } else { side = side === 1 ? -1 : 1; if (++still > 2) return false } }
  return Math.hypot(me.x - at.x, me.z - at.z) <= COMES.near && !wall(at, me)
}

/** somebody across town sets off from round the corner: open ground a short walk behind him, where the lens is not looking */
export function roundTheCorner(open: (x: number, z: number) => boolean, me: P & {heading: number}, /** how many times they have set off and not arrived: then any side will do, and each time another (at the middle of the pitch, facing one way, nobody ever came; 29.12.2026) */ tries = 0, wall?: (a: P, b: P) => boolean): P | null {
  const ways: P[] = []
  for (const r of [COMES.round, COMES.round - 3, COMES.round + 3, COMES.round - 6]) for (const off of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.5, -1.5, ...(tries ? [1.9, -1.9, 2.3, -2.3, 2.7, -2.7, Math.PI] : [])]) {
    const a = me.heading + Math.PI + off, x = me.x + Math.sin(a) * r, z = me.z + Math.cos(a) * r
    if (open(x, z) && arrives(open, {x, z}, me, wall)) { if (!tries) return {x, z}; if (ways.push({x, z}) > tries) return {x, z} }
  }
  return ways.length ? ways[tries % ways.length]! : null
}

/** where one of the cast book's people stands in this street, and the body that is him there (rule life-they-come-themselves) */
const castSpotOf = (level: Level, who: string) => level.hood?.cast?.find(c => c.id === who) ?? null
/** the body that comes: one of the street's four (companion.ts), or a cast book person's own */
export function bodyOf(level: Level, who: string): Carrier | null {
  const four = carry(who, level.hood?.people ?? [], level.standers); if (four) return four
  const c = castSpotOf(level, who), own = level.standers.filter(s => s.cast?.id === who); if (!c || !own.length) return null
  return {home: {x: c.x, z: c.z}, bodies: [c, ...own]}
}
/** is there somebody of that name in this street who can walk over */
export const canCome = (level: Level, who: string): boolean => { const p = level.hood?.people.find(q => q.id === who); return p ? !p.gone && !p.beside : !!castSpotOf(level, who) && level.standers.some(s => s.cast?.id === who) }

/** they set off for him; null when this street has no such person or no way to him */
export function setOff(run: HoodRun, who: string, tries = 0): Comes | null {
  const {level, sim} = run; if (!canCome(level, who)) return null
  const p: {x: number; z: number; from?: P} = level.hood!.people.find(q => q.id === who) ?? castSpotOf(level, who)!
  const open = (x: number, z: number) => ground(level, x, z), wall = (a: P, b: P) => walled(level, a, b), gap = Math.hypot(p.x - sim.x, p.z - sim.z)
  // (whoever is in the flat while he is out in the street is behind a wall: she comes out round the corner, as if from the stairs)
  const flat = level.hood!.home, indoors = !!flat && !!roomAt(flat, p.x, p.z) && !roomAt(flat, sim.x, sim.z)
  // (whoever sits at a table gets up beside his chair first: his own way is read by the step itself)
  const seated = !!level.hood!.people.find(q => q.id === who)?.seat, both = !!flat && !!roomAt(flat, p.x, p.z) && !indoors /* (both at home: she comes round the counter by its opening. The straight line to him ran into it, so she stood three metres off and never came, 30.12.2026) */
  const near = gap <= COMES.far && !indoors && (seated || arrives(open, p, sim, wall, both ? at => flatStep(flat, open, at, sim) ?? sim : null))
  const from = near ? {x: p.x, z: p.z} : gap > COMES.round || indoors ? roundTheCorner(open, sim, tries, wall) : null; if (!from) return null
  const actor = bodyOf(level, who); if (!actor) return null
  p.from = {x: p.x, z: p.z}; carryTo(actor, from.x, from.z)
  return {run, who, actor, x: from.x, z: from.z, leg: 'to', t: 0, stuck: 0, side: 1, ...(near ? {} : {corner: from})}
}

/** the words he still owes them, and they him, are where they stand now, not on the spot they left */
const bind = (c: Comes): void => { const h = c.actor.home; for (const s of c.run.level.steps) if (s.kind === 'talk' && !c.actor.bodies.includes(s) && Math.hypot(s.x - h.x, s.z - h.z) < 0.3) c.actor.bodies.push(s) }

/** the scene has gone in, or out (indoors.ts): whoever is in it with him is there, at his side, and walks home from there when it is over */
export function bringTo(run: HoodRun, who: string, at: P, was: Comes | null): Comes | null {
  if (was && was.who === who && was.run === run) { carryTo(was.actor, at.x, at.z); const {corner: _, ...c} = was; return {...c, x: at.x, z: at.z, leg: 'with', t: 0, stuck: 0} }
  putBack(was)
  if (!canCome(run.level, who)) return null
  const actor = bodyOf(run.level, who), p: {x: number; z: number; from?: P} = run.level.hood!.people.find(q => q.id === who) ?? castSpotOf(run.level, who)!; if (!actor) return null
  p.from = {x: p.x, z: p.z}; carryTo(actor, at.x, at.z)
  return {run, who, actor, x: at.x, z: at.z, leg: 'with', t: 0, stuck: 0, side: 1}
}

/** one step of the street. `here` is said once: they stand in front of him. `stay`: something is still open between them, so they stay with him, and walk along when he walks; after it they go home. */
export function comesStep(c: Comes, run: HoodRun, dt: number, stay: boolean): {c: Comes | null; here: boolean} {
  const {sim, level} = run, seat = level.hood?.people.find(q => q.id === c.who)?.seat
  // whoever sits at a table gets up beside his chair first and walks round it, never through it or through his friend
  const tb = seat ? tableOf(seat) : null, off = (x: number, z: number) => (tb ? Math.hypot(x - tb.x, z - tb.z) : Infinity), rising = off(c.x, c.z) < TABLE.round
  const open = (x: number, z: number) => ground(level, x, z) && (rising || off(x, z) >= TABLE.round)
  // (in and out of the flat is by its door, and from one room to another by the doorway)
  const flat = level.hood?.home ?? null, door = (to: P): P => (flat && (roomAt(flat, c.x, c.z) || roomAt(flat, to.x, to.z)) ? flatStep(flat, (x, z) => ground(level, x, z), c, to) ?? to : to)
  const via = (to: P): P => (seat && rising ? besideSeat(seat, to) : door(to)), look = flat && roomAt(flat, c.x, c.z) ? 0 : 0.7
  if (c.run !== run) { // a fresh street (the yes itself lays one): the same person, where he stands, on their way home
    const actor = bodyOf(level, c.who); if (!actor) return {c: null, here: false}
    const p: {from?: P} = level.hood!.people.find(q => q.id === c.who) ?? castSpotOf(level, c.who)!; if (p.from) actor.home = {...p.from}; else p.from = {...actor.home}
    c = {...c, run, actor, leg: c.leg === 'to' ? 'home' : c.leg, t: 0}
  }
  const t = c.t + dt, gap = Math.hypot(c.x - sim.x, c.z - sim.z)
  bind(c)
  const put = (n: Comes): Comes => { carryTo(n.actor, n.x, n.z); return n }
  if (c.leg === 'to') {
    const wall = gap <= COMES.near + 0.1 && walled(level, c, sim)
    if (gap <= COMES.near && !wall) return {c: put({...c, leg: 'with', t: 0}), here: true}
    if (t > COMES.give || c.stuck > 2.5) return {c: put({...c, leg: 'home', t: 0, stuck: 0}), here: false}
    const s = stride(open, c, via(sim), Math.min(wall ? gap : gap - COMES.near + 0.05, (gap > (c.quick ? 3.2 : 9) || sim.speed > 3 ? COMES.hurry : COMES.pace) * dt), c.side, look)
    return {c: put(s ? {...c, ...s, t, stuck: 0} : {...c, t, stuck: c.stuck + dt, side: c.side === 1 ? -1 : 1}), here: false}
  }
  if (c.leg === 'with') {
    if (stay) {
      if (gap <= COMES.near + 0.6) return {c: put({...c, t: 0}), here: false}
      const s = stride(open, c, via(sim), Math.min(gap - COMES.near, (gap > 6 || sim.speed > 3 ? COMES.hurry : COMES.pace) * dt), c.side, look)
      return {c: put(s ? {...c, ...s, t: 0} : {...c, t: 0, side: c.side === 1 ? -1 : 1}), here: false}
    }
    return {c: put(t > 1.2 ? {...c, leg: 'home', t: 0, stuck: 0} : {...c, t}), here: false}
  }
  const own = c.actor.home, h = c.corner ?? own, left = Math.hypot(h.x - c.x, h.z - c.z), away = Math.hypot(own.x - sim.x, own.z - sim.z)
  // home; or round the corner they came from; or nobody sees the last of the way; or a way that will not open (nobody stands at a wall for good)
  if (left < (c.corner ? 0.6 : 0.15) || (gap > COMES.seen && away > COMES.seen) || (c.corner && gap > COMES.round + 3) || c.stuck > COMES.lost) return {c: letGo(c), here: false}
  // back to his chair the way he left it: to its side, and down
  const by = seat && !rising ? besideSeat(seat, c) : null
  const to = door(by && Math.hypot(by.x - c.x, by.z - c.z) >= 0.3 ? by : h), out = to !== h && to !== by, s = stride(by && Math.hypot(by.x - c.x, by.z - c.z) < 0.3 ? (x, z) => ground(level, x, z) : open, c, to, Math.min(left, COMES.pace * dt), c.side, look)
  // (a step that brings them no nearer is no step: they are turning on the spot)
  const nearer = !!s && (out ? Math.hypot(to.x - s.x, to.z - s.z) < Math.hypot(to.x - c.x, to.z - c.z) - COMES.pace * dt * 0.1 : Math.hypot(h.x - s.x, h.z - s.z) < left - COMES.pace * dt * 0.1)
  return {c: put(s ? {...c, ...s, t, stuck: nearer ? Math.max(0, c.stuck - dt) : c.stuck + dt} : {...c, t, stuck: c.stuck + dt, side: c.side === 1 ? -1 : 1}), here: false}
}

/** the day goes by without waiting for the last of somebody's walk home: they are on their way, past the talk (`clear` metres off, or as many seconds) */
export const homeward = (c: Comes | null): boolean => !c || (c.leg === 'home' && (Math.hypot(c.x - c.run.sim.x, c.z - c.run.sim.z) > COMES.clear || c.t > COMES.clear))
/** and by the time it has gone by they are home */
export function letGo(c: Comes | null): null {
  putBack(c)
  return null
}

/** the street is laid again while they are out of their place: they are put back on it, or their own spot would be wherever they stood */
export function putBack(c: Comes | null): void {
  if (!c) return
  const h = c.actor.home, p: {from?: P} | null = c.run.level.hood?.people.find(q => q.id === c.who) ?? castSpotOf(c.run.level, c.who)
  carryTo(c.actor, h.x, h.z); if (p) p.from = undefined
}

/** the giver of what he is doing stays at his side while the next thing to do is a word with them */
export const staysWith = (play: {plan: string | null}, who: string, step: {kind: string} | null | undefined, giver: string | null | undefined): boolean => !!play.plan && giver === who && step?.kind === 'talk'

/** who walks over to him now: between two chapters, out in the street, with nothing asked of him, once he has had a moment of his own */
export function whoComes(o: {free: boolean; plan: string | null; giver: string | null | undefined; mission: string | null | undefined; came: ReadonlySet<string>; idle: number}): string | null {
  return o.free && !o.plan && !!o.giver && !!o.mission && !o.came.has(o.mission) && o.idle >= COMES.rest ? o.giver : null
}
