/**
 * LIFE · since it was new (`lib/life/hood/acts3d/wash.ts`): whoever comes down behind the water has the door shine, whoever only
 * goes up and down has not; whoever looks at the man finds the spot, whoever rubs does not; and nothing is lost by doing it badly.
 */
import * as THREE from 'three'
import {beforeAll, describe, expect, it, vi} from 'vitest'
import {diskFetch, diskLoader} from '@/tests/helpers/life-bodies'
vi.mock('three/examples/jsm/loaders/GLTFLoader.js', async o => diskLoader(await o() as never))
import {DOOR, LANES, left, LOOK_S, manFace, paceOf, ROWS, shine, skinV, spotAt, WASH, WASH_ID, WASH_PLUG, washCam, type WashS} from '@/lib/life/hood/acts3d/wash'
import {filmCam} from '@/lib/life/hood/acts3d/film'
import {glassOf} from '@/lib/life/hood/acts3d/project'
import type {ArenaActor, ArenaCam, L3} from '@/lib/life/hood/acts3d/types'
import {pose, type Pose} from '@/lib/life/rush-render/figure'
import {createTroupe, humanGrip, type HumanOptions} from '@/lib/life/rush-render/human/human'
import {loadChar} from '@/lib/life/rush-render/human/kit'
import {createFilm} from '@/lib/life/rush-render/acts/film'
import {createUltras} from '@/lib/life/rush-render/acts/ultras'
import {drawWash, UNDER} from '@/lib/life/rush-render/acts/wash'

const P = WASH_PLUG, D = P.def, DT = 1 / 60, SEEDS = [1, 2, 3, 7, 11, 42, 99, 1234], TALL = 390 / 844, WIDE = 844 / 390
type End = 'mirror' | 'rubs' | 'striped'
const make = (seed = 7, level = 0): WashS => D.start({act: WASH_ID as never, seed, level}) as unknown as WashS
const send = (s: WashS, k: 'down' | 'move' | 'up', u: number, y: number, v: number = DOOR.v) => D.input(s as never, {k, p: {x: 0, y: 0}, t: s.t * 1000, aspect: s.aspect, aim: {u, y, v}} as never)
const tick = (s: WashS, dt = DT) => { D.step(s as never, dt) }, wait = (s: WashS, sec: number) => { for (let i = 0; i < sec / DT && !s.done; i++) tick(s) }
const next = (s: WashS) => LANES[Math.max(0, s.stripes.findIndex(x => x.res !== 'shine'))]!
/** one finger, never lifted: up with the soap, down behind the water, and over to the next; what he sees he answers `lag` seconds late */
function follow(s: WashS, seen: number[], lag = 0.12, gap = 0.08): void {
  seen.push(s.pour ? (s.pour.roof >= 1 ? s.pour.y : 9) : NaN); const y = seen[Math.max(0, seen.length - 1 - Math.round(lag / DT))]!, x = s.stripes[s.cur]!, u = x.res ? next(s) : LANES[s.cur]!
  if (!s.down) send(s, 'down', u, 0.4)
  send(s, 'move', u, (s.pour ? (y < 9 ? Math.min(DOOR.y1, y + gap) : DOOR.y1) : x.soap[0] ? DOOR.y1 : DOOR.y0) - WASH.over)
}
/** somebody who wants to see this end, by his finger alone */
function play(end: End, seed = 7, level = 0, each?: (s: WashS) => void): WashS {
  const s = make(seed, level), seen: number[] = []; let n = 0
  while (!s.done && s.t < 120) { n++
    if (s.phase === 'wash') { if (end !== 'striped' || s.pours < 2) follow(s, seen); else { if (!s.down || s.stripes[s.cur]!.res) { send(s, 'up', 0, 0); send(s, 'down', next(s), 0.3) } send(s, 'move', next(s), n % 24 < 12 ? 0.9 : 0.2) } }
    else if (s.phase === 'look' && s.pointed === null) { if (end === 'mirror') { if (s.pt > 3) { const f = manFace(s); send(s, 'down', f.u, f.y, f.v); send(s, 'up', f.u, f.y, f.v) } } else { const q = spotAt(s); if (!s.down) send(s, 'down', q.u, q.y); send(s, 'move', q.u + 0.05 * Math.sin(n * 0.3), q.y) } }
    tick(s); each?.(s) }
  return s
}
const ENDS: readonly End[] = ['mirror', 'rubs', 'striped']

