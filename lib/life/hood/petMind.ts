/**
 * LIFE · what DUBEL and TUL do with their day (owner, 25.12.2026: "natural things with DUBEL and TUL: that he does not just
 * follow you, that there is a cool interaction with him"; rule life-pets-have-a-mind).
 *
 * DUBEL hears his step on the pavement and is at the door before it opens. He runs in a loop round him, sits by him a
 * while, and then goes about his own business: a nose at the sofa where TUL sleeps, a look at the door, his bed, the
 * ball. The ball is his way of asking: he carries it over, puts it down and stands back. Thrown, he fetches it; after a
 * few he lies down where he is. A stroke, and he leans in. He follows only when he is left behind, never at the heel.
 * TUL sleeps on the sofa, stretches, takes the warm place on the floor, looks up at a ball and at a nose that comes
 * too near (and then it is he who leaves).
 * Pure and seeded: the same flat and the same steps give the same day. Nothing here touches the story.
 */
import type {HomePlan} from './places/home'

type V = {x: number; z: number}
export type DogMode = 'lie' | 'trot' | 'sit' | 'stand'
export type DogAct = 'bed' | 'door' | 'greet' | 'near' | 'cat' | 'watch' | 'rest' | 'offer' | 'wait' | 'fetch' | 'bring' | 'stroked'
export type DogState = V & {face: number; mode: DogMode; /** seconds since he last saw the hero in the flat */ alone: number; /** the gait's phase */ ph: number
  act: DogAct; /** seconds in this act */ t: number; /** which of his own errands comes next */ turn: number; /** where this act takes him */ to: V | null; /** seconds he has got nowhere */ stuck: number; /** throws since he last rested */ throws: number}
export type Ball = V & {/** height over the floor */ y: number; /** in his mouth */ held: boolean; /** in the air: from, to, seconds */ fly: {a: V; b: V; t: number} | null}
export type CatState = V & {face: number; mode: 'asleep' | 'sit' | 'stand' | 'walk'; /** 0 on the floor, 1 on the sofa */ up: number; act: 'sofa' | 'floor' | 'to-floor' | 'to-sofa'; t: number; awake: number}
export type Pets = {dog: DogState; ball: Ball; cat: CatState}
export type HeroAt = V & {/** the lens's yaw */ view?: number; /** a day with a match in it */ matchday?: boolean}

export const THROWS = 4, FLY = 0.75
/** his bed on the living-room floor, by the sofa; TUL's place on the sofa itself */
export const dogBed = (p: HomePlan) => ({x: p.rooms.living.x0 + 1.8, z: p.door.z - 1.5})
export const catSpot = (p: HomePlan) => ({x: p.rooms.living.x0 + 0.6, z: p.door.z - 0.4, y: p.y + 0.62})
/** the warm place on the floor, under the window */
export const catSun = (p: HomePlan): V => ({x: p.rooms.living.x0 + 1.45, z: p.door.z + 1.5})
export const atDoor = (p: HomePlan): V => ({x: p.wallX - 0.95, z: p.door.z})
const ballHome = (p: HomePlan): V => ({x: p.rooms.living.x1 - 1.2, z: p.door.z + 2.2})

export const newDog = (p: HomePlan): DogState => ({...dogBed(p), face: Math.PI / 2, mode: 'lie', alone: 99, ph: 0, act: 'bed', t: 0, turn: 0, to: null, stuck: 0, throws: 0})
export const newPets = (p: HomePlan): Pets => { const c = catSpot(p); return {dog: newDog(p), ball: {...ballHome(p), y: 0.06, held: false, fly: null}, cat: {x: c.x, z: c.z, face: 0.4, mode: 'asleep', up: 1, act: 'sofa', t: 0, awake: 0}} }

const inside = (p: HomePlan, x: number, z: number) => Object.values(p.rooms).some(r => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1)
const blocked = (p: HomePlan, x: number, z: number, m = 0.2) => p.things.some(t => t.h > 0.3 && x > t.x0 - m && x < t.x1 + m && z > t.z0 - m && z < t.z1 + m)
export const free = (p: HomePlan, q: V, m = 0.2) => inside(p, q.x, q.z) && !blocked(p, q.x, q.z, m)
const far = (a: V, b: V) => Math.hypot(a.x - b.x, a.z - b.z)
/** a free spot round a point, the asked side first */
function beside(p: HomePlan, c: V, yaw: number, r: number): V {
  for (const k of [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2, Math.PI]) { const q = {x: c.x + Math.sin(yaw + k) * r, z: c.z + Math.cos(yaw + k) * r}; if (free(p, q)) return q }
  return c
}

