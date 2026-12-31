/**
 * LIFE · the hood — a neighbourhood that notices you (pure).
 *
 * The street's small lives: a neighbour on a balcony, the kiosk owner lifting a hand, kids kicking a ball off a wall,
 * two old men at a board, a cat, friends meeting at the corner, supporters walking to the ground in twos and threes, a child
 * on somebody's shoulders, a mother with a child by the hand. Each is a SPOT: where it is (a function of time when it
 * walks), how near counts as noticing, and the short lines it may say (keys into `words.ts`: warm, club-agnostic, no fact).
 * Nothing here is done for the player: people greet him because he came near; the ball comes to his feet and goes back only
 * when he presses TALK/USE beside it (or, left alone, rolls home). Deterministic: no clock but its own, no random.
 */
import {walkerAt, type Level, type Walker} from '@/lib/life/rush/level'
import {behindFront} from './district/footprints'

export type AmbKind = 'balcony' | 'kiosk' | 'cat' | 'table' | 'kids' | 'hug' | 'pair' | 'shoulders' | 'mother' | 'trio'
export type AmbSpot = {
  id: string; kind: AmbKind; x: number; z: number; /** the way it faces (yaw), standing */ face: number; /** head height of whoever speaks, for the caption */ y: number
  /** metres a second toward the ground (0 stands), wrapping inside `span` */ v: number; span: readonly [number, number]
  /** in a real city: the pavement he walks, out and back */ way?: Walker
  r: number; lines: readonly string[]; /** seconds before it speaks again */ every: number
}
export type AmbCaption = {id: number; spot: string; key: string; t0: number; until: number}
export type Ball = {x: number; z: number; state: 'play' | /** the boy has stopped it under his foot and is looking at him: the invitation */ 'offer' | 'pass' | 'yours' | 'back'; homeX: number; wallX: number; z0: number; fx: number; fz: number; tx: number; tz: number; p: number; dur: number; t0: number; last: number; kicks: number; /** THREE AT THE WALL: the shots taken and the ones that went in; null when it is only a kickabout */ shoot: {n: number; goals: number} | null; /** the ball in flight is a shot, and whether it is going in */ shot?: {in: boolean} | null}
export type AmbState = {spots: AmbSpot[]; t: number; noticed: Record<string, number>; said: Record<string, number>; count: Record<string, number>; captions: AmbCaption[]; n: number; ball: Ball | null; /** their ball has rolled away down the street (threshold.ts): they have none until it is back */ lost?: boolean; /** another ball is out near the friend who keeps one up: his is put away */ friendRests?: boolean; /** where he was a step ago (his speed and direction are read from it) */ me?: {x: number; z: number}; /** when the player last kicked the ball back */ kickAt: number}
export type AmbEvent = {k: 'caption'; spot: string; key: string} | {k: 'kick'} | {k: 'notice'; spot: string} | /** the boy has stopped the ball and lifted a hand */ {k: 'invite'} | /** three at the wall are taken: how many went in */ {k: 'three'; goals: number} | {k: 'shot'; in: boolean}

const CAPTION_S = 3.6
const wrap = (z: number, a: number, b: number) => { const n = b - a; return a + ((((z - a) % n) + n) % n) }

/** where a spot is now (the ones that walk go down the street and come round again) */
export function spotAt(s: AmbSpot, t: number): {x: number; z: number; /** the way it walks */ face: number} {
  if (s.way) return walkerAt(s.way, t)
  return s.v ? {x: s.x, z: wrap(s.z - s.v * t, s.span[0], s.span[1]), face: s.face} : {x: s.x, z: s.z, face: s.face}
}

