import {describe, expect, it, vi} from 'vitest'
vi.mock('server-only', () => ({}))
import {accept, endDay, missionById, resolve, stepsOf} from '@/lib/life/hood/story/director'
import {hearsFrom, nextUp, restOf, stepsBehind, upBreath, upSlate, type NextUp} from '@/lib/life/hood/story/next-up'
import {sliceLine, sliceOf} from '@/lib/life/hood/story/job'
import {busySec, handedOn, SLICES, sliceMatch, sliceSec} from '@/lib/life/hood/story/slice'
import {focusOf, newPlay, startAt} from '@/lib/life/hood/story/play'
import {filmCues, filmFrame, REST_WHISTLE, type FilmWorld} from '@/lib/life/hood/film'
import type {StoryState} from '@/lib/life/hood/story/types'
import {hoodWord} from '@/lib/life/hood/words'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'

/** a chapter of the matchday lived to its end, by its first way through the stand */
const live = (s0: StoryState, id: string): {s: StoryState; up: NextUp | null} => { const m = missionById(id)!, w = m.approaches.find(a => sliceOf(m, a.id))!.id
  const s = resolve(accept(s0, id, w), m.complication?.choices[0]?.id ?? null).state; return {s, up: nextUp(s, m, w, focusOf(newPlay(s)))} }

describe.each(['hapoel-tel-aviv', 'panathinaikos'])('the match goes on (story/next-up.ts): %s', club => {
  it.each([
    [['md05-kickoff', 'md08-goal', 'md16-whistle', 'md18-way-out'], ['rail', 'rail', 'out']],
    [['md03-warmup', 'md04-response', 'md11-halftime', 'md12-back', 'md07-flag'], ['rail', 'rail', 'under', 'rail']],
    [['md06-run', 'md09-argument'], ['rail']], [['md13-board', 'md17-photo'], ['rail']],
  ])('%s is one match, lived where he stands', (ids, at) => {
    let s = startAt(club, ids[0]!)
    ids.slice(0, -1).forEach((id, i) => { const r = live(s, id); expect(r.up, id).toEqual({id: ids[i + 1], who: missionById(ids[i + 1]!)!.giver, at: at[i]}); s = r.s })
  })
  it('and it ends: what belongs to another day is not said in the stand', () => {
    for (const id of ['md07-flag', 'md17-photo']) expect(live(startAt(club, id), id).up, id).toBeNull()
  })
})

describe.each(['hapoel-tel-aviv', 'panathinaikos'])('he sees it out: %s', club => {
  const rest = (id: string, sec: number | null) => { const m = missionById(id)!, w = m.approaches.find(a => sliceOf(m, a.id))!.id
    return restOf(accept(startAt(club, id), id, w), m, w, m.complication?.choices[0]?.id ?? null, sec, st => focusOf(newPlay(st))) }
  it('the last thing an afternoon asks of him is followed by the rest of the match, never by his front door', () => {
    for (const id of ['md07-flag', 'ul01-wrong-song', 'md15-last-stretch', 'md10-other-end']) expect(rest(id, 120), id).toBe(true)
  })
  it('and nothing is put between two moments of one match, or after its whistle', () => {
    for (const id of ['md05-kickoff', 'md08-goal', 'md03-warmup', 'md04-response', 'md06-run', 'md13-board']) expect(rest(id, 120), id).toBe(false)
    for (const id of ['md16-whistle', 'md09-argument', 'md17-photo']) expect(rest(id, 275), id).toBe(false)
  })
  it('the film of it whistles once, goes home in the evening, and says nothing of how it stood', () => {
    expect(filmCues('match-rest').filter(c => c.cue === 'whistle')).toEqual([{at: REST_WHISTLE, cue: 'whistle'}])
    const W: FilmWorld = {hero: {x: 0, z: 0}, who: {x: 0.6, z: 0}, toward: {x: 0, z: -40}, by: 'mate', tall: true, hours: {from: 1060, to: 1122}}
    expect(filmFrame('match-rest', 0, W).clock).toBe(1060); expect(filmFrame('match-rest', 5.5, W).clock).toBe(1122)
    for (const nth of [0, 1]) for (const s of [0, 1, 2]) { const k = filmFrame('match-rest', [1, 3, 5][s]!, {...W, nth}).caption; if (k) for (const v of [hoodWord(k), (he as Record<string, string>)[k], (el as Record<string, string>)[k]]) { expect(v).toBeTruthy(); expect(v).not.toMatch(/\d/) } }
    expect(filmFrame('match-rest', 1, {...W, nth: 2}).caption ?? null).toBeNull()
  })
})