/** where he brings it: in front of him and to the side, where the player sees it */
const before = (p: HomePlan, h: HeroAt): V => beside(p, h, (h.view ?? 0) + 0.6, 1.05)

/** he knocks it away with the inside of his foot, where the player is looking: a line in the picture before a longer one behind the lens */
export function kickBall(s: Pets, p: HomePlan, hero: V, face: number): Pets {
  if (s.ball.held || s.ball.fly) return s
  let best: V | null = null, bd = 0
  // (a little to one side first: straight ahead is behind his own back)
  for (const k of [0.45, -0.45, 0, 0.9, -0.9, 1.6, -1.6, 2.4, -2.4, Math.PI]) {
    let d = 0; for (let r = 0.4; r <= 4.2; r += 0.2) { if (!free(p, {x: hero.x + Math.sin(face + k) * r, z: hero.z + Math.cos(face + k) * r}, 0.12)) break; d = r }
    if (Math.abs(k) > 1 && bd >= 1.4) break
    if (d > bd + 0.5) { bd = d; best = {x: hero.x + Math.sin(face + k) * d, z: hero.z + Math.cos(face + k) * d} }
  }
  if (!best || bd < 1) return s
  return {...s, ball: {...s.ball, x: hero.x, z: hero.z, held: false, fly: {a: {x: hero.x, z: hero.z}, b: best, t: 0}}, dog: {...s.dog, act: 'fetch', t: 0, to: best, stuck: 0, throws: s.dog.throws + 1}}
}
/** a stroke: he stands into it, then sits against his leg */
export const strokeDog = (s: Pets): Pets => ({...s, dog: {...s.dog, act: 'stroked', t: 0, to: null}})
export const strokeCat = (s: Pets): Pets => ({...s, cat: {...s.cat, awake: 9, mode: s.cat.mode === 'walk' ? 'stand' : 'sit'}})
/** he has put the ball down and is asking */
export const asksForBall = (s: Pets): boolean => s.dog.act === 'wait'

/** his own errands, in the order he does them: never the same twice running */
const ERRANDS: readonly DogAct[] = ['offer', 'cat', 'offer', 'watch', 'rest', 'offer', 'cat', 'rest']
const LONG: Partial<Record<DogAct, number>> = {greet: 4, near: 15, cat: 5, watch: 7, rest: 14, offer: 14, wait: 11, fetch: 9, bring: 9, stroked: 3.2}

