import {describe, expect, it} from 'vitest'
import {readFileSync} from 'node:fs'
import {accept, missionById, newLife, nextMissions, resolve} from '@/lib/life/hood/story/director'
import {isStation} from '@/lib/life/hood/story/order'
import {stationId, stationAge, TRACKS, withTrack} from '@/lib/life/hood/story/tracks'
import {holdsAtBarrier} from '@/lib/life/hood/story/job'
import {livedAs, livedFlag, livedMark, mayPass} from '@/lib/life/hood/story/lived'
import {HELD_STATIONS} from '@/lib/life/hood/story/title-night'
import {matchdayCardOf, matchdayLines, commitMatchday} from '@/lib/life/hood/story/matchday-card'
import {KICKS, longOf, momentAt, minuteAt, timeline} from '@/lib/life/hood/liveMatch'
import {trackNights} from '@/lib/clubs/life/tracks'
import {parseStory} from '@/lib/life/hood/save'
import {DRAMAS, dramaFlag, dramaFor} from '@/lib/life/hood/story/drama'
import {WORLD_ORDER} from '@/lib/life/hood/story/drama/world-order'

/** rule life-football-is-the-spine: the club's own nights are lived. None is passed by, and one at the ground has its match */
const PILOTS = ['hapoel-tel-aviv', 'panathinaikos']
/** a life that takes the first thing the story puts in front of it */
function whole(club: string): {done: string[]; ages: Map<string, number>} {
  let s = withTrack(newLife(), club); const ages = new Map<string, number>()
  for (let t = 0; t < 900 && s.age < 60; t++) { const o = nextMissions(s)[0]; if (!o || o.why === 'standing') break
    ages.set(o.mission.id, s.age); s = accept(s, o.mission.id, o.approaches[0]!.id); s = resolve(s, o.mission.complication?.choices[0]?.id).state }
  return {done: s.done, ages}
}
describe('the club’s own nights are lived', () => {
  it('a life that only follows the story lives every station of its club, in the order of the years', () => {
    for (const t of TRACKS) { const l = whole(t.club), want = t.stations.map(s => ({id: stationId(t, s), age: stationAge(t, s)})).sort((a, b) => a.age - b.age)
      for (const s of want) { expect(isStation(missionById(s.id)!), s.id).toBe(true); expect(l.done, `${t.club}: ${s.id} was passed by`).toContain(s.id); expect(l.ages.get(s.id)!, s.id).toBeGreaterThanOrEqual(s.age) }
      const at = want.map(s => l.done.indexOf(s.id)); expect(at, t.club).toEqual([...at].sort((a, b) => a - b)) }
  }, 120_000)
  it('in the two clubs that are open, a station at the ground is held for its match on every way that goes there', () => {
    for (const t of TRACKS.filter(x => PILOTS.includes(x.club))) for (const s of t.stations) { const id = stationId(t, s), m = missionById(id)!
      if (s.place !== 'ground' || s.day !== 'matchday') continue
      expect(!!m.lived || HELD_STATIONS.has(id), id).toBe(true)
      for (const a of m.approaches) expect(holdsAtBarrier(m, a.id), `${id}/${a.id}`).toBe(!a.stays)
      expect(trackNights(t.club)[id]?.match, id).toBeTruthy() }
  })
  it('how it ended for him is kept, and a turn the match never brought is not answered for him', () => {
    expect(livedAs({[livedFlag('x')]: livedMark({end: 'left', by: 'dad', minute: 61})}, 'x')).toEqual({end: 'left', by: 'dad', minute: 61}); expect(livedAs({}, 'x')).toBeNull()
    for (const id of ['hta-how-many', 'hta-sixteen-years', 'hta-two-gates']) { expect(mayPass(missionById(id)!), id).toBe(true)
      const m = missionById(id)!, s = {...withTrack(newLife(), 'hapoel-tel-aviv'), age: m.age, day: 6, open: {id, approach: m.approaches[0]!.id}}, r = resolve(s).state
      for (const c of missionById(id)!.complication!.choices) expect(Object.values(r.flags), `${id}: ${c.id}`).not.toContain(c.id) }
  })
  it('extra time and the kicks have their own time on the clock', () => {
    const N = {...trackNights('hapoel-tel-aviv'), ...trackNights('panathinaikos')}
    const dbl = N['hta-the-double']!, tl = timeline(dbl), late = tl.events.find(e => (e.minute ?? 0) > 100)
    expect(longOf(dbl)).toBe('pens'); expect(tl.events.map(e => e.kind)).toContain('ninety'); expect(late, 'the goal after the hundredth minute').toBeTruthy()
    expect(late!.t).toBeGreaterThan(tl.events.find(e => e.kind === 'ninety')!.t); expect(minuteAt(late!.t, tl.seconds, tl.long)).toBeGreaterThan(100); expect(late!.t).toBeLessThan(tl.seconds)
    const cup = N['hta-sixteen-years']!, p = timeline(cup); expect(longOf(cup)).toBe('pens'); const pens = p.events.find(e => e.kind === 'pens')!
    expect(momentAt(p, pens.t - 1)).toBeLessThanOrEqual(120); expect(momentAt(p, pens.t)).toBe(KICKS); expect(p.seconds - pens.t).toBeGreaterThan(10)
    // a night of ninety minutes is what it was, stoppage goals and all
    for (const [id, n] of Object.entries(N)) { const x = timeline(n); expect(x.events.at(-1)!.kind, id).toBe('end'); if (x.long === 'ninety') { expect(x.events.some(e => e.kind === 'ninety'), id).toBe(false); expect(minuteAt(x.seconds, x.seconds), id).toBe(90) } }
  })
  it('the card says where he really was, and who was really beside him', () => {
    const at = (id: string, way: string, flags: Record<string, unknown> = {}) => matchdayCardOf(missionById(id)!, way, flags)!
    expect(at('no-ticket', 'radio').where).toBe('away'); expect(at('hta-sixteen-years', 'elsewhere').where).toBe('away'); expect(at('no-ticket', 'fence').where).toBe('inside')
    const f = {[livedFlag('pao-same-coat')]: livedMark({end: 'left', by: 'mate', minute: 70})}; expect(at('pao-same-coat', 'by-train', f)).toMatchObject({where: 'left', with: 'mate', minute: 70})
    expect(at('pao-same-coat', 'by-train', {[livedFlag('pao-same-coat')]: livedMark({end: 'full-time', by: null, minute: 90})})).toMatchObject({where: 'inside', with: null})
    const s = commitMatchday({...newLife(), flags: f as never}, missionById('pao-same-coat')!, 'by-train'); expect(matchdayLines(s.flags, 'pao-same-coat')[0]).toMatchObject({key: 'story.md.left', vars: {min: '70'}})
  })
  it('whoever heard it from outside the wall has not been in', () => {
    const go = (way: string) => { const s = {...withTrack(newLife(), 'panathinaikos'), age: 8, day: 6, open: {id: 'the-way-in', approach: way}}; return resolve(s, missionById('the-way-in')!.complication?.choices[0]?.id) }
    expect(go('short-cut').state.flags['story:been-inside']).toBeTruthy()
    const src = readFileSync('lib/life/hood/story/director.ts', 'utf8'); expect(src).toContain("witnessOf(s.flags, m.id) === 'heard-outside'")
  })
  it('a long life is kept whole: the sixty-fifth thing and the two hundred and fifty-seventh chapter are still there', () => {
    const keeps = Array.from({length: 65}, (_, i) => `k${i}`), done = Array.from({length: 257}, (_, i) => `m${i}`)
    const s = parseStory(JSON.parse(JSON.stringify({state: {...newLife(), keeps, done}, plan: null, choice: null})))!
    expect(s.state.keeps).toEqual(keeps); expect(s.state.done).toEqual(done)
  })
  it('the grown years are told in the order they happened, whoever tells them', () => {
    const club = 'hapoel-tel-aviv', now = (id: string, age: number, had: string[]) => { const d = DRAMAS.find(x => x.id === id)!
      return dramaFor({who: d.who, club, any: true, state: {...newLife(), age, money: 500, flags: Object.fromEntries([[`scene:cb-${d.who}`, true], ...DRAMAS.filter(x => x.who === d.who && x.id !== id && !WORLD_ORDER.flat(2).includes(x.id)).map(x => [dramaFlag(x.id), true] as const), ...had.map(x => [dramaFlag(x), true] as const)])}})?.id }
    for (const id of WORLD_ORDER.flat(2)) expect(DRAMAS.some(d => d.id === id), id).toBe(true)
    expect(now('w-e05', 24, ['w-e01'])).not.toBe('w-e05'); expect(now('w-e05', 24, ['w-e01', 'w-e04'])).toBe('w-e05'); expect(now('w-e05', 26, ['w-e01'])).toBe('w-e05')
    expect(now('w-u04', 29, [])).not.toBe('w-u04'); expect(now('w-u04', 29, ['w-u01', 'w-u02'])).toBe('w-u04')
    expect(now('w-c01', 32, ['w-d02', 'w-d06'])).toBe('w-c01'); expect(now('w-c01', 32, ['w-d02'])).not.toBe('w-c01')
    expect(now('w-e04', 25, ['w-e01', 'w-e05'])).not.toBe('w-e04')
  })
})
