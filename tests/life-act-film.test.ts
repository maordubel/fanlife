import {describe, expect, it} from 'vitest'
import {readFileSync} from 'node:fs'
import {IN_WORLD, def3d, newAct3d} from '@/lib/life/hood/acts3d'
import {bare, CLOTH, CLOTH_DEF, clothStart} from '@/lib/life/hood/acts3d/cloth'
import {mosaicStart, upsideDown} from '@/lib/life/hood/acts3d/mosaic'
import {PRESS, PRESS_DEF, pressStart, short} from '@/lib/life/hood/acts3d/press'
import type {Act3dState} from '@/lib/life/hood/acts3d/types'
import {airOf, CUT, entryFilm, faceIn, entryOf, TEMPO, exitOf, filmCam, filmLength, trackOf} from '@/lib/life/hood/acts3d/film'
import {glassOf} from '@/lib/life/hood/acts3d/project'
import {cabStart, ONE_TAXI, outside} from '@/lib/life/hood/acts3d/cab'
import {ACTS3D_WORDS} from '@/lib/life/hood/acts3d/words'
import {FILED_ACTS} from '@/lib/life/hood/cinema/families'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'
import {MUSIC_TRACKS} from '@/lib/life/hood/music'
import {SFX} from '@/lib/life/hood/sfx'

describe('every act in the street is a film (docs/rules/life-every-act-is-a-film.md)', () => {
  const recorded = JSON.parse(readFileSync('public/life/sfx/manifest.json', 'utf8')) as Record<string, {source?: string}>
  for (const id of IN_WORLD) it(`${id}: an entry of cuts, two different exits, sound that exists`, () => {
    const s = newAct3d(id, {seed: 7}), f = entryOf(s), hero = def3d(id).hero(s).at
    expect(f.length).toBeGreaterThanOrEqual(2)
    expect(filmLength(f)).toBeGreaterThan(2.5); expect(filmLength(f)).toBeLessThan(6.5)
    for (const x of f) if (x.cue) expect(x.cue in SFX).toBe(true)
    expect(MUSIC_TRACKS).toContain(trackOf(id)!)
    // no lens under the ground, none so close that it is inside what it looks at
    for (const x of [...f, ...exitOf(s, hero, true), ...exitOf(s, hero, false)]) for (const v of [x.a, x.b]) { expect(v.at.y).toBeGreaterThan(0.2); expect(Math.hypot(v.at.u - v.look.u, v.at.y - v.look.y, v.at.v - v.look.v)).toBeGreaterThan(0.6) }
    if (id !== ('gate-flare' as string)) expect(exitOf(s, hero, true)).not.toEqual(exitOf(s, hero, false))
    for (const ph of ['intro', 'play', 'result']) { const a = airOf(s, ph); if (a) expect(recorded[a.name]?.source ?? '').toMatch(/^maor-/) }
  })
  it('a picture of him has his face in it, whether he is six or sixty (25.12.2026: a shirt with no head opened Run for it)', () => {
    for (const id of IN_WORLD) for (const tall of [1.15, 1.45, 1.8]) {
      const s = newAct3d(id, {seed: 7}), h = def3d(id).hero(s), p = h.pose as {crouch?: number; knees?: boolean; sit?: boolean}; if (p.crouch || p.knees || p.sit) continue
      entryFilm(id, s, tall).forEach((x, i) => { for (const v of [x.a, x.b]) { if (Math.hypot(v.look.u - h.at.u, v.look.v - h.at.v) > 0.35 || v.look.y - h.at.y < 0.8) continue
        const c = {...v, rate: CUT}, at = (k: number) => glassOf(c, 0.46, {u: h.at.u, y: h.at.y + tall * k, v: h.at.v}), chest = at(0.62), head = at(0.92)
        if (chest.front && chest.x > 0.2 && chest.x < 0.8 && chest.y > 0 && chest.y < 1) expect(head.y, `${id} shot ${i + 1} at ${tall} m`).toBeGreaterThan(-0.02) } }) }
    // what already holds his face, and a picture of something else, is left exactly as it was framed
    const own = {at: {u: 0.5, y: 1.1, v: 2.5}, look: {u: 0, y: 1, v: 0}, fov: 40}, shoes = {at: {u: 0.5, y: 0.4, v: 1.5}, look: {u: 0, y: 0.1, v: 0}, fov: 40}
    expect(faceIn(own, {u: 0, y: 0, v: 0}, 1.2)).toBe(own); expect(faceIn(shoes, {u: 0, y: 0, v: 0}, 1.8)).toBe(shoes)
  })
  it('one taxi, somebody left: from his shoes up to his collar, and the lens stands before his face (the court, 8)', () => {
    const s = cabStart({act: ONE_TAXI, seed: 4, level: 0}); s.phase = 'end'; for (const x of s.all.slice(1)) x.seat = 'front'
    const p = outside(s)[0]!.at, [x, ...rest] = exitOf(s, {u: 0, y: 0, v: 0}, false); expect(rest).toEqual([])
    expect(x!.a.look).toMatchObject({u: p.u, v: p.v}); expect(x!.a.look.y).toBeLessThan(0.15); expect(x!.b.look).toMatchObject({u: p.u, v: p.v}); expect(x!.b.look.y).toBeGreaterThan(1.3)
    // (left there he looks after the cab, at −2.2)
    for (const v of [x!.a, x!.b]) expect((v.at.u - p.u) * -Math.sin(-2.2) + (v.at.v - p.v) * Math.cos(-2.2)).toBeGreaterThan(1.4)
  })
  it('cuts between shots, is over on time, and an exit holds its last picture', () => {
    const f = entryOf(newAct3d('last-bus' as never, {seed: 3})), n = filmLength(f)
    expect(filmCam(f, 0)?.i).toBe(0); expect(filmCam(f, n - 0.01)?.i).toBe(f.length - 1); expect(filmCam(f, n)).toBeNull()
    expect(filmCam(f, 0)?.cam.rate).toBe(CUT); expect(filmCam(f, n + 60, true)?.i).toBe(f.length - 1)
  })
})

