/**
 * LIFE · two-minutes (lib/life/hood/acts3d/square.ts; rule life-hooligan-life, the court 38). Proved here: nobody can hit
 * anybody and nobody is touched, by any hand; a good thumb brings two hundred people home, a hurried one and an idle one
 * do not, and each still gets an ending; the tap way and the buttons alone finish it well; three boys lower their hands
 * only to a slow one; both men are always on a 390 px glass, too far to have a face.
 */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import * as THREE from 'three'
import {lensOf, newAct3d} from '@/lib/life/hood/acts3d'
import {ROW, SQUARE, SQUARE_ID, SQUARE_PLUG, farOf, waitsNow, wordNow, type SquareEnd, type SquareS, type SquareV} from '@/lib/life/hood/acts3d/square'
import {glassOf} from '@/lib/life/hood/acts3d/project'
import {entryFilm} from '@/lib/life/hood/acts3d/film'
import {createFilm} from '@/lib/life/rush-render/acts/film'
import {createUltras} from '@/lib/life/rush-render/acts/ultras'
import {drawSquare} from '@/lib/life/rush-render/acts/square'
import type {PictureKit} from '@/lib/life/rush-render/acts/plugs'
import {setPropLoader} from '@/lib/life/rush-render/look/props'
import type {ArenaCam, ArenaFrame, L3} from '@/lib/life/hood/acts3d/types'
import type {ActId} from '@/lib/life/hood/story/script/types'

const D = SQUARE_PLUG.def, BOTH = ['quiet', 'line'] as const, DT = 1 / 60, ASPECT = 390 / 844, MAX = 60 * 130
const make = (v: SquareV | string | undefined, seed = 5, level = 0) => newAct3d(SQUARE_ID as ActId, {seed, level, v}) as SquareS
const touch = (s: SquareS, k: 'down' | 'move' | 'up', y: number) => D.input(s, {k, p: {x: 0.5, y}, t: s.t * 1000, aim: null})
const endOf = (s: SquareS) => D.result(s).flags['script:two-minutes:end'] as SquareEnd
/** a person on the square: sees the word, and says it a third of a second later with one thumb */
function hand(s: SquareS, o: {react?: number; each?: (s: SquareS) => void} = {}): SquareS {
  let seen = 0, was = '', down = false
  for (let i = 0; i < MAX && !s.done; i++) {
    o.each?.(s)
    const w = s.phase === 'light' && s.green ? null : wordNow(s), key = `${s.phase}${s.his}${s.me.n}${w}`
    if (key !== was) { was = key; seen = 0; if (down) { touch(s, 'up', 0.6); down = false } }
    if (w && !down && (seen += DT) > (o.react ?? 0.34)) { touch(s, 'down', 0.6); down = true; if (w !== 'palm') { touch(s, 'move', w === 'step' ? 0.5 : 0.7); touch(s, 'up', 0.5); down = false; seen = -0.5 } }
    D.step(s, DT)
  }
  return s
}
/** a slow hand at the gate (`speed`: of the finger's whole way, a second), then three lines */
function lower(s: SquareS, speed = 0.55, each?: (s: SquareS) => void): SquareS {
  let y = 0.4, down = false
  for (let i = 0; i < MAX && !s.done; i++) {
    each?.(s)
    if (s.phase === 'arm') { if (!down || s.thumb?.spent) { if (down) touch(s, 'up', y); down = false; if (s.t - s.stiffT > SQUARE.sulkS) { y = 0.4; touch(s, 'down', y); down = true } } else if (!waitsNow(s)) { y = Math.min(0.9, y + speed * SQUARE.draw * DT); touch(s, 'move', y) } }
    else if (s.phase === 'sing') { if (!s.breath) { if (down) touch(s, 'up', y); touch(s, 'down', 0.5); down = true } }
    else if (down) { touch(s, 'up', y); down = false }
    D.step(s, DT)
  }
  return s
}
const good = (v: SquareV, s: SquareS, each?: (s: SquareS) => void) => (v === 'quiet' ? hand(s, {each}) : lower(s, 0.55, each))
const idle = (s: SquareS) => { for (let i = 0; i < MAX && !s.done; i++) D.step(s, DT); return s }

