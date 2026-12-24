/**
 * LIFE · every hand in every act played in the street, measured on the real bodies (owner, 24.12.2026, about a boy at a kitchen
 * table: "it looks like something else; mind the lens, the body and the direction"). Two things are held:
 *  1. nobody's hand rests in front of his own lap while he stands, in any act, any variant, on a boy's body and on a man's;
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
import type {ArenaActor} from '@/lib/life/hood/acts3d/types'

const VARIANTS: Partial<Record<string, readonly string[]>> = {
  'ball-back': ['pitch'], 'one-taxi': ['pool'], 'terrace-echo': ['lead'], 'convoy-ride': ['market'], 'straight-face': ['awake', 'bus', 'bluff'],
  'run-for-it': ['yards', 'their-street', 'catch', 'market', 'bait', 'crowd', 'sound', 'retell'], 'dads-hand': ['old'], 'hold-tongue': ['board', 'dad', 'ofir', 'scarf'],
  'eye-level': ['third'], 'march-walk': ['dad', 'fire'], 'three-windows': ['four', 'night', 'week', 'row'], 'last-bus': ['leave', 'street'], 'shelter-shift': ['first', 'max'],
  'stall-shift': ['cup', 'kiosk'], 'swap-wall': ['cafe'], 'through-crowd': ['rows', 'against'], 'turn-and-take': ['up', 'leak'],
}
/** played by a boy: the reach is held to on his body too */
const BOYS_OWN: ReadonlySet<string> = new Set(['hold-tongue', 'first-touch', 'street-football', 'dads-hand'])
const HZ = 5, MANY = 9, SECONDS = 32, HELD = 4, REACH = 0.3
let men: THREE.Object3D[] = [], boys: THREE.Object3D[] = []
beforeAll(async () => {
  vi.stubGlobal('fetch', diskFetch); vi.stubGlobal('window', {}); vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  await Promise.all((['father', 'boy'] as const).map(c => loadChar(c)))
  const troupe = createTroupe({streetLight: true, expressive: true, max: 64, lite: false, year: () => 1995}); troupe.unseen(true)
  const make = (c: 'father' | 'boy', height: number) => Array.from({length: MANY}, (_, i) => troupe.make(c, {top: '#b3262c', pants: '#3d5878', hair: '#2a1d16', height, rank: 1, seed: i * 37 + 5} as HumanOptions, () => new THREE.Group()))
  men = make('father', 1.76); boys = make('boy', 1.42); await troupe.dressing()
}, 60_000)

/** plays one act and says which hands rested in the lap, and which stayed off what they hold */
function watch(id: string, v: string | undefined, figs: THREE.Object3D[], tap: boolean): {lap: string[]; off: string[]} {
  const d = def3d(id as never)!, s = newAct3d(id as never, {seed: 7, v} as never)!, lap = new Map<string, number>(), off = new Map<string, number>(), was = new Map<string, {u: number; y: number; v: number; n: number}>(), out = {lap: new Set<string>(), off: new Set<string>()}, p = new THREE.Vector3()
  for (let n = 1; n < 30 * SECONDS && !(s.done && n > 30 * 12); n++) {
    d.step(s, 1 / 30); if (tap && n % 27 === 0 && !s.done) d.tap(s, 0 as never)
    if (n % (30 / HZ)) continue
    const phase = (s as {phase?: string}).phase ?? '', all: (ArenaActor & {who?: string})[] = [d.hero(s) as ArenaActor, ...((d.cast?.(s) ?? []) as (ArenaActor & {who: string})[])].slice(0, MANY)
    all.forEach((a, i) => {
      const f = figs[i]!, q = a.pose, who = i ? a.who! : 'hero'
      f.position.set(-a.at.u, a.at.y, a.at.v); f.rotation.y = a.face; f.updateMatrixWorld(true)
      pose(f, {...q, sit: !!q.sit, reach: q.reachR ? {x: -q.reachR.u, y: q.reachR.y, z: q.reachR.v} : null, reachL: q.reachL ? {x: -q.reachL.u, y: q.reachL.y, z: q.reachL.v} : null} as unknown as Pose, n / 30, 1 / HZ)
      const H = humanOf(f as never)!, r = H.rig!; f.updateMatrixWorld(true); readRig(r); const k = r.A.k, hip = r.j.pelvis.p
      for (const side of ['r', 'l'] as const) {
        const g = side === 'r' ? q.reachR : q.reachL, key = `${who}.${side}.${phase}`; palmOf(r, side, p)
        const inLap = !q.sit && !q.dive && !q.knees && !q.speed && Math.abs(p.x - hip.x) < 0.11 * k && p.y < hip.y + 0.05 * k && p.y > hip.y - 0.22 * k && p.z - hip.z > 0.03 * k && p.z - hip.z < 0.29 * k
        lap.set(key, inLap ? (lap.get(key) ?? 0) + 1 : 0); if (lap.get(key)! >= HELD) out.lap.add(key)
        // an open hand that goes out after somebody is not holding him yet
        if (!g || (q.grip ?? 1) < 0.25) { was.delete(key); off.delete(key); continue }
        const w = was.get(key), still = !!w && Math.hypot(w.u - g.u, w.y - g.y, w.v - g.v) < 0.03; was.set(key, {...g, n: still ? w!.n + 1 : 0}); if (!still || was.get(key)!.n < HELD) continue
        p.copy(r.j[side === 'r' ? 'hand_r' : 'hand_l'].p); H.model!.localToWorld(p); const miss = p.distanceTo(new THREE.Vector3(-g.u, g.y, g.v))
        if (miss > REACH) out.off.add(`${key} ${miss.toFixed(2)} m from (${g.u.toFixed(2)}, ${g.y.toFixed(2)}, ${g.v.toFixed(2)})`)
      } }) }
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
