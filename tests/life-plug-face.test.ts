/**
 * LIFE · straight-face (lib/life/hood/acts3d/face.ts): he holds his own face in a dark window. Proved here: every place
 * plays itself to an end by the tap way and by its buttons alone; a good thumb keeps three stars and an idle one still
 * gets an ending; every way it can end is reached by what his face did; a call on the phone lets go of nothing on
 * purpose; and the picture is one: his face, the thumb's three places and the one who looks are on a 390 px glass.
 */
import {beforeAll, describe, expect, it} from 'vitest'
import * as THREE from 'three'
import {lensOf, newAct3d} from '@/lib/life/hood/acts3d'
import {FACE_ID, FACE_PLUG, isLast, lookOf, partAt, worst, type FaceS, type Part, type Way} from '@/lib/life/hood/acts3d/face'
import {glassOf, touchOn} from '@/lib/life/hood/acts3d/project'
import {entryFilm} from '@/lib/life/hood/acts3d/film'
import {createFilm} from '@/lib/life/rush-render/acts/film'
import {createUltras} from '@/lib/life/rush-render/acts/ultras'
import {drawFace} from '@/lib/life/rush-render/acts/face'
import type {PictureKit} from '@/lib/life/rush-render/acts/plugs'
import {setPropLoader} from '@/lib/life/rush-render/look/props'
import {HELD_FACE, U, UNITS} from '@/lib/life/rush-render/human/face'
import type {ArenaCam, ArenaFrame, L3} from '@/lib/life/hood/acts3d/types'
import type {ActId} from '@/lib/life/hood/story/script/types'

const D = FACE_PLUG.def, WHERE = ['bus', 'awake', 'bluff'] as const, DT = 1 / 60, ASPECT = 390 / 844
const make = (v?: string, seed = 5, level = 0) => newAct3d(FACE_ID as ActId, {seed, level, v}) as FaceS
/** a thumb on the glass, thrown through the act's own lens */
const touch = (s: FaceS, k: 'down' | 'move' | 'up', p: Part, dy = 0) => {
  const lens = lensOf(s, ASPECT), q = partAt(s, p), g = glassOf(lens, ASPECT, {...q, y: q.y + dy})
  D.input(s, {k, p: {x: g.x, y: g.y}, t: s.t * 1000, aim: touchOn(lens, ASPECT, g.x, g.y, D.plane(s)!)})
}
/** a person: a third of a second to see it, one thumb, holds until it passes (awake it goes on pushing); `skip`: parts he never notices */
function hand(s: FaceS, o: {react?: number; skip?: readonly Part[]; early?: number; let?: boolean} = {}): FaceS {
  let on: Part | null = null, seen = 0, dy = 0, held = 0
  for (let i = 0; i < 60 * 100 && !s.done; i++) {
    const up = s.tells.filter(x => x.urge > 0 && x.up > 0.08 && !o.skip?.includes(x.p)).sort((a, b) => b.up - a.up)[0]?.p ?? null
    if (o.let && isLast(s) && s.pt > 0.4) { const p = s.v === 'awake' ? 'lids' : 'mouth'; touch(s, 'down', p); touch(s, 'move', p, s.v === 'awake' ? -0.03 : 0.03) }
    else if (on) { held += DT; dy += s.v === 'awake' ? (dy < 0.022 ? 0.12 : 0.009) * DT : 0; touch(s, 'move', on, dy); const x = s.tells.find(q => q.p === on); if (!x || x.urge <= 0 || (o.early && held > o.early)) { touch(s, 'up', on, dy); on = null; seen = 0 } }
    else if (up && (seen += DT) > (o.react ?? 0.34)) { on = up; dy = 0; held = 0; touch(s, 'down', on) }
    D.step(s, DT)
  }
  return s
}
const idle = (s: FaceS) => { for (let i = 0; i < 60 * 100 && !s.done; i++) D.step(s, DT); return s }
const wayOf = (s: FaceS) => D.result(s).flags['script:straight-face:end'] as Way

