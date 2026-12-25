/** LIFE · The silence (acts3d/hush.ts): the resting finger, the eyes, letting go, every end of the five places, and the picture itself: what is seen, what is in the way, what it costs */
import {beforeAll, describe, expect, it} from 'vitest'
import * as THREE from 'three'
import {HUSH_PLUG, PLACES, hushCam, hushEnd, type HushS, type HushV} from '@/lib/life/hood/acts3d/hush'
import {glassOf} from '@/lib/life/hood/acts3d/project'
import type {ArenaCam, ArenaFrame, L3} from '@/lib/life/hood/acts3d/types'
import {drawHush} from '@/lib/life/rush-render/acts/hush'
import {createFilm} from '@/lib/life/rush-render/acts/film'
import {createUltras} from '@/lib/life/rush-render/acts/ultras'
import {setPropLoader} from '@/lib/life/rush-render/look/props'
import type {PictureKit} from '@/lib/life/rush-render/acts/plugs'

const P = HUSH_PLUG, D = P.def, V = Object.keys(PLACES) as HushV[], A = 390 / 844, DT = 1 / 30, SEEDS = [1, 2, 3, 4, 5, 6, 7, 8]
const start = (v: HushV, seed = 3, level = 0) => D.start({act: 'hold-tongue' as never, seed, level, v}) as HushS
/** glass heights between his eyes and a thing, and the way the finger has to go for it */
const toward = (s: HushS, to: L3) => { const g = glassOf(hushCam(s), A, to); return {x: (g.x - s.gaze.x) * A, y: g.y - s.gaze.y} }
/** a hand that means it: rests while they look, slides a little while they do not, stays on the thing, lets go when it is ripe */
function hand(s: HushS, thing: number | null, o: {pace?: number; until?: number; shake?: number; blind?: boolean} = {}): HushS {
  const p = {x: 0.5, y: 0.6}, pace = o.pace ?? 0.09; let i = 0; D.input(s, {k: 'down', p: {...p}, t: 0, aim: null, aspect: A})
  while (!s.done && i++ < 4000) {
    if (s.phase === 'hold') {
      if (thing !== null && s.look !== thing && (o.blind || !s.on)) { const d = toward(s, PLACES[s.v].things[thing]!.at), n = Math.hypot(d.x, d.y) || 1; p.x += (d.x / n) * pace * DT / A; p.y += (d.y / n) * pace * DT; D.input(s, {k: 'move', p: {...p}, t: s.t, aim: null, aspect: A}) }
      else if (o.shake) { p.x += (i % 2 ? 1 : -1) * o.shake; D.input(s, {k: 'move', p: {...p}, t: s.t, aim: null, aspect: A}) }
      if (thing !== null && s.look === thing && s.held > (o.until ?? 10) && (o.until !== undefined || s.dwell > 1) && !(s.v === 'board' && s.on)) D.input(s, {k: 'up', p: {...p}, t: s.t, aim: null, aspect: A})
    }
    D.step(s, DT)
  }
  return s
}
const idle = (s: HushS) => { for (let i = 0; i < 4000 && !s.done; i++) D.step(s, DT); return s }

