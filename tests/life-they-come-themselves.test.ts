/**
 * LIFE · WHOEVER THE THING BELONGS TO BRINGS IT (owner, 27.12.2026: "to put them in, find where they disappeared in the
 * script, and see to it"; rule life-they-come-themselves).
 *
 * The cast was on paper: 314 of 501 missions named a cast person as the one who asks, and Dad, the mate, the kiosk man or
 * the neighbour said the line for them. Holds: the person himself has a body in both pilots' streets, finds a way to the
 * player from wherever he stands, says it under his own name with his own answer when he is put off, and goes home; the
 * street's body never says somebody else's line; and in seeded lives of both pilots everybody is really met.
 */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {canCome, comesStep, putBack, setOff, COMES, type Comes} from '@/lib/life/hood/district/comes'
import {cityLevel} from '@/lib/life/hood/district/level'
import type {District} from '@/lib/life/hood/district/build'
import {hoodLevel} from '@/lib/life/hood/level'
import {openGround} from '@/lib/life/rush/sim'
import {roomAt} from '@/lib/life/hood/places/home'
import {startHood} from '@/lib/life/hood/run'
import {CAST_BOOK, castEntry} from '@/lib/life/hood/castBook'
import {GIVERS, STREET_GIVERS, byOf, giverKeys} from '@/lib/life/hood/story/givers'
import {accept, missionById, newLife, landsOn, nightWent, nextMissions, resolve, visitHeard, visitNow, VISIT, VISIT_OF} from '@/lib/life/hood/story/director'
import {bringTalk, bringerOf, focusOf, giversOf, newPlay, storyTalk, type StoryPlay} from '@/lib/life/hood/story/play'
import {withTrack} from '@/lib/life/hood/story/tracks'
import type {StoryState} from '@/lib/life/hood/story/types'
import {meetCut} from '@/lib/life/hood/cinema/plan'

const PILOTS = ['hapoel-tel-aviv', 'panathinaikos'] as const
const cast = GIVERS.filter(g => !(STREET_GIVERS as readonly string[]).includes(g.id))
const level = (id: string) => cityLevel(hoodLevel({id, skin: {} as never, cast: {}, given: {}, nights: {}, things: null, born: id === 'panathinaikos' ? 1963 : 1976} as never, 1), JSON.parse(readFileSync(`public/life/city/${id}.json`, 'utf8')) as District, 1)
const rng = (seed: number) => { let s = (seed >>> 0) || 1; return () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return (s >>> 8) / 16777216 } }

