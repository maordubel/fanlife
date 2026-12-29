/**
 * LIFE · whose face is in the picture (owner, 25.12.2026: "pay attention to every detail"). Every act of the street is played
 * on the real bodies and looked at through its own lens on a phone, while it is played and at its end:
 *  1. nobody's head is cut by the top of the glass or by its side while the rest of his face is in it;
 *  2. the last picture, over the card, has somebody's face in it, or says here why it has none.
 */
import * as THREE from 'three'
import {beforeAll, describe, expect, it, vi} from 'vitest'
import {diskFetch, diskLoader} from './helpers/life-bodies'
vi.mock('three/examples/jsm/loaders/GLTFLoader.js', async o => diskLoader(await o()))
import {pose, type Pose} from '@/lib/life/rush-render/figure'
import {createTroupe, humanOf, type HumanOptions} from '@/lib/life/rush-render/human/human'
import {loadChar} from '@/lib/life/rush-render/human/kit'
import {readRig} from '@/lib/life/rush-render/human/rig'
import {framed, IN_WORLD, def3d, newAct3d} from '@/lib/life/hood/acts3d'
import {exitOf, filmCam} from '@/lib/life/hood/acts3d/film'
import {glassOf, keepFace, turned, type Head3} from '@/lib/life/hood/acts3d/project'
import type {ArenaActor, ArenaCam} from '@/lib/life/hood/acts3d/types'
import {TAKES} from './helpers/life-takes'

const PHONE = 390 / 844, MANY = 9, OVER_CARD = {x: 0.5, y: 0.3}, OWN = /^(hero|dad|mum|mate|kid|neighbour|elder|big|boy:0)$/
/** the ends whose picture is what they did together, or the place, and not a face: what it is instead */
const NO_FACE: Readonly<Record<string, string>> = {
  'ball-back#gate': 'the street behind the gate, and who is waiting there for the ball', 'banner-crew': 'the cloth, all of it, over their heads', 'capo-lead': 'the end he turned to him', 'cloth-roll': 'the cloth from above', 'convoy-ride': 'the whole column', 'convoy-ride#market': 'the whole column',
  'derby-eve': 'the windows that are lit', 'eye-level': 'down to the child’s eyes from over his shoulder', 'eye-level#third': 'the three of them, from the step above', 'last-bus#leave': 'the bus stop he leaves', 'mosaic-raise': 'the picture the end makes',
  'terrace-echo': 'the end that sings', 'terrace-echo#lead': 'the end that sings',
  'three-windows': 'the whole house', 'three-windows#four': 'the whole house', 'three-windows#night': 'the whole house', 'three-windows#row': 'the whole house', 'three-windows#week': 'the whole house', 'two-minutes': 'the silence, from the roof of the end', 'two-minutes#quiet': 'the silence, from the roof of the end'
}
/** where he sees with his own eyes: what is at the edge there is himself */
const OWN_EYES = /^(stall-shift|swap-wall)/
let men: THREE.Object3D[] = [], boys: THREE.Object3D[] = [], women: THREE.Object3D[] = []
beforeAll(async () => {
  vi.stubGlobal('fetch', diskFetch); vi.stubGlobal('window', {}); vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  await Promise.all((['father', 'boy', 'mother'] as const).map(c => loadChar(c)))
  const troupe = createTroupe({streetLight: true, expressive: true, max: 64, lite: false, year: () => 1995}); troupe.unseen(true)
  const make = (c: 'father' | 'boy' | 'mother', height: number) => Array.from({length: MANY}, (_, i) => troupe.make(c, {top: '#b3262c', pants: '#3d5878', hair: '#2a1d16', height, rank: 1, seed: i * 37 + 5} as HumanOptions, () => new THREE.Group()))
  men = make('father', 1.76); boys = make('boy', 1.42); women = make('mother', 1.65); await troupe.dressing()
}, 60_000)

