import {describe, expect, it} from 'vitest'
import {MOMENT_FILMS as FILM_IDS, FILM_IDS as ALL_FILMS, FILM_OF_KEEP, FILM_RUN, FILM_WALK, filmAfter, filmCues, filmFrame, filmLength, filmWith, type FilmWorld} from '@/lib/life/hood/film'
import {hoodWord} from '@/lib/life/hood/words'
import {missionById} from '@/lib/life/hood/story'
import {initialShell, isFull, reduce, simRuns, type Shell} from '@/lib/life/hood/shell'

const W: FilmWorld = {hero: {x: 4, z: -10}, who: {x: 5.2, z: -10.6}, toward: {x: 0, z: -60}}
const frames = (id: (typeof FILM_IDS)[number], w = W) => { const out = []; let shot = -1; for (let t = 0; t <= filmLength(id) + 0.2; t += 1 / 30) { const f = filmFrame(id, t, w, shot); shot = f.shot; out.push(f) } return out }

describe('LIFE · film moments (lib/life/hood/film.ts)', () => {
  it('is a short film: under twenty seconds, a few shots, at most two lines, every line with words', () => {
    for (const id of FILM_IDS) {
      const fs = frames(id), caps = [...new Set(fs.map(f => f.caption).filter(Boolean))] as string[]
      expect(filmLength(id), id).toBeGreaterThan(8); expect(filmLength(id), id).toBeLessThan(20)
      expect(caps.length, id).toBeLessThanOrEqual(2)
      for (const c of caps) { expect(hoodWord(c), c).not.toBe(c); expect(hoodWord(c).length, c).toBeLessThan(70) }
      expect(fs[fs.length - 1]!.done, id).toBe(true)
      expect(fs[0]!.done, id).toBe(false)
    }
  })
  it('every frame is drawable: finite numbers, a camera off the ground and never inside a person, a cut told once per shot', () => {
    for (const id of FILM_IDS) for (const w of [W, {...W, tall: true}, {hero: {x: 0, z: 0}, who: {x: 0, z: 0}, toward: {x: 0, z: 0}}]) {
      const fs = frames(id, w)
      let cuts = 0
      for (const f of fs) {
        const nums = [...Object.values(f.cam), f.hero.x, f.hero.z, f.hero.face, ...f.cast.flatMap(c => [c.x, c.z, c.face])]
        expect(nums.every(Number.isFinite), `${id} shot ${f.shot}`).toBe(true)
        expect(f.cam.y).toBeGreaterThan(0.4); expect(f.cam.fov).toBeGreaterThan(24); expect(f.cam.fov).toBeLessThan(62)
        expect(Math.hypot(f.cam.x - f.hero.x, f.cam.z - f.hero.z), `${id} shot ${f.shot} camera on him`).toBeGreaterThan(1)
        for (const c of f.cast) if (Math.hypot(c.x - f.hero.x, c.z - f.hero.z) > 0.3) expect(Math.hypot(f.cam.x - c.x, f.cam.z - c.z), `${id} shot ${f.shot} camera on ${c.who}`).toBeGreaterThan(0.7)
        expect(f.cast[0]!.who).toBe(filmWith(id)); expect(f.cast.slice(1).every(c => c.who === 'kid')).toBe(true)
        if (f.cut) cuts++
      }
      expect(cuts, id).toBe(new Set(fs.map(f => f.shot)).size)
    }
  })
  it('stays in the street it started in', () => {
    for (const id of FILM_IDS) for (const f of frames(id)) expect(Math.hypot(f.hero.x - W.hero.x, f.hero.z - W.hero.z), id).toBeLessThanOrEqual(Math.max(FILM_RUN, FILM_WALK) + 0.01)
  })
  it('the walk with Dad ends where he stands, the two of them side by side all the way', () => {
    const fs = frames('with-dad'), last = fs[fs.length - 1]!
    expect(Math.hypot(last.hero.x - W.hero.x, last.hero.z - W.hero.z)).toBeLessThan(0.01)
    for (const f of fs) { const d = Math.hypot(f.cast[0]!.x - f.hero.x, f.cast[0]!.z - f.hero.z); expect(d).toBeGreaterThan(0.4); expect(d).toBeLessThan(0.8) }
  })
  it('shows the real shirt and the recorded night as inserts, each once', () => {
    expect([...new Set(frames('first-shirt').map(f => f.insert).filter(Boolean))]).toEqual(['shirt'])
    expect([...new Set(frames('with-dad').map(f => f.insert).filter(Boolean))]).toEqual(['night'])
  })
  it('takes the gate again at sixteen from where the eight-year-old stood, a head higher', () => {
    const boy = frames('with-dad').filter(f => f.shot === 2).pop()!, lad = frames('same-step').filter(f => f.shot === 0)
    for (const k of ['x', 'y', 'z', 'fov'] as const) expect(lad[0]!.cam[k], k).toBeCloseTo(boy.cam[k], 1)
    expect(lad[lad.length - 1]!.cam.y).toBeGreaterThan(boy.cam.y + 0.6)
    // the third time the lens comes DOWN to that frame, and a child is in the picture
    const man = frames('their-first').filter(f => f.shot === 1), low = man[man.length - 1]!
    // the same height and lens, a step to the side: between the man and the child, where the child sees from
    for (const k of ['y', 'fov'] as const) expect(low.cam[k], k).toBeCloseTo(boy.cam[k], 1)
    expect(Math.hypot(low.cam.x - boy.cam.x, low.cam.z - boy.cam.z)).toBeLessThan(1)
    expect(man[0]!.cam.y).toBeGreaterThan(low.cam.y + 0.6)
    expect(frames('their-first').every(f => f.cast.some(c => c.who === 'kid') && f.cast.some(c => c.who === 'dad'))).toBe(true)
    // Dad walks on; the boy is the one who stays
    const end = frames('same-step').pop()!, dad = end.cast.find(c => c.who === 'dad')!
    expect(Math.hypot(dad.x - end.hero.x, dad.z - end.hero.z)).toBeGreaterThan(3)
  })
  it('follows a real chapter, with its giver in it, and is the memory of the thing that chapter leaves', () => {
    for (const id of FILM_IDS) {
      const m = missionById(Object.entries({'the-scarf': 'first-noise', 'first-shirt': 'six-short', 'with-dad': 'the-way-in', 'same-step': 'the-same-step', 'their-first': 'their-first'}).find(([k]) => k === id)![1])!
      expect(filmAfter(m.id)).toBe(id)
      expect(m.giver).toBe(filmWith(id))
      const keep = Object.entries(FILM_OF_KEEP).find(([, f]) => f === id)![0]
      expect(m.aftermath.some(e => 'keep' in e && e.keep === keep), id).toBe(true)
      expect(filmCues(id).every(c => c.at >= 0 && c.at < filmLength(id))).toBe(true)
    }
    expect(filmAfter('the-window')).toBeNull()
  })
  it('the cold open has a picture: Dad on his step, then the boy, nobody moved, no words of its own', () => {
    expect(ALL_FILMS).toContain('cold-open')
    let shot = -1
    for (let t = 0; t < 12; t += 0.1) { const f = filmFrame('cold-open', t, W, shot); shot = f.shot
      expect([f.hero.x, f.hero.z]).toEqual([W.hero.x, W.hero.z]); expect([f.cast[0]!.x, f.cast[0]!.z]).toEqual([W.who.x, W.who.z])
      expect(f.caption).toBeNull(); expect(f.done).toBe(false); expect(Object.values(f.cam).every(Number.isFinite)).toBe(true) }
  })
  it('the shell: a film opens over the street or from the cupboard, takes no input, and always gives the street back', () => {
    const at = (screen: Shell['screen']): Shell => ({...initialShell, screen, hasSave: true})
    expect(reduce(at('playing'), {t: 'film'}).screen).toBe('film')
    expect(reduce(at('cupboard'), {t: 'film'}).screen).toBe('film')
    expect(reduce(at('pause'), {t: 'film'}).screen).toBe('pause')
    expect(simRuns('film')).toBe(false); expect(isFull('film')).toBe(false)
    expect(reduce(at('film'), {t: 'filmDone'}).screen).toBe('playing')
    expect(reduce(at('film'), {t: 'esc'}).screen).toBe('playing')
    expect(reduce(reduce(at('playing'), {t: 'open', to: 'cupboard'}), {t: 'back'}).screen).toBe('playing')
    expect(reduce(reduce(reduce(at('pause'), {t: 'open', to: 'bag'}), {t: 'open', to: 'cupboard'}), {t: 'back'}).screen).toBe('pause')
    expect(reduce(reduce(at('dialogue'), {t: 'open', to: 'slip'}), {t: 'esc'}).screen).toBe('playing')
    expect(isFull('cupboard') && isFull('slip')).toBe(true)
  })
  it('kick-off is seen from his own height: a child from among the coats until he is lifted, a man over the heads', () => {
    const w = {hero: {x: 0, z: -353}, who: {x: 0.62, z: -353}, toward: {x: 0, z: -410}}
    const at = (small: boolean, t: number) => filmFrame('kick-off', t, {...w, small})
    expect(at(true, 4).cam.y).toBeLessThan(1.2)                    // his eyes, among the backs
    expect(at(true, filmLength('kick-off') - 0.1).cam.y).toBeGreaterThan(2.2) // lifted
    expect(at(false, 4).cam.y).toBeGreaterThan(1.4)
    for (const small of [true, false]) for (let t = 0; t < filmLength('kick-off'); t += 0.25) { const f = at(small, t); expect(f.cam.z).toBeGreaterThan(-356); expect(Number.isFinite(f.cam.x + f.cam.y + f.cam.z + f.cam.fov)).toBe(true); expect(Math.hypot(f.hero.x, f.hero.z + 353)).toBeLessThan(0.01) }
    expect(filmAfter('kick-off')).toBeNull()
  })
})