describe('two-minutes · the hand', () => {
  it('quiet: a good thumb brings everybody home with three stars, in a minute and a half, on every seed and level', () => {
    for (let seed = 1; seed <= 12; seed++) for (const level of [0, 1, 2]) { const s = hand(make('quiet', seed, level)); expect(s.done).toBe(true); expect(endOf(s), `${seed} ${level}`).toBe('home'); expect(s.t).toBeLessThan(95); expect(s.t).toBeGreaterThan(30); if (level < 2) expect(D.stars(s), `${seed} ${level} ${s.wrong} ${s.peak}`).toBe(3) }
  })
  it('line: a slow hand is followed by three boys, and the last line is answered', () => {
    for (let seed = 1; seed <= 6; seed++) for (const level of [0, 1, 2]) { const s = lower(make('line', seed, level)); expect(endOf(s)).toBe('open'); expect(D.stars(s)).toBe(3); expect(s.stiff).toBe(0); expect(s.t).toBeLessThan(60) }
  })
  it('a hurried hand breaks it, and an idle one too: both get a whole ending, and no stars', () => {
    const s = make('quiet'); for (let i = 0; i < MAX && !s.done; i++) { if (i % 12 === 0) { touch(s, 'down', 0.6); touch(s, 'move', 0.5); touch(s, 'up', 0.5) } D.step(s, DT) }
    expect(endOf(s)).toBe('broke'); expect(D.stars(s)).toBe(0)
    for (const [v, end] of [['quiet', 'broke'], ['line', 'stood']] as const) { const x = idle(make(v)); expect(x.done).toBe(true); expect(endOf(x)).toBe(end); expect(D.stars(x)).toBe(0); expect(x.t).toBeLessThan(115) }
  })
  it('pulled down is not lowered: the scarf snaps tight and it begins again', () => {
    const s = make('line'); while (s.phase !== 'arm') D.step(s, DT)
    touch(s, 'down', 0.4); touch(s, 'move', 0.4 + SQUARE.draw); D.step(s, DT); expect(s.stiff).toBe(1); for (let i = 0; i < 60; i++) D.step(s, DT); expect(s.pull).toBe(0); expect(s.phase).toBe('arm')
    expect(lower(s).end).toBe('open'); expect(D.stars(s)).toBe(3)
    const q = lower(make('line'), 3); expect(q.done).toBe(true); expect(q.stiff).toBeGreaterThan(3); expect(q.end).toBe('stood')
  })
  it('the third boy looks at him half way, and the hand waits', () => {
    let waited = 0; const s = lower(make('line'), 0.55, x => { if (waitsNow(x)) { waited += DT; expect(x.pull).toBeLessThanOrEqual(0.51) } }); expect(waited).toBeGreaterThan(0.7); expect(s.end).toBe('open')
  })
  for (const v of BOTH) it(`${v}: the tap way alone, and the buttons alone, finish it well`, () => {
    for (const seed of [1, 4, 9]) for (const every of [10, 24, 45]) { const a = make(v, seed, 1); for (let i = 0; i < MAX && !a.done; i++) { if (i % every === 0) D.tap(a); D.step(a, DT) }
      expect(a.done).toBe(true); expect(endOf(a), `${seed} ${every}`).toBe(v === 'quiet' ? 'home' : 'open'); expect(D.stars(a)).toBeGreaterThan(0); expect(D.stars(a)).toBeLessThan(3) }
    const b = make(v); let on: string | null = null, at = 0
    for (let i = 0; i < MAX && !b.done; i++) { const w = v === 'line' ? (b.phase === 'arm' ? 'low' : b.phase === 'sing' ? 'sing' : null) : b.phase === 'light' && b.green ? null : wordNow(b), hold = w === 'palm' || w === 'low' || w === 'sing'
      if (on && (on !== w || (on === 'low' && i - at > 14) || (on === 'sing' && !b.breath))) { SQUARE_PLUG.press(b, on, false); on = null }
      if (w && !on && i % 12 === 0) { expect(SQUARE_PLUG.shows(b, w), w).toBe(true); SQUARE_PLUG.press(b, w, true); if (hold) { on = w; at = i } else SQUARE_PLUG.press(b, w, false) } D.step(b, DT) }
    expect(b.done).toBe(true); expect(b.assist).toBe(false); expect(['home', 'open']).toContain(endOf(b)); expect(D.stars(b)).toBeGreaterThan(1)
  })
  it('a hand that never goes up for the light still goes home, and one that goes up late is not kept there', () => {
    const until = (seed = 5) => { let at: SquareS | null = null; const s = make('quiet', seed); hand(s, {each: x => { if (x.phase === 'light' && !at) at = structuredClone(x) }}); return at! }
    const s = until(); if (s.up !== null) SQUARE_PLUG.cancel(s); idle(s); expect(s.done).toBe(true); expect(endOf(s)).toBe('home')
    for (const late of [2, 9.2, 10, 13, 13.9]) { const q = until(); SQUARE_PLUG.cancel(q); while (q.pt < late && q.phase === 'light') D.step(q, DT); SQUARE_PLUG.press(q, 'palm', true); const t = q.t; for (let i = 0; i < MAX && !q.done; i++) D.step(q, DT); expect(endOf(q), `${late}`).toBe('home'); expect(q.t - t, `${late}`).toBeLessThan(30) }
  })
  it('a tap left over from the arms never cuts the first line short', () => {
    const s = make('line'); let lines = 0, was = false; for (let i = 0; i < MAX && s.phase !== 'sing'; i++) { if (i % 24 === 0) D.tap(s); D.step(s, DT) }
    expect(s.phase).toBe('sing'); expect(s.auto).toBe(0); touch(s, 'down', 0.5); for (let i = 0; i < MAX && s.line < 1; i++) { D.step(s, DT); if (was && !s.breath && s.line < 1) lines++; was = s.breath } expect(s.line).toBe(1); expect(lines).toBe(0)
  })
  it('a call on the phone says nothing for him', () => {
    const s = make('quiet'); while (s.phase !== 'mine') D.step(s, DT); touch(s, 'down', 0.6); for (let i = 0; i < 30; i++) D.step(s, DT); expect(s.up).not.toBeNull(); const n = s.me.n; SQUARE_PLUG.cancel(s); expect(s.up).toBeNull(); expect(s.me.n).toBe(n); expect(hand(s).end).toBe('home')
  })
  it('a price both times and never a prize: he was there, and what broke is on a list', () => {
    const ok = D.result(hand(make('quiet'))), no = D.result(idle(make('quiet'))), line = D.result(lower(make('line')))
    expect(ok.flags).toMatchObject({'square:walked': true, 'square:listed': false}); expect(no.flags).toMatchObject({'square:walked': true, 'square:listed': true}); expect(line.flags).toEqual({'script:two-minutes:end': 'open', 'square:line': true})
    for (const f of [ok, no, line]) expect(JSON.stringify(f)).not.toMatch(/standing|money|pay|won|fight|hit/i)
  })
  it('the same seed is the same night; an unknown place is the square', () => {
    expect(D.scene(hand(make('quiet', 9)))).toEqual(D.scene(hand(make('quiet', 9)))); expect(new Set([1, 2, 3, 4, 5].map(n => make('quiet', n).turns.join())).size).toBeGreaterThan(3); expect(make('moon').v).toBe('quiet'); expect(make(undefined).v).toBe('quiet')
  })
})