export function petsStep(s: Pets, p: HomePlan, hero: HeroAt | null, dt: number): Pets {
  const here = !!hero && inside(p, hero.x, hero.z), d0 = s.dog, home = s.cat.up > 0.5
  let d: DogState = {...d0, t: d0.t + dt, alone: here ? 0 : d0.alone + dt}, ball = s.ball
  const go = (act: DogAct, to: V | null = null) => { d = {...d, act, t: 0, to, stuck: 0} }

  /* the ball in the air */
  if (ball.fly) { const t = Math.min(1, ball.fly.t + dt / FLY), {a, b} = ball.fly; ball = {...ball, x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, y: 0.06 + Math.sin(t * Math.PI) * 0.42, fly: t < 1 ? {a, b, t} : null} }

  /* what he is about */
  if (!here) {
    const heard = !!hero && Math.hypot(hero.x - p.door.x, hero.z - p.door.z) < 7
    // he heard the step, or it is a match day and he waits as if he were coming too
    if (heard || hero?.matchday) { if (d.act !== 'door') go('door', atDoor(p)) }
    else if (d.act !== 'bed' && d.act !== 'door') go('door', atDoor(p))
    else if (d.act === 'door' && d.alone > 30) go('bed', dogBed(p))
    if (ball.held) ball = {...ball, held: false, y: 0.06}
  } else {
    const h = hero!, gap = far(d, h), done = d.t > (LONG[d.act] ?? 0) || d.stuck > 1.6
    if (d0.alone > 0.5 && (d.act === 'door' || d.act === 'bed')) go('greet')
    else if (d.act === 'door' || d.act === 'bed') go('near')
    else if (d.act === 'greet' && done) go('near')
    else if (d.act === 'stroked' && done) go('near')
    else if (d.act === 'fetch' && (d.t > 9 || d.stuck > 2.5)) go('near')
    else if (d.act === 'near' && done && gap < 2.4) { const act = ERRANDS[d.turn % ERRANDS.length]!; d = {...d, turn: d.turn + 1}
      if (act === 'offer') go('offer', {x: ball.x, z: ball.z})
      else if (act === 'cat') go('cat', home ? {x: p.rooms.living.x0 + 1.35, z: catSpot(p).z} : beside(p, s.cat, 1.2, 0.55))
      else if (act === 'watch') go('watch', atDoor(p))
      else go('rest', dogBed(p)) }
    else if ((d.act === 'cat' || d.act === 'watch' || d.act === 'rest' || d.act === 'offer' || d.act === 'wait') && done) { if (ball.held) ball = {...ball, held: false, y: 0.06}; go('near') }
    // the ball: up from the floor, over to him, down at his feet, and a step back
    if (d.act === 'offer' && !ball.held && far(d, ball) < 0.42) { ball = {...ball, held: true}; go('bring') }
    if (d.act === 'fetch' && !ball.fly && far(d, ball) < 0.42) { ball = {...ball, held: true}; go('bring') }
    if (d.act === 'bring' && (far(d, before(p, h)) < 0.2 || gap < 1.6 && d.stuck > 0.5 || done)) { ball = {...ball, held: false, y: 0.06, x: d.x + Math.sin(d.face) * 0.36, z: d.z + Math.cos(d.face) * 0.36, fly: null}
      // enough: he lies down where he is, the ball between his paws
      if (d.throws >= THROWS) { d = {...d, throws: 0}; go('rest') } else go('wait') }
  }

  /* where that takes him */
  let goal: V | null = null, stop = 0.08, pace = 1.3, look: V | null = null, rest: DogMode = 'stand'
  const h = here ? hero! : null
  switch (d.act) {
    case 'bed': goal = d.to; rest = 'lie'; break
    case 'door': goal = d.to; pace = 2; look = p.door; rest = 'sit'; break
    case 'greet': { // a loop round him, close and quick, then he stands into his legs
      if (d.t < 2.6) { const a = Math.atan2(d.x - h!.x, d.z - h!.z) + 1.1; goal = beside(p, h!, a, 0.8); pace = 2.6 } look = h; break }
    case 'near': { // he picks a place by him once, at his side as the lens sees them, and keeps it; he gets up again only when he is left behind
      if (!d.to || far(d.to, h!) > 2.3) d = {...d, to: beside(p, h!, h!.view !== undefined ? h!.view + 0.9 : Math.atan2(d.x - h!.x, d.z - h!.z), 0.95)}
      goal = d.to; pace = far(d, h!) > 2.6 ? 2.6 : 1.5; look = h; rest = 'sit'; break }
    case 'cat': goal = d.to; pace = 0.8; look = s.cat; break
    case 'watch': goal = d.to; look = p.door; rest = 'sit'; break
    case 'rest': goal = d.to; pace = 0.8; rest = 'lie'; break
    case 'offer': goal = {x: ball.x, z: ball.z}; stop = 0.36; pace = 1.5; break
    case 'fetch': goal = ball.fly ? ball.fly.b : {x: ball.x, z: ball.z}; stop = 0.36; pace = 3; look = goal; break
    case 'bring': goal = before(p, h!); stop = 0.1; pace = 1.7; look = h; break
    case 'wait': look = h; rest = 'stand'; break
    case 'stroked': look = h; rest = d.t > 1.7 ? 'sit' : 'stand'; break
  }
  const moved = walk(d, p, goal, stop, pace, dt)
  d = {...d, ...moved.at, ph: d.ph + (moved.v > 0 ? dt * (moved.v / 0.9) : dt * 0.3), stuck: goal && !moved.there && moved.v < 0.05 ? d.stuck + dt : 0}
  d.mode = moved.v > 0 ? 'trot' : moved.there || !goal || d.stuck > 0.4 ? rest : d.mode === 'trot' ? 'stand' : d.mode
  if (moved.v === 0 && look && d.mode !== 'lie') d.face = turn(d.face, Math.atan2(look.x - d.x, look.z - d.z), dt * 6)
  if (ball.held) ball = {...ball, x: d.x + Math.sin(d.face) * 0.36, z: d.z + Math.cos(d.face) * 0.36, y: 0.4}

  return {dog: d, ball, cat: catStep(s.cat, p, h, {nosy: d.act === 'cat' && d.mode !== 'trot' && far(d, s.cat) < 1.1, ball: !!ball.fly}, dt)}
}

const turn = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k)
/* his way through the house: the floor in small squares, spread out from where he is going, so a table with its chairs round it
 * is walked round and never a dead end (31.12.2026: when the chairs became solid he stood behind one and never came to the door) */
