/**
 * LIFE · every hand in every act played in the street, measured on the real bodies (owner, 24.12.2026, about a boy at a kitchen
 * table: "it looks like something else; mind the lens, the body and the direction"). Two things are held:
 *  1. nobody's hand rests in front of his own lap while he stands, in any act, any variant, on a boy's body and on a man's;
 *     Nor is anybody's face at somebody's lap, and no two people stand in one place;
 *  2. a hand that is said to hold something is where the thing is, give or take a palm: he bends to it (human/toward.ts).
 * The one exception is the owner's own: the flare that goes down the front of a man's trousers (gate-flare, from eighteen).
 */
import * as THREE from 'three'
import {beforeAll, describe, expect, it, vi} from 'vitest'
import {diskFetch, diskLoader} from './helpers/life-bodies'
vi.mock('three/examples/jsm/loaders/GLTFLoader.js', async o => diskLoader(await o()))
import {pose, type Pose} from '@/lib/life/rush-render/figure'
import {createTroupe, humanOf, type HumanOptions} from '@/lib/life/rush-render/human/human'
import {loadChar} from '@/lib/life/rush-render/human/kit'
import {palmOf} from '@/lib/life/rush-render/human/arms'
import {readRig} from '@/lib/life/rush-render/human/rig'
import {IN_WORLD, def3d, newAct3d} from '@/lib/life/hood/acts3d'
import {exitOf, filmCam} from '@/lib/life/hood/acts3d/film'
import {glassOf} from '@/lib/life/hood/acts3d/project'
import type {ArenaActor} from '@/lib/life/hood/acts3d/types'

const VARIANTS: Partial<Record<string, readonly string[]>> = {
  'ball-back': ['pitch'], 'one-taxi': ['pool'], 'terrace-echo': ['lead'], 'convoy-ride': ['market'], 'straight-face': ['awake', 'bus', 'bluff'],
  'run-for-it': ['yards', 'their-street', 'catch', 'market', 'bait', 'crowd', 'sound', 'retell'], 'dads-hand': ['old'], 'hold-tongue': ['board', 'dad', 'ofir', 'scarf'],
  'eye-level': ['third'], 'march-walk': ['dad', 'fire'], 'three-windows': ['four', 'night', 'week', 'row'], 'last-bus': ['leave', 'street'], 'shelter-shift': ['first', 'max'],
  'stall-shift': ['cup', 'kiosk'], 'swap-wall': ['cafe'], 'through-crowd': ['rows', 'against'], 'turn-and-take': ['up', 'leak'], 'two-minutes': ['quiet', 'line'],
}
/** played by a boy: the reach is held to on his body too */
const BOYS_OWN: ReadonlySet<string> = new Set(['hold-tongue', 'first-touch', 'street-football', 'dads-hand'])
/** where two people hug, and it is the scene: a father and his child, a man in the crowd after the cup */
const HUGS: ReadonlySet<string> = new Set(['eye-level', 'run-for-it'])
const HZ = 5, MANY = 9, SECONDS = 32, HELD = 4, REACH = 0.3
let men: THREE.Object3D[] = [], boys: THREE.Object3D[] = [], women: THREE.Object3D[] = []
beforeAll(async () => {
  vi.stubGlobal('fetch', diskFetch); vi.stubGlobal('window', {}); vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  await Promise.all((['father', 'boy', 'mother'] as const).map(c => loadChar(c)))
  const troupe = createTroupe({streetLight: true, expressive: true, max: 64, lite: false, year: () => 1995}); troupe.unseen(true)
  const make = (c: 'father' | 'boy' | 'mother', height: number) => Array.from({length: MANY}, (_, i) => troupe.make(c, {top: '#b3262c', pants: '#3d5878', hair: '#2a1d16', height, rank: 1, seed: i * 37 + 5} as HumanOptions, () => new THREE.Group()))
  men = make('father', 1.76); boys = make('boy', 1.42); women = make('mother', 1.65); await troupe.dressing()
}, 60_000)

