import {describe, expect, it} from 'vitest'
import {ANSWER_FILMS, ANSWER_IDS, answerFilm} from '@/lib/life/hood/answers'
import {isEcho} from '@/lib/life/hood/family-turns'
import {TABLE} from '@/lib/life/hood/district/dadTable'
import {atTheTable, TURN_FILMS, TURN_FILM_IDS, TURN_SHOTS, type TurnFilmId} from '@/lib/life/hood/turns'
import {filmEnds, filmFrame, filmLength, filmLive, turnHeld, type FilmFrame, type FilmWorld} from '@/lib/life/hood/film'
import {familyLeaves} from '@/lib/life/hood/family-turns'
import {TURN_ACTS} from '@/lib/life/hood/story/call'
import {missionById} from '@/lib/life/hood/story'

const world = (tall: number): FilmWorld => ({hero: {x: 0, z: 0}, who: {x: 0, z: 3}, toward: {x: 10, z: 0}, small: tall < 1.5, tall: true, won: {thing: null, up: false, mood: 'warm', pals: 0, first: null, line: '', v: 0, tall}})
const TURN_OF = new Map(ANSWER_IDS.map(id => [id as string, TURN_FILM_IDS.find(t => id.startsWith(`${t}/`))!])), turnOf = (id: string): TurnFilmId => TURN_OF.get(id)!

/** he has left the picture, and that is the answer */
const GOES = ['turn-lace/go', 'turn-window/tell-dad', 'turn-wire/save-it']
/** the one beside him is not who it is about */
const ALONE = ['turn-ball/his-left-foot', 'turn-ball/with-efi', 'turn-gold/alone', 'turn-gold/tell-mum', 'turn-coat/fever', 'turn-coat/one-button', 'turn-ends/cross-at-the-whistle', 'turn-loo/the-queue', 'turn-cough/sorry', 'turn-cough/shrug', 'turn-early/finish', 'turn-early/cut', 'turn-wave/crew', 'turn-wave/others', /* it is Mum he asks */ 'turn-bank/ask', /* he looks for Dad */ 'turn-lost/search', 'turn-lost/steward']

describe('LIFE · the answer is done (answers.ts)', () => {
  it('every answer to a turn that is seen has its act: a picture of its own, or a game that is itself the going', () => {
    for (const [m, turn] of Object.entries(TURN_FILMS)) for (const c of missionById(m)!.complication!.choices) {
      const film = answerFilm(m, `story:answer:${c.id}`); expect(film !== null || `${m}/${c.id}` in TURN_ACTS, `${m}/${c.id}`).toBe(true); if (film) expect(film).toBe(`${turn}/${c.id}`) }
    for (const id of ANSWER_IDS) if (!isEcho(id)) expect(Object.entries(TURN_FILMS).some(([m, t]) => t === turnOf(id) && missionById(m)!.complication!.choices.some(c => `${t}/${c.id}` === id)), id).toBe(true)
    expect(answerFilm('the-wall', 'hood:map')).toBeNull(); expect(answerFilm(null, 'story:answer:run-it')).toBeNull()
  })
  it('goes on from the picture he was asked in: nobody jumps, nobody new, nothing in a hand jumps', () => {
    for (const tall of [1.16, 1.5, 1.78]) for (const id of ANSWER_IDS) { const w = world(tall), held = turnHeld(turnOf(id), w); let was: FilmFrame = held
      expect(filmLive(id), id).toBe(true); expect(filmLength(id), id).toBeGreaterThanOrEqual(1.6); expect(filmLength(id), id).toBeLessThanOrEqual(2.9); expect(ANSWER_FILMS[id].with).toBe(TURN_SHOTS[turnOf(id)].with)
      for (let t = 0; t < filmLength(id); t += 1 / 30) { const f = filmFrame(id, t, w, t ? 0 : -1), at = `${id} ${t.toFixed(2)}`
        expect(Math.hypot(f.hero.x - was.hero.x, f.hero.z - was.hero.z), at).toBeLessThan(0.2); expect(Math.hypot(f.cam.x - was.cam.x, f.cam.y - was.cam.y, f.cam.z - was.cam.z), at).toBeLessThan(0.2)
        for (const c of was.cast) { const n = f.cast.find(q => q.who === c.who); expect(n, `${at} ${c.who}`).toBeTruthy(); expect(Math.hypot(n!.x - c.x, n!.z - c.z), `${at} ${c.who}`).toBeLessThan(0.2) }
        for (const c of f.cast) { expect([c.x, c.z, c.face].every(Number.isFinite), at).toBe(true); expect(Math.hypot(c.x - f.hero.x, c.z - f.hero.z), `${at} ${c.who}`).toBeGreaterThan(0.45)
          // whoever walks in (the friend who laughs with him) comes from behind the lens, not out of the air
          if (!was.cast.some(q => q.who === c.who)) { const d = {x: f.cam.lx - f.cam.x, z: f.cam.lz - f.cam.z}; expect(t, at).toBe(0); expect(((c.x - f.cam.x) * d.x + (c.z - f.cam.z) * d.z) / Math.hypot(d.x, d.z), at).toBeLessThan(0.6) } }
        if (f.thing?.at && was.thing?.at && f.thing.id === was.thing.id) expect(Math.hypot(f.thing.at.x - was.thing.at.x, f.thing.at.y - was.thing.at.y, f.thing.at.z - was.thing.at.z), at).toBeLessThan(0.35)
        was = f }
      const e = filmEnds(id, w)!; expect(Math.hypot(e.x - was.hero.x, e.z - was.hero.z), id).toBeLessThan(0.1) }
  })
  it('the held picture says nothing, and nobody in it walks on the spot', () => {
    for (const id of TURN_FILM_IDS) { const f = turnHeld(id, world(1.5)); expect(f.caption).toBeNull(); expect(f.hero.pose.speed ?? 0).toBe(0); for (const c of f.cast) expect(c.pose.speed ?? 0, `${id} ${c.who}`).toBe(0) }
  })
  it('on a phone held upright he and the one he answers are both in the last picture, a shoulder of him at the least (seen 28.12.2026: her hand on the aerial, and she was outside it)', () => {
    // where a head is across a 390 x 844 picture: 0 is the middle, 1 its edge
    const across = (f: FilmFrame, p: {x: number; z: number}): number => { const d = Math.atan2(f.cam.lx - f.cam.x, f.cam.lz - f.cam.z), a = Math.atan2(p.x - f.cam.x, p.z - f.cam.z) - d; return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > 1.5 ? 9 : Math.abs(Math.tan(a)) / (Math.tan((f.cam.fov * Math.PI) / 360) * (390 / 844)) }
    const out: string[] = []
    for (const tall of [1.16, 1.5, 1.78]) for (const id of ANSWER_IDS) { const w0 = world(tall), f = filmFrame(id, filmLength(id) - 0.05, atTheTable(turnOf(id)) ? {...w0, who: {x: 0, z: 2 * TABLE.half}} /* (the two chairs of one table) */ : w0, 0), w = ANSWER_FILMS[id].with, o = w ? f.cast.find(c => c.who === w || c.who === 'mate' || c.who === 'dad') : null
      const h = across(f, f.hero), q = o ? across(f, o) : 0; const left = familyLeaves(id); if ((h > 1.75 && !GOES.includes(id)) || (q > 1 && !left && !ALONE.includes(id))) out.push(`${id} ${tall} ${h.toFixed(2)} ${q.toFixed(2)}`) }
    expect(out).toEqual([])
  })
})