describe('since it was new', () => {
  it('whoever comes down behind the water has a door that shines, at every level, with bottles to spare', () => {
    for (const seed of SEEDS) for (const level of [0, 1, 2, 3]) { const s = make(seed, level), seen: number[] = []; while (s.phase === 'wash' && s.t < 90) { follow(s, seen, level > 2 ? 0.06 : 0.12); tick(s) } expect(shine(s), `${seed}/${level}`).toBe(DOOR.n); expect(left(s)).toBeGreaterThan(0) }
    // a child of seven is a quarter of a second late and goes for the edge itself, and the first level is his
    for (const seed of SEEDS) { const s = make(seed), seen: number[] = []; while (s.phase === 'wash' && s.t < 90) { follow(s, seen, 0.27, 0.02); tick(s) } expect(shine(s), `${seed}`).toBeGreaterThanOrEqual(4) }
  })
  it('all three ends are reached by playing, and each says what it was', () => {
    for (const seed of SEEDS) for (const end of ENDS) { const s = play(end, seed); expect(s.done, `${end} ${seed}`).toBe(true); expect(s.how, `${end} ${seed}`).toBe(end); const r = D.result(s as never); expect(r.flags).toEqual({'act:since-new:end': end, 'act:since-new:shine': shine(s)}); expect(D.stars(s as never)).toBe(end === 'striped' ? 1 : 3) }
  })
  it('up and down without a look at the water does not wash a car', () => {
    let good = 0, all = 0; for (const T of [0.5, 0.8, 1.2, 1.7, 2.3, 4.6]) for (const seed of [1, 2, 3, 7]) for (const level of [0, 2]) { const s = make(seed, level); while (s.phase === 'wash' && s.t < 120) { const x = s.stripes[s.cur]!, i = s.stripes.findIndex(q => !q.res), u = LANES[i < 0 ? Math.floor(s.t) % DOOR.n : i]!; if (!s.down || x.res) { send(s, 'up', 0, 0); send(s, 'down', u, 0.4) } const k = (s.t / T) % 1; send(s, 'move', u, 0.2 + 0.75 * (k < 0.5 ? k * 2 : 2 - k * 2)); tick(s) } expect(s.phase, `${T} ${seed}`).not.toBe('wash'); all++; if (shine(s) >= WASH.enough) good++ }
    // (one slow tempo happens to be the water's own: whoever keeps that is washing a car)
    expect(good / all).toBeLessThan(0.15)
  })
  it('nor do fingers all over it, nor all the buttons at once', () => {
    for (const seed of SEEDS) { let q = seed * 7919; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647
      const s = make(seed); while (s.phase === 'wash' && s.t < 120) { send(s, (['down', 'move', 'up'] as const)[Math.floor(rnd() * 3)]!, rnd() * 1.2 - 0.6, rnd() * 1.1); tick(s) } expect(shine(s), `finger ${seed}`).toBeLessThan(WASH.enough)
      const b = make(seed); while (b.phase === 'wash' && b.t < 120) { P.press!(b as never, (['side', 'press', 'point'] as const)[Math.floor(rnd() * 3)]!, rnd() < 0.5); tick(b) } expect(shine(b), `button ${seed}`).toBeLessThan(WASH.enough) }
  })
  it('the buttons alone are enough', () => {
    for (const seed of SEEDS) for (const level of [0, 3]) { const s = make(seed, level); let on = false; const hold = (k: boolean) => { if (k !== on) P.press!(s as never, 'press', k); on = k }
      while (!s.done && s.t < 90) { const p = s.pour; if (s.phase === 'look' && s.pt > 4) P.press!(s as never, 'point', true); else if (s.phase === 'wash' && s.stripes[s.cur]!.res) { hold(false); P.press!(s as never, 'side', true) } else if (s.phase === 'wash') { if (p && s.btn > 0) hold(false); else hold(!p || (p.roof >= 1 && (p.y <= DOOR.y0 || s.cloth.y > p.y + 0.08))) } tick(s) }
      expect([shine(s), s.how, D.stars(s as never)], `${seed}/${level}`).toEqual([DOOR.n, 'mirror', 3]) }
  })
  it('never touched it waits for him: no end, no star, nothing said of it later, and a hint', () => {
    const s = make(); wait(s, 6); let hinted = false; for (let i = 0; i < 60 * 60; i++) { tick(s); if ((D.scene(s as never) as {hint?: unknown}).hint) hinted = true } expect(hinted).toBe(true); expect(s.done).toBe(false); expect(s.phase).toBe('wash'); expect(left(s)).toBe(7); expect(D.stars(s as never)).toBe(0); expect(D.result(s as never).flags ?? {}).toEqual({})
  })
  it('a finger that lies there for ever stalls nobody: the help goes on under it, and the last joke ends by itself', () => {
    const s = make(5); send(s, 'down', 0, 0.6); wait(s, 20); expect(s.done).toBe(false); let n = 0; while (!s.done && n++ < 6000) { if (n % 90 === 0) { D.tap(s as never); } send(s, 'move', 0, 0.6); tick(s) } expect(s.done).toBe(true); expect(D.stars(s as never)).toBeLessThanOrEqual(2)
    // held on the door in the last joke it is one long look
    const q = make(5), seen: number[] = []; while (q.phase !== 'look') { if (q.phase === 'wash') follow(q, seen); tick(q) } const at = spotAt(q); send(q, 'down', at.u, at.y); wait(q, LOOK_S + 6); expect(q.how).toBe('rubs'); expect(q.done).toBe(true)
  })
  it('the help does one stripe and hands it back, is never worth three stars, and never says where the spot is', () => {
    const s = make(3); D.tap(s as never); let n = 0; while (!s.stripes.some(x => x.res) && n++ < 1200) tick(s); expect(s.auto).toBe(false); expect(shine(s)).toBe(1); const p = s.pours; wait(s, 5); expect(s.pours).toBe(p)
    // his own touch takes it back in the middle
    D.tap(s as never); wait(s, 0.3); expect(s.auto).toBe(true); send(s, 'down', next(s), 0.5); expect(s.auto).toBe(false); send(s, 'up', 0, 0)
    n = 0; while (!s.done && n++ < 12000) { if (n % 30 === 0) D.tap(s as never); tick(s) } expect(s.done).toBe(true); expect(s.how).toBe('rubs'); expect(D.stars(s as never)).toBe(2)
  })
  it('a finger the glass took costs no bottle and decides nothing', () => {
    const s = make(9), seen: number[] = []; while (!s.pour || s.pour.y > 0.9) { follow(s, seen); tick(s) } expect(left(s)).toBe(6); P.cancel!(s as never); expect(left(s)).toBe(7); expect(s.stripes.every(x => x.res === null)).toBe(true)
    const q = make(9), was: number[] = []; while (q.phase !== 'look' || q.pt < 1) { if (q.phase === 'wash') follow(q, was); tick(q) } const f = manFace(q); send(q, 'down', f.u, f.y, f.v); P.cancel!(q as never); wait(q, 1); expect(q.pointed).toBeNull(); expect(q.how).toBeNull()
  })
  it('no two mornings are alike: the handle, the water that stands, the one that comes twice, and how long it all takes', () => {
    const t = SEEDS.map(x => play('mirror', x).t.toFixed(1)); expect(new Set(t).size).toBeGreaterThan(4); for (const x of t) { expect(+x).toBeGreaterThan(20); expect(+x).toBeLessThan(50) }
    expect(new Set(SEEDS.map(x => make(x).stripes.map(q => q.kind).join())).size).toBeGreaterThan(2); expect(new Set(SEEDS.map(x => make(x).nose)).size).toBe(2); expect(play('rubs', 11).t).toBe(play('rubs', 11).t)
    const s = make(4), seen: number[] = [], pace: number[] = []; let stood = 0; while (!s.stripes[2]!.res) { follow(s, seen); if (s.pour?.roof === 1) { if (s.pour.on === 'belt') stood += DT; else pace.push(paceOf(s)) } tick(s) } expect(stood).toBeGreaterThan(0.2); expect(Math.max(...pace)).toBeGreaterThan(Math.min(...pace) * 1.3)
  })
  it('the spot is his: in the door it goes where his head goes, and it is a hand away from the face that has it', () => {
    const s = make(7), seen: number[] = [], at: number[] = []; let n = 0; while (s.phase !== 'end') { if (s.phase === 'wash') follow(s, seen); else if (s.phase === 'look') { const q = spotAt(s); at.push(q.u); expect(q.y).toBeLessThan(DOOR.belt); if (!s.down) send(s, 'down', q.u, q.y); send(s, 'move', q.u + 0.05 * Math.sin(n++ * 0.3), q.y) } tick(s) }
    expect(Math.max(...at) - Math.min(...at)).toBeGreaterThan(0.1); expect(s.pt).toBeLessThan(0.1)
    // and it lies on a stripe that shines, as long as he looks for it
    for (const seed of SEEDS) { const q = make(seed), w: number[] = []; let off = 0, all = 0; while (q.phase !== 'end') { if (q.phase === 'wash') follow(q, w); else if (q.phase === 'look') { all++; const i = Math.floor((spotAt(q).u - DOOR.u0) / DOOR.w); if (q.stripes[i]?.res !== 'shine') off++ } tick(q) } expect(off / all, `${seed}`).toBeLessThan(0.05) }
  })
})