describe('the next moment of a match', () => {
  const s = startAt('hapoel-tel-aviv', 'md08-goal'), m = missionById('md05-kickoff')!
  it('is never an earlier minute, never for one who left, never another day', () => {
    const goal = missionById('md08-goal')!, way = goal.approaches[0]!.id, after = live(s, 'md08-goal').s
    expect(nextUp(after, goal, way, focusOf(newPlay(after)))).not.toBeNull()
    expect(nextUp(after, goal, way, null)).toBeNull(); expect(nextUp(after, goal, way, m)).toBeNull()
    expect(nextUp(endDay(after).state, goal, way, missionById('md16-whistle')!)).toBeNull()
    expect(nextUp(after, missionById('md15-last-stretch')!, 'early', missionById('md16-whistle')!)).toBeNull()
  })
  it('asks no step of him that he has behind him, and skips none he has not taken', () => {
    for (const id of Object.keys(SLICES)) for (const a of missionById(id)!.approaches) { const q = missionById(id)!, n = stepsBehind(q, a.id), said = sliceLine(q, a.id)?.say
      if (!sliceOf(q, a.id)) { expect(n, `${id}/${a.id}`).toBe(0); continue }
      if (n) { expect(n).toBe(1); expect(stepsOf(q, a.id).filter(x => !(x.do === 'talk' && x.say === said)).every(x => x.do === 'reach' && x.at === 'ground'), `${id}/${a.id}`).toBe(true) } }
    // the counter and the crush are under the stand: he walks down to them
    expect(stepsBehind(missionById('md11-halftime')!, 'buy')).toBe(0); expect(stepsBehind(missionById('md11-halftime')!, 'concourse')).toBe(0)
  })
  it('what is said about a whistle is said after it, and the clock never goes back when he says yes', () => {
    for (const [id, kind] of [['md16-whistle', 'end'], ['md11-halftime', 'half']] as const) { const up: NextUp = {id, who: 'dad', at: 'rail'}, k = SLICES[id]!, from = hearsFrom(up)!, whistle = sliceMatch(k).events.find(e => e.kind === kind)!.t
      expect(from).toBeLessThan(whistle); const said = sliceSec({s: k, came: 0, t0: 0, base: from}, upBreath(up))!
      expect(said).toBeGreaterThan(whistle + 1); expect(sliceSec({s: k, came: 0, t0: null, base: said}, upBreath(up) + 4)).toBe(said) }
    expect(hearsFrom({id: 'md08-goal', who: 'dad', at: 'rail'})).toBeNull()
  })
  it('one half-time: whatever way he says yes by, the match goes on from where it is and no whistle is blown twice (29.12.2026)', () => {
    for (const [id, kind] of [['md16-whistle', 'end'], ['md11-halftime', 'half']] as const) { const s = SLICES[id]!, up: NextUp = {id, who: 'dad', at: 'rail'}, base = hearsFrom(up)!, was = {of: `${id}/`, s, came: 100, t0: 100, base, heard: 0}, yes = 100 + upBreath(up) + 3
      was.heard = sliceSec(was, yes)!; const on = {s, t0: null, ...handedOn(was, id, yes)}, whistle = sliceMatch(s).events.find(e => e.kind === kind)!.t
      expect(on.heard).toBeGreaterThan(whistle)
      for (const t of [0, 1, 5, 14, 60]) expect(sliceSec(on, yes + t), `${id} ${t}`).toBeGreaterThanOrEqual(was.heard) }
    // (somebody else's moment hands nothing on)
    expect(handedOn({of: 'md08-goal/', s: SLICES['md08-goal']!, came: 1, t0: 1, base: 90, heard: 95}, 'md16-whistle', 9)).toEqual({came: null, base: 0, heard: 0, least: 0})
  })
  it('the next moment is never earlier in the match than the last one left it, however long he played', () => {
    for (const [was, next] of [['md05-kickoff', 'md08-goal'], ['md04-response', 'md11-halftime'], ['md12-back', 'md07-flag'], ['md08-goal', 'md16-whistle']] as const) { const a = SLICES[was]!, b = SLICES[next]!
      // (the game ends where it asks him, and the picture of his answer goes on from there)
      expect(busySec(a, 1e4)).toBeLessThanOrEqual(a.from! + a.ask); const left = a.from! + a.last + 3
      for (const t of [0, 2, 6, 20]) expect(sliceSec({s: b, came: 0, t0: null, base: 0, least: left}, t)).toBeGreaterThanOrEqual(left); expect(left, `${was} ${next}`).toBeLessThan(b.from!) }
  })
  it('the glass says how far the match has gone, never how it stands, in every language', () => {
    for (const id of [...Object.keys(SLICES).filter(x => !SLICES[x]!.kick), 'md18-way-out']) for (const at of ['rail', 'under', 'out'] as NextUp['at'][]) { const u = upSlate({id, who: 'dad', at})
      expect(hoodWord(u.key)).not.toBe(u.key); for (const book of [he, el] as Record<string, string>[]) { expect(book[u.key]).toBeTruthy(); expect(book[u.key]).not.toMatch(/\d/) }
      if (u.minute !== null) { expect(u.minute).toBeGreaterThan(0); expect(u.minute).toBeLessThanOrEqual(90) } }
  })
})