describe('whoever the thing belongs to brings it', () => {
  for (const club of PILOTS) it(`${club}: every one of them has a body, walks over from where he stands, and goes home`, () => {
    const lv = level(club), run = startHood(lv), lost: string[] = []
    const doors = ['home', 'kiosk', 'pitch'].map(id => lv.hood!.places.find(p => p.id === id)!)
    for (const g of cast) {
      expect(canCome(lv, g.id), `${g.id} has no body in the street`).toBe(true)
      const spot = lv.hood!.cast!.find(c => c.id === g.id)!, home = {x: spot.x, z: spot.z}
      for (const d of doors) {
        let at: {x: number; z: number} | null = null
        for (let r = 0; r < 14 && !at; r += 0.7) for (let k = 0; k < 16 && !at; k++) { const x = d.x + Math.cos(k * Math.PI / 8) * r, z = d.z + Math.sin(k * Math.PI / 8) * r; if (openGround(lv, x, z) && !roomAt(lv.hood!.home!, x, z)) at = {x, z} }
        run.sim.x = at!.x; run.sim.z = at!.z
        let c: Comes | null = setOff(run, g.id), here = false
        for (let i = 0; i < COMES.give * 30 && c && !here; i++) { const s = comesStep(c, run, 1 / 30, true); c = s.c; here = s.here }
        if (!here) lost.push(`${g.id}→${d.id}`)
        else expect(Math.hypot(spot.x - run.sim.x, spot.z - run.sim.z), `${g.id} stands in front of him`).toBeLessThan(COMES.near + 0.2)
        // …and home again, once nothing is open between them
        for (let i = 0; i < 30 * 90 && c; i++) c = comesStep(c, run, 1 / 30, false).c
        if (c) { run.sim.x += 500; for (let i = 0; i < 60 && c; i++) c = comesStep(c, run, 1 / 30, false).c }
        expect(Math.hypot(spot.x - home.x, spot.z - home.z), `${g.id} is back at his spot`).toBeLessThan(0.2)
      }
    }
    expect(lost).toEqual([])
  }, 60_000)

  /** a life that only ever follows what the story puts in front of it: the visit when somebody comes, else the first offer. `yes`: how often he says yes to a visit */
  const follow = (club: string, r: () => number, yes: number, visits = true) => {
    let s: StoryState = withTrack(newLife(), club); const met = new Set<string>(), lived: string[] = [], heard: number[] = []
    for (let t = 0; t < 900; t++) {
      const v = visits ? visitNow(s) : null, o = nextMissions(s), q = v ? o.find(x => x.mission.id === v.id)! : o[0]; if (!q) break
      if (v) { met.add(byOf(v)); heard.push(s.done.length); s = visitHeard(s); expect(visitNow(s), 'heard once').toBeNull(); if (r() > yes) continue }
      met.add(byOf(q.mission)); lived.push(q.mission.id)
      const {day, week} = s; s = accept(s, q.mission.id, q.approaches[Math.floor(r() * q.approaches.length)]!.id)
      const cs = q.mission.complication?.choices ?? []; s = resolve(s, cs.length ? cs[Math.floor(r() * cs.length)]!.id : undefined).state
      if (v && v.day !== 'matchday') expect([s.day, s.week], 'a visit costs the week no day').toEqual([day, week])
      else if (v) expect(s.day === day || s.day === 6, 'nor does a Saturday one: it is lived on its Saturday').toBe(true)
      if (q.why === 'standing' && s.age >= 60) break
    }
    return {met, lived, heard}
  }

  it('a player who only follows the story meets them all: nobody is on paper only', () => {
    // the ones who belong to a road some lives take: the bus organiser's away nights, the host and the colleague abroad
    const ROAD = new Set(['organiser', 'roma', 'alex']), LIVES = 8, count = new Map<string, number>()
    for (const club of PILOTS) for (let i = 0; i < LIVES; i++) {
      const l = follow(club, rng(7919 * (i + 1) + club.length * 104729), 0.8)
      for (const who of l.met) count.set(who, (count.get(who) ?? 0) + 1)
      for (let k = 1; k < l.heard.length; k++) expect(l.heard[k]! - l.heard[k - 1]!, 'a chapter stands between two visits').toBeGreaterThanOrEqual(2)
    }
    for (const g of cast) if (!ROAD.has(g.id)) expect(count.get(g.id) ?? 0, `${g.id} is met in ${count.get(g.id) ?? 0} of ${LIVES * 2} lives`).toBeGreaterThan(0)
    // the ones the owner missed by name, and those nobody had ever met
    for (const id of ['liron', 'asaf', 'tamar', 'crowd-maya', 'metuki', 'fan-azoulay', 'fan-erez-haifa', 'crowd-erez', 'yonatan', 'usher', 'uli', 'melanie', 'dor']) expect(count.get(id) ?? 0, id).toBeGreaterThanOrEqual(LIVES / 2)
  }, 60_000)

  it('a matchday thing brought as a week begins is lived on that Saturday: its next moment follows on the same day, or the chapter opens the week after it with all its days', () => {
    let n = 0, on = 0
    for (const club of PILOTS) for (let i = 0; i < 6; i++) { const r = rng(31 * (i + 1)); let s: StoryState = withTrack(newLife(), club)
      for (let t = 0; t < 300 && s.age < 60; t++) {
        const v = visitNow(s), o = nextMissions(s), q = v ? o.find(x => x.mission.id === v.id)! : o[0]; if (!q) break
        if (v) s = visitHeard(s)
        const {day, week} = s, how = q.approaches[Math.floor(r() * q.approaches.length)]!.id, sat = !!v && v.day === 'matchday' && day < 6
        if (sat) expect(day, 'only as a week begins').toBe(0)
        s = accept(s, q.mission.id, how); if (sat) { n++; expect(s.day).toBe(6); expect(s.week).toBe(week) }
        s = resolve(s, q.mission.complication?.choices[0]?.id).state; if (!sat) continue
        // the turnstile somebody brought him to leads to the green and the kick-off, as when he went by himself
        if (s.day === 6) { on++; expect(s.week).toBe(week); expect(nextMissions(s)[0]!.mission.day, v!.id).toBe('matchday') } else expect([s.day, s.week]).toEqual([0, week + 1])
      } }
    expect(n).toBeGreaterThan(5); expect(on, 'the chain of a matchday goes on after a visit').toBeGreaterThan(0)
  }, 60_000)

  it('a thing of Saturday is said on Saturday, a "later" said today costs no day, and a night that falls is a night of his week', () => {
    let s: StoryState = withTrack(newLife(), 'hapoel-tel-aviv'), n = 0, sat = 0
    for (let t = 0; t < 200 && s.age < 40; t++) { const v = visitNow(s), o = nextMissions(s)
      if (v) { const l = landsOn(s, false)
        // a thing of Saturday is said on Saturday, by the same person; any other visit is said today
        if (v.day === 'matchday') { sat++; expect(l.day, v.id).toBe(6); expect(visitNow(l)?.id).toBe(v.id) } else expect(l).toBe(s)
        const h = visitHeard(s); expect([h.day, h.week]).toEqual([s.day, s.week]); s = h; n++; continue }
      const w = nightWent(s); expect(w.week * 7 + w.day).toBeGreaterThan(s.week * 7 + s.day)
      if (!o[0]) break
      s = accept(s, o[0].mission.id, o[0].approaches[0]!.id); expect(nightWent(s), 'never under something open').toBe(s); s = resolve(s, o[0].mission.complication?.choices[0]?.id).state }
    expect(n).toBeGreaterThan(5); expect(sat).toBeGreaterThan(0)
    // the host lands the hour, the line and the save on that one state
    const host = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8'); expect(host).toContain('cur = landed(night)'); expect(host).toContain('leadIn(b.night)'); expect(host).toContain('st = landed(night), fm = pl.plan ? null : focusOf({...pl, state: st})')
  })

  it('the road his own choices opened comes before any other small job', () => {
    let n = 0
    for (const lean of ['yard', 'kiosk', 'crew', 'hall']) for (let age = 9; age <= 16; age++) { const state = {...newLife(), age, day: 0, flags: {[`bio:lean:${lean}`]: true}} as StoryState
      const small = nextMissions(state).filter(o => o.why === 'side' && !o.mission.shared && !o.mission.prep && !(o.mission.needs?.has ?? []).some(f => f.startsWith('track:'))), at = small.findIndex(o => o.mission.needs?.has?.includes(`bio:lean:${lean}`))
      if (at < 0) continue
      n++; expect(at, `${lean} at ${age}`).toBe(0) }
    expect(n).toBeGreaterThan(3)
  })

  it('a visit takes no chapter away from the life', () => {
    for (const club of PILOTS) { const spine = (l: {lived: string[]}) => l.lived.filter(id => { const m = missionById(id)!; return m.kind === 'main' || m.shared })
      const plain = spine(follow(club, () => 0, 1, false)), with_ = new Set(spine(follow(club, () => 0, 1)))
      expect(plain.filter(id => !with_.has(id)), club).toEqual([]) }
  }, 60_000)

  it('says it himself: his name, his body, his ways, and his own words when he is put off', () => {
    const everywhere = () => true, nobody = () => false; let n = 0
    for (let age = 7; age <= 47; age++) {
      const state = {...newLife(), age}, play: StoryPlay = {...newPlay(), state}
      for (const o of nextMissions(state)) { const m = o.mission, by = bringerOf(play, everywhere, m)!
        expect(bringerOf(play, nobody, m), 'with no body of his in the street the thing is still asked').toBe(m.giver)
        if (by === m.giver) continue
        n++; const t = bringTalk(play, m, by), first = t.nodes[t.start]!
        const four = (STREET_GIVERS as readonly string[]).includes(by)
        expect(four ? first.who : first.speaker, m.id).toBe(by); if (!four) expect(t.cast).toBe(by)
        expect(t.narration).toBeFalsy()
        expect(first.choices!.some(c => String(c.effect).startsWith(`story:accept:${m.id}:`)), m.id).toBe(true)
        expect(t.nodes.later!.line).toBe(giverKeys(by).voice)
      }
    }
    expect(n).toBeGreaterThan(40)
  })

  it('the street\'s own body does not say somebody else\'s line: it says who is on the way', () => {
    let seen = 0
    for (const club of PILOTS) { let s: StoryState = withTrack(newLife(), club)
      for (let n = 0; n < 60; n++) { const play: StoryPlay = {...newPlay(), state: s}, first = nextMissions(s)[0]; if (!first || first.why === 'standing') break
        const here = () => true, by = bringerOf(play, here, first.mission)
        if (by !== first.mission.giver) { const t = storyTalk(play, first.mission.giver, here)
          for (const x of Object.values(t.nodes)) expect(x.line).not.toBe(`story.m.${first.mission.id}.offer`)
          const m = focusOf(play)!; expect(giversOf(play, here).main).toBe(bringerOf(play, here, m)); seen++ }
        s = accept(s, first.mission.id, first.approaches[0]!.id); s = resolve(s, first.mission.complication?.choices[0]?.id).state } }
    expect(seen).toBeGreaterThan(0)
  })

  it('a visit: the map points at whoever came, not at the chapter behind them, and only their own thing costs no day', () => {
    let s: StoryState = withTrack(newLife(), 'hapoel-tel-aviv'), v = visitNow(s)
    while (!v) { const q = nextMissions(s)[0]!; s = accept(s, q.mission.id, q.approaches[0]!.id); s = resolve(s, q.mission.complication?.choices[0]?.id).state; v = visitNow(s) }
    const play: StoryPlay = {...newPlay(), state: s}
    expect(focusOf(play)!.id).toBe(v.id); expect(giversOf(play, () => true).main).toBe(byOf(v)); expect(giversOf(play, () => true).main).not.toBe(byOf(nextMissions(s)[0]!.mission))
    const h = visitHeard(s); expect(h.flags[VISIT]).toBe(s.done.length); expect(h.flags[VISIT_OF]).toBe(v.id)
    const other = nextMissions(h).find(o => o.mission.kind === 'side' && !o.mission.prep && o.mission.id !== v!.id)
    if (other) { const day = h.day, x = accept(h, other.mission.id, other.approaches[0]!.id); expect(resolve(x, other.mission.complication?.choices[0]?.id).state.day, 'another small job is a day as always').not.toBe(day) }
  })

  it('a life laid again while somebody is walking puts them back on their own spot', () => {
    const lv = level('hapoel-tel-aviv'), run = startHood(lv), spot = lv.hood!.cast!.find(c => c.id === 'asaf')!, home = {x: spot.x, z: spot.z}
    let c: Comes | null = setOff(run, 'asaf'); expect(c).not.toBeNull()
    for (let i = 0; i < 40 && c; i++) c = comesStep(c, run, 1 / 30, true).c
    expect(Math.hypot(spot.x - home.x, spot.z - home.z)).toBeGreaterThan(0.5)
    putBack(c); expect({x: spot.x, z: spot.z}).toEqual(home)
  })

  it('the first time, his name and who he is are said once', () => {
    const c = meetCut('asaf', new Set(), {name: 'Asaf', role: castEntry('asaf')!.role})
    expect(c).toMatchObject({k: 'meet', who: 'asaf', name: 'Asaf'})
    expect(meetCut('asaf', new Set(['asaf']), {name: 'Asaf', role: 'x'})).toBeNull()
    expect(CAST_BOOK.length).toBeGreaterThan(40); expect(missionById('m11-wall')!.giver).not.toBe('asaf')
  })
})