describe('since it was new, seen', () => {
  let boy: THREE.Object3D, man: THREE.Object3D; const p = new THREE.Vector3(), ax = new THREE.Vector3()
  beforeAll(async () => {
    vi.stubGlobal('fetch', diskFetch); vi.stubGlobal('window', {}); vi.spyOn(console, 'warn').mockImplementation(() => undefined); await Promise.all((['boy', 'grandfather'] as const).map(c => loadChar(c)))
    const troupe = createTroupe({streetLight: true, expressive: true, max: 4, lite: false, year: () => 1987}); troupe.unseen(true); const of = (c: string, height: number) => troupe.make(c as never, {top: '#b3262c', pants: '#3d5878', hair: '#2a1d16', height, rank: 1, seed: 5} as HumanOptions, () => new THREE.Group())
    boy = of('boy', 1.217); man = of('grandfather', 1.72); await troupe.dressing(); vi.stubGlobal('window', undefined)
  }, 60_000)
  const put = (f: THREE.Object3D, a: ArenaActor, n = 16) => { const q = a.pose, to = (l?: L3 | null) => (l ? {x: -l.u, y: l.y, z: l.v} : null); f.position.set(-a.at.u, a.at.y, a.at.v); f.rotation.y = a.face; f.updateMatrixWorld(true); for (let i = 0; i < n; i++) pose(f, {...q, palm: true, sit: !!q.sit, reach: to(q.reachR), reachL: to(q.reachL)} as unknown as Pose, i / 5, 0.2); f.updateMatrixWorld(true) }
  /** the middle of a head: under its crown */
  const head = (f: THREE.Object3D): L3 => { expect(humanGrip(f as never, 'h', p, ax)).toBe(true); return {u: -p.x, y: p.y - 0.11, v: p.z} }
  /** how near the way from the lens to this point comes to that one, before it gets there */
  const by = (c: ArenaCam, to: L3, q: L3) => { const d = {u: to.u - c.at.u, y: to.y - c.at.y, v: to.v - c.at.v}, n = Math.hypot(d.u, d.y, d.v), w = {u: q.u - c.at.u, y: q.y - c.at.y, v: q.v - c.at.v}, k = (w.u * d.u + w.y * d.y + w.v * d.v) / n; return k <= 0 || k >= n ? 9 : Math.hypot(w.u - (d.u * k) / n, w.y - (d.y * k) / n, w.v - (d.v * k) / n) }

  it('his whole head is in the last picture, upright and lying down, and so is the spot in the door', () => {
    for (const end of ENDS) for (const seed of [7, 2]) { const s = play(end, seed); put(boy, D.hero(s as never)); const h = head(boy)
      for (const aspect of [TALL, WIDE]) for (const t of [0.4, 2, 5]) { const c = filmCam((P.exit as (a: unknown, b: L3, c: boolean) => never)({...s, aspect}, D.hero(s as never).at, end !== 'striped'), t, true)!.cam
        for (const [u, y, v] of [[0, 0.13, 0], [0, -0.13, 0], [0.11, 0, 0], [-0.11, 0, 0], [0, 0, 0.11], [0, 0, -0.11]] as const) { const g = glassOf(c, aspect, {u: h.u + u, y: h.y + y, v: h.v + v}), at = `${end} ${aspect.toFixed(2)} ${t} ${g.x.toFixed(2)},${g.y.toFixed(2)}`; expect(g.x, at).toBeGreaterThan(0.02); expect(g.x, at).toBeLessThan(0.98); expect(g.y, at).toBeGreaterThan(0.04); expect(g.y, at).toBeLessThan(0.8) }
        expect(Math.hypot(h.u - c.at.u, h.y - c.at.y, h.v - c.at.v)).toBeGreaterThan(1.1) } }
  })
  it('nobody stands before what he has to see: the water on every stripe, the bottle over it, the man, and the spot', () => {
    for (const aspect of [TALL, WIDE]) { const c = washCam(aspect); let hid = 0, all = 0
      for (let i = 0; i < DOOR.n; i++) for (const y of [0.5, 0.65, 0.8, 0.95, 1.1, 1.2]) { const s = make(7); s.cur = i; s.cloth = {u: LANES[i]!, y: Math.min(DOOR.y1, y + 0.08)}; s.bu = LANES[i]! + (i < 2 ? 0.3 : -0.3); put(boy, D.hero(s as never)); const h = head(boy), at = {u: LANES[i]!, y, v: skinV(y)}, g = glassOf(c, aspect, at); all++; if (by(c, at, h) < 0.13 || [1, 0.85, 0.7].some(q => by(c, at, {u: s.bu, y: q, v: 0.16}) < 0.13)) hid++
        expect(g.x).toBeGreaterThan(0.04); expect(g.x).toBeLessThan(0.96); expect(g.y, `${aspect} ${y}`).toBeGreaterThan(0.12); expect(g.y, `${aspect} ${y}`).toBeLessThan(0.86)
        // and the thumb that leads the cloth is under it, on the glass
        const f = glassOf(c, aspect, {u: LANES[i]!, y: y - WASH.over, v: DOOR.v}); expect(f.y - g.y, `${aspect} ${y}`).toBeGreaterThan(0.06); expect(f.y).toBeLessThan(0.99) }
      expect(hid / all, `${aspect}`).toBeLessThan(0.05) }
    for (const aspect of [TALL, WIDE]) { const s = make(7), seen: number[] = []; while (s.phase !== 'look' || s.pt < 0.5) { if (s.phase === 'wash') follow(s, seen); tick(s) } s.aspect = aspect
      for (const [near, sway] of [[0, -1], [0, 1], [1, -1], [1, 1]] as const) { s.near = near; s.sway = sway; const c = D.cam(s as never, aspect), q = spotAt(s), at = {u: q.u, y: q.y, v: DOOR.v}; put(boy, D.hero(s as never)); put(man, D.cast(s as never)[0]!); const b = head(boy), m = head(man), g = glassOf(c, aspect, at), f = glassOf(c, aspect, manFace(s))
        expect(by(c, at, b), 'the boy before the spot').toBeGreaterThan(0.12); expect(by(c, at, m), 'the man before it').toBeGreaterThan(0.12); expect(by(c, manFace(s), b), 'the boy before the man').toBeGreaterThan(0.12)
        // the face he may point at is where the rules think it is
        expect(humanGrip(man as never, 'm', p, ax)).toBe(true); expect(Math.hypot(-p.x - manFace(s).u, p.y + 0.05 - manFace(s).y, p.z - manFace(s).v), `${near} ${sway}`).toBeLessThan(0.07)
        for (const x of [g, f]) { expect(x.x).toBeGreaterThan(0.08); expect(x.x).toBeLessThan(0.92); expect(x.y).toBeGreaterThan(0.12); expect(x.y).toBeLessThan(0.75) } expect(Math.hypot((g.x - f.x) * aspect, g.y - f.y)).toBeGreaterThan(0.2) } }
  })
  it('every number of every frame is a number', () => {
    const odd = (x: unknown, at: string): string => { if (typeof x === 'number') return Number.isFinite(x) ? '' : at; if (Array.isArray(x)) { for (let i = 0; i < x.length; i++) { const r = odd(x[i], `${at}.${i}`); if (r) return r } return '' } if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) { const r = odd(v, `${at}.${k}`); if (r) return r } return '' }
    const phases = new Set<string>(); for (const end of ENDS) for (const level of [0, 3]) play(end, 11, level, s => { phases.add(s.phase); if (Math.round(s.t / DT) % 4) return; expect(odd({scene: D.scene(s as never), hero: D.hero(s as never), cast: D.cast(s as never), tall: D.cam(s as never, TALL), wide: D.cam(s as never, WIDE), s}, `${end} ${s.t.toFixed(2)}`)).toBe('') }); expect([...phases].sort()).toEqual(['end', 'look', 'walk', 'wash'])
  })
  it('it can be drawn, every frame of it, inside its budget, and what is under the dust is nobody else’s', () => {
    const keep = <T extends {dispose(): void}>(x: T): T => x, film = createFilm({keep, lite: false, chalk: '#eeeeee'}), tex = () => new THREE.CanvasTexture(null as never), ring = tex(), blob = tex(), soft = tex(), c = {cA: '#aa2222', cB: '#eeeeee', accent: '#dd3333', strong: '#aa2222', chalk: '#eeeeee'}
    const basic = (q: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial({transparent: true, depthWrite: false, ...q}), {bench} = createUltras({keep, root: new THREE.Group(), lite: false, year: () => null, ...c, bright: c.cA, film, basic, soft, pool: tex(), blob, ring, model: async () => {}})
    let full = ''; const kit = (banned: (c: string) => boolean) => ({keep, lite: false, bench: {...bench, more: (im: THREE.InstancedMesh, ...a: never[]) => { const i = (bench.more as (...q: unknown[]) => number)(im, ...a); if (i < 0) full = im.name; return i }}, end: {}, ball: {}, ...c, dark: '#222222', warn: '#dd8833', paint: film.paint, stone: film.stone, basic, blob, ring, arrow: tex(), soft, paper: () => new THREE.MeshStandardMaterial(), banned}) as never
    const pic = drawWash(kit(() => false)); let most = 0
    for (const end of ENDS) { const s = play(end, 9, 1, q => { if (Math.round(q.t / DT) % 8) return
      const f = {act: WASH_ID, anchor: {}, cam: D.cam(q as never, TALL), hero: D.hero(q as never), cast: D.cast(q as never), scene: D.scene(q as never), fx: q.fx, t: q.t, still: false, filmT: null} as never; pic.draw(f)
      // the hands are where the act says they are
      pic.hold!(f, ((who: string, side: string, at: THREE.Vector3, axis: THREE.Vector3) => { const a = (who === 'hero' ? D.hero(q as never) : D.cast(q as never)[0]!) as ArenaActor, r = side === 'm' ? manFace(q) : side.endsWith('r') ? a.pose.reachR : a.pose.reachL; if (!r) return false; at.set(-r.u, r.y, r.v); axis.set(0, 0, 1); return true }) as never)
      let calls = 0, tris = 0; pic.group.updateMatrixWorld(true); pic.group.traverse(x => { const m = x as THREE.InstancedMesh; if (x.matrixWorld.elements.some(e => !Number.isFinite(e))) full = `${x.name}: nowhere`; if (!m.isMesh || !m.visible || (m.isInstancedMesh && !m.count)) return; calls++; const g = m.geometry; tris += ((g.index?.count ?? g.getAttribute('position').count) / 3) * (m.isInstancedMesh ? m.count : 1); if (m.isInstancedMesh) for (let i = 0; i < m.count * 16; i++) if (Number.isNaN(m.instanceMatrix.array[i]!)) full = `${m.name}: not a number` })
      most = Math.max(most, tris); expect(full, `${end} ${q.t.toFixed(1)}`).toBe(''); expect(calls).toBeLessThanOrEqual(32); expect(tris).toBeLessThan(20000) }); expect(s.done).toBe(true) } expect(most).toBeGreaterThan(1000)
    // every stripe that shines is in the skin, row by row
    let skin: THREE.Mesh | null = null; pic.group.traverse(x => { if (((x as THREE.Mesh).material as THREE.Material | undefined)?.name === 'wash-skin') skin = x as THREE.Mesh }); expect(skin).not.toBeNull(); expect(ROWS * DOOR.n).toBe(185)
    // what is put into the house's own shader finds its places there, and closes every bracket it opens
    const std = THREE.ShaderLib.standard, sh = {uniforms: {} as Record<string, unknown>, vertexShader: std.vertexShader, fragmentShader: std.fragmentShader}; ((skin as unknown as THREE.Mesh).material as THREE.MeshStandardMaterial).onBeforeCompile(sh as never, null as never)
    expect(sh.vertexShader).toContain('vOn = position;'); for (const w of ['vec4 st = texture2D(uState', 'roughnessFactor = mix(', 'totalEmissiveRadiance += m * k']) expect(sh.fragmentShader.split(w)).toHaveLength(2)
    for (const [o, c] of ['()', '{}'] as const) expect(sh.fragmentShader.split(o!).length).toBe(sh.fragmentShader.split(c!).length); for (const [, n] of sh.fragmentShader.matchAll(/\b(u[A-Z]\w+)\b/g)) expect(sh.uniforms, n).toHaveProperty(n!)
    expect(UNDER.find(q => q !== UNDER[0])).toBe(UNDER[1]); expect(() => drawWash(kit(() => true))).not.toThrow()
  })
  it('the words are short enough for a boy, and none of them has a long dash', () => {
    for (const [k, w] of Object.entries(P.words!)) { expect(w, k).not.toContain('—'); if (k.includes('.cut.')) expect(w.length, k).toBeLessThanOrEqual(28); if (k.includes('.say.')) { expect(w.length, k).toBeLessThanOrEqual(46); expect(w.split(/\s+/).length, k).toBeLessThanOrEqual(8) } }
    expect(P.guide![2]!.length).toBeLessThanOrEqual(170)
  })
})