type Head = {who: string; crown: {u: number; y: number; v: number}; chin: {u: number; y: number; v: number}; to: number}
type Act = Parameters<typeof exitOf>[0]
function heads(d: NonNullable<ReturnType<typeof def3d>>, s: Act, figs: THREE.Object3D[], t: number): Head[] {
  const all = [d.hero(s as never) as ArenaActor, ...((d.cast?.(s as never) ?? []) as (ArenaActor & {who: string})[])].slice(0, MANY) as (ArenaActor & {who?: string})[]
  return all.map((a, i) => { const who = i ? a.who! : 'hero', q = a.pose, f = (who === 'kid' ? boys : who === 'mum' ? women : who === 'dad' ? men : figs)[i]!
    f.position.set(-a.at.u, a.at.y, a.at.v); f.rotation.y = a.face
    for (let k = 0; k < 6; k++) { f.updateMatrixWorld(true); pose(f, {...q, cycle: q.cycle ? {...q.cycle, size: 1} : null, sit: !!q.sit, reach: q.reachR ? {x: -q.reachR.u, y: q.reachR.y, z: q.reachR.v} : null, reachL: q.reachL ? {x: -q.reachL.u, y: q.reachL.y, z: q.reachL.v} : null} as unknown as Pose, t + k / 5, 0.2) }
    const H = humanOf(f as never)!, r = H.rig!; f.updateMatrixWorld(true); readRig(r); const k = r.A.k, up = r.j.head.p.clone().sub(r.j.neck_01.p).normalize()
    if (!Number.isFinite(r.j.head.p.x)) throw new Error(`${who} has no place in the world: a broken body passes every other question here`)
    const at = (n: number) => { const p = r.j.head.p.clone().addScaledVector(up, n * k); H.model!.localToWorld(p); return {u: -p.x, y: p.y, v: p.z} }
    return {who, crown: at(0.17), chin: at(-0.01), to: a.face} })
}
const see = (cam: ArenaCam, h: Head) => { const a = glassOf(cam, PHONE, h.crown), b = glassOf(cam, PHONE, h.chin); if (!a.front || !b.front) return null
  const tall = Math.abs(a.y - b.y), x = (a.x + b.x) / 2, half = tall * 0.42 / PHONE, look = {u: Math.sin(-h.to), v: Math.cos(h.to)}, faces = look.u * (cam.at.u - h.chin.u) + look.v * (cam.at.v - h.chin.v) > 0
  return {top: Math.min(a.y, b.y), low: Math.max(a.y, b.y), l: x - half, r: x + half, tall, faces} }

/** what is wrong in one picture */
function wrong(cam: ArenaCam, hs: Head[]): string[] {
  return hs.flatMap(h => { const g = see(cam, h); if (!g || g.tall < 0.045 || !OWN.test(h.who)) return []
    const say = (what: string) => [`${h.who}: ${what} (${g.l.toFixed(2)}..${g.r.toFixed(2)}, ${g.top.toFixed(2)}..${g.low.toFixed(2)})`]
    if (g.r < 0.02 || g.l > 0.98 || g.low < 0.02 || g.top > 0.98) return []
    if (g.top < -0.25 * g.tall && g.r > 0.1 && g.l < 0.9) return say('the top of the head is cut')
    const w = g.r - g.l, cut = Math.max(-g.l, g.r - 1) / w; return cut > 0.3 && cut < 0.85 ? say('half a face at the side') : [] })
}