describe('the silence · the hand', () => {
  it('a hand that rests while they look and slides while they do not gets three stars, whatever he says and wherever', () => {
    for (const v of V) for (const i of [0, 1, 2]) for (const seed of SEEDS) { const s = hand(start(v, seed), i); expect(hushEnd(s), `${v} ${i} ${seed}`).toBe(`${v}-${PLACES[v].things[i]!.id}`); expect(D.stars(s), `${v} ${i} ${seed} show ${s.show.toFixed(2)} held ${s.held.toFixed(1)}`).toBe(3) }
  })
  it('a finger that never lets go is an answer: the other one speaks, and it is a good end', () => {
    for (const v of V) for (const seed of SEEDS) for (const level of [0, 1, 2]) { const s = hand(start(v, seed, level), null); expect(hushEnd(s)).toBe(`${v}-silent`); expect(D.stars(s)).toBe(3); expect(s.t).toBeLessThan(45) }
  })
  it('a finger that trembles shows on him until they see it; one quick slide does not lose the game', () => {
    for (const v of V) { const s = hand(start(v), null, {shake: 0.02}); expect(hushEnd(s)).toBe(`${v}-seen`); expect(D.stars(s)).toBe(1); expect(s.t).toBeGreaterThan(5) }
    const s = start('kitchen'); D.input(s, {k: 'down', p: {x: 0.5, y: 0.5}, t: 0, aim: null, aspect: A}); for (let i = 0; i < 12; i++) { D.input(s, {k: 'move', p: {x: 0.5, y: 0.5 + i * 0.02}, t: 0, aim: null, aspect: A}); D.step(s, DT) }
    expect(s.trem).toBeGreaterThan(0.3); expect(s.show).toBeLessThan(0.5); expect(s.phase).toBe('hold')
  })
  it('moving under their eyes costs more than the same slide when nobody looks', () => {
    const slide = (on: boolean) => { const s = start('dad', 4); D.input(s, {k: 'down', p: {x: 0.5, y: 0.5}, t: 0, aim: null, aspect: A}); while (s.on !== on || s.t < 1) D.step(s, DT); const was = s.show; for (let i = 0; i < 20; i++) { D.input(s, {k: 'move', p: {x: 0.5, y: 0.5 - i * 0.007}, t: 0, aim: null, aspect: A}); D.step(s, DT) } return s.show - was }
    expect(slide(true)).toBeGreaterThan(slide(false) + 0.1)
  })
  it('letting go of a look at nothing is only breath; a word blurted at once is worth less; under the steps it is being found', () => {
    const s = start('ofir'); D.input(s, {k: 'down', p: {x: 0.5, y: 0.5}, t: 0, aim: null, aspect: A}); for (let i = 0; i < 20; i++) D.step(s, DT); D.input(s, {k: 'up', p: {x: 0.5, y: 0.5}, t: 0, aim: null, aspect: A}); expect(s.phase).toBe('hold'); expect(s.breathT).toBeGreaterThan(0)
    expect(D.stars(hand(start('ofir'), 1, {until: 0, pace: 0.4, blind: true}))).toBeLessThan(3)
    const b = start('board', 2); D.input(b, {k: 'down', p: {x: 0.5, y: 0.5}, t: 0, aim: null, aspect: A}); b.look = 0; while (!b.on) D.step(b, DT); D.input(b, {k: 'up', p: {x: 0.5, y: 0.5}, t: 0, aim: null, aspect: A}); expect(hushEnd(b)).toBe('board-seen')
  })
  it('a hand that does nothing gets an end; a call that takes the finger away does not make him speak', () => {
    for (const v of V) { const s = idle(start(v)); expect(hushEnd(s)).toBe(`${v}-seen`); expect(D.stars(s)).toBe(1) }
    const s = start('scarf'); D.input(s, {k: 'down', p: {x: 0.5, y: 0.5}, t: 0, aim: null, aspect: A}); s.look = 1; for (let i = 0; i < 30; i++) D.step(s, DT); const was = {...s}; P.cancel!(s); expect(s.phase).toBe('hold'); expect(s.show).toBe(was.show); for (let i = 0; i < 90; i++) D.step(s, DT); expect(s.phase).toBe('hold'); expect(s.show).toBeLessThanOrEqual(was.show + 0.01)
  })
})

describe('the silence · without a finger', () => {
  it('a touch looks, the second on the same thing says it; the tap way alone always gets there, never past two stars', () => {
    const s = start('kitchen'), at = glassOf(hushCam(s), A, PLACES.kitchen.things[2].at), touch = () => { D.input(s, {k: 'down', p: at, t: 0, aim: null, aspect: A}); for (let i = 0; i < 3; i++) D.step(s, DT); D.input(s, {k: 'up', p: at, t: 0, aim: null, aspect: A}) }
    touch(); expect(s.look).toBe(2); expect(s.phase).toBe('hold'); touch(); expect(hushEnd(s)).toBe('kitchen-clock')
    for (const v of V) for (const every of [15, 45, 84]) { const x = start(v, 6); let said = 0; for (let i = 0; i < 4000 && !x.done; i++) { if (i % every === 0) D.tap(x); D.step(x, DT); if (D.say!(x)) said++ } expect(x.done, `${v} ${every}`).toBe(true); expect(hushEnd(x)).not.toBe(`${v}-seen`); expect(D.stars(x)).toBeLessThanOrEqual(2); expect(said).toBeGreaterThan(30) }
  })
  it('the buttons and the keys are enough for every word of every place, and for three stars', () => {
    for (const v of V) for (const i of [0, 1, 2]) { const s = start(v, 5); for (let k = 0; k < 9000 && !s.done; k++) { if (s.phase === 'hold' && !s.on && k > 20 && k % 10 === 0) { if (s.look !== i) P.press(s, 'look', true); else if (s.held > 9 && s.dwell > 1) P.press(s, 'say', true) } D.step(s, DT) } expect(hushEnd(s)).toBe(`${v}-${PLACES[v].things[i]!.id}`); expect(D.stars(s)).toBe(3) }
    const s = start('dad'); P.press(s, 'keep', true); P.press(s, 'back', true); for (let i = 0; i < 40; i++) D.step(s, DT); expect(s.phase).toBe('hold'); P.press(s, 'keep', false); expect(hushEnd(s)).toBe('dad-pitch')
    expect(P.controls.every(c => !c.label || c.label in P.words)).toBe(true)
  })
})

