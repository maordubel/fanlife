import {castEntry} from '@/lib/life/hood/castBook'
import {byOf} from '@/lib/life/hood/story/givers'
import {describe, expect, it} from 'vitest'
import {saidWhole} from '@/lib/life/hood/family-turns'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {TURN_FILMS, STREET_TURN_IDS, TURN_FILM_IDS, TURN_ROOM, TURN_SHOTS, turnRoom, type TurnFilmId} from '@/lib/life/hood/turns'
import {FILM_IDS, filmCues, filmFrame, filmLength, filmLive, type FilmFrame, type FilmWorld} from '@/lib/life/hood/film'
import type {Won} from '@/lib/life/hood/triumph'
import {missionById} from '@/lib/life/hood/story'
import {complicationTalk} from '@/lib/life/hood/story/play'
import {STAGED} from '@/lib/life/hood/speech/staged'

const won = (tall: number): Won => ({thing: null, up: false, mood: 'warm', pals: 0, first: null, line: '', v: 0, tall})
const world = (tall: number, wide: boolean): FilmWorld => ({hero: {x: 0, z: 0}, who: {x: 0, z: 3}, toward: {x: 10, z: 0}, small: tall < 1.5, tall: !wide, won: won(tall)})
const run = (id: TurnFilmId, tall = 1.16, wide = false) => { const out: (FilmFrame & {t: number})[] = []; let shot = -1; for (let t = 0; t < filmLength(id); t += 1 / 30) { const f = filmFrame(id, t, world(tall, wide), shot); shot = f.shot; out.push({...f, t}) } return out }

describe('LIFE · the turn is seen (turns.ts)', () => {
  it('is live, short, one lens that never cuts, at every height and on both screens', () => {
    for (const id of TURN_FILM_IDS) { expect(FILM_IDS).toContain(id); expect(filmLive(id), id).toBe(true); expect(filmLength(id), id).toBeLessThanOrEqual(8); expect(filmLength(id), id).toBeGreaterThanOrEqual(4.5)
      expect(filmCues(id).every(c => c.at < filmLength(id))).toBe(true)
      for (const s of TURN_SHOTS[id].shots) { expect(s.dur).toBeLessThanOrEqual(2.9); expect(s.glide).toBe(true) }
      for (const tall of [1.16, 1.4, 1.78]) for (const wide of [true, false]) { const fs = run(id, tall, wide)
        for (const f of fs) { expect([...Object.values(f.cam), f.hero.x, f.hero.z, f.hero.face].every(Number.isFinite), id).toBe(true); expect(f.cam.y).toBeGreaterThan(0.3); expect(f.cam.fov).toBeGreaterThan(20); expect(f.cam.fov).toBeLessThanOrEqual(64) }
        for (let i = 1; i < fs.length; i++) expect(Math.hypot(fs[i]!.cam.x - fs[i - 1]!.cam.x, fs[i]!.cam.y - fs[i - 1]!.cam.y, fs[i]!.cam.z - fs[i - 1]!.cam.z), `${id} ${fs[i]!.t.toFixed(2)}`).toBeLessThan(0.45) } }
  })
  it('nobody in it is somewhere else a frame later, and nobody stands inside anybody', () => {
    for (const id of TURN_FILM_IDS) { const fs = run(id)
      for (let i = 0; i < fs.length; i++) { const f = fs[i]!, was = fs[i - 1]
        for (const c of f.cast) { const p = was?.cast.find(q => q.who === c.who); if (p) expect(Math.hypot(p.x - c.x, p.z - c.z), `${id} ${c.who} ${f.t.toFixed(2)}`).toBeLessThan(0.2); expect(Math.hypot(c.x - f.hero.x, c.z - f.hero.z), `${id} ${c.who} ${f.t.toFixed(2)}`).toBeGreaterThan(0.5) }
        // the same people from the first picture they are in to the last
        if (was) for (const p of was.cast) expect(f.cast.some(c => c.who === p.who), `${id} ${p.who} ${f.t.toFixed(2)}`).toBe(true) } }
  })
  it('the ball never jumps while it is the same ball', () => {
    for (const id of TURN_FILM_IDS) { const fs = run(id); for (let i = 1; i < fs.length; i++) { const a = fs[i - 1]!.thing, b = fs[i]!.thing; if (a?.at && b?.at && a.id === b.id) expect(Math.hypot(a.at.x - b.at.x, a.at.y - b.at.y, a.at.z - b.at.z), `${id} ${fs[i]!.t.toFixed(2)}`).toBeLessThan(0.3) } }
  })
  it('says the turn’s own beats, all of them, in their order, and then only asks', () => {
    for (const [m, id] of Object.entries(TURN_FILMS)) { const line = `story.m.${m}.c`, beats = (STAGED[line] ?? []).map(b => b.key), said = TURN_SHOTS[id].shots.map(s => s.caption).filter(Boolean)
      expect(missionById(m)?.complication, m).toBeTruthy(); if (saidWhole(id)) { expect(beats, m).toEqual([]); expect(new Set(said), m).toEqual(new Set([line])); expect(STORY_WORDS[line], m).toBeTruthy() } else expect(said, m).toEqual(beats); if ((STAGED[line] ?? []).some(b => b.who === 'them')) { const who = TURN_SHOTS[id].with ?? byOf(missionById(m)!); expect(/^(dad|mum|mate|neighbour|kiosk|big)/.test(who) || (who === byOf(missionById(m)!) && !!castEntry(who)), `${m} ${who}`).toBe(true) } /* (a name over it, never a key: seen 28.12.2026; or the very one who gave it to him) */; expect(complicationTalk(missionById(m)!)!.nodes.c!.choices!.length).toBeGreaterThan(1) }
  })
  it('happens only where there is ground for it', () => {
    for (const id of STREET_TURN_IDS) { const r = turnRoom(id, {x: 0, z: 0}, 0, () => true)!; expect(Math.hypot(r.at.x, r.at.z)).toBeCloseTo(3); expect(turnRoom(id, {x: 0, z: 0}, 0, () => false)).toBeNull(); expect(TURN_ROOM[id]).toBeGreaterThan(0)
      // a wall ahead of him: it turns to where the street is open
      const w = turnRoom(id, {x: 0, z: 0}, 0, (_, z) => z < 1.2); if (w && TURN_ROOM[id] > 1.2) expect(w.at.z).toBeLessThan(3) }
  })
})
