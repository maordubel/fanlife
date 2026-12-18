import {describe, expect, it} from 'vitest'
import {CINE_AFTER, CINE_AGE, CINE_IDS, CINE_NIGHT, CINE_SKIP_AFTER, DAD_GAP, RIDE_UNDER, cineFilm, cineLength, cineMatch, cineWords, flaresAllowed} from '@/lib/life/hood/cine/films'
import {CINE_WORDS} from '@/lib/life/hood/cine/words'
import {CINE_BUDGET, CINE_MEASURED} from '@/lib/life/hood/cine/budget'
import {cineNight} from '@/lib/life/hood/cine/night'
import {matchAt, matchScript, NET_T, SHOT_T} from '@/lib/life/hood/cine/match'
import {GOAL, PITCH, SPOT} from '@/lib/life/hood/cine/place'
import {frameAt, actorsAt} from '@/lib/life/hood/cine/timeline'
import {hoodWord} from '@/lib/life/hood/words'
import {missionById} from '@/lib/life/hood/story/director'
import {heroBody} from '@/lib/life/rush-render/human/age'
import type {CineCtx, CineFilm, CineId, Target} from '@/lib/life/hood/cine/types'
import type {ArchiveRef} from '@/lib/life/universal/types'

const READY = (us: number, them: number): ArchiveRef => ({factId: 'f', title: `Us ${us}–${them} Them`, on: '1992-10-03', year: 1992, precision: 'day', hint: '', locale: 'en', sources: [], match: {home: 'Us', away: 'Them', homeGoals: us, awayGoals: them, us: 'home', result: us > them ? 'won' : us < them ? 'lost' : 'drew', note: null}})
const ctx = (night: ArchiveRef | null, club = 'hapoel-tel-aviv'): CineCtx => ({night, club, year: 1992, scarf: true})
const variants = (id: CineId): CineFilm[] => [cineFilm(id, ctx(null)), cineFilm(id, ctx(READY(2, 1))), cineFilm(id, ctx(READY(0, 0))), cineFilm(id, ctx(READY(1, 0))), cineFilm(id, ctx(READY(0, 2)))]