describe.each(IN_WORLD.map(id => [id as string]))('the faces in %s', id => {
  it('are whole, and the last picture has one', () => {
    for (const {v, kid} of TAKES[id] ?? [{v: undefined, kid: false}]) {
      const d = def3d(id as never)!, s = newAct3d(id as never, {seed: 7, v} as never)! as unknown as Act & {done: boolean}, figs = kid ? boys : men, seen = new Map<string, number>(), at = `${id}${v ? '#' + v : ''}`
      let n = 1
      for (; n < 30 * 130 && !s.done; n++) { d.step(s as never, 1 / 30); if (n % 27 === 0) d.tap(s as never)
        if (n % 30) continue
        const phase = (s as unknown as {phase?: string}).phase ?? ''
        for (const w of wrong(d.cam(s as never, PHONE) as ArenaCam, heads(d, s, figs, n / 30))) { if (OWN_EYES.test(at) && w.startsWith('hero')) continue; const k = phase + ' ' + w.split(' (')[0]; seen.set(k, (seen.get(k) ?? 0) + 1); if (seen.get(k) === 5) expect.soft(w, `${at}, ${phase || 'played'} at ${(n / 30).toFixed(0)}s`).toBe('') } }
      if (!s.done) { expect.soft('never ends', at).toBe(''); continue }
      const hero = (d.hero(s as never) as ArenaActor).at, hs = heads(d, s, figs, n / 30)
      for (const good of [true, false]) { const film = exitOf(s, hero, good)
        /* as the renderer shows it: over the card, the lens turned to whoever it is about */
        const lens = (t: number) => { const c = filmCam(film, t, true)?.cam; if (!c) return null; const f = framed(c, PHONE, OVER_CARD); return turned(f, PHONE, keepFace(f, PHONE, hs.map((h): Head3 => ({...h, own: OWN.test(h.who), faces: Math.sin(-h.to) * (f.at.u - h.chin.u) + Math.cos(h.to) * (f.at.v - h.chin.v) > 0})))) }
        { const c = lens(20); if (c) for (const w of wrong(c, hs)) expect.soft(w, `${at}, the ${good ? 'good' : 'other'} end`).toBe('') }
        // whoever stands beside him at the end is the picture as much as he is: from its first moment to its last nobody is left at the edge (25.12.2026)
        if (good && !OWN_EYES.test(at)) for (const t of [0.05, 20]) { const c = lens(t), me = c && see(c, hs[0]!); if (!c || !me || me.tall < 0.04 || me.tall > 0.4 || NO_FACE[at] && (t < 1 || me.r < 0.02 || me.l > 0.98 || me.low < 0 || me.top > 0.7)) continue
          const inside = (g: ReturnType<typeof see>) => !!g && g.l > -0.04 && g.r < 1.04 && g.top > -0.03 && g.low < 0.62
          for (const h of hs) if ((h === hs[0] || OWN.test(h.who)) && Math.hypot(h.chin.u - hs[0]!.chin.u, h.chin.v - hs[0]!.chin.v) < 1.35 && !inside(see(c, h))) { const g = see(c, h); expect.soft(`${h.who} is left out${g ? ` (${g.l.toFixed(2)}..${g.r.toFixed(2)}, ${g.top.toFixed(2)}..${g.low.toFixed(2)})` : ''}`, `${at}, the end at ${t}s`).toBe('') } }
        const last = lens(20); if (!last || !good) continue
        const faces = hs.some(h => { const g = see(last, h); return g && g.faces && g.tall > 0.02 && g.l > -0.03 && g.r < 1.03 && g.top > -0.02 && g.low < 0.52 })
        if (process.env.TELL && !faces) console.log('LAST', at, JSON.stringify(last).replace(/(\.\d\d)\d+/g, '$1'), hs.map(h => { const g = see(last, h); return h.who + (g ? `[${((g.l + g.r) / 2).toFixed(2)} ${g.top.toFixed(2)}-${g.low.toFixed(2)}${g.faces ? ' F' : ''}]` : '[-]') + `@${h.chin.u.toFixed(1)},${h.chin.v.toFixed(1)}` }).join(' '))
        if (!NO_FACE[at]) expect.soft(faces ? '' : 'nobody’s face', `${at}, the last picture`).toBe('') }
    }
  }, 60_000)
})

it('the row that would not come down looks at us, and its scarves are up', () => {
  // it stood with its backs to us and its hands by the hips, under words that said nobody lowered them (26.12.2026)
  const d = def3d('two-minutes' as never)!, s = newAct3d('two-minutes' as never, {seed: 7, v: 'line'} as never)! as unknown as Act & {done: boolean; end: string}
  for (let n = 0; n < 30 * 130 && !s.done; n++) d.step(s as never, 1 / 30)
  expect(s.end).toBe('stood')
  const hero = (d.hero(s as never) as ArenaActor).at, hs = heads(d, s, men, 1), cam = filmCam(exitOf(s, hero, false), 20, true)!.cam, f = framed(cam, PHONE, OVER_CARD)
  const seen = hs.filter(h => /^(hero|teen)/.test(h.who)).map(h => see(f, h)).filter(g => g && g.faces && g.l > -0.03 && g.r < 1.03 && g.top > -0.02 && g.low < 0.52)
  expect(seen.length).toBeGreaterThanOrEqual(3)
  for (const a of [d.hero(s as never) as ArenaActor, ...(d.cast!(s as never) as (ArenaActor & {who: string})[]).filter(c => c.who.startsWith('teen'))]) expect(a.pose.reachR!.y).toBeGreaterThan(1.1)
})
