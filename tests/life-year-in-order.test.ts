/** LIFE · rule life-a-year-is-lived (29.12.2026): the year card, the paper, the film to watch and the flat's radio tell the life he is living, in its order. */
import {afterAll, describe, expect, it} from 'vitest'
import {watchForNight} from '@/lib/life/watch/resolve'
import {accept, ahead, endDay, newLife, nextChapter, nextMissions, resolve, visitNow, waits, yearHolds} from '@/lib/life/hood/story/director'
import {OF_A_YEAR} from '@/lib/life/hood/story/order'
import {beatsAfter} from '@/lib/life/hood/story/play'
import {heardIt} from '@/lib/life/hood/story/feel/session'
import {MISSIONS, missionById} from '@/lib/life/hood/story'
import {OF_THE_DAY, setWorker, workerFor} from '@/lib/life/hood/story/drama/worker'
import {DATA} from '@/lib/life/hood/story/drama/worker-talks.gen'
import {MATCHDAY, type StoryState} from '@/lib/life/hood/story/types'
import {STAGED} from '@/lib/life/hood/speech/staged'
import {TURN_FILMS} from '@/lib/life/hood/turns'
import {END_ROWS} from '@/lib/life/hood/end-rows'

/** a life lived in the order it is offered, up to and with `id` */
function upTo(id: string): {before: StoryState; out: ReturnType<typeof resolve>; how: string} {
  let s: StoryState = {...newLife(), flags: {...newLife().flags, 'track:hapoel-tel-aviv': true}}
  for (let g = 0; g < 200; g++) {
    const o = nextMissions(s).filter(x => x.why !== 'standing')[0]
    if (!o) { s = endDay(s).state; continue }
    const before = s, out = resolve(accept(s, o.mission.id, o.approaches[0]!.id))
    if (o.mission.id === id) return {before, out, how: o.approaches[0]!.id}
    s = out.state
  }
  throw new Error(`never came: ${id}`)
}

describe('LIFE · a year is lived before it turns (rule life-a-year-is-lived)', () => {
  afterAll(() => setWorker(null))
  it('what holds a year is directed from its first word to its last picture', () => {
    for (const id of OF_A_YEAR) { expect(STAGED[`story.m.${id}.offer`], id).toBeTruthy(); expect(STAGED[`story.m.${id}.c`], id).toBeTruthy(); expect(TURN_FILMS[id], id).toBeTruthy(); expect(END_ROWS[id], id).toBeTruthy() }
  })
  it('he is six until the last of them, and seven after it', () => {
    const {before, out} = upTo(OF_A_YEAR[OF_A_YEAR.length - 1]!)
    expect(before.age).toBe(6); expect(yearHolds(before)?.age).toBe(6); expect(before.done).toEqual(expect.arrayContaining(['first-noise', ...OF_A_YEAR.slice(0, -1)]))
    expect(out.state.age).toBe(7); expect(yearHolds(out.state)).toBeUndefined(); expect(out.events.some(e => e.k === 'bridge')).toBe(true)
    expect(waits(out.state)).toBe(0); expect(ahead(out.state)[0]!.id).toBe('six-short')
  })
  it('the card of the new year names a chapter only when that chapter is what comes', () => {
    for (const id of ['m02-left-foot', 'f02-colour', 'the-way-in']) {
      const {out, how} = upTo(id), list = beatsAfter({mission: missionById(id)!, approach: how, events: out.events, delta: {money: 0, rep: 0, bonds: {}, kept: []} as never, state: out.state, night: null, canWatch: false}), c = list.find(b => b.k === 'chapter')
      if (c?.k === 'chapter') expect(c.next, id).toBe(visitNow(out.state) ? null : nextChapter(out.state)?.id ?? null)
    }
  })
  it('the paper says "you heard it" only of a night he did not go to', () => {
    const went = (id: string, how: string) => !heardIt(missionById(id)!, {[`story:how:${id}`]: how})
    expect(went('first-noise', 'kiosk-first')).toBe(false); expect(went('sunday-table', 'three-seats')).toBe(true); expect(went('sunday-table', 'dads-pace')).toBe(true); expect(went('sunday-table', 'the-flask')).toBe(false)
    for (const m of MISSIONS.filter(x => x.kind === 'main' && x.day === 'matchday')) for (const a of m.approaches) if (!a.stays && a.steps.some(s => s.do === 'reach' && s.at === 'ground')) expect(went(m.id, a.id), `${m.id}/${a.id}`).toBe(true)
  })
  it('no film is offered before what it tells has happened', () => {
    for (const club of ['hapoel-tel-aviv', 'panathinaikos']) for (const on of ['1984-10-20', '1986-12-06', '1990-05-26']) { const w = watchForNight(club, {factId: 'none', on}); if (w?.ourFilm) expect(w.ourFilm.matchDates.every(d => d <= on), `${club} ${on}`).toBe(true) }
  })
  it('the flat’s radio, the neighbour and the man at the kiosk speak of today’s match on the day of a match, and not on a Monday', () => {
    setWorker(DATA)
    for (const c of OF_THE_DAY) expect(DATA.talks[c], c).toBeTruthy()
    const s = {...newLife(), flags: {'wkb:nothing': true}}, on = (day: number) => { const seen: string[] = []; let x = {...s, day}
      for (let g = 0; g < 80; g++) { const f = workerFor({who: 'at:home:living', club: 'hapoel-tel-aviv', state: x, any: true}); if (!f) break; seen.push(f.conv); x = {...x, flags: {...x.flags, [`wkb:${f.conv}`]: '0,1,2,3,4,5,6,7,8,9'}} } return seen }
    expect(on(MATCHDAY)).toContain('radio'); expect(on(0)).not.toContain('radio')
    expect(on(0).filter(c => OF_THE_DAY.has(c))).toEqual([])
  })
})