/** plays one act and says which hands rested in the lap, and which stayed off what they hold */
function watch(id: string, v: string | undefined, figs: THREE.Object3D[], tap: boolean): {lap: string[]; off: string[]} {
  const d = def3d(id as never)!, s = newAct3d(id as never, {seed: 7, v} as never)!, lap = new Map<string, number>(), off = new Map<string, number>(), was = new Map<string, {u: number; y: number; v: number; n: number}>(), out = {lap: new Set<string>(), off: new Set<string>()}, p = new THREE.Vector3()
  for (let n = 1; n < 30 * SECONDS && !(s.done && n > 30 * 12); n++) {
    d.step(s, 1 / 30); if (tap && n % 27 === 0 && !s.done) d.tap(s)
    if (n % (30 / HZ)) continue
    const phase = (s as {phase?: string}).phase ?? '', all: (ArenaActor & {who?: string})[] = [d.hero(s) as ArenaActor, ...((d.cast?.(s) ?? []) as (ArenaActor & {who: string})[])].slice(0, MANY)
    const near: {w: string; h: THREE.Vector3; p: THREE.Vector3; up: boolean}[] = []
    all.forEach((a, i) => {
      const q = a.pose, who = i ? a.who! : 'hero', f = (who === 'kid' ? boys : who === 'mum' ? women : figs)[i]!
      f.position.set(-a.at.u, a.at.y, a.at.v); f.rotation.y = a.face; f.updateMatrixWorld(true)
      pose(f, {...q, sit: !!q.sit, reach: q.reachR ? {x: -q.reachR.u, y: q.reachR.y, z: q.reachR.v} : null, reachL: q.reachL ? {x: -q.reachL.u, y: q.reachL.y, z: q.reachL.v} : null} as unknown as Pose, n / 30, 1 / HZ)
      const H = humanOf(f as never)!, r = H.rig!; f.updateMatrixWorld(true); readRig(r); const k = r.A.k, hip = r.j.pelvis.p
      { const h = r.j.head.p.clone(), at = r.j.pelvis.p.clone(); H.model!.localToWorld(h); H.model!.localToWorld(at); near.push({w: who, h, p: at, up: !q.sit && !q.knees && !q.dive}) }
      // the picture the owner stopped at: both hands together before him, at the height of the lap, whatever they hold there
      const before = (side: 'r' | 'l') => { palmOf(r, side, p); return Math.abs(p.x - hip.x) < 0.19 * k && p.y < hip.y + 0.05 * k && p.y > hip.y - 0.3 * k && p.z - hip.z > 0.03 * k && p.z - hip.z < 0.45 * k }
      { const key = `${who}.both.${phase}`, both = !q.panting && !q.sit && !q.dive && !q.knees && !q.speed && (q.crouch ?? 0) < 0.6 && before('r') && before('l'); lap.set(key, both ? (lap.get(key) ?? 0) + 1 : 0); if (lap.get(key)! >= HELD) out.lap.add(key) }
      for (const side of ['r', 'l'] as const) {
        const g = side === 'r' ? q.reachR : q.reachL, key = `${who}.${side}.${phase}`; palmOf(r, side, p)
        const inLap = !q.sit && !q.dive && !q.knees && !q.speed && Math.abs(p.x - hip.x) < 0.11 * k && p.y < hip.y + 0.05 * k && p.y > hip.y - 0.22 * k && p.z - hip.z > 0.03 * k && p.z - hip.z < 0.29 * k
        lap.set(key, inLap ? (lap.get(key) ?? 0) + 1 : 0); if (lap.get(key)! >= HELD) out.lap.add(key)
        // an open hand that goes out after somebody is not holding him yet
        if (!g || (q.grip ?? 1) < 0.25) { was.delete(key); off.delete(key); continue }
        const w = was.get(key), still = !!w && Math.hypot(w.u - g.u, w.y - g.y, w.v - g.v) < 0.03; was.set(key, {...g, n: still ? w!.n + 1 : 0}); if (!still || was.get(key)!.n < HELD) continue
        p.copy(r.j[side === 'r' ? 'hand_r' : 'hand_l'].p); H.model!.localToWorld(p); const miss = p.distanceTo(new THREE.Vector3(-g.u, g.y, g.v))
        if (miss > REACH) out.off.add(`${key} ${miss.toFixed(2)} m from (${g.u.toFixed(2)}, ${g.y.toFixed(2)}, ${g.v.toFixed(2)})`)
      } })
    // two people are two people: nobody stands inside another, no two faces touch (one on another's knees in a full taxi may be near), and nobody's face is at another's lap
    for (let i = 0; i < near.length; i++) for (let j = i + 1; j < near.length; j++) { const A = near[i]!, B = near[j]!, low = (x: typeof A, y: typeof A) => (x.up ? Math.abs(x.p.y - y.h.y) + Math.hypot(x.p.x - y.h.x, x.p.z - y.h.z) : 9)
      for (const [what, bad] of [['in one place', !HUGS.has(id) && A.h.distanceTo(B.h) < (id === 'one-taxi' ? 0.2 : 0.3)], ['a face at a lap', Math.min(low(A, B), low(B, A)) < 0.48]] as const) { const key = `${A.w} and ${B.w}, ${what}.${phase}`; lap.set(key, bad ? (lap.get(key) ?? 0) + 1 : 0); if (lap.get(key)! >= HELD) out.off.add(key) } }
  }
  return {lap: [...out.lap], off: [...out.off]}
}
describe.each(IN_WORLD.map(id => [id as string]))('the hands in %s', id => {
  it('never rest in front of the lap, and are where the thing is', () => {
    for (const v of [undefined, ...VARIANTS[id] ?? []]) for (const tap of [true, false]) for (const kid of [false, true]) {
      const seen = watch(id, v, kid ? boys : men, tap), at = `${id}${v ? '#' + v : ''} ${tap ? 'played' : 'left alone'} on a ${kid ? 'boy' : 'man'}`
      if (id !== 'gate-flare') expect(seen.lap, at).toEqual([])
      if (!kid || BOYS_OWN.has(id)) expect(seen.off, at).toEqual([])
    }
  }, 60_000)
})