export function hoodAmbient(level: Level, lite = false): AmbState {
  const hood = level.hood
  if (!hood) throw new Error('not a hood level')
  const W = level.walk, gate = level.goal.z, c2 = level.crossings[1] ?? -134
  const span = [gate + 22, 12] as const, still = [0, 0] as const
  const kiosk = hood.people.find(p => p.id === 'kiosk')
  const stand = (id: string, kind: AmbKind, x: number, z: number, face: number, y: number, r: number, lines: string[], every = 38): AmbSpot => ({id, kind, x, z, face, y, v: 0, span: still, r, lines, every})
  const walk = (id: string, kind: AmbKind, x: number, z: number, v: number, lines: string[]): AmbSpot => ({id, kind, x, z, face: Math.PI, y: 1.95, v, span, r: 5.5, lines, every: 26})
  const spots: AmbSpot[] = [
    stand('balcony', 'balcony', W - 0.55, -12, -Math.PI / 2, 5.2, 13, ['hood.amb.balcony.1', 'hood.amb.balcony.2']),
    stand('cat', 'cat', -(W - 0.75), -18, Math.PI / 2, 1.5, 5, []),
    stand('table', 'table', W - 1.5, -26, -Math.PI / 2, 1.75, 6.5, ['hood.amb.table.1', 'hood.amb.table.2', 'hood.amb.table.3'], 24),
    stand('kids', 'kids', -(W - 2.6), -34, -Math.PI / 2, 1.7, 7, ['hood.amb.kids.play'], 60),
    walk('pair', 'pair', W - 2.6, -4, 1.05, ['hood.amb.pair.1', 'hood.amb.pair.2']),
    walk('shoulders', 'shoulders', -(W - 2.5), -84, 0.95, ['hood.amb.shoulders.1', 'hood.amb.shoulders.2']),
    walk('mother', 'mother', W - 2.4, -124, 0.85, ['hood.amb.mother.1', 'hood.amb.mother.2']),
  ]
  if (kiosk) spots.push(stand('kiosk', 'kiosk', kiosk.x, kiosk.z, Math.PI / 2, 2.0, 9, ['hood.amb.kiosk.1', 'hood.amb.kiosk.2'], 45))
  if (!lite) { spots.push(stand('hug', 'hug', -(W - 1.8), c2 - 11, 0, 1.95, 13, ['hood.amb.hug.1', 'hood.amb.hug.2'])); spots.push(walk('trio', 'trio', -(W - 2.3), -176, 1.1, ['hood.amb.trio.1', 'hood.amb.trio.2'])) }
  // A real city (owner, 26.12.2026: "figures pass through walls and fences"): these were set on the drawn street's own straight
  // line, and in Tel Aviv and Athens that line runs through houses. There they walk the city's pavements, one group to a
  // street, nearest his home first; and who would stand inside a house, or on a balcony with no wall behind it, is not there.
  if (hood.city) {
    const D = hood.city.district, home = level.start, free = level.walkers.filter(w => w.path && w.path.cum[w.path.cum.length - 1]! > 40)
      .map(w => ({w, d: Math.min(...w.path!.pts.map(q => Math.hypot(q[0] - home.x, q[1] - home.z)))})).sort((a, b) => a.d - b.d), taken: Walker[] = []
    for (const s of [...spots]) {
      if (s.v) { const f = free.find(q => !taken.some(t => t === q.w || Math.hypot(t.path!.pts[0]![0] - q.w.path!.pts[0]![0], t.path!.pts[0]![1] - q.w.path!.pts[0]![1]) < 12)); if (f) { taken.push(f.w); s.way = {...f.w, v: s.v, z0: f.w.z0 + 9} } }
      const out = s.v ? !s.way : s.kind === 'balcony' ? !behindFront(D, s.x + 1, s.z) : s.kind !== 'kids' && behindFront(D, s.x, s.z)
      if (out) spots.splice(spots.indexOf(s), 1)
    }
  }
  const k = spots.find(s => s.kind === 'kids')!
  const ball: Ball = {x: k.x - 0.4, z: k.z, state: 'play', homeX: k.x - 0.4, wallX: -(W - 0.42), z0: k.z, fx: 0, fz: 0, tx: 0, tz: 0, p: 0, dur: 1, t0: 0, last: -6, kicks: 0, shoot: null}
  return {spots, t: 0, noticed: {}, said: {}, count: {}, captions: [], n: 0, ball, kickAt: -9}
}

/** a line of the street over somebody's head */
export function say(a: AmbState, spot: string, key: string, out: AmbEvent[]): void {
  a.captions = a.captions.filter(c => c.spot !== spot)
  a.captions.push({id: ++a.n, spot, key, t0: a.t, until: a.t + CAPTION_S}); a.said[spot] = a.t
  out.push({k: 'caption', spot, key})
}

/** is the ball at his feet, waiting to be kicked back? */
/**
 * THREE AT THE WALL (the owner's report §5: a skill, not a timer). After three passes back the boy says "three at the
 * wall": the next three balls he is given are shots. The aim swings by itself (`aimAt`), and the press decides: inside
 * the posts (`AIM.zone` of the swing) it goes in. Nothing is spent and nothing is lost: the boy counts, out loud.
 */