describe('straight-face · the hand', () => {
  for (const v of WHERE) {
    it(`${v}: a good thumb is three stars on every seed, and it is over in a minute`, () => {
      for (let seed = 1; seed <= 12; seed++) for (const level of [0, 1, 2]) { const s = hand(make(v, seed, level)); expect(s.done).toBe(true); expect(s.t).toBeLessThan(60); expect(wayOf(s), `${v} ${seed} ${level}`).toBe('held'); if (level < 2) expect(D.stars(s), `${v} ${seed} ${level} ${s.peak}`).toBe(3) }
    })
    it(`${v}: nobody's hand on the glass still gets an ending, and it is a scene`, () => {
      const s = idle(make(v)); expect(s.done).toBe(true); expect(s.found.length).toBeGreaterThan(1); expect(D.stars(s)).toBe(0); expect(['laugh', 'away', 'hand']).toContain(wayOf(s)); expect(s.t).toBeLessThan(75)
    })
    it(`${v}: the tap way alone, and the buttons alone, finish it`, () => {
      const a = make(v); for (let i = 0; i < 60 * 80 && !a.done; i++) { if (i % 24 === 0) D.tap(a); D.step(a, DT) }
      expect(a.done).toBe(true); expect(a.assist).toBe(true); expect(D.stars(a)).toBeGreaterThan(0); expect(D.stars(a)).toBeLessThan(3)
      const b = make(v); let on: Part | null = null
      for (let i = 0; i < 60 * 80 && !b.done; i++) { const w: Part | null = b.tells.some(x => x.p === on && x.urge > 0) ? on : worst(b); if (i % 12 === 0 && w !== on) { if (on) FACE_PLUG.press(b, on, false); on = w; if (on) FACE_PLUG.press(b, on, true) } D.step(b, DT) }
      expect(b.done).toBe(true); expect(b.assist).toBe(false); expect(D.stars(b)).toBe(3)
    })
    it(`${v}: he can let it go himself on the last question, by hand and by a button, and only then`, () => {
      const s = hand(make(v), {let: true}); expect(wayOf(s)).toBe('told'); expect(D.stars(s)).toBe(3)
      const b = make(v); D.step(b, 1.2); expect(FACE_PLUG.shows(b, 'let')).toBe(false); expect(FACE_PLUG.press(b, 'let', true)).toEqual([]); expect(b.way).toBeNull()
      while (!isLast(b)) { const w = worst(b); if (w && b.hold?.p !== w) FACE_PLUG.press(b, w, true); D.step(b, DT) }
      expect(FACE_PLUG.shows(b, 'let')).toBe(true); FACE_PLUG.press(b, 'let', true); expect(b.way).toBe('told')
    })
  }
  it('what gave him away decides how it goes on: a smile is shared, a brow turns a head, an eye brings a hand', () => {
    const ways = (skip: Part) => { for (let seed = 1; seed < 40; seed++) { const s = hand(make('bus', seed), {skip: [skip]}); if (s.found.length && s.found.every(f => f === s.found[0])) return s.found[0] } return null }
    expect(ways('mouth')).toBe('laugh'); expect(ways('brow')).toBe('away'); expect(ways('lids')).toBe('hand')
  })
  it('let go too early and it is back, stronger; held until it passes it is gone', () => {
    const s = make('bus'); while (!s.tells.length || s.tells[0]!.up < 0.5) D.step(s, DT)
    const p = s.tells[0]!.p, rise = () => { const a = s.tells[0]!.up; for (let i = 0; i < 6; i++) D.step(s, DT); return s.tells[0]!.up - a }
    s.tells[0]!.up = 0.2; const slow = rise(); touch(s, 'down', p); for (let i = 0; i < 24; i++) D.step(s, DT); expect(s.tells[0]!.up).toBeLessThan(0.1); touch(s, 'up', p); s.tells[0]!.up = 0.2; expect(rise()).toBeGreaterThan(slow * 1.4); expect(s.slips).toBe(1)
  })
  it('awake a thumb that only lies there does nothing: it has to push, and go on pushing', () => {
    const s = make('awake'); while (!worst(s) || s.tells[0]!.up < 0.4) D.step(s, DT)
    const p = s.tells[0]!.p; touch(s, 'down', p); for (let i = 0; i < 20; i++) D.step(s, DT); expect(s.grip).toBe(0)
    touch(s, 'move', p, 0.022); D.step(s, DT); expect(s.grip).toBeGreaterThan(0.8); const at = s.grip; for (let i = 0; i < 40; i++) D.step(s, DT); expect(s.grip).toBeLessThan(at - 0.15)
  })
  it('it only counts while they look: with nobody looking a whole smile costs nothing', () => {
    const s = make('bus'); while (s.phase !== 'play') D.step(s, DT); while (lookOf(s) === 0) { D.step(s, DT); if (lookOf(s) === 0) expect(s.doubt).toBe(0) } for (let i = 0; i < 80; i++) D.step(s, DT); expect(s.doubt).toBeGreaterThan(0)
  })
  it('a call on the phone lets go of nothing on purpose', () => {
    const s = make('bluff'); while (!worst(s) || s.tells[0]!.up < 0.5) D.step(s, DT)
    const p = s.tells[0]!.p; touch(s, 'down', p); for (let i = 0; i < 10; i++) D.step(s, DT); const was = {...s.tells[0]!}
    FACE_PLUG.cancel(s); expect(s.hold).toBeNull(); expect(s.slips).toBe(0); expect(s.tells[0]).toEqual(was); expect(hand(s).done).toBe(true)
  })
  it('the same seed is the same night, another seed another one; an unknown place is the bus', () => {
    const night = (seed: number) => JSON.stringify(make('bluff', seed).beats); expect(night(3)).toBe(night(3)); expect(new Set([1, 2, 3, 4, 5, 6].map(night)).size).toBeGreaterThan(4)
    expect(make('moon').v).toBe('bus'); expect(make().v).toBe('bus'); expect(D.scene(hand(make('awake', 9)))).toEqual(D.scene(hand(make('awake', 9))))
  })
})

