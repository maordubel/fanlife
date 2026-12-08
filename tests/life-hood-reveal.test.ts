/**
 * LIFE · the hood — story and picture in step (owner, 8.12.2026: "if there is a mission to wear a scarf, you must not see
 * the scarf before it. Keep the moments of revelation as part of the experience").
 *
 * What this holds: walking seeded lives for every core club, nothing the story gives is shown anywhere (on him, in his
 * room, in the bag, in the cupboard, the album chip) before the chapter that gives it has resolved, and it is gone from
 * every surface once he gave it away; every reveal has a beat and its words; and the first match follows the screenplay
 * (the boy on his father's shoulders has no scarf; the scarf goes on in Dad's hands, after, and not before).
 */
import {describe, expect, it} from 'vitest'
import {rng} from '@/lib/life/rush/level'
import {accept, chapter, endDay, missionById, newLife, nextMissions, resolve, SPINE, walkAway, type StoryState} from '@/lib/life/hood/story'
import {REVEALS, has, revealById, revealFrame, revealLength, revealShots, revealsIn, revealWords, revealFlag, worldShows, type RevealId} from '@/lib/life/hood/reveal'
import {roomDress, stubNights} from '@/lib/life/hood/room'
import {bagOf} from '@/lib/life/hood/bag'
import {cupboardOf} from '@/lib/life/hood/cupboard'
import {filmAfter, filmFrame, filmLength, type FilmId, type FilmWorld} from '@/lib/life/hood/film'
import {HOOD_WORDS} from '@/lib/life/hood/words'
import {cineFilm, cineFor, cineWords} from '@/lib/life/hood/cine/films'

const W: FilmWorld = {hero: {x: 0, z: 0}, who: {x: 0.8, z: 0.4}, toward: {x: 0, z: -20}, seenFrom: {x: 0, z: 6}}
/** the frames of a film every tenth of a second */
const frames = (id: FilmId) => { const out = []; for (let t = 0; t <= filmLength(id); t += 0.1) out.push(filmFrame(id, t, W)); return out }

/** Dad's own scarf: fetched from home in his chapters of the forties, never the boy's (adult.ts: the-empty-seat, dads-cupboard) */
const DADS_SCARF = new Set(['the-empty-seat/his-scarf', 'dads-cupboard/his-night'])

type Seen = {surface: string; thing: RevealId; age: number; mission: string | null}
/** one life with seeded picks; at every step, what each surface shows is checked against what the story has really given */
function live(seed: number, cap = 900): {state: StoryState; breaks: Seen[]; offered: string[]} {
  const r = rng(seed), breaks: Seen[] = [], offered: string[] = []
  let s = newLife(), turns = 0, cards = 0, last: string | null = null
  // what the chapters have given, by their `kept` events (the record the picture must follow)
  const given = new Set<string>()
  const check = () => {
    const holds = (id: RevealId) => revealById(id).keeps.some(k => given.has(k) && s.keeps.includes(k))
    const w = worldShows(s, {wearing: true, cards})
    const room = roomDress(s, {name: 'N', wearing: w.hero.scarf, nights: stubNights(s.done, missionById)})
    const bag = bagOf({batteries: 0, dadsScarf: false}, w.hero.scarf, {keeps: s.keeps, carried: []})
    const cup = cupboardOf({things: null, born: 1990, age: s.age, money: s.money, keeps: s.keeps, moments: {}, sources: s.keeps.map(k => ({keep: k, mission: 'x', age: s.age})), shirts: [], cards: [], stubs: []})
    const bad = (surface: string, thing: RevealId, shown: boolean) => { if (shown && !holds(thing)) breaks.push({surface, thing, age: s.age, mission: last}) }
    bad('wear', 'scarf', w.hero.scarf); bad('wear', 'shirt', w.hero.shirt)
    bad('room', 'scarf', room.scarf); bad('room', 'shirt', room.shirt); bad('room', 'poster', room.posters > 0)
    bad('room', 'stub', room.stubs > 0 && !s.done.some(id => missionById(id)?.place === 'ground'))
    bad('bag', 'scarf', bag.some(i => i.id === 'scarf')); bad('bag', 'stub', bag.some(i => i.id === 'ticket' && i.state === 'owned'))
    for (const k of cup.shelf) { const rv = REVEALS.find(x => x.keeps.includes(k.id)); if (rv) bad('cupboard', rv.id, true) }
    // the album: only from the first sticker, and never after he sold it
    if (w.album && cards === 0 && !s.keeps.includes('album')) breaks.push({surface: 'hud', thing: 'album', age: s.age, mission: last})
    if (w.album && s.done.includes('missing-square') && !s.keeps.includes('album')) breaks.push({surface: 'hud', thing: 'album', age: s.age, mission: last})
  }
  check()
  while (chapter(s) < SPINE.length) {
    if (++turns > cap) break
    const offers = nextMissions(s)
    if (!offers.length) break
    if (r() < 0.06) { s = endDay(s).state; check(); continue }
    // a sticker off the pavement now and then, from six
    if (r() < 0.15) cards++
    const o = offers[Math.floor(r() * offers.length)]!
    const how = o.approaches[Math.floor(r() * o.approaches.length)]!
    // a way that has him fetch his scarf from home when it is not his (yet, or any more)
    if (how.steps.some(st => st.do === 'collect' && st.item === 'scarf' && st.at === 'home') && !has(s, 'scarf') && !DADS_SCARF.has(`${o.mission.id}/${how.id}`)) offered.push(`${o.mission.id}/${how.id}@${s.age}`)
    s = accept(s, o.mission.id, how.id)
    if (r() < 0.04) { s = walkAway(s); continue }
    const cs = o.mission.complication?.choices ?? []
    const out = resolve(s, cs.length ? cs[Math.floor(r() * cs.length)]!.id : undefined)
    for (const e of out.events) if (e.k === 'kept') given.add(e.id)
    s = out.state; last = o.mission.id
    check()
  }
  return {state: s, breaks, offered}
}

