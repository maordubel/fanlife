/**
 * LIFE · till the glass comes (`lib/life/hood/acts3d/patch.ts`): whoever looks at the letters closes the window, whoever
 * lets go anywhere runs out of tape, a sweep over the hole finds nothing, and nothing is lost by doing it badly.
 */
import {describe, expect, it} from 'vitest'
import {CRATE, cutsOf, HOLE, LIP, openOf, PATCH, PATCH_ID, PATCH_PLUG, patchCam, placed, REST, shut, snapOf, under, type PatchS, type P2} from '@/lib/life/hood/acts3d/patch'
import {lensOf, newAct3d, shaped} from '@/lib/life/hood/acts3d'
import {glassOf} from '@/lib/life/hood/acts3d/project'
import * as THREE from 'three'
import {createFilm} from '@/lib/life/rush-render/acts/film'
import {createUltras} from '@/lib/life/rush-render/acts/ultras'
import {drawPatch} from '@/lib/life/rush-render/acts/patch'
import {IN_FULL_AT, wayAct} from '@/lib/life/hood/story/way-acts'
import {missionById} from '@/lib/life/hood/story/director'
import type {ActId} from '@/lib/life/hood/story/script/types'

const P = PATCH_PLUG, D = P.def, DT = 1 / 60, SEEDS = [1, 2, 3, 7, 11, 42, 99, 1234, 5150, 90210]
const make = (seed = 11, level = 0): PatchS => D.start({act: PATCH_ID as unknown as ActId, seed, level}) as unknown as PatchS
const send = (s: PatchS, k: 'down' | 'move' | 'up', a: P2) => { const g = glassOf(patchCam(s, 0.46), 0.46, {...a, v: 0.47}); return D.input(s as never, {k, p: {x: g.x, y: g.y}, t: s.t * 1000, aspect: 0.46, aim: {...a, v: 0.47}} as never) }
const wait = (s: PatchS, sec: number) => { for (let i = 0; i < sec / DT && !s.done; i++) D.step(s as never, DT) }
/** he takes hold beside the piece and lets go with it at `to` */
function drag(s: PatchS, to: P2, after = 0.5): void {
  const from = {u: s.at.u + 0.02, y: s.at.y - 0.14}; send(s, 'down', from); const off = {...s.off}
  for (let i = 1; i <= 12; i++) { const k = i / 12; send(s, 'move', {u: from.u + (to.u - off.u - from.u) * k, y: from.y + (to.y - off.y - from.y) * k}); D.step(s as never, DT) }
  send(s, 'up', {u: to.u - off.u, y: to.y - off.y}); wait(s, after)
}
const pull = (s: PatchS, to = 0.5) => { const a = -0.45; send(s, 'down', {u: a, y: 1.4}); for (let i = 1; i <= 20; i++) { send(s, 'move', {u: a + (to - a) * (i / 20), y: 1.4}); D.step(s as never, DT) } send(s, 'up', {u: to, y: 1.4}) }
/** somebody who reads the box, and is `off` metres out each time */
function reader(s: PatchS, off = 0.02): void { let n = 0; while (!s.done && n++ < 40) { if (s.phase === 'work') { const h = s.cuts[s.hand]!.home, a = n * 2.4; drag(s, {u: h.u + off * Math.cos(a), y: h.y + off * Math.sin(a)}) } else if (s.phase === 'pull') { pull(s); wait(s, 4) } else wait(s, 1) } }