describe('straight-face · the picture', () => {
  it('his face, every place of the thumb and the one who looks are on the glass, through the whole night', () => {
    for (const v of WHERE) for (const seed of [2, 7]) { const s = make(v, seed)
      while (!s.done) { if (s.phase === 'play') { const lens = lensOf(s, ASPECT)
        for (const p of ['mouth', 'brow', 'lids'] as const) { const g = glassOf(lens, ASPECT, partAt(s, p)); expect(g.x).toBeGreaterThan(0.12); expect(g.x).toBeLessThan(0.8); expect(g.y).toBeGreaterThan(0.24); expect(g.y).toBeLessThan(0.68) }
        const him = D.cast(s)[0]!, eyes = glassOf(lens, ASPECT, {u: him.at.u, y: v === 'bus' ? 1.74 : v === 'awake' ? 1.1 : 1.24, v: him.at.v + 0.13}); expect(eyes.x, v).toBeGreaterThan(0.72); expect(eyes.x, v).toBeLessThan(0.95); expect(eyes.y).toBeGreaterThan(0.12); expect(eyes.y).toBeLessThan(0.85) }
      D.step(s, 0.1) } }
  })
  it('two that come together are a thumb apart', () => {
    for (const v of WHERE) for (let seed = 1; seed < 9; seed++) { const s = make(v, seed); while (s.phase !== 'play') D.step(s, DT); const lens = lensOf(s, ASPECT), px = (['mouth', 'brow', 'lids'] as const).map(p => { const g = glassOf(lens, ASPECT, partAt(s, p)); return {x: g.x * 390, y: g.y * 844} })
      for (const [a, b] of [[0, 1], [0, 2], [1, 2]] as const) expect(Math.hypot(px[a]!.x - px[b]!.x, px[a]!.y - px[b]!.y)).toBeGreaterThan(70) }
  })
  it('no lens stands in a body, and nobody stands in anybody', () => {
    for (const v of WHERE) { const s = make(v), free = (p: {u: number; v: number}, r: number) => { for (const c of [D.hero(s), ...D.cast(s)]) expect(Math.hypot(c.at.u - p.u, c.at.v - p.v), `${v} ${s.phase}`).toBeGreaterThan(r) }
      for (const x of [...entryFilm(FACE_ID, s), ...FACE_PLUG.exit(s, {u: 0, y: 0, v: 0}, true), ...FACE_PLUG.exit(s, {u: 0, y: 0, v: 0}, false)]) for (const q of [x.a, x.b]) free(q.at, 0.45)
      while (!s.done) { free(D.cam(s, ASPECT).at, 0.6); const all = [D.hero(s), ...D.cast(s)]; for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(Math.hypot(all[i]!.at.u - all[j]!.at.u, all[i]!.at.v - all[j]!.at.v), `${v} ${s.phase} ${i} ${j}`).toBeGreaterThan(0.4); D.step(s, 0.1) } }
  })
  it('every line it says has words, in every place and every ending', () => {
    for (const v of WHERE) for (let seed = 1; seed < 12; seed++) for (const play of [(s: FaceS) => D.step(s, 0.1), (s: FaceS) => { D.tap(s); D.step(s, 0.1) }, (s: FaceS) => { if (isLast(s)) FACE_PLUG.press(s, 'let', true); D.step(s, 0.1) }]) { const s = make(v, seed)
      while (!s.done) { const w = D.words(s), say = D.say?.(s); for (const k of [w.goal, w.hint, ...(say ? [say.key] : []), ...(s.call ? [s.call.key] : [])]) expect(FACE_PLUG.words[k], k).toBeTruthy(); FACE_PLUG.cue(s, k => { expect(FACE_PLUG.words[`story.act.cue.${k}`], k).toBeTruthy(); return k }); play(s) }
      expect(FACE_PLUG.words[`story.act.straight-face.story.${wayOf(s)}${v === 'bus' ? '' : '.' + v}`]).toBeTruthy() }
  })
  it('its film is short, one line a shot, short enough to be read, and the two ends are not the same shot', () => {
    for (const v of WHERE) { const s = make(v), all = FACE_PLUG.entry(s), S = all.reduce((a, x) => a + x.s, 0); expect(all.length).toBeGreaterThan(1); expect(S).toBeGreaterThan(2.5); expect(S).toBeLessThan(6.5); all.forEach((_, i) => { const k = `story.act.straight-face.cut.${i + 1}${v === 'bus' ? '' : '.' + v}`; expect(FACE_PLUG.words[k], k).toBeTruthy(); expect(FACE_PLUG.words[k]!.length).toBeLessThanOrEqual(28) }); expect(FACE_PLUG.exit(s, {u: 0, y: 0, v: 0}, true)).not.toEqual(FACE_PLUG.exit(s, {u: 0, y: 0, v: 0}, false)) }
  })
  it('the parts are parts of a real face: each moves by itself on the player, and the hold is his own until somebody asks', () => {
    for (const n of ['mouthSmileLeft', 'browOuterUpRight', 'eyeBlinkLeft'] as const) expect(UNITS[U[n]]).toBe(n)
    expect(HELD_FACE.left).toBe(0); expect(HELD_FACE.row.every(x => x < 0)).toBe(true)
  })
})