/** the kitchen that went well: she kneels on the floor, a step to his side, and the last picture is her face (24.12.2026: the lens
 *  went to where her head had been before she learned to bend, and lost it off the glass) */
describe('his mother sews the knee', () => {
  it.each([['quiet', 390 / 844], ['quiet', 1366 / 768], ['said', 390 / 844], ['said', 1366 / 768]] as const)('%s, her face stays in the picture (%f)', (phase, aspect) => {
    const d = def3d('hold-tongue' as never)!, s = newAct3d('hold-tongue' as never, {seed: 7} as never)! as unknown as Parameters<typeof exitOf>[0] & {phase: string; pt: number; t: number}, f = women[0]!, p = new THREE.Vector3()
    s.phase = phase; s.pt = 6; if (phase === 'said') (s as unknown as {said: number}).said = 0
    const a = d.cast!(s as never)[0]!, q = a.pose; expect(q.knees).toBe(true); expect(a.at.y).toBe(0)
    f.position.set(-a.at.u, a.at.y, a.at.v); f.rotation.y = a.face
    for (let n = 0; n < 30; n++) { f.updateMatrixWorld(true); pose(f, {...q, sit: false, reach: {x: -q.reachR!.u, y: q.reachR!.y, z: q.reachR!.v}, reachL: null} as unknown as Pose, n / 5, 0.2) }
    const H = humanOf(f as never)!, r = H.rig!; f.updateMatrixWorld(true); readRig(r)
    for (const side of ['l', 'r'] as const) { p.copy(r.j[`calf_${side}`].p); H.model!.localToWorld(p); expect(p.y, 'her knee is on the floor, not under it').toBeGreaterThan(0) }
    p.copy(r.j.head.p); H.model!.localToWorld(p); const face = {u: -p.x, y: p.y + 0.06, v: p.z}, film = exitOf(s, {u: 0.2, y: 0, v: 0}, true)
    for (const t of [0.5, 2, 3.5, 5, 6.9]) { const g = glassOf(filmCam(film, t, true)!.cam, aspect, face); expect(g.x, `at ${t}`).toBeGreaterThan(0.12); expect(g.x, `at ${t}`).toBeLessThan(0.88); expect(g.y, `at ${t}`).toBeGreaterThan(0.12); expect(g.y, `at ${t}`).toBeLessThan(0.7) }
  })
})