describe('two-minutes · the picture', () => {
  it('nobody touches anybody: the two men never come nearer than an arm and a half each, and he never touches a boy', () => {
    const near = (s: SquareS) => { const h = D.hero(s), g = D.cast(s)[0]!; return Math.hypot(h.at.u - g.at.u, h.at.v - g.at.v) }, hands = {good: (s: SquareS) => hand(s, {each: x => seen.push(near(x))}), idle: (s: SquareS) => { for (let i = 0; i < MAX && !s.done; i++) { D.step(s, DT); seen.push(near(s)) } }, taps: (s: SquareS) => { for (let i = 0; i < MAX && !s.done; i++) { if (i % 20 === 0) D.tap(s); D.step(s, DT); seen.push(near(s)) } }}
    let seen: number[] = []
    for (const [k, play] of Object.entries(hands)) for (const seed of [3, 8]) { seen = []; const s = make('quiet', seed); play(s); expect(s.done, k).toBe(true); expect(seen.length, k).toBeGreaterThan(600); expect(Math.min(...seen), `${k} ${seed}`).toBeGreaterThan(1.7) }
    lower(make('line'), 0.55, s => { if (s.done) return; const h = D.hero(s), boys = D.cast(s).filter(c => c.who.startsWith('teen:')); expect(boys).toHaveLength(3); for (const q of [h.pose.reachR!, h.pose.reachL!]) for (const b of boys) expect(Math.hypot(q.u - b.at.u, q.v - b.at.v)).toBeGreaterThan(0.4) })
  })
  it('high over the square both men are on the glass all the way, and nobody is big enough to have a face', () => {
    for (const seed of [2, 7]) hand(make('quiet', seed), {each: s => { if (s.end || s.phase === 'show') return; const lens = lensOf(s, ASPECT), him = D.cast(s)[0]!.at
      for (const at of [D.hero(s).at, him]) { const feet = glassOf(lens, ASPECT, {...at, y: 0}), head = glassOf(lens, ASPECT, {...at, y: 1.8}); expect(feet.x).toBeGreaterThan(0.1); expect(feet.x).toBeLessThan(0.9); expect(head.y, `${s.phase} ${s.me.n}`).toBeGreaterThan(0.1); expect(feet.y).toBeLessThan(0.86); expect(feet.y - head.y).toBeLessThan(s.phase === 'hat' || s.phase === 'light' ? 0.34 : 0.27) }
      // what he waits for is on the glass while he waits
      if (s.phase === 'light') { const g = glassOf(lens, ASPECT, {u: 2.05, y: 3.08, v: 3.9}); expect(g.x).toBeLessThan(0.9); expect(g.y).toBeGreaterThan(0.13) } }})
    lower(make('line'), 0.55, s => { if (s.phase !== 'sing') return; const lens = lensOf(s, ASPECT); for (const c of [D.hero(s), ...D.cast(s).filter(x => x.who.startsWith('teen:'))]) { const g = glassOf(lens, ASPECT, {...c.at, y: 1.4}); expect(g.x).toBeGreaterThan(0.08); expect(g.x).toBeLessThan(0.92) } })
  })
  it('when it breaks he is in the picture, alone in it, over the end card too', () => {
    const s = make('quiet'); while (!s.done) { D.step(s, DT); if (s.phase === 'broke' && s.pt > 2.4) { const g = glassOf(lensOf(s, ASPECT), ASPECT, {...D.hero(s).at, y: 1}); expect(g.y).toBeGreaterThan(0.2); expect(g.y).toBeLessThan(0.7) } }
    const x = SQUARE_PLUG.exit(s, D.hero(s).at, false)[0]!, g = glassOf({...x.b, rate: 1}, ASPECT, {...D.hero(s).at, y: 1}); expect(g.y).toBeGreaterThan(0.12); expect(g.y).toBeLessThan(0.45); expect(SQUARE_PLUG.stat(s).key).toBe('story.act3d.stat.square.broke')
    const q = lower(make('line')), e = SQUARE_PLUG.exit(q, D.hero(q).at, true)[0]!; for (const c of [D.hero(q), D.cast(q)[0]!]) { const h = glassOf({...e.b, rate: 1}, ASPECT, {...c.at, y: 1.2}); expect(h.x).toBeGreaterThan(0.1); expect(h.x).toBeLessThan(0.9); expect(h.y).toBeGreaterThan(0.1); expect(h.y).toBeLessThan(0.45) }
  })
  it('on the step, before his last shot begins, both of them are already on the glass', () => {
    const s = lower(make('line')), c = D.cam(s, ASPECT); expect(s.done).toBe(true); expect(c.rate).toBeGreaterThan(100); expect(c.at).toEqual(SQUARE_PLUG.exit(s, D.hero(s).at, true)[0]!.a.at)
    for (const q of [D.hero(s), D.cast(s)[0]!]) { const g = glassOf(lensOf(s, ASPECT), ASPECT, {...q.at, y: 1.1}); expect(g.x).toBeGreaterThan(0.05); expect(g.x).toBeLessThan(0.95); expect(g.y).toBeGreaterThan(0.1); expect(g.y).toBeLessThan(0.9) }
  })
  it('at the gate the hand that goes down and the hand beside it are in the middle of the glass, clear of the thumb', () => {
    lower(make('line'), 0.55, s => { if (s.phase !== 'arm') return; const lens = lensOf(s, ASPECT); for (const u of [ROW.u(s.boy), ROW.u(s.boy + 1)]) { const g = glassOf(lens, ASPECT, {u, y: 1.1, v: 0.1}), top = glassOf(lens, ASPECT, {u, y: 1.85, v: 0}); expect(g.x).toBeGreaterThan(0.08); expect(g.x).toBeLessThan(0.92); expect(top.y).toBeGreaterThan(0.12); expect(g.y).toBeLessThan(0.66) } })
  })
  it('no lens stands in a body, and nobody stands in anybody', () => {
    for (const v of BOTH) { const s = make(v), free = (p: {u: number; v: number}, r: number) => { for (const c of [D.hero(s), ...D.cast(s)]) expect(Math.hypot(c.at.u - p.u, c.at.v - p.v), `${v} ${s.phase}`).toBeGreaterThan(r) }
      for (const x of entryFilm(SQUARE_ID, s)) for (const q of [x.a, x.b]) free(q.at, 0.6)
      good(v, s, x => { if (x.done) return; const c = D.cam(x, ASPECT); if (c.at.y < 2.4) free(c.at, 0.8); const all = [D.hero(x), ...D.cast(x)]; for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(Math.hypot(all[i]!.at.u - all[j]!.at.u, all[i]!.at.v - all[j]!.at.v), `${v} ${i} ${j}`).toBeGreaterThan(0.6) })
      for (const ok of [true, false]) for (const x of SQUARE_PLUG.exit(s, D.hero(s).at, ok)) for (const q of [x.a, x.b]) free(q.at, 0.6) }
  })
  it('every line it says has words, however it is played', () => {
    const W = SQUARE_PLUG.words, look = (s: SquareS) => { const w = D.words(s), say = D.say?.(s); for (const k of [w.goal, w.hint, ...(say ? [say.key] : []), ...(s.call ? [s.call.key] : [])]) expect(W[k], k).toBeTruthy(); const st = SQUARE_PLUG.stat(s); expect(W[st.key], st.key).toBeTruthy(); SQUARE_PLUG.cue(s, k => { expect(W[`story.act.cue.${k}`], k).toBeTruthy(); return k }) }
    for (const v of BOTH) for (const seed of [1, 2, 3]) for (const play of [(s: SquareS) => good(v, s, look), (s: SquareS) => { while (!s.done) { D.step(s, 0.05); look(s) } return s }]) { const s = play(make(v, seed)); look(s); expect(W[`story.act.two-minutes.story.${endOf(s)}`]).toBeTruthy() }
  })
  it('its film is short, one line a shot, short enough to be read, and the two ends are not the same shot', () => {
    for (const v of BOTH) { const s = make(v), all = SQUARE_PLUG.entry(s), S = all.reduce((a, x) => a + x.s, 0); expect(all.length).toBe(2); expect(S).toBeGreaterThan(2.5); expect(S).toBeLessThan(6.5); all.forEach((_, i) => { const k = `story.act.two-minutes.cut.${i + 1}${v === 'quiet' ? '' : '.line'}`; expect(SQUARE_PLUG.words[k]!.length, k).toBeLessThanOrEqual(28) })
      good(v, s); const lost = make(v); lost.end = v === 'line' ? 'stood' : 'broke'; expect(SQUARE_PLUG.exit(s, {u: 0, y: 0, v: 0}, true)).not.toEqual(SQUARE_PLUG.exit(lost, {u: 0, y: 0, v: 0}, false))
      // (what is filmed is where they are: with one star they sit on the step all the same)
      if (v === 'line') expect(SQUARE_PLUG.exit(s, {u: 0, y: 0, v: 0}, false)).toEqual(SQUARE_PLUG.exit(s, {u: 0, y: 0, v: 0}, true)) }
  })
})