/* ─── what is drawn ─── */
const TEX = () => new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1) as unknown as THREE.CanvasTexture
function picture() {
  const keep = <T,>(x: T) => x, root = new THREE.Group(), film = createFilm({keep, lite: true, chalk: '#eeeeee'}), basic = (p: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial({transparent: true, depthWrite: false, ...p}), C = {cA: '#c8102e', cB: '#ffffff', accent: '#ff5566', chalk: '#eeeeee'}
  const soft = TEX(), blob = TEX(), ring = TEX(), arrow = TEX(), u = createUltras({keep, root, lite: true, year: () => 1990, ...C, strong: C.accent, bright: C.accent, film, basic, soft, pool: soft, blob, ring, model: () => Promise.resolve(null)})
  return drawFace({keep, lite: true, bench: u.bench, ball: new THREE.Mesh(), ...C, dark: '#101318', warn: '#cc6644', paint: film.paint, stone: film.stone, basic, blob, ring, arrow, soft} as unknown as PictureKit)
}
const frame = (s: FaceS, cam: ArenaCam = D.cam(s, ASPECT), filmT?: number): ArenaFrame => ({act: FACE_ID as ActId, anchor: {x: 0, z: 0, yaw: 0}, cam, filmT, hero: D.hero(s), cast: D.cast(s), scene: D.scene(s), fx: [], t: s.t, still: false})
const w3 = (p: L3) => new THREE.Vector3(-p.u, p.y, p.v)
const loose = () => { HELD_FACE.left = 0; HELD_FACE.row.fill(-1); HELD_FACE.raised = 0 }

describe('straight-face · what is drawn', () => {
  beforeAll(() => { setPropLoader(() => Promise.resolve(null)) })
  it('nothing stands before his face or the one who looks, in his hand or in the film, and no lens is in a wall', () => {
    const pic = picture(), ray = new THREE.Raycaster(), bad: string[] = []
    for (const v of WHERE) { const s = make(v); pic.draw(frame(s)); pic.group.updateMatrixWorld(true)
      const walls: THREE.Mesh[] = []; pic.group.traverseVisible(x => { const m = x as THREE.InstancedMesh; if (m.isMesh && !m.isInstancedMesh && !(m.material as THREE.Material).transparent && m.geometry.getAttribute('position')?.count) walls.push(m) })
      const free = (from: L3, to: L3, what: string) => { const a = w3(from), d = w3(to).sub(a), n = d.length(); ray.set(a, d.normalize()); const hit = ray.intersectObjects(walls, false).find(h => h.distance < n - 0.1); if (hit) bad.push(`${v}: ${what} behind ${hit.object.name}`) }
      const eye: L3 = {u: 0, y: v === 'bus' ? 1.6 : 1.22, v: 0.13}
      const shots = [...FACE_PLUG.entry(s), ...FACE_PLUG.exit(s, eye, true), ...FACE_PLUG.exit(s, eye, false)]; for (const x of shots) for (const e of [x.a, x.b]) { free(e.at, {...eye, v: 0}, 'his head in the film'); const g = glassOf({...e, rate: 0}, ASPECT, eye); if (!(g.front && g.x > 0.08 && g.x < 0.92 && g.y > 0.1 && g.y < 0.85)) bad.push(`${v}: his head at ${g.x.toFixed(2)}, ${g.y.toFixed(2)} in ${JSON.stringify(e.at)}`) }
      while (!s.done) { if (s.phase === 'play') { const c = D.cam(s, ASPECT), him = D.cast(s)[0]!; free(c.at, eye, 'his face'); free(c.at, {u: him.at.u, y: v === 'bus' ? 1.72 : v === 'awake' ? 1.1 : 1.24, v: him.at.v + 0.13}, 'the one who looks') } D.step(s, 0.25) }
    }
    loose(); expect([...new Set(bad)]).toEqual([])
  })
  it('every place and every end is drawn with no broken number, within a phone\'s budget, and moves only what the act holds', () => {
    const pic = picture(); let most = 0
    for (const v of WHERE) for (const taps of [false, true]) { const s = make(v); let i = 0
      const look = () => { const f = frame(s, undefined, i < 10 ? 0.5 : undefined); pic.draw(f); expect(HELD_FACE.left).toBeGreaterThan(0); for (const x of HELD_FACE.row) expect(Number.isFinite(x) && x <= 1.4).toBe(true); if (s.phase !== 'play') expect(HELD_FACE.row.every(x => x < 0)).toBe(true)
        let c = 0, t = 0; pic.group.updateMatrixWorld(true); pic.group.traverseVisible(x => { if (!x.matrixWorld.elements.every(Number.isFinite)) throw new Error(`${v} ${x.name}`); const m = x as THREE.InstancedMesh; if (!m.isMesh || !m.geometry.getAttribute('position')?.count) return; const n = m.isInstancedMesh ? m.count : 1; if (!n) return; c++; t += (n * (m.geometry.index?.count ?? m.geometry.getAttribute('position').count)) / 3 }); most = Math.max(most, t); expect(c).toBeLessThanOrEqual(30); expect(t).toBeLessThan(60000) }
      while (!s.done && i++ < 900) { D.step(s, 0.1); look(); if (taps && i % 4 === 0) D.tap(s) } expect(s.done).toBe(true) }
    loose(); expect(most).toBeGreaterThan(3000)
  })
})