describe('nothing appears before its moment', () => {
  it('a new life shows none of the things the story gives: no scarf, no shirt, no stub, no poster, no album', () => {
    const s = newLife(), w = worldShows(s, {wearing: true, cards: 0})
    expect(w).toEqual({hero: {scarf: false, shirt: false}, scarf: false, shirt: false, stub: false, album: false, posters: 0})
    const room = roomDress(s, {name: 'N', wearing: false, nights: []})
    expect(room).toMatchObject({scarf: false, shirt: false, stubs: 0, posters: 0, pennant: true})
    expect(bagOf({batteries: 0, dadsScarf: false}, true, {keeps: [], carried: []}).map(i => i.id)).not.toContain('scarf')
  })

  it('seeded lives: no surface shows a thing before the chapter that gives it has resolved, or after he gave it away', () => {
    const all: Seen[] = [], ways: string[] = []
    for (let seed = 1; seed <= 24; seed++) { const l = live(seed * 7919); all.push(...l.breaks); ways.push(...l.offered) }
    expect(all.slice(0, 8)).toEqual([])
    expect([...new Set(ways)]).toEqual([])
  })

  it('a night heard on the radio pins no stub; the first match pins one, not two', () => {
    expect(stubNights(['first-noise'], missionById)).toEqual([])
    const s = {age: 8, keeps: ['scarf', 'shirt', 'ticket'], done: ['first-noise', 'six-short', 'the-way-in']}
    expect(roomDress(s, {name: 'N', wearing: true, nights: stubNights(s.done, missionById)}).stubs).toBe(1)
  })

  it('posters: none before the first one a chapter gives, then they grow with him', () => {
    expect(worldShows({age: 13, keeps: ['scarf'], done: []}, {wearing: true, cards: 0}).posters).toBe(0)
    expect(worldShows({age: 14, keeps: ['poster'], done: []}, {wearing: true, cards: 0}).posters).toBe(1)
    expect(worldShows({age: 30, keeps: ['poster'], done: []}, {wearing: true, cards: 0}).posters).toBe(5)
  })

  it('the album: in his hands from the first sticker, gone the day he sells it, back when a chapter returns it', () => {
    expect(worldShows({age: 6, keeps: [], done: []}, {wearing: true, cards: 0}).album).toBe(false)
    expect(worldShows({age: 6, keeps: [], done: []}, {wearing: true, cards: 1}).album).toBe(true)
    expect(worldShows({age: 15, keeps: [], done: ['missing-square', 'too-dear']}, {wearing: true, cards: 40}).album).toBe(false)
    expect(worldShows({age: 45, keeps: ['album'], done: ['missing-square', 'too-dear']}, {wearing: true, cards: 40}).album).toBe(true)
  })

  it('the scarf given away on the steps is gone from him, the room and the bag the same frame', () => {
    const s = {age: 18, keeps: ['shirt', 'ticket'], done: ['first-noise', 'the-steps']}
    expect(worldShows(s, {wearing: true, cards: 0}).hero.scarf).toBe(false)
    expect(roomDress(s, {name: 'N', wearing: false, nights: []}).scarf).toBe(false)
    expect(bagOf({batteries: 0, dadsScarf: false}, true, {keeps: s.keeps, carried: []}).some(i => i.id === 'scarf' || i.id === 'keep:scarf')).toBe(false)
  })
})