/** his best of three, kept in the life's flags */
export const THREE_FLAG = 'kids:three'
export const AIM = {speed: 2.6, zone: 0.36, after: 3} as const
/** where the aim is, −1 … 1, `t` seconds after the ball stopped at his feet (it starts wide: a press without looking misses) */
export const aimAt = (t: number): number => Math.cos(t * AIM.speed)
/** the aim on the glass now, or null when the ball at his feet is not a shot */
export const ballAim = (a: AmbState, me: {x: number; z: number}): number | null => a.ball?.shoot && ballYours(a, me) ? aimAt(a.t - a.ball.t0) : null
export const ballYours = (a: AmbState, me: {x: number; z: number}): boolean => !a.lost && !!a.ball && a.ball.state === 'yours' && Math.hypot(a.ball.x - me.x, a.ball.z - me.z) < REACH

const PERIOD = 1.5
/** the invitation: seen from `see` metres, played inside `pass` when he slows under `slow` m/s or walks toward them, held `hold` seconds, offered again after `rest` (after `again` once he has played) */
export const OFFER = {see: 9, beat: 0.9, pass: 7.5, slow: 2.4, hold: 7, rest: 12, again: 3.5} as const
const REACH = 2.2
export function stepAmbient(a: AmbState, me: {x: number; z: number}, act: boolean, dt: number): AmbEvent[] {
  a.t += dt
  const out: AmbEvent[] = []
  if (a.captions.length && a.captions.some(c => c.until <= a.t)) a.captions = a.captions.filter(c => c.until > a.t)
  for (const s of a.spots) {
    const p = spotAt(s, a.t), d = Math.hypot(p.x - me.x, p.z - me.z)
    if (d < s.r) {
      if (a.noticed[s.id] === undefined) { a.noticed[s.id] = a.t; out.push({k: 'notice', spot: s.id}) }
      if (s.lines.length && a.t - (a.said[s.id] ?? -999) > s.every && a.captions.length < 2 && a.t - a.noticed[s.id]! > 0.7) { const n = a.count[s.id] ?? 0; a.count[s.id] = n + 1; say(a, s.id, s.lines[n % s.lines.length]!, out) }
    } else if (d > s.r * 2.4 && a.noticed[s.id] !== undefined && a.t - a.noticed[s.id]! > 20) delete a.noticed[s.id]
  }
  const b = a.lost ? null : a.ball
  if (b) {
    const dk = Math.hypot(b.homeX - me.x, b.z0 - me.z)
    // where he is going: his own speed and direction, from where he was a step ago
    const px = a.me?.x ?? me.x, pz = a.me?.z ?? me.z, vx = dt > 0 ? (me.x - px) / dt : 0, vz = dt > 0 ? (me.z - pz) / dt : 0, speed = Math.hypot(vx, vz)
    a.me = {x: me.x, z: me.z}
    if (b.state === 'play') {
      const u = (((a.t - b.t0) % PERIOD) + PERIOD) % PERIOD / PERIOD, tri = u < 0.5 ? u * 2 : 2 - u * 2
      b.x = b.homeX + (b.wallX - b.homeX) * tri; b.z = b.z0
      // THE INVITATION is made before it is needed: as he comes near (nine metres) the boy stops the ball under his foot
      // and looks at him. Once he has played with them the wait between invitations is short: a rally, if he stays.
      if (dk < OFFER.see && dk > 1.6 && a.t - b.last > (b.kicks > 0 ? OFFER.again : OFFER.rest) && u < 0.5) { b.state = 'offer'; b.t0 = a.t; b.x = b.homeX; out.push({k: 'invite'}); say(a, 'kids', 'hood.amb.kids.pass', out) }
    } else if (b.state === 'offer') {
      b.x = b.homeX; b.z = b.z0
      // it is taken up by slowing down or by walking toward them; it leaves the boy's foot only then, and it is played to
      // where he WILL be. Walking on is an answer too: the boy goes back to his wall and nothing is said about it.
      const toward = speed > 0.3 && (vx * (b.homeX - me.x) + vz * (b.z0 - me.z)) / (speed * (dk || 1)) > 0.5
      // (the lifted hand is SEEN first: the ball stays under his foot for a beat even when the answer is already yes)
      if (a.t - b.t0 > OFFER.beat && dk < OFFER.pass && dk > 1.3 && (speed < OFFER.slow || toward)) {
        const d = Math.hypot(me.x - b.x, me.z - b.z) || 1, dur = Math.max(0.5, d / 5), ax = me.x + vx * dur * 0.8, az = me.z + vz * dur * 0.8, dd = Math.hypot(ax - b.x, az - b.z) || 1
        b.state = 'pass'; b.fx = b.x; b.fz = b.z; b.tx = ax - (ax - b.x) / dd * 0.7; b.tz = az - (az - b.z) / dd * 0.7; b.p = 0; b.dur = dur
      } else if (dk > OFFER.see + 3 || a.t - b.t0 > OFFER.hold) { b.state = 'play'; b.t0 = a.t; b.last = a.t - OFFER.rest + OFFER.again }
    } else if (b.state === 'pass' || b.state === 'back') {
      b.p = Math.min(1, b.p + dt / b.dur)
      // a pass to him follows him: it ends at his feet even if he took a step while it rolled
      if (b.state === 'pass') { const dx = me.x - b.fx, dz = me.z - b.fz, d = Math.hypot(dx, dz) || 1, k = Math.min(1, dt * 4); b.tx += (me.x - dx / d * 0.7 - b.tx) * k; b.tz += (me.z - dz / d * 0.7 - b.tz) * k }
      const e = 1 - (1 - b.p) * (1 - b.p)
      b.x = b.fx + (b.tx - b.fx) * e; b.z = b.fz + (b.tz - b.fz) * e
      if (b.p >= 1) {
        if (b.state === 'pass') { b.state = 'yours'; b.t0 = a.t }
        // a shot ends at the wall (the kickabout goes on from there: half a period in), and the third one is counted
        else if (b.shot && b.shoot) { const g = b.shoot; b.state = 'play'; b.t0 = a.t - PERIOD / 2; b.last = a.t; b.shot = null
          if (g.n >= 3) { out.push({k: 'three', goals: g.goals}); say(a, 'kids', `hood.amb.kids.three.${g.goals}`, out); b.shoot = null; b.kicks = 0 } }
        else { b.state = 'play'; b.t0 = a.t; b.last = a.t } }
    } else {
      const d = Math.hypot(b.x - me.x, b.z - me.z)
      const home = (dur: number) => { b.state = 'back'; b.fx = b.x; b.fz = b.z; b.tx = b.homeX; b.tz = b.z0; b.p = 0; b.dur = dur }
      if (act && d < REACH && b.shoot) {
        const aim = aimAt(a.t - b.t0), hit = Math.abs(aim) < AIM.zone
        b.state = 'back'; b.fx = b.x; b.fz = b.z; b.tx = b.wallX; b.tz = b.z0 + aim * (hit ? 1.2 : 2.6); b.p = 0; b.dur = Math.max(0.35, Math.hypot(b.x - b.wallX, b.z - b.z0) / 11)
        b.shoot.n++; if (hit) b.shoot.goals++; b.shot = {in: hit}; a.kickAt = hit ? a.t : a.kickAt; out.push({k: 'shot', in: hit}); say(a, 'kids', hit ? 'hood.amb.kids.in' : 'hood.amb.kids.wide', out)
      }
      else if (act && d < REACH) { home(Math.max(0.45, Math.hypot(b.x - b.homeX, b.z - b.z0) / 7)); b.kicks++; a.kickAt = a.t; out.push({k: 'kick'})
        if (b.kicks >= AIM.after) { b.shoot = {n: 0, goals: 0}; say(a, 'kids', 'hood.amb.kids.three', out) } else say(a, 'kids', 'hood.amb.kids.nice', out) }
      else if (a.t - b.t0 > 9 || d > 10) { home(Math.max(1, Math.hypot(b.x - b.homeX, b.z - b.z0) / 2.4)); say(a, 'kids', 'hood.amb.kids.again', out) }
    }
  }
  return out
}