const SQ = 0.15
type Floor = {x0: number; z0: number; w: number; h: number; ok: Uint8Array; ways: Map<number, Int16Array>}
const floors = new WeakMap<HomePlan, Floor>()
function floorOf(p: HomePlan): Floor {
  const had = floors.get(p); if (had) return had
  const r = Object.values(p.rooms), x0 = Math.min(...r.map(q => q.x0)), z0 = Math.min(...r.map(q => q.z0))
  const w = Math.ceil((Math.max(...r.map(q => q.x1)) - x0) / SQ), h = Math.ceil((Math.max(...r.map(q => q.z1)) - z0) / SQ), ok = new Uint8Array(w * h)
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) ok[j * w + i] = free(p, {x: x0 + (i + 0.5) * SQ, z: z0 + (j + 0.5) * SQ}) ? 1 : 0
  const f: Floor = {x0, z0, w, h, ok, ways: new Map()}; floors.set(p, f); return f
}
/** the open square nearest a point */
function squareAt(f: Floor, q: V): number {
  const ci = Math.floor((q.x - f.x0) / SQ), cj = Math.floor((q.z - f.z0) / SQ); let best = -1, bd = Infinity
  for (let j = Math.max(0, cj - 4); j <= Math.min(f.h - 1, cj + 4); j++) for (let i = Math.max(0, ci - 4); i <= Math.min(f.w - 1, ci + 4); i++) { const d = (i - ci) ** 2 + (j - cj) ** 2; if (f.ok[j * f.w + i] && d < bd) { bd = d; best = j * f.w + i } }
  return best
}
function wayTo(f: Floor, to: number): Int16Array {
  const had = f.ways.get(to); if (had) return had
  const d = new Int16Array(f.w * f.h).fill(-1), q = [to]; d[to] = 0
  for (let n = 0; n < q.length; n++) { const c = q[n]!, i = c % f.w; for (const k of [i > 0 ? c - 1 : -1, i < f.w - 1 ? c + 1 : -1, c - f.w, c + f.w]) if (k >= 0 && k < d.length && f.ok[k] && d[k]! < 0) { d[k] = d[c]! + 1; q.push(k) } }
  if (f.ways.size > 5) f.ways.clear()
  f.ways.set(to, d); return d
}
const clear = (p: HomePlan, a: V, b: V) => { const n = Math.ceil(far(a, b) / 0.08); for (let i = 1; i <= n; i++) if (!free(p, {x: a.x + (b.x - a.x) * i / n, z: a.z + (b.z - a.z) * i / n})) return false; return true }
/** where he heads now: the place itself when nothing stands between, else the furthest corner of his way that he can see */
function toward(p: HomePlan, s: V, goal: V): V {
  if (clear(p, s, goal)) return goal
  const f = floorOf(p), from = squareAt(f, s), to = squareAt(f, goal); if (from < 0 || to < 0) return goal
  const d = wayTo(f, to); if (d[from]! <= 0) return goal
  let c = from, out: V | null = null
  while (d[c]! > 0) {
    const i = c % f.w, near = [i > 0 ? c - 1 : -1, i < f.w - 1 ? c + 1 : -1, c - f.w, c + f.w]; let n = -1
    for (const k of near) if (k >= 0 && k < d.length && d[k]! === d[c]! - 1 && (n < 0 || Math.abs(k - c) !== 1)) n = k
    if (n < 0) break
    c = n; const q = {x: f.x0 + (c % f.w + 0.5) * SQ, z: f.z0 + (Math.floor(c / f.w) + 0.5) * SQ}
    if (clear(p, s, q)) out = q; else if (out) break
  }
  return out ?? {x: f.x0 + (from % f.w + 0.5) * SQ, z: f.z0 + (Math.floor(from / f.w) + 0.5) * SQ}
}
/** one step on the floor, round the furniture; along whichever axis is open when he is brushed against it */
function walk(s: V & {face: number}, p: HomePlan, goal: V | null, stop: number, pace: number, dt: number): {at: V & {face: number}; v: number; there: boolean} {
  if (!goal) return {at: {x: s.x, z: s.z, face: s.face}, v: 0, there: true}
  const dist = far(s, goal)
  if (dist <= stop + 0.03) return {at: {x: s.x, z: s.z, face: s.face}, v: 0, there: true}
  const via = toward(p, s, goal), dx = via.x - s.x, dz = via.z - s.z, leg = Math.max(1e-4, Math.hypot(dx, dz)), v = Math.min(pace, 0.35 + dist * 1.8), step = Math.min(via === goal ? dist - stop : leg, v * dt), nx = s.x + dx / leg * step, nz = s.z + dz / leg * step
  const at = free(p, {x: nx, z: nz}) ? {x: nx, z: nz} : free(p, {x: s.x + Math.sign(dx) * step, z: s.z}) && Math.abs(dx) > 0.05 ? {x: s.x + Math.sign(dx) * step, z: s.z} : free(p, {x: s.x, z: s.z + Math.sign(dz) * step}) && Math.abs(dz) > 0.05 ? {x: s.x, z: s.z + Math.sign(dz) * step} : {x: s.x, z: s.z}
  const real = Math.hypot(at.x - s.x, at.z - s.z) / Math.max(dt, 1e-4)
  return {at: {...at, face: turn(s.face, real > 0.02 ? Math.atan2(at.x - s.x, at.z - s.z) : Math.atan2(dx, dz), dt * 8)}, v: real, there: false}
}