describe('the entry film goes through the house crew (rule life-use-our-tools)', () => {
  const ids = IN_WORLD
  it('every cut lands on a beat of the track that plays, and carries one short line in every language', () => {
    for (const id of ids) {
      const f = entryFilm(id, newAct3d(id, {seed: 7})); if (!f.length) continue
      const track = trackOf(id); expect(track, id).toBeTruthy()
      const beat = 60 / TEMPO[track!]!
      f.forEach((x, i) => {
        expect(Math.abs(x.s / beat - Math.round(x.s / beat)), `${id} ${i}`).toBeLessThan(1e-6)
        for (const words of [ACTS3D_WORDS, he, el] as Record<string, string>[]) { const l = words[`story.act.${id}.cut.${i + 1}`]; expect(l, `${id} cut ${i + 1}`).toBeTruthy(); expect(l!.length).toBeLessThanOrEqual(28) }
      })
      expect(FILED_ACTS, `${id} belongs to a family of the cinema layer`).toContain(id)
    }
  })
})

/* the court's ruling 7: one picture per outcome, and it is of what is missing */
describe('a night that did not come out ends on its own picture', () => {
  const O = {u: 0, y: 0, v: 0}, last = (s: Act3dState) => exitOf(s, O, false).at(-1)!.b.look
  it('the cloth: on the strip that stayed white, and one of them points at it', () => {
    const s = clothStart({act: 'cloth-roll' as never, seed: 4, level: 1}); s.paint.fill(1); for (let j = 10; j < 16; j++) for (let i = 20; i < 26; i++) s.paint[j * CLOTH.cols + i] = -1; s.n = CLOTH.cols * CLOTH.rows * 0.7; s.endT = 0.5
    const b = bare(s); expect(b.u).toBeGreaterThan(1); expect(last(s).u).toBeCloseTo(b.u); expect(CLOTH_DEF.cast!(s).some(c => c.pose.gesture === 'point')).toBe(true) })
  it('the mosaic: on a man who still holds his upside down', () => {
    const s = mosaicStart({act: 'tifo-mosaic' as never, seed: 4, level: 1}), w = upsideDown(s)!; expect(s.wrong.some(x => x.u === w.u && x.v === w.v)).toBe(true); expect(last(s).u).toBe(w.u); for (const x of s.wrong) x.fixed = 1; expect(upsideDown(s)).toBeNull() })
  it('the press: a sack turned over, held by two hands, and nothing thrown up', () => {
    const s = pressStart({act: 'print-room' as never, seed: 4, level: 1}); s.phase = 'done'; s.good = 3; expect(short(s)).toBe(true); const m = PRESS_DEF.cast!(s)[0]!; expect(m.pose.celebrate ?? false).toBe(false); expect(m.pose.reachL && m.pose.reachR).toBeTruthy()
    s.good = PRESS.sheets; s.cuts = 4; expect(short(s)).toBe(false); expect(PRESS_DEF.cast!(s)[0]!.pose.reachL).toBeUndefined() })
})

describe('nobody cheers for what did not come off', () => {
  for (const id of IN_WORLD) it(`${id}: left alone to its end, his arms stay down`, () => {
    const d = def3d(id), s = newAct3d(id, {seed: 7}); let n = 0
    while (!s.done && n++ < 60 * 240) d.step(s, 1 / 60)
    if (!s.done || d.stars(s) > 0) return
    // (the whole end may roar for a goal he had no hand in, and what flew then is the goal's; he and his own do not)
    const up = [d.hero(s), ...d.cast?.(s) ?? []].filter(a => !((a as {who?: string}).who ?? '').startsWith('row:')).filter(a => a.pose.celebrate || a.pose.gesture === 'cheer').map(a => (a as {who?: string}).who ?? 'hero')
    expect(up).toEqual([]); expect(s.fx.filter(f => f.k === 'confetti' && s.t - f.t0 < 2.5).length).toBe(0)
  })
})