describe('every reveal is a moment', () => {
  it('every thing has a giver, a beat and its words', () => {
    for (const r of REVEALS) {
      const shots = revealShots(r.id)
      expect(shots.length, r.id).toBeGreaterThan(0)
      for (const k of revealWords(r.id)) expect(HOOD_WORDS[k], k).toBeTruthy()
      for (const s of shots) if (s.caption) expect(HOOD_WORDS[s.caption], s.caption).toBeTruthy()
      // a chapter's own film is the beat of its hands: it really follows that chapter
      if (r.film) expect(filmAfter(r.mission!), r.id).toBe(r.film)
      if (r.mission) expect(missionById(r.mission), r.id).toBeTruthy()
      // he sees himself the first time he wears it: two seconds at least, once round him
      if (r.wear) { const self = shots.find(s => s.part === 'self'); expect(self && self.dur >= 2, r.id).toBe(true); expect(revealShots(r.id, true).map(s => s.part)).toEqual(['self']) }
    }
    // the big ones are longer than the small ones
    expect(revealLength(revealShots('stub'))).toBeGreaterThan(revealLength(revealShots('drawer')))
    expect(revealLength(revealShots('album'))).toBeGreaterThan(revealLength(revealShots('key')))
  })

  it('the hands shot: the scarf is not there, and then it is; the camera pushes in; every frame is a real frame', () => {
    const shots = revealShots('scarf'), total = revealLength(shots)
    const f0 = revealFrame('scarf', shots, 0, W), f1 = revealFrame('scarf', shots, shots[0]!.dur * 0.9, W), fe = revealFrame('scarf', shots, total, W)
    expect(f0.scarf).toBe(false); expect(f1.scarf).toBe(true); expect(fe.done).toBe(true)
    const d = (f: typeof f0) => Math.hypot(f.cam.x - f.hero.x, f.cam.z - f.hero.z)
    expect(d(f1)).toBeLessThan(d(f0))
    for (let t = 0; t <= total; t += 0.1) { const f = revealFrame('scarf', shots, t, W); for (const v of [f.cam.x, f.cam.y, f.cam.z, f.cam.lx, f.cam.ly, f.cam.lz]) expect(Number.isFinite(v)).toBe(true) }
  })

  it('a resolution reveals each thing once in a life', () => {
    const ev = [{k: 'kept' as const, id: 'scarf'}, {k: 'kept' as const, id: 'yard-debut'}]
    expect(revealsIn(ev, {}).map(r => r.id)).toEqual(['scarf'])
    expect(revealsIn(ev, {[revealFlag('scarf')]: true})).toEqual([])
    // the scarf that comes back at forty-six is his again, not a new moment
    const back = resolve({...newLife(), age: 46, open: {id: 'first-noise', approach: 'kiosk-first'}}).events
    expect(revealsIn(back, {[revealFlag('scarf')]: true})).toEqual([])
  })
})

describe('the first match follows the screenplay', () => {
  it('on his father\'s shoulders, and on the first walk up to the ground, the boy wears no scarf the life has not given him', () => {
    // a film that does not say is played as the life has it (stage.ts): these never put a scarf on him themselves
    for (const id of ['on-the-shoulders', 'first-arrival', 'cold-open'] as FilmId[]) for (const f of frames(id)) expect(f.scarf, id).not.toBe(true)
    // and the life at the first match has none: the scarf is the first-noise chapter's, which comes after
    expect(worldShows(newLife(), {wearing: true, cards: 0}).hero.scarf).toBe(false)
  })

  it('the first match (cine): he comes to the ground without it, and Dad puts it on him there, inside the gate', () => {
    const ctx = {night: null, club: 'hapoel-tel-aviv', year: 1990, scarf: false}
    // the hook on the shoulders is before every chapter: no scarf at all
    expect(cineFilm('open', ctx).cast.find(r => r.id === 'hero')!.scarf).toBe(false)
    const f = cineFilm('first-match', ctx), hero = f.cast.find(r => r.id === 'hero')!
    expect(cineFor('first-noise')).toBe('first-match'); expect(revealById('scarf').cine).toBe('first-match')
    const i = f.shots.findIndex(x => x.beat === 'scarf'), start = f.shots.slice(0, i).reduce((a, x) => a + x.dur, 0)
    // after the street and the turnstile, before the climb and the view of the pitch
    expect(f.shots.slice(0, i).map(x => x.beat)).toEqual(['shoulders', 'turnstile'])
    expect(f.shots[i + 1]!.beat).toBe('climb')
    expect(hero.scarfAt).toBeGreaterThan(start); expect(hero.scarfAt).toBeLessThan(start + f.shots[i]!.dur)
    // Dad is in the shot with his hands at the boy, and the shot has its words
    expect(f.shots[i]!.acts.dad?.g.some(x => x[1] === 'shoulder')).toBe(true)
    for (const k of cineWords(f)) expect(HOOD_WORDS[k], k).toBeTruthy()
  })

  it('the scarf arrives in Dad\'s hands: he is filmed without it, and then with it', () => {
    const fs = frames('the-scarf')
    expect(fs[0]!.scarf).toBe(false)
    expect(fs[fs.length - 1]!.scarf).toBe(true)
    const firstOn = fs.findIndex(f => f.scarf === true)
    expect(firstOn).toBeGreaterThan(0)
    expect(fs.slice(firstOn).every(f => f.scarf !== false)).toBe(true)
    expect(revealById('scarf').mission).toBe('first-noise'); expect(filmAfter('first-noise')).toBe('the-scarf')
  })
})