/** TUL: she keeps her own hours */
function catStep(c0: CatState, p: HomePlan, hero: V | null, o: {nosy: boolean; ball: boolean}, dt: number): CatState {
  let c: CatState = {...c0, t: c0.t + dt, awake: Math.max(0, c0.awake - dt)}
  const sofa = catSpot(p), sun = catSun(p), edge = {x: sofa.x + 0.75, z: sofa.z + 0.95}
  if (hero && far(hero, c) < 1.1 || o.nosy || o.ball) c.awake = Math.max(c.awake, o.nosy ? 4 : 6)
  if (c.act === 'sofa' && c.t > 48 && c.awake <= 0) c = {...c, act: 'to-floor', t: 0}
  else if (c.act === 'floor' && (c.t > 30 && c.awake <= 0 || o.nosy && c.t > 3)) c = {...c, act: 'to-sofa', t: 0}
  if (c.act === 'sofa' || c.act === 'floor') return {...c, mode: c.awake > 0 ? 'sit' : 'asleep', up: c.act === 'sofa' ? 1 : 0, face: c.awake > 0 && hero && c.act === 'floor' ? turn(c.face, Math.atan2(hero.x - c.x, hero.z - c.z), dt * 3) : c.face}
  // up on her feet, a stretch, down (or up) in one jump, and across the floor
  if (c.t < 1.1) return {...c, mode: 'stand'}
  const down = c.act === 'to-floor', k = Math.min(1, (c.t - 1.1) / 0.45)
  if (down) {
    if (k < 1) return {...c, mode: 'stand', x: sofa.x + (edge.x - sofa.x) * k, z: sofa.z + (edge.z - sofa.z) * k, up: 1 - k * k, face: turn(c.face, Math.atan2(edge.x - sofa.x, edge.z - sofa.z), dt * 14)}
    const d = far(c, sun); if (d < 0.05 || c.t > 9) return {...c, act: 'floor', t: 0, up: 0, mode: 'sit', awake: 3}
    const s = Math.min(d, 0.5 * dt); return {...c, mode: 'walk', up: 0, x: c.x + (sun.x - c.x) / d * s, z: c.z + (sun.z - c.z) / d * s, face: turn(c.face, Math.atan2(sun.x - c.x, sun.z - c.z), dt * 7)}
  }
  const d = far(c, edge)
  if (c.up === 0 && d > 0.05 && c.t < 9) { const s = Math.min(d, 0.5 * dt); return {...c, mode: 'walk', x: c.x + (edge.x - c.x) / d * s, z: c.z + (edge.z - c.z) / d * s, face: turn(c.face, Math.atan2(edge.x - c.x, edge.z - c.z), dt * 7)} }
  const u = Math.min(1, c.up + dt / 0.45); if (u >= 1) return {...c, act: 'sofa', t: 0, x: sofa.x, z: sofa.z, up: 1, mode: 'sit', awake: 4, face: 0.4}
  return {...c, mode: 'stand', up: u, x: edge.x + (sofa.x - edge.x) * u, z: edge.z + (sofa.z - edge.z) * u, face: turn(c.face, Math.atan2(sofa.x - edge.x, sofa.z - edge.z), dt * 14)}
}

/* ───────────── what is said of them: each line once in a life ───────────── */
type Flags = Readonly<Record<string, string | number | boolean>>
export const petLineFlag = (key: string) => `pet:said:${key}`
const LINES = {dubel: 3, tul: 3, ball: 2} as const
/** the next line nobody has heard yet, at his age; null when they have all been said (then the animal speaks for himself) */
export function petLine(flags: Flags, who: keyof typeof LINES, age: number): string | null {
  const band = age < 12 ? 'kid' : age < 18 ? 'teen' : 'grown'
  for (let n = 0; n < LINES[who]; n++) { const key = `hood.pet.${who}.${band}${n ? `.${n}` : ''}`; if (!flags[petLineFlag(key)]) return key }
  return null
}