/** every words key the street may say (for the test that none is missing) */
export const ambientKeys = (a: AmbState): string[] => [...a.spots.flatMap(s => s.lines), 'hood.amb.kids.pass', 'hood.amb.kids.nice', 'hood.amb.kids.again', 'hood.amb.kids.three', 'hood.amb.kids.in', 'hood.amb.kids.wide', 'hood.amb.kids.three.0', 'hood.amb.kids.three.1', 'hood.amb.kids.three.2', 'hood.amb.kids.three.3']

/** how near the children's wall a ball in the street is one ball too many (owner, 31.12.2026: "there are two balls") */
export const ONE_BALL = 14
/**
 * ONE BALL IN THE STREET. A ball that rolls to his feet is the children's own, so while it is out theirs is not at the wall;
 * and a friend keeps his ball up only where no other is in the picture. Returns whose are left.
 */
export function oneBall(o: {kids: {x: number; z: number} | null; loose: {x: number; z: number} | null; friend: {x: number; z: number}}): {kids: boolean; friend: boolean} {
  const by = (a: {x: number; z: number} | null, c: {x: number; z: number} | null) => !!a && !!c && Math.hypot(a.x - c.x, a.z - c.z) < ONE_BALL
  const kids = !!o.kids && !by(o.kids, o.loose)
  return {kids, friend: !by(o.friend, o.loose) && !(kids && by(o.friend, o.kids))}
}