describe('the silence · what it is made of', () => {
  it('the same seed is the same silence; another seed is another one', () => {
    const run = (seed: number) => { const s = start('board', seed); for (let i = 0; i < 400; i++) D.step(s, DT); return JSON.stringify([D.scene(s), D.cast(s), s.spells, s.jolt]) }
    expect(run(9)).toBe(run(9)); expect(run(9)).not.toBe(run(10)); for (const v of V) expect(new Set(SEEDS.map(x => start(v, x).jolt.k)).size, v).toBe(2)
  })
  it('every end has its line, its flags and its words; the first flag names it', () => {
    for (const v of V) for (const id of [...PLACES[v].things.map(t => t.id), 'silent', 'seen']) { const k = `${v}-${id}`; expect(P.words[`story.act.hold-tongue.story.${k}`], k).toBeTruthy(); expect(P.words[`story.act3d.hush.ans.${v}.${id}`], k).toBeTruthy() }
    const s = hand(start('scarf'), 2), r = D.result(s); expect(Object.entries(r.flags)[0]).toEqual(['script:hold-tongue:end', 'scarf-her']); expect(r.flags['script:hold-tongue:way']).toBe('spoke')
    for (const v of V) for (const good of [true, false]) { const x = P.exit!(start(v), {u: 0, y: 0, v: 0}, good); expect(x.length).toBeGreaterThan(0) }
  })
  it('the cue goes quiet once he knows how, and no answer is ever written on the glass', () => {
    const s = start('ofir'), L = (k: string) => P.words[`story.act.cue.${k}`]!; s.auto = true; while (s.t < 15) D.step(s, DT); expect(P.cue(s, L).line).toBe('')
    const words = V.flatMap(v => [0, 1, 2].map(i => P.words[`story.act3d.hush.say.${v}.${PLACES[v].things[i]!.id}`]!)); const x = start('ofir'); for (let i = 0; i < 900 && x.phase === 'hold'; i++) { x.auto = true; const shown = [P.cue(x, L).line, ...Object.values(D.words(x)).map(k => P.words[k as string])]; for (const w of words) expect(shown).not.toContain(w); if (i > 700) expect(P.cue(x, L).line).toBe(''); D.step(x, DT) }
  })
})

/* ─── the picture ─── */
const TEX = () => new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1) as unknown as THREE.CanvasTexture
function picture() {
  const keep = <T,>(x: T) => x, root = new THREE.Group(), film = createFilm({keep, lite: true, chalk: '#eeeeee'}), basic = (p: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial({transparent: true, depthWrite: false, ...p}), C = {cA: '#c8102e', cB: '#ffffff', accent: '#ff5566', chalk: '#eeeeee'}
  const soft = TEX(), blob = TEX(), ring = TEX(), arrow = TEX(), u = createUltras({keep, root, lite: true, year: () => 1990, ...C, strong: C.accent, bright: C.accent, film, basic, soft, pool: soft, blob, ring, model: () => Promise.resolve(null)})
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 24, 16), film.paint), kit = {keep, lite: true, bench: u.bench, end: null, ball, ...C, dark: '#101318', warn: '#cc6644', paint: film.paint, stone: film.stone, basic, blob, ring, arrow, soft} as unknown as PictureKit
  return drawHush(kit)
}
const frame = (s: HushS, cam: ArenaCam = hushCam(s)): ArenaFrame => ({act: 'hold-tongue', anchor: {x: 0, z: 0, yaw: 0}, cam, hero: D.hero(s), cast: D.cast(s), scene: D.scene(s), fx: [], t: s.t, still: false} as unknown as ArenaFrame)
const w3 = (p: L3) => new THREE.Vector3(-p.u, p.y, p.v)
const solid = (g: THREE.Object3D) => { const out: THREE.Mesh[] = []; g.updateMatrixWorld(true); g.traverseVisible(x => { const m = x as THREE.Mesh; if (m.isMesh && !(m as unknown as THREE.InstancedMesh).isInstancedMesh && !(m.material as THREE.Material).transparent && m.geometry.getAttribute('position')?.count) { let q: THREE.Object3D | null = m; while (q && q.visible) q = q.parent; if (!q) out.push(m) } }); return out }