describe('till the glass comes', () => {
  it('opens in the lens of the glass it is on, before any finger', () => { for (const a of [0.46, 844 / 390]) expect(lensOf(shaped(newAct3d(PATCH_ID as never, {seed: 3}), a), a).fov).toBeCloseTo(patchCam(make(), a).fov, 1) })
  it('the pieces of every box close the window whole, overlap nowhere much, and none is a sliver', () => {
    for (let seed = 1; seed <= 200; seed++) for (const n of [5, 6, 7]) { const cuts = cutsOf(seed, n); expect(cuts).toHaveLength(n)
      const all = openOf(cuts, cuts.map((c, id) => ({id, at: c.home, r: 0, ok: true}))); expect(all.k, `${seed}/${n}`).toBeLessThanOrEqual(0.004)
      for (const c of cuts) { expect(Math.min(c.hw, c.hh) * 2, `${seed}/${n}`).toBeGreaterThan(0.13); const area = Math.abs(c.poly.reduce((k, p, i) => { const q = c.poly[(i + 1) % c.poly.length]!; return k + p.u * q.y - q.u * p.y }, 0)) / 2; expect(area).toBeGreaterThan(0.02) }
      const area = cuts.reduce((k, c) => k + Math.abs(c.poly.reduce((m, p, i) => { const q = c.poly[(i + 1) % c.poly.length]!; return m + p.u * q.y - q.u * p.y }, 0)) / 2, 0); expect(area).toBeCloseTo((HOLE.u1 - HOLE.u0 + LIP * 2) * (HOLE.y1 - HOLE.y0 + LIP * 2), 2) }
  })
  it('whoever looks where each belongs closes it, and the tape is enough', () => {
    for (const seed of SEEDS) for (const level of [0, 1, 2, 3]) { const s = make(seed, level); reader(s); expect(shut(s), `${seed}/${level}`).toBe('sealed'); expect(D.stars(s as never)).toBe(3); expect(D.result(s as never).flags).toEqual({'act:patch:shut': 'sealed'}); expect(s.tape).toBe(s.all - s.cuts.length) }
  })
  it('a blind sweep over the hole finds nothing: nothing sits before he lets go', () => {
    const s = make(5); send(s, 'down', {u: s.at.u, y: s.at.y - 0.2})
    for (let i = 0; i < 400; i++) { send(s, 'move', {u: -0.4 + 0.8 * ((i * 7) % 100) / 100, y: 1.15 + 0.5 * Math.floor(i / 100) / 4}); expect(D.step(s as never, DT)).toEqual([]) }
    expect(s.up).toHaveLength(0); expect(s.tape).toBe(s.all)
  })
  it('a hand that lets go anywhere runs out of tape with half a window, and is given tea, not a telling off', () => {
    let won = 0; for (const seed of SEEDS) { const s = make(seed); let n = 0; while (!s.done && n++ < 40) { if (s.phase === 'work') drag(s, {u: -0.3 + 0.6 * ((n * 37 + seed) % 100) / 100, y: 1.35 + 0.35 * ((n * 61 + seed) % 100) / 100}); else if (s.phase === 'pull') pull(s); wait(s, 1) } expect(s.done).toBe(true); expect(D.stars(s as never)).toBeGreaterThan(0); if (shut(s) === 'sealed') won++ }
    expect(won).toBe(0)
  })
  it('blind pressing of the buttons does not close it, and reading with them does', () => {
    let lucky = 0; const all = Array.from({length: 120}, (_, i) => i * 37 + 1); for (const seed of all) { const s = make(seed); let n = 0; while (!s.done && n++ < 400) { const id = ['press', 'other', 'move'][n % 3]!; P.press(s as never, id, true); P.press(s as never, id, false); wait(s, 0.4); if (s.phase === 'pull') { P.press(s as never, 'press', true); wait(s, 1.6) } } expect(s.done, String(seed)).toBe(true); if (shut(s) === 'sealed') lucky++ }
    expect(lucky / all.length, 'by luck alone').toBeLessThan(0.08)
    const s = make(7); let n = 0; while (!s.done && n++ < 200) { if (s.phase === 'pull') { P.press(s as never, 'press', true); wait(s, 1.6); continue } if (s.phase === 'end') { wait(s, 1); continue }
      const h = s.cuts[s.hand]!.home; if (Math.hypot(s.to.u - h.u, s.to.y - h.y) > 1e-6) P.press(s as never, 'move', true); else { P.press(s as never, 'press', true); P.press(s as never, 'press', false) } wait(s, 0.5) }
    expect(shut(s)).toBe('sealed'); expect(D.stars(s as never)).toBe(3)
  })
  it('a crooked one comes off with a tap and costs one more bit; one that sits does not come off', () => {
    const s = make(11), id = s.hand, h = s.cuts[id]!.home; drag(s, {u: h.u > 0 ? h.u - 0.2 : h.u + 0.2, y: 1.5}); expect(s.up[0]).toMatchObject({id, ok: false}); expect(s.open).toBeLessThan(1); const t = s.tape, at = s.up[0]!.at
    send(s, 'down', at); send(s, 'up', at); expect(s.up).toHaveLength(0); expect(s.hand).toBe(id); expect(s.open).toBe(1); expect(s.tape).toBe(t)
    drag(s, h); expect(s.up[0]).toMatchObject({id, ok: true}); send(s, 'down', h); send(s, 'up', h); expect(s.up).toHaveLength(1); expect(s.tape).toBe(t - 1)
  })
  it('one that is let go outside the window costs nothing, and so does a tap on the crate', () => {
    const s = make(11), id = s.hand; drag(s, {u: -0.5, y: 1.1}); expect(s.up).toHaveLength(0); expect(s.hand).toBe(id); const c = {u: CRATE.u, y: CRATE.y + 0.1}
    send(s, 'down', c); send(s, 'up', c); expect(s.hand).not.toBe(id); expect(s.bag).toContain(id); expect(s.tape).toBe(s.all); expect(s.bag.length + 1).toBe(s.cuts.length)
  })
  it('the help puts one up and hands it back, never for three stars, and closes the window if he likes', () => {
    const s = make(3); D.tap(s as never); wait(s, 1.2); expect(placed(s)).toBe(1); expect(s.auto).toBe(false); wait(s, 5); expect(placed(s)).toBe(1)
    let n = 0; while (!s.done && n++ < 30) { D.tap(s as never); wait(s, 1.6) } expect(shut(s)).toBe('sealed'); expect(D.stars(s as never)).toBe(2)
  })
  it('a crooked one is put right in the last phase too, by the help and by the button, while there is tape', () => {
    for (const by of ['help', 'button'] as const) { const s = make(21), bad = s.hand; drag(s, {u: 0, y: 1.34}); if (s.up[0]!.ok) continue; let n = 0; while (s.phase === 'work' && n++ < 20) drag(s, s.cuts[s.hand]!.home); expect(s.phase).toBe('pull'); if (by === 'help') { D.tap(s as never); wait(s, 1.6) } else { P.press(s as never, 'other', true); expect(s.hand).toBe(bad); drag(s, s.cuts[bad]!.home) } expect(s.up.find(p => p.id === bad)!.ok).toBe(true) }
  })
  it('never touched: no star, no word of it later; the finger that never lifts stalls nobody', () => {
    const s = make(); wait(s, 60); expect(s.done).toBe(false); expect(D.stars(s as never)).toBe(0); expect(D.result(s as never).flags).toEqual({})
    const q = make(4); send(q, 'down', {u: 0, y: 1.2}); wait(q, 10); D.tap(q as never); wait(q, 1.2); expect(placed(q)).toBe(1)
  })
  it('the last strip stays where it was pulled to, from either side', () => {
    for (const [a, b, side] of [[-0.4, 0, -1], [0.4, 0, 1]] as const) { const s = make(8); while (s.phase === 'work') drag(s, s.cuts[s.hand]!.home); send(s, 'down', {u: a, y: 1.4}); send(s, 'move', {u: (a + b) / 2, y: 1.4}); send(s, 'move', {u: b, y: 1.4}); send(s, 'up', {u: b, y: 1.4}); expect(s.side).toBe(side); const k = s.run; expect(k).toBeGreaterThan(0.4); wait(s, 1); expect(s.run).toBe(k)
      send(s, 'down', {u: b, y: 1.4}); send(s, 'move', {u: b - side * 0.5, y: 1.4}); expect(s.phase).toBe('end') }
  })
  it('all he works with is on the glass, upright and lying down: the window, the crate, the piece in his hands', () => {
    for (const aspect of [0.46, 0.56, 844 / 390]) { const s = make(), at = (u: number, y: number, v: number) => glassOf(patchCam(s, aspect), aspect, {u, y, v})
      for (const [u, y, v] of [[HOLE.u0, HOLE.y0, 0.5], [HOLE.u1, HOLE.y1, 0.5], [CRATE.u, CRATE.y, CRATE.v], [REST.u - 0.08, REST.y, 0.42], [HOLE.u1 + 0.075, HOLE.y1, 0.45]] as const) { const g = at(u, y, v); expect(g.x, `${aspect} ${u}`).toBeGreaterThan(0.02); expect(g.x, `${aspect} ${u}`).toBeLessThan(0.98); expect(g.y, `${aspect} ${y}`).toBeGreaterThan(aspect > 1 ? 0.24 : 0.12); expect(g.y, `${aspect} ${y}`).toBeLessThan(aspect > 1 ? 0.93 : 0.86) } }
  })
  it('the first one he is given has a corner of the box on it, and a piece is easier to see than to miss', () => {
    for (let seed = 1; seed < 80; seed++) { const s = make(seed), c = s.cuts[s.hand]!; expect(c.home.y + c.hh > HOLE.y1 || c.home.y - c.hh < HOLE.y0).toBe(true); expect(under(c, c.home, 0, c.home.u, c.home.y)).toBe(true) } expect(snapOf(make())).toBeGreaterThan(snapOf(make(1, 3))); expect(PATCH.sealed).toBeLessThan(PATCH.draught)
  })
  it('it is opened when he is back with the tape', () => { expect(IN_FULL_AT['the-window/own-up']).toMatchObject({act: PATCH_ID, go: 'home'}); const m = missionById('the-window')!, w = wayAct(m, 'own-up')!; expect(m.approaches.find(a => a.id === 'own-up')!.steps[w.at - 1]).toMatchObject({do: 'collect', item: 'tape'}) })
  it('it can be drawn, every frame of it, inside its budget', () => {
    const keep = <T extends {dispose(): void}>(x: T): T => x, film = createFilm({keep, lite: false, chalk: '#eeeeee'}), tex = () => new THREE.CanvasTexture(null as never), ring = tex(), blob = tex(), soft = tex(), c = {cA: '#aa2222', cB: '#eeeeee', accent: '#dd3333', strong: '#aa2222', chalk: '#eeeeee'}
    const basic = (p: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial({transparent: true, depthWrite: false, ...p}), {bench} = createUltras({keep, root: new THREE.Group(), lite: false, year: () => null, ...c, bright: c.cA, film, basic, soft, pool: tex(), blob, ring, model: async () => {}})
    let full = ''; const pic = drawPatch({keep, lite: false, bench: {...bench, more: (im, ...a) => { const i = bench.more(im, ...a); if (i < 0) full = im.name; return i }}, end: {} as never, ball: {} as never, ...c, dark: '#222222', warn: '#dd8833', paint: film.paint, stone: film.stone, basic, blob, ring, arrow: tex(), soft, paper: () => new THREE.MeshStandardMaterial(), banned: () => false})
    for (const [seed, level] of [[4, 0], [9, 3]] as const) { const s = make(seed, level); for (let i = 0; i < 60 * 60 && !s.done; i++) { if (i % 70 === 0) D.tap(s as never); D.step(s as never, DT); if (i % 6) continue
      pic.draw({act: PATCH_ID as never, anchor: {} as never, cam: D.cam(s as never, 0.46), hero: D.hero(s as never), cast: D.cast(s as never), scene: D.scene(s as never), fx: s.fx, t: s.t, still: false, filmT: null} as never)
      let calls = 0, tris = 0; pic.group.traverse(x => { const m = x as THREE.InstancedMesh; if (!m.isMesh || !m.visible || (m.isInstancedMesh && !m.count)) return; calls++; const g = m.geometry; tris += ((g.index?.count ?? g.getAttribute('position').count) / 3) * (m.isInstancedMesh ? m.count : 1); if (m.isInstancedMesh) for (let q = 0; q < m.count * 16; q++) if (Number.isNaN(m.instanceMatrix.array[q]!)) full = `${m.name}: not a number` })
      expect(full, `${seed} ${s.t.toFixed(1)}`).toBe(''); expect(calls).toBeLessThanOrEqual(40); expect(tris).toBeLessThan(20000) } expect(s.done).toBe(true) }
  })
})