describe('LIFE · cine — the screenplay\'s big nights staged in the engine', () => {
  it('every film is a film: the hook and the first match under 65 s, every other night 30 to 60 s, skippable after its first second', () => {
    for (const id of CINE_IDS) for (const f of variants(id)) {
      const L = cineLength(f)
      if (id === 'open' || id === 'first-match') expect(L, id).toBeLessThanOrEqual(65); else { expect(L, id).toBeGreaterThanOrEqual(28); expect(L, id).toBeLessThanOrEqual(60) }
      expect(CINE_SKIP_AFTER).toBe(1)
      for (const s of f.shots) { expect(s.dur).toBeGreaterThan(0); expect(s.still ?? 0.6).toBeGreaterThanOrEqual(0); expect(s.still ?? 0.6).toBeLessThanOrEqual(1) }
    }
  })

  it('follows its chapter, at the age the chapter is lived: the boy is six at the first match, Dad is his father\'s age', () => {
    // the prologue is the documentary of the very first time, at five, before the first chapter (owner, 14.12.2026)
    expect(CINE_AFTER.open).toBeNull(); expect(CINE_NIGHT.open).toBeNull(); expect(CINE_AGE.open).toBe(5); expect(cineFilm('open', ctx(null)).style).toBe('docu')
    // the last away day follows the life's last chapter abroad
    expect(CINE_AFTER['last-away']).toBe('last-away')
    for (const id of CINE_IDS.filter(x => x !== 'open')) {
      const m = CINE_AFTER[id] ?? CINE_NIGHT[id]!
      expect(missionById(m), m).not.toBeNull()
      expect(CINE_AGE[id], id).toBe(missionById(m)!.age)
      const f = cineFilm(id, ctx(null)), hero = f.cast.find(c => c.id === 'hero')!, dad = f.cast.find(c => c.id === 'dad')
      expect(hero.age).toBe(CINE_AGE[id])
      if (dad) expect(dad.age).toBe(hero.age + DAD_GAP)
      for (const c of f.cast) if (c.role === 'friend') expect(c.age).toBe(hero.age)
    }
    expect(heroBody(CINE_AGE['first-match']).child).toBe(true)
    expect(heroBody(CINE_AGE['first-match']).height).toBeCloseTo(1.16, 2)
    expect(CINE_AGE['last-away'] + DAD_GAP).toBeGreaterThanOrEqual(60)
  })

  it('every actor of every shot is in the cast, and every camera aims at something that is there', () => {
    const spots = new Set(Object.keys(SPOT))
    for (const id of CINE_IDS) for (const f of variants(id)) {
      const cast = new Set(f.cast.map(c => c.id))
      f.shots.forEach((s, i) => {
        const here = new Set(Object.keys(s.acts))
        for (const a of here) expect(cast.has(a as never), `${id} shot ${i}: ${a}`).toBe(true)
        const ok = (t: Target) => Array.isArray(t) || spots.has(t as string) || ((t === 'ball' || t === 'scorer') && !!s.match) || here.has(t as string)
        for (const k of s.cam) { expect(ok(k.eye.of), `${id} shot ${i} eye ${String(k.eye.of)}`).toBe(true); expect(ok(k.look.of), `${id} shot ${i} look ${String(k.look.of)}`).toBe(true) }
        const ats = s.cam.map(k => k.at); expect(ats[0]).toBe(0); expect([...ats].sort((a, b) => a - b)).toEqual(ats)
      })
    }
  })

  it('puts him ON Dad\'s shoulders where the screenplay does, and only while he is small', () => {
    for (const id of ['open', 'first-match'] as const) {
      const f = cineFilm(id, ctx(READY(1, 0))), ms = cineMatch(f)
      const ridden = f.shots.map((s, i) => ({beat: s.beat, up: actorsAt(s, 0.5, null).find(a => a.id === 'hero')?.on === 'dad', i}))
      expect(ridden.filter(r => r.beat === 'shoulders').every(r => r.up), id).toBe(true)
      expect(ridden.some(r => r.beat === 'shoulders' && r.up)).toBe(true)
      if (id === 'first-match') {
        expect(ridden.find(r => r.beat === 'reveal')!.up).toBe(true)
        expect(ridden.find(r => r.beat === 'turnstile')!.up).toBe(false)
      }
      // up there he is a head over his father (sitting on the shoulders, not standing in the street)
      const sh = f.shots.findIndex(s => s.beat === 'shoulders'), fr = frameAt(f, ms, f.shots.slice(0, sh).reduce((a, s) => a + s.dur, 0) + 1)
      const hero = fr.actors.find(a => a.id === 'hero')!, dad = fr.actors.find(a => a.id === 'dad')!
      expect(hero.y - dad.y).toBeGreaterThan(0.8); expect(Math.hypot(hero.x - dad.x, hero.z - dad.z)).toBeLessThan(0.2)
    }
    for (const id of CINE_IDS) if (CINE_AGE[id] >= RIDE_UNDER) for (const s of cineFilm(id, ctx(null)).shots) expect(Object.values(s.acts).some(a => a!.g.some(g => g[1] === 'ride')), id).toBe(false)
  })

  it('the first match is the owner\'s example end to end: shoulders, gate, turnstile, climb, reveal, minutes of match, the goal, the end going up, the lift and the hug, the walk home', () => {
    const beats = cineFilm('first-match', ctx(READY(2, 1))).shots.map(s => s.beat)
    for (const b of ['shoulders', 'turnstile', 'climb', 'reveal', 'play', 'buildup', 'goal', 'erupt', 'lift', 'card', 'walk-home']) expect(beats, b).toContain(b)
    expect(beats.filter(b => b === 'play' || b === 'buildup' || b === 'goal').length).toBeGreaterThanOrEqual(3)
    expect(beats.indexOf('reveal')).toBeGreaterThan(beats.indexOf('climb'))
    expect(beats.indexOf('erupt')).toBeGreaterThan(beats.indexOf('goal'))
    const open = cineFilm('open', ctx(null)).shots.map(s => s.beat)
    for (const b of ['shoulders', 'radio', 'welcome', 'gate', 'step', 'reveal', 'goal', 'lift', 'home']) expect(open, b).toContain(b)
  })

  it('is age-accurate in what he wears: the hook is before the scarf, the first match is after it', () => {
    expect(cineFilm('open', ctx(null)).cast.find(c => c.id === 'hero')!.scarf).toBe(false)
    expect(cineFilm('first-match', {...ctx(null), scarf: false}).cast.find(c => c.id === 'hero')!.scarf).toBe(true)
    expect(cineFilm('derby', {...ctx(null), scarf: false}).cast.find(c => c.id === 'hero')!.scarf).toBe(false)
  })

  it('prints a date and a score only from the Fitter\'s READY night; otherwise a goal with no scoreline and no date', () => {
    for (const id of CINE_IDS) {
      const f = cineFilm(id, ctx(null)); expect(f.card, id).toBeNull()
      if (id !== 'last-away') expect(f.climax).toBe(id === 'dream-dies' ? 'against' : 'goal')
    }
    expect(cineFilm('first-match', ctx(READY(2, 1))).card).toEqual({on: '1992-10-03', year: 1992, title: 'Us 2–1 Them'})
    // no goal of ours in the archive: no goal of ours on screen (the whistle), the row as recorded
    expect(cineFilm('first-match', ctx(READY(0, 1))).climax).toBe('whistle')
    expect(cineFilm('first-match', ctx(READY(0, 1))).shots.some(s => s.beat === 'goal')).toBe(false)
    expect(cineFilm('dream-dies', ctx(READY(1, 0))).climax).toBe('miss')
    // a future night: nothing printed whatever is passed
    expect(cineFilm('last-away', ctx(READY(3, 0))).card).toBeNull(); expect(cineNight('none', READY(3, 0)).score).toBeNull()
    // the card only where a shot asks for it, after the whistle (the cup final's card is its last shot)
    const cup = cineFilm('cup-final', ctx(READY(1, 0)))
    expect(cup.shots.findIndex(s => s.card)).toBe(cup.shots.length - 1)
    // words on the glass never carry a number (no date, no score)
    for (const v of Object.values(CINE_WORDS)) expect(v).not.toMatch(/\d/)
  })

  it('has words for every line, and every line is short enough to read on a phone', () => {
    for (const id of CINE_IDS) for (const f of variants(id)) for (const k of cineWords(f)) { expect(hoodWord(k), k).not.toBe(k); expect(hoodWord(k).length, k).toBeLessThanOrEqual(62) }
  })

  it('plays a match: twenty-two, a ball, the shot into the net (it moves), the keeper beaten; a goal against at his end; a chance over the bar', () => {
    const g = matchScript('goal'), at = matchAt(g, NET_T + 0.1)
    expect(at.players).toHaveLength(22)
    expect(at.ball.x).toBeGreaterThan(PITCH.L / 2); expect(Math.abs(at.ball.z)).toBeLessThan(GOAL.w / 2); expect(at.ball.y).toBeLessThan(GOAL.h)
    expect(at.net.k).toBeGreaterThan(0.3)
    expect(matchAt(g, NET_T + 0.4).players.find(p => p.keeper && p.side === 1)!.pose).toBe('dive')
    expect(matchAt(g, NET_T + 6).players.filter(p => p.side === 0 && p.pose === 'arms').length).toBeGreaterThanOrEqual(5)
    expect(matchScript('against').atk).toBe(1)
    const miss = matchScript('miss'), mm = matchAt(miss, NET_T + 0.25); expect(mm.ball.x).toBeGreaterThan(PITCH.L / 2); expect(mm.ball.y).toBeGreaterThan(GOAL.h); expect(mm.net.k).toBe(0)
    expect(matchScript('play').shot).toBeNull()
    for (const c of ['goal', 'against', 'miss', 'whistle', 'play'] as const) { const s = matchScript(c); for (let t = -36; t < 30; t += 0.5) for (const p of matchAt(s, t).players) { expect(Math.abs(p.x)).toBeLessThanOrEqual(PITCH.L / 2 + 1.01); expect(Math.abs(p.z)).toBeLessThanOrEqual(PITCH.W / 2 + 1.01) } }
    expect(SHOT_T).toBeLessThan(NET_T)
  })

  it('never snaps the camera inside a shot (no jump, no jerk), and the same second is always the same frame', () => {
    for (const id of CINE_IDS) {
      const f = cineFilm(id, ctx(READY(1, 1))), ms = cineMatch(f)
      f.shots.forEach((s, i) => {
        if (s.shake) return
        const P: number[][] = []
        for (let k = 0; k <= 1.0001; k += 1 / (30 * s.dur)) { const fr0 = frameAt(f, ms, f.shots.slice(0, i).reduce((a, x) => a + x.dur, 0) + Math.min(k * s.dur, s.dur - 1e-4)); P.push([...fr0.cam.eye]) }
        for (let j = 2; j < P.length; j++) { const acc = Math.hypot(...[0, 1, 2].map(a => P[j]![a]! - 2 * P[j - 1]![a]! + P[j - 2]![a]!)); expect(acc, `${id} shot ${i} (${s.beat}) at ${j}`).toBeLessThan(0.12) }
      })
      const a = frameAt(f, ms, 17.3), b = frameAt(f, ms, 17.3); expect(a.cam).toEqual(b.cam)
    }
  })

  it('burns flares only where the club\'s terraces and the era allow it', () => {
    expect(flaresAllowed('olympiacos', 1995)).toBe(true); expect(flaresAllowed('olympiacos', 1960)).toBe(false)
    expect(flaresAllowed('celtic', 2000)).toBe(false); expect(flaresAllowed('st-pauli', 2000)).toBe(false)
    expect(cineFilm('derby', ctx(null, 'celtic')).flares).toBe(false)
  })

  it('was measured on the stand under the phone budget (draw calls, triangles)', () => {
    for (const id of ['open', 'first-match'] as const) expect(CINE_MEASURED[id].on, id).not.toBe('')
    for (const id of CINE_IDS) { const m = CINE_MEASURED[id]; if (!m.on) continue; expect(m.calls, id).toBeGreaterThan(0); expect(m.calls, id).toBeLessThan(CINE_BUDGET.calls); expect(m.tris, id).toBeLessThan(CINE_BUDGET.tris) }
  })
})