describe('the silence · the picture', () => {
  beforeAll(() => { setPropLoader(() => Promise.resolve(null)) })
  it('from the one lens nothing stands before a face or a thing, all of it is on a phone\'s glass, and no lens is inside a wall', () => {
    const pic = picture(), ray = new THREE.Raycaster(), bad: string[] = []
    for (const v of V) {
      const s = start(v), Pl = PLACES[v]; pic.draw(frame(s)); const walls = solid(pic.group), clear = (from: L3, to: L3, slack: number) => { const a = w3(from), d = w3(to).sub(a), n = d.length(); ray.set(a, d.normalize()); const hit = ray.intersectObjects(walls, false).find(h => h.distance < n - slack && h.object.name !== 'acts3d-edges'); return hit ? `${hit.object.name} at ${hit.distance.toFixed(2)} of ${n.toFixed(2)}` : null }
      for (const [name, p, slack] of [['his face', {u: Pl.hero.at.u, y: Pl.hero.eye, v: Pl.hero.at.v}, 0.1], ['the other', Pl.eyes, 0.1], ...Pl.things.map(t => [t.id, t.at, 0.2] as const)] as [string, L3, number][]) {
        for (const c of [hushCam(s), {...hushCam(Object.assign(start(v), {held: 60, len: 30}))}]) { const g = glassOf(c, A, p); if (!(g.front && g.x > 0.05 && g.x < 0.95 && g.y > 0.08 && g.y < 0.92)) bad.push(`${v}: ${name} at ${g.x.toFixed(2)}, ${g.y.toFixed(2)}`); const by = clear(c.at, p, slack); if (by) bad.push(`${v}: ${name} behind ${by}`) }
      }
      const shots = [...P.entry(s), ...P.exit!(s, s.eye, true), ...P.exit!(s, s.eye, false)]
      for (const x of shots) for (const e of [x.a, x.b]) for (const [du, dy, dv] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const) { ray.set(w3(e.at), new THREE.Vector3(-du, dy, dv)); const hit = ray.intersectObjects(walls, false)[0]; if (hit && hit.distance < 0.14) bad.push(`${v}: a lens ${JSON.stringify(e.at)} by ${hit.object.name}`) }
      // (the things are apart enough for a thumb)
      for (let i = 0; i < 3; i++) for (let k = i + 1; k < 3; k++) { const a = glassOf(hushCam(s), A, Pl.things[i]!.at), b = glassOf(hushCam(s), A, Pl.things[k]!.at); const d = Math.hypot((a.x - b.x) * A, a.y - b.y); if (d < 0.12) bad.push(`${v}: ${i}-${k} only ${d.toFixed(2)} apart`) }
    }
    expect(bad).toEqual([])
  })
  it('whoever speaks has room for his words over his head, on the glass of a phone', () => {
    const bad = new Set<string>()
    for (const v of V) for (const i of [0, 1, 2, null]) { const s = start(v); s.auto = true; for (let n = 0; n < 3000 && !s.done; n++) { if (s.phase === 'hold' && s.t > 12 && !s.on && i !== null) { s.look = i; P.press(s, 'say', true) } D.step(s, DT); const b = D.say!(s); if (!b) continue; const who = b.who === 'hero' ? D.hero(s) : D.cast(s).find(c => c.who === b.who)!, g = glassOf(hushCam(s), A, {...who.at, y: who.at.y + P.mouth!(b.who, s)}); if (g.x < 0.04 || g.x > 0.96 || g.y < 0.085 || g.y > 0.6) bad.add(`${b.key} ${g.x.toFixed(2)} ${g.y.toFixed(2)}`) } }
    expect([...bad]).toEqual([])
  })
  it('every place, every end, every jolt is drawn with no broken number, within a phone\'s budget', () => {
    const pic = picture()
    for (const v of V) for (const end of [0, 1, 2, null, 'shake'] as const) {
      const s = start(v, end === 1 ? 2 : 5); let calls = 0, tris = 0, i = 0; s.auto = true
      const look = () => { const f = frame(s); pic.draw(f); pic.hold!(f, () => false); let c = 0, t = 0; pic.group.updateMatrixWorld(true); pic.group.traverseVisible(x => { if (!x.matrixWorld.elements.every(Number.isFinite)) throw new Error(`${v} ${x.name}`); const m = x as THREE.InstancedMesh; if (!m.isMesh || !m.geometry.getAttribute('position')) return; const n = m.isInstancedMesh ? m.count : 1; if (!n) return; c++; t += n * (m.geometry.index?.count ?? m.geometry.getAttribute('position').count) / 3 }); calls = Math.max(calls, c); tris = Math.max(tris, t) }
      while (!s.done && i++ < 3000) { if (s.phase === 'hold' && s.t > 15 && typeof end === 'number') { s.look = end; s.dwell = 2; if (!s.on) P.press(s, 'say', true) } if (end === 'shake') s.moved = 0.02; D.step(s, DT); if (i % 6 === 0) look() }
      expect(s.done).toBe(true); expect(calls, `${v} calls`).toBeLessThanOrEqual(45); expect(tris, `${v} triangles`).toBeLessThan(60000)
    }
  })
})
