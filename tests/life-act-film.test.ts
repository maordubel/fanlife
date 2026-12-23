import {describe, expect, it} from 'vitest'
import {readFileSync} from 'node:fs'
import {IN_WORLD, def3d, newAct3d} from '@/lib/life/hood/acts3d'
import {airOf, CUT, entryOf, exitOf, filmCam, filmLength, trackOf} from '@/lib/life/hood/acts3d/film'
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
  it('cuts between shots, is over on time, and an exit holds its last picture', () => {
    const f = entryOf(newAct3d('last-bus' as never, {seed: 3})), n = filmLength(f)
    expect(filmCam(f, 0)?.i).toBe(0); expect(filmCam(f, n - 0.01)?.i).toBe(f.length - 1); expect(filmCam(f, n)).toBeNull()
    expect(filmCam(f, 0)?.cam.rate).toBe(CUT); expect(filmCam(f, n + 60, true)?.i).toBe(f.length - 1)
  })
})