/* ─── what is drawn ─── */
const TEX = () => new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1) as unknown as THREE.CanvasTexture
function picture() {
  const keep = <T,>(x: T) => x, root = new THREE.Group(), film = createFilm({keep, lite: true, chalk: '#eeeeee'}), basic = (p: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial({transparent: true, depthWrite: false, ...p}), C = {cA: '#c8102e', cB: '#ffffff', accent: '#ff5566', chalk: '#eeeeee'}
  const soft = TEX(), blob = TEX(), ring = TEX(), arrow = TEX(), u = createUltras({keep, root, lite: true, year: () => 1990, ...C, strong: C.accent, bright: C.accent, film, basic, soft, pool: soft, blob, ring, model: () => Promise.resolve(null)})
  return drawSquare({keep, lite: true, bench: u.bench, ball: new THREE.Mesh(), ...C, dark: '#101318', warn: '#cc6644', paint: film.paint, stone: film.stone, basic, blob, ring, arrow, soft} as unknown as PictureKit)
}
const frame = (s: SquareS, cam: ArenaCam = D.cam(s, ASPECT), filmT?: number): ArenaFrame => ({act: SQUARE_ID as ActId, anchor: {x: 0, z: 0, yaw: 0}, cam, filmT, hero: D.hero(s), cast: D.cast(s), scene: D.scene(s), fx: [], t: s.t, still: false})
const w3 = (p: L3) => new THREE.Vector3(-p.u, p.y, p.v)

describe('two-minutes · what is drawn', () => {
  it('no wall or lamp stands between the lens and anybody in it, in his hand or in its film', () => {
    setPropLoader(() => Promise.resolve(null))
    const pic = picture(), ray = new THREE.Raycaster(), bad: string[] = []
    const walls = (v: SquareV) => { const out: THREE.Object3D[] = []; pic.group.children[v === 'quiet' ? 0 : 1]!.traverse(o => { if (o instanceof THREE.Mesh && !(o instanceof THREE.InstancedMesh) && o.visible) out.push(o) }); return out }
    const check = (what: string, s: SquareS, cam: Omit<ArenaCam, 'rate'>, who: L3[]) => { pic.draw(frame(s, {...cam, rate: 1})); pic.group.updateMatrixWorld(true); const from = w3(cam.at); for (const p of who) { const to = w3(p).sub(from), far = to.length(); ray.set(from, to.normalize()); ray.far = far - 0.45; const hit = ray.intersectObjects(walls(s.v), false).filter(h => h.object.visible)[0]; if (hit) bad.push(`${what}: ${hit.object.name} at ${hit.distance.toFixed(1)} of ${far.toFixed(1)}`) } }
    for (const v of BOTH) { const s = make(v), faces = () => [D.hero(s), ...D.cast(s).filter(c => c.who !== 'mate')].map(c => ({...c.at, y: c.pose.sit ? 1 : 1.5}))
      for (const x of SQUARE_PLUG.entry(s)) for (const c of [x.a, x.b]) check(`${v} entry`, s, c, faces())
      let n = 0; good(v, s, x => { if (n++ % 40 === 0) check(`${v} ${x.phase}`, x, D.cam(x, ASPECT), faces()) })
      for (const ok of [true, false]) for (const x of SQUARE_PLUG.exit(s, D.hero(s).at, ok)) for (const c of [x.a, x.b]) if (ok || v === 'quiet') check(`${v} exit ${ok}`, s, c, faces()) }
    expect(bad).toEqual([])
  })
  it('the far end of every scarf and both hats are drawn from hands and heads, and a hand nobody has draws nothing', () => {
    const pic = picture(), s = make('line'); while (s.phase !== 'arm') D.step(s, DT); pic.draw(frame(s)); expect(() => pic.hold!(frame(s), () => false)).not.toThrow()
    const asked = new Set<string>(); pic.hold!(frame(s), (who, side, at) => { asked.add(`${who}.${side}`); at.set(-1, 1.1, 0.2); return true }); expect([...asked].sort()).toEqual(['hero.l', 'hero.r', 'teen:0.l', 'teen:0.r', 'teen:1.l', 'teen:1.r', 'teen:2.l', 'teen:2.r'])
    const q = make('quiet'); while (q.phase !== 'mine') D.step(q, DT); asked.clear(); pic.draw(frame(q)); pic.hold!(frame(q), (who, side, at) => { asked.add(`${who}.${side}`); at.set(0, 1.7, 0); return true }); expect([...asked].sort()).toEqual(['hero.h', 'opposite.h'])
  })
  it('he stops a step from the middle, and so does the other one', () => { const s = make('quiet'); s.me = {n: SQUARE.steps, at: -9}; expect(farOf(s, s.me)).toBeCloseTo(SQUARE.gap, 5) })
  it('a night he left in the middle has no end: nobody is on a list for it', () => {
    const s = make('quiet'); for (let i = 0; i < 60; i++) D.step(s, DT); expect(D.result(s).flags).toEqual({})
    D.tap(s); for (let i = 0; i < 60; i++) D.step(s, DT); expect(D.result(s).flags).toEqual({'square:walked': true}); expect(D.result(make('line')).flags).toEqual({})
  })
  it('a hand that is up when something breaks stays up, and a button held down goes on lowering', () => {
    const s = make('quiet'); let n = 0; while ((s.phase as string) !== 'crash' && n++ < 60 * 90) { if (n % 40 === 0 && s.phase === 'mine') SQUARE_PLUG.press(s, 'step', true); if (s.phase === 'his' && s.up === null) SQUARE_PLUG.press(s, s.his === 'step' ? 'step' : 'palm', true); D.step(s, DT); if ((s.phase as string) === 'crash') break; if (s.phase === 'mine' && s.up !== null) SQUARE_PLUG.press(s, 'palm', false) }
    expect(s.phase as string).toBe('crash')
    const l = make('line'); while (l.phase !== 'arm') D.step(l, DT); SQUARE_PLUG.press(l, 'low', true); for (let i = 0; i < 60 * 8 && l.phase === 'arm'; i++) D.step(l, DT); expect(l.phase).toBe('pass'); expect(l.stiff).toBe(0)
    expect(readFileSync('components/clubs/life/hood/acts3d/ActWorld.tsx', 'utf8')).toContain('all.find(c => now.includes(c.id))')
  })
})
