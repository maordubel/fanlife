import {describe, expect, it} from 'vitest'
import {MISSIONS} from '@/lib/life/hood/story'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {QUIET, WON, WON_FILM_IDS, isCloth, palAt, nearOne, saidOnly, wonAfter, wonFilm, wonRoom, type Won} from '@/lib/life/hood/triumph'
import {FILM_IDS, filmFrame, filmLength, type FilmWorld} from '@/lib/life/hood/film'
import {HAND_FORMS} from '@/lib/life/rush-render/handThing'

const W = STORY_WORDS as Record<string, string>
const ask = (id: string, o: Partial<Parameters<typeof wonAfter>[0]> = {}) => { const m = MISSIONS.find(q => q.id === id)!; return wonAfter({id, kind: m.kind, way: m.approaches[0]!.id, choice: null, said: W[`story.m.${id}.done`], tall: 1.3, night: false, nth: 0, ...o}) }
const world = (w: Won, o: Partial<FilmWorld> = {}): FilmWorld => ({won: w, by: 'mate', hero: {x: 4, z: -10}, who: {x: 5.2, z: -10}, toward: {x: 4, z: -20}, tall: true, small: w.tall < 1.5, ...o})

describe('LIFE · after it worked, he is seen having it (rule life-the-win-is-seen)', () => {
  it('nobody comes running when he never held his up on the Monday', () => {
    expect(ask('monday-colours', {flags: {'act:colours:lit': 'none'}})).toBeNull(); expect(ask('monday-colours', {flags: {'act:colours:lit': 'few'}})?.pals).toBe(3); expect(ask('monday-colours')).not.toBeNull()
  })
  it('every row and every quiet one is a mission, and what he shows has a form', () => {
    const ids = new Set(MISSIONS.map(m => m.id))
    for (const [id, r] of Object.entries(WON)) { expect(ids.has(id), id).toBe(true); const m = MISSIONS.find(q => q.id === id)!
      if (r.thing && !['loot', 'banner', 'shout'].includes(r.thing)) expect(HAND_FORMS as string[], `${id}: ${r.thing}`).toContain(r.thing)
      if (r.way) expect(m.approaches.map(a => a.id), id).toContain(r.way)
      if (r.choice) expect(m.complication!.choices.map(c => c.id), id).toContain(r.choice)
      expect(QUIET.has(id), `${id} is told both ways`).toBe(false) }
    for (const id of QUIET) expect(ids.has(id), id).toBe(true)
  })
  it('the spoils are shown only by the one who took them, before that evening’s match', () => {
    expect(ask('arc-a-raid', {way: 'slip', night: true})).toMatchObject({thing: 'loot', up: true, pals: 4})
    expect(ask('arc-a-raid', {way: 'refuse'})).toBeNull()
    expect(ask('their-banner', {choice: 'run', night: true})?.thing).toBe('loot')
    expect(ask('their-banner', {choice: 'leave-it', night: true})).toBeNull()
  })
  it('a job of the week, a preparation, a match night of its own: nothing is laid over them', () => {
    expect(ask('kickabout')).toBeNull(); expect(ask('the-way-in-money')).toBeNull(); expect(ask('the-way-in', {night: true})).toBeNull()
  })
  it('what cost him something is quiet: nobody lifts his arms', () => {
    for (const id of QUIET) { const w = ask(id); if (!w) continue
      expect([w.mood, w.pals, w.up], id).toEqual(['quiet', 0, false])
      const f = wonFilm(w); expect(f, id).toBe('won-warm')
      for (let t = 0; t < filmLength(f); t += 0.2) { const fr = filmFrame(f, t, world(w)); for (const a of [fr.hero, ...fr.cast]) { expect(!!a.pose.celebrate, id).toBe(false); expect(a.pose.mood, id).not.toBe('laugh') } } }
  })
  it('most of the life’s missions end in a picture of him', () => {
    const real = MISSIONS.filter(m => m.kind !== 'standing' && !/^md\d|-(money|people|thing|monday)$/.test(m.id)), shown = real.filter(m => ask(m.id, {way: WON[m.id]?.way ?? m.approaches[0]!.id, choice: WON[m.id]?.choice ?? null}))
    expect(shown.length / real.length).toBeGreaterThan(0.85)
    // what is said there tells no score and no minute
    for (const m of shown) { const l = ask(m.id, {way: WON[m.id]?.way ?? m.approaches[0]!.id, choice: WON[m.id]?.choice ?? null})!.line; if (l.startsWith('story.')) expect(W[l], l).not.toMatch(/\d/) }
  })
  it('the films are short, start from the game’s own picture, and say the line once', () => {
    for (const id of WON_FILM_IDS) { expect(FILM_IDS).toContain(id); expect(filmLength(id)).toBeLessThanOrEqual(8)
      const w: Won = {thing: id === 'won-warm' ? null : 'loot', up: id === 'won-up', mood: 'cheer', pals: 4, first: 'film.triumph.raid.1', line: 'film.triumph.raid.2', v: 1, tall: 1.7}
      // (and never cut: one lens from the game to the last word)
      for (let t = 0; t < filmLength(id); t += 0.2) expect(filmFrame(id, t, world(w)).glide, `${id} ${t}`).toBe(true)
      const said: string[] = []; let shot = -1
      for (let t = 0; t < filmLength(id); t += 0.05) { const f = filmFrame(id, t, world(w), shot); if (f.shot !== shot) { shot = f.shot; if (f.caption) said.push(f.caption) } }
      expect(new Set(said).size).toBe(said.length); expect(said).toContain('film.triumph.raid.2') }
  })
  it('a scarf goes over his head, a wide sheet is held up under his chin so his face is seen, a small thing is held where they can see it', () => {
    for (const tall of [1.16, 1.4, 1.78]) { const w: Won = {thing: 'scarf', up: true, mood: 'cheer', pals: 4, first: null, line: 'x', v: 0, tall}
      for (const thing of ['loot', 'banner', 'flag'] as const) { const l = filmFrame('won-up', 3, world({...w, thing})); expect(l.thing).toMatchObject({id: thing}); for (const q of [l.hero.pose.handR!, l.hero.pose.handL!]) { expect(q.y, thing).toBeGreaterThan(tall * 0.7); expect(q.y, thing).toBeLessThan(tall * 0.84) } }
      const f = filmFrame('won-up', 3, world(w)); expect(f.hero.pose.handR!.y).toBeGreaterThan(tall); expect(f.hero.pose.handL!.y).toBeGreaterThan(tall)
      expect(f.hero.pose.handR!.y).toBeLessThan(tall * 1.22)
      const s = filmFrame('won-thing', 3, world({...w, thing: 'photo', up: false, mood: 'warm'})); expect(s.hero.pose.handR!.y).toBeGreaterThan(tall * 0.55); expect(s.hero.pose.handR!.y).toBeLessThan(tall) }
    expect(isCloth('photo')).toBe(false); expect(saidOnly('“Here.” He folds it. “Yours.”')).toBe('“Here.” “Yours.”')
  })
  it('nobody stands in anybody, nobody stands between him and the lens, and everybody ends up looking at him', () => {
    const w: Won = {thing: 'loot', up: true, mood: 'cheer', pals: 4, first: null, line: 'x', v: 0, tall: 1.7}
    for (const v of [0, 1, 2, 3]) for (let t = 2; t < filmLength('won-up'); t += 0.3) { const f = filmFrame('won-up', t, world({...w, v})), all = [f.hero, ...f.cast]
      all.forEach((a, i) => all.slice(i + 1).forEach(b => expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(0.45)))
      const dx = f.hero.x - f.cam.x, dz = f.hero.z - f.cam.z, L = dx * dx + dz * dz
      for (const c of f.cast) { const k = ((c.x - f.cam.x) * dx + (c.z - f.cam.z) * dz) / L; if (k > 0 && k < 0.95) expect(Math.hypot(f.cam.x + dx * k - c.x, f.cam.z + dz * k - c.z), `${t} ${c.who}`).toBeGreaterThan(0.45) } }
  })
  it('it is played on the side that is open; where there is no room it is not played', () => {
    const hero = {x: 0, z: 0}, who = {x: 1, z: 0}, r = wonRoom(hero, who, 4, (_, z) => z > -1.4)!
    expect(r.toward.z).toBeGreaterThan(0); expect(r.pals.length).toBe(4)
    expect(wonRoom(hero, who, 4, (_, z) => Math.abs(z) < 1)).toBeNull()
    expect(wonRoom(hero, who, 4, (_, z) => z > -0.6)!.pals.length).toBeLessThan(4)
    const g = {H: hero, K: {x: 6, z: 0}, d: {x: 1, z: 0}, a: {x: 0, z: 1}}; expect(nearOne(g).x).toBeLessThan(1.1); expect(palAt(g, 0)).toBeTruthy()
  })
})
