/**
 * LIFE · the pace pass (lib/life/hood/story/pace.ts; owner, 20.12.2026: activity almost all the time, far less walking and
 * far less dialogue, nothing of the canon lost). Every way of the assembled life is paced once: no walk that leads only to
 * another walk, no two lines in a row to one person, no extra line before the chapter's own last word; a line that opens
 * its own game, every fetch, every effect, challenge, choice and converge stay; the pilots keep their steps.
 */
import {describe, expect, it} from 'vitest'
import {LIFE_MISSIONS, paceKeep, paceHold, challengePlace} from '@/lib/life/hood/story/stages'
import {deepCut, PACE_KEEP, pacedSteps, writtenSteps, layoutOf, mapStep, savedLayout, PACE_LAYOUT, FIRST_PASS_AT, lineHolds, PERSON_PLACE} from '@/lib/life/hood/story/pace'
import {LINE_HOLDS} from '@/lib/life/hood/story/pace-lines'
import {challengeFor} from '@/lib/life/hood/story/challenge/table'
import {paceLines} from '../scripts/life/story/pace-lines'
import {hallVisit} from '@/lib/life/hood/places/hallStory'
import {loadStep} from '@/lib/life/hood/matchday'
import {HAPOEL_TA} from '@/lib/life/hood/story/tracks/hapoel-tel-aviv'
import {trackMissions} from '@/lib/life/hood/story/tracks/build'
import {stepsOf} from '@/lib/life/hood/story/director'
import {CUT_MIN} from '@/lib/life/hood/cut'
import type {StoryStep} from '@/lib/life/hood/story/types'

const t = (who: string, say = `s.${who}`): StoryStep => ({do: 'talk', who, say} as StoryStep)
const r = (at: string): StoryStep => ({do: 'reach', at} as StoryStep)
const c = (at: string): StoryStep => ({do: 'collect', at, item: 'bag'} as StoryStep)

describe('the pass', () => {
  it('cuts the road, keeps the stop', () => {
    expect(pacedSteps([r('pitch'), r('ground'), t('mate')], 'dad')).toEqual([r('ground'), t('mate')])
    expect(pacedSteps([c('kiosk'), r('corner'), r('home')], 'dad')).toEqual([c('kiosk'), r('home')])
    expect(pacedSteps([c('kiosk'), c('home')], null)).toEqual([c('kiosk'), c('home')])
  })
  it('one conversation is one line; the chapter’s last word is not said twice', () => {
    expect(pacedSteps([t('dad', 'a'), t('dad', 'b')], 'mate')).toEqual([t('dad', 'b')])
    expect(pacedSteps([c('kiosk'), t('kiosk')], 'kiosk')).toEqual([c('kiosk')])
    expect(pacedSteps([t('kiosk')], 'kiosk')).toEqual([t('kiosk')])
    // a line that opens a game is the game
    expect(pacedSteps([c('kiosk'), t('kiosk', 'game')], 'kiosk', i => i === 1)).toEqual([c('kiosk'), t('kiosk', 'game')])
    // the step a way's game opens after stays, walk or not
    expect(pacedSteps([r('school'), c('school'), r('pitch')], null, i => i === 0)).toEqual([r('school'), c('school'), r('pitch')])
  })
  it('past childhood, a walk that is not a game’s step is travel; a fetch, a line and the game’s step stay; a way is never empty', () => {
    expect(pacedSteps([r('corner'), t('mate')], 'dad', undefined, true)).toEqual([t('mate')])
    expect(pacedSteps([t('mate'), r('ground')], 'dad', undefined, true)).toEqual([t('mate')])
    expect(pacedSteps([c('kiosk'), r('home')], 'dad', undefined, true)).toEqual([c('kiosk')])
    expect(pacedSteps([r('pitch'), r('pitch')], null, undefined, true)).toEqual([r('pitch')])
    expect(pacedSteps([r('school'), t('mate')], 'dad', i => i === 0, true)).toEqual([r('school'), t('mate')])
    // childhood keeps the walk before a line
    expect(pacedSteps([r('corner'), t('mate')], 'dad')).toEqual([r('corner'), t('mate')])
  })
})

describe('the walks the words hold (lineHolds)', () => {
  const m = {id: 'x', place: 'pitch', converge: t('kiosk', 'end')} as const
  const words = (label: string, lines: Record<string, string> = {}) => (k: string) => k === 'story.m.x.a.w' ? label : lines[k]
  it('a walk the label or the next line points at stays when the next step is elsewhere; not when it is at that place', () => {
    expect(lineHolds(m, {id: 'w'}, [r('ground'), t('neighbour', 'a')], words('Go and listen from the far row', {a: 'From here you can hear who’s late.'}))).toEqual([0])
    expect(lineHolds(m, {id: 'w'}, [r('ground'), t('mate', 'a')], words('Take the top rope'))).toEqual([0])
    expect(lineHolds(m, {id: 'w'}, [r('corner'), t('dad', 'a')], words('Help him', {a: 'Not ahead. Not behind. Here.'}))).toEqual([0])
    // the mate stands on the corner: the walk to the corner is the walk to him
    expect(lineHolds(m, {id: 'w'}, [r('corner'), t('mate', 'a')], words('Wait at the corner', {a: 'Here.'}))).toEqual([])
    // no word of a place: travel
    expect(lineHolds(m, {id: 'w'}, [r('ground'), t('neighbour', 'a')], words('Bring a flask', {a: 'That joke’s ours.'}))).toEqual([])
    // the mission's words hold a walk only by naming its place or a route, never by a move or a pointer
    const told = (o: Record<string, string>) => (k: string) => k === 'story.m.x.a.w' ? 'Do it' : o[k.replace('story.m.x.', '')]
    expect(lineHolds(m, {id: 'w'}, [c('home'), r('ground'), t('neighbour', 'a')], told({offer: 'The car park behind the ground is empty.'}))).toEqual([1])
    expect(lineHolds(m, {id: 'w'}, [c('home'), r('ground'), t('neighbour', 'a')], told({offer: 'Go on, walk it. Here.'}))).toEqual([])
    // a line before the walk that sends him there
    expect(lineHolds(m, {id: 'w'}, [t('mate', 'a'), r('school')], words('Be the decoy', {a: 'Then walk slowly the other way.'}))).toEqual([1])
  })
})

describe('the paced life', () => {
  const live = LIFE_MISSIONS.filter(m => !PACE_KEEP(m.id))
  it('every way of the life is already paced, and still has something to do', () => {
    for (const m of live) { const end = m.converge.do === 'talk' ? m.converge.who : null
      // the pass, run again on the way as written (keep and hold count in the way as written), gives the way as it is
      const as = {...m, approaches: m.approaches.map(x => ({...x, steps: [...writtenSteps(x)]}))}
      for (const a of m.approaches) { const aw = as.approaches.find(x => x.id === a.id)!
        expect(pacedSteps(aw.steps, end, paceKeep(as, aw), deepCut(m), paceHold(as, aw)), `${m.id}/${a.id}`).toEqual(a.steps)
        expect(a.steps.length, `${m.id}/${a.id}`).toBeGreaterThan(0)
        // (a way that stays where it is ends on its own last step: no-ticket's radio, on the kiosk's crate)
        expect(stepsOf(m, a.id).at(-1)).toEqual(a.stays ? a.steps.at(-1) : m.converge)
      } }
  })
  it('the whole life, measured: walks 1200 → 1181 (20.12) → 1020 (the deep cut, −14%: every game’s place, hall and spoken-of walk kept), lines 850 → 683, on 1111 ways', () => {
    const ways = live.flatMap(m => m.approaches), legs = ways.flatMap(a => a.steps.filter(s => s.do !== 'talk')).length, lines = ways.flatMap(a => a.steps.filter(s => s.do === 'talk')).length
    expect(legs).toBeLessThanOrEqual(1020)
    expect(lines / ways.length).toBeLessThanOrEqual(0.62)
    expect(lines).toBeLessThan(legs)
  })
  it('the deep cut never takes a fetch, a line that opens a game, or the step a way’s game opens on', () => {
    for (const m of live) for (const a of m.approaches) {
      const as = {...m, approaches: m.approaches.map(x => ({...x, steps: [...writtenSteps(x)]}))}
      const was = writtenSteps(a), k = paceKeep(as, as.approaches.find(x => x.id === a.id)!)
      const now = a.steps.filter(s => s.do === 'collect').length
      expect(now, `${m.id}/${a.id} fetches`).toBe(was.filter(s => s.do === 'collect').length)
      was.forEach((s, i) => { if (k(i)) expect(a.steps, `${m.id}/${a.id} step ${i}`).toContainEqual(s) })
    }
  })
  // the way as written, with its mission's other ways as written (wayAct and the challenge read the mission)
  const asWritten = (m: (typeof LIFE_MISSIONS)[number]) => ({...m, approaches: m.approaches.map(x => ({...x, steps: [...writtenSteps(x)]}))})
  // every PLAY (a PACE too: it ends only when he reaches its place, playGlass.ts → glassStep), SNEAK, SPEND, BARGAIN
  const placeOf = (m: (typeof LIFE_MISSIONS)[number], a: {id: string}): string | null => { const c = challengeFor(m, a.id)
    return !c ? null : c.kind === 'sneak' || c.kind === 'spend' || c.kind === 'bargain' || c.kind === 'play' ? c.at : null }
  it('challengePlace is the place every PLAY (a PACE included), SNEAK, SPEND and BARGAIN is bound to', () => {
    for (const m of LIFE_MISSIONS) for (const a of m.approaches) expect(challengePlace(m, a.id), `${m.id}/${a.id}`).toBe(placeOf(m, a))
  })
  it('a game bound to a place (PLAY, PACE, SNEAK, SPEND, BARGAIN) still has its place on the way, or as the end', () => {
    let n = 0
    for (const m of LIFE_MISSIONS) for (const a of m.approaches) { const at = placeOf(m, a); if (!at) continue
      const was = writtenSteps(a).some(s => s.do !== 'talk' && s.at === at)
      if (!was) continue
      n++
      const on = a.steps.some(s => s.do !== 'talk' && s.at === at) || (m.converge.do !== 'talk' && m.converge.at === at)
      expect(on, `${m.id}/${a.id} at ${at}`).toBe(true) }
    expect(n).toBeGreaterThan(20)
    for (const [id, way, at] of [['the-wall', 'kick-first', 'pitch'], ['know-in-time', 'phone-box', 'corner'], ['the-end', 'paint-night', 'pitch'], ['their-banner', 'the-storeroom', 'corner']] as const) {
      const m = LIFE_MISSIONS.find(x => x.id === id)!, a = m.approaches.find(x => x.id === way)!
      expect(a.steps.some(s => s.do !== 'talk' && s.at === at), `${id}/${way}`).toBe(true) }
  })
  it('a hall visit (reach school in the hall and founding chapters: the hall door) is never cut', () => {
    let n = 0
    for (const m of LIFE_MISSIONS.filter(x => hallVisit(x.id))) for (const a of m.approaches) {
      const was = writtenSteps(a).filter(s => s.do === 'reach' && s.at === 'school').length
      n += was
      expect(a.steps.filter(s => s.do === 'reach' && s.at === 'school').length, `${m.id}/${a.id}`).toBe(was) }
    expect(n).toBeGreaterThan(5)
    for (const k of ['hall-last-hands/the-row', 'hall-last-hands/the-key', 'hall-sixteen/the-table', 'hall-sixteen/the-week', 'found-morning/chairs', 'found-yeses/the-table', 'found-whistle/the-team-sheet', 'found-whistle/turn-the-key']) {
      const [id, way] = k.split('/'), a = LIFE_MISSIONS.find(x => x.id === id)?.approaches.find(x => x.id === way)
      expect(a?.steps.some(s => s.do === 'reach' && s.at === 'school'), k).toBe(true) }
  })
  it('a walk a line speaks of is kept: the walks are generated from the words, and every one is still on its way', () => {
    expect(LINE_HOLDS).toEqual(paceLines())
    for (const [k, ix] of Object.entries(LINE_HOLDS)) { const [id, way] = k.split('/'), a = LIFE_MISSIONS.find(x => x.id === id)!.approaches.find(x => x.id === way)!
      for (const i of ix) expect(layoutOf(a).now, `${k} step ${i}`).toContain(i) }
    // the two the review named: "Wrong gate, son" keeps the walk to the ground (since 22.12.2026 every way of the promise
    // ends at the ground, so the walk is its last step); "walk slowly the other way" keeps its walk
    const way = (id: string, w: string) => LIFE_MISSIONS.find(x => x.id === id)!.approaches.find(x => x.id === w)!
    expect(LIFE_MISSIONS.find(x => x.id === 'the-promise')!.converge).toEqual({do: 'reach', at: 'ground'})
    expect(way('the-promise', 'both-halves').steps.at(-1)).toEqual({do: 'talk', who: 'neighbour', say: 'story.s.heist.the-promise.road'})
    expect(way('their-banner', 'the-decoy').steps).toContainEqual({do: 'reach', at: 'school'})
  })
  it('a PACE runs to its place: the place is a step after the last line to the one he walks with (challenge/run.ts → paceAfter; the last away day: the hand Dad takes, then the station)', () => {
    let n = 0
    for (const m of live) for (const a of m.approaches) { const c = challengeFor(m, a.id); if (c?.kind !== 'play' || c.skill !== 'pace') continue
      if (!writtenSteps(a).some(s => s.do !== 'talk' && s.at === c.at)) continue
      n++
      const from = a.steps.map(s => s.do === 'talk' && s.who === c.who).lastIndexOf(true)
      expect(a.steps.slice(from + 1).some(s => s.do !== 'talk' && s.at === c.at) || (m.converge.do !== 'talk' && m.converge.at === c.at), `${m.id}/${a.id} at ${c.at}`).toBe(true) }
    expect(n).toBeGreaterThan(0)
    const away = LIFE_MISSIONS.find(x => x.id === 'last-away')!
    expect(away.approaches.map(a => a.id)).toEqual(['hand', 'his-pace', 'the-young-one'])
    for (const a of away.approaches) expect(a.steps, `last-away/${a.id}`).toContainEqual({do: 'reach', at: 'station'})
    expect(away.approaches[0]!.steps).toEqual([{do: 'talk', who: 'dad', say: 'story.s.last-away.hand'}, {do: 'reach', at: 'station'}])
  })
  it('a walk the label or the next line points at is kept when the next step is somewhere else (review of #877, B2)', () => {
    const named: readonly (readonly [string, string])[] = [
      ['m22-dads-pace/wait', 'corner'], ['arc-a-drum/far-row', 'ground'], ['m14-two-jobs/rail', 'ground'], ['m16-twenty-seconds/mic', 'ground'],
      ['m09-wind/rope', 'ground'], ['badge-yellow-lid/child-height', 'ground'], ['display-one-letter/from-the-back', 'ground'],
      ['home-the-seat/move-a-step', 'ground'], ['press-shorter/the-breath', 'school'], ['bio-music/soundcheck', 'school'], ['f23-not-kept/alone', 'corner']]
    for (const [k, at] of named) { const [id, way] = k.split('/'), a = LIFE_MISSIONS.find(x => x.id === id)?.approaches.find(x => x.id === way)
      expect(a, k).toBeDefined()
      expect(a!.steps, k).toContainEqual({do: 'reach', at}) }
    // the mission's own words name the place (review of #877, B3): the driving chain goes where its title, offer and done say
    const at = (k: string) => { const [id, way] = k.split('/'); return LIFE_MISSIONS.find(x => x.id === id)!.approaches.find(x => x.id === way)!.steps }
    expect(at('drive-car-park/the-manual'), 'the car park behind the ground').toContainEqual({do: 'reach', at: 'ground'})
    expect(at('drive-the-street/the-mirror'), 'you saw the kiosk from the road').toContainEqual({do: 'reach', at: 'kiosk'})
    expect(at('drive-the-lights/three-junctions').filter(s => s.do === 'reach'), 'three junctions, then home').toEqual([{do: 'reach', at: 'corner'}, {do: 'reach', at: 'school'}])
    expect(at('f09-place/split'), 'a place on the terrace').toContainEqual({do: 'reach', at: 'ground'})
    // across the life: every walk the deep cut takes (that the first pass kept) leaves the way at the same place, or no line
    // around it (the label, the line before, the line(s) after) speaks of a place; ~86 ways still lose a walk elsewhere
    const placeAt = (s: StoryStep) => s.do === 'talk' ? PERSON_PLACE[s.who] : s.at
    let elsewhere = 0
    for (const m of live) { if (!deepCut(m)) continue
      for (const a of m.approaches) { const w = writtenSteps(a), l = layoutOf(a)
        if (l.first.some(i => { const s = w[i]!; if (s.do !== 'reach' || l.now.includes(i)) return false
          const nx = l.now.find(x => x > i); return placeAt(nx === undefined ? m.converge : w[nx]!) !== s.at })) elsewhere++ } }
    expect(elsewhere).toBeLessThanOrEqual(86)
  })
  it('a save written in an older step layout comes back on the same step of the way as it is now', () => {
    expect(savedLayout({pace: PACE_LAYOUT})).toBe('now')
    expect(savedLayout({at: FIRST_PASS_AT + 1})).toBe('first')
    expect(savedLayout({at: FIRST_PASS_AT - 1})).toBe('written')
    expect(savedLayout({})).toBe('written')
    let moved = 0
    for (const m of LIFE_MISSIONS) for (const a of m.approaches) { const l = layoutOf(a), w = writtenSteps(a)
      // every step of the way as it is now is found again from the written way and from the first pass's way
      l.now.forEach((wi, q) => { expect(mapStep(a, 'written', wi), `${m.id}/${a.id}`).toBe(q); const f = l.first.indexOf(wi); if (f >= 0) expect(mapStep(a, 'first', f)).toBe(q) })
      // a step that was cut lands on the next step still on the way (never past it), the end keeps its distance
      w.forEach((_, wi) => { const q = mapStep(a, 'written', wi); expect(q).toBe(l.now.findIndex(x => x >= wi) === -1 ? l.now.length : l.now.findIndex(x => x >= wi)); if (!l.now.includes(wi)) moved++ })
      expect(mapStep(a, 'written', w.length)).toBe(l.now.length); expect(mapStep(a, 'written', w.length + 1)).toBe(l.now.length + 1)
      expect(mapStep(a, 'now', 3)).toBe(3) }
    expect(moved).toBeGreaterThan(100)
    // through loadStep: the job starts at step 10 of the level
    const m = LIFE_MISSIONS.find(x => x.id === 'the-promise')!, a = m.approaches.find(x => x.id === 'the-final')!, l = layoutOf(a)
    expect(loadStep(10 + writtenSteps(a).length, 10, l.now.length + 1, k => mapStep(a, 'written', k))).toBe(10 + l.now.length)
    expect(loadStep(5, 10, 3, k => mapStep(a, 'written', k))).toBe(10)
  })
  it('Pilot A (the-way-in), Pilots B and C and every hta-* station keep their steps exactly as written', () => {
    const kept = LIFE_MISSIONS.filter(m => PACE_KEEP(m.id))
    expect(kept.map(m => m.id)).toEqual(expect.arrayContaining(['the-way-in', 'hta-how-many', 'hta-two-gates']))
    expect(kept.filter(m => m.id.startsWith('hta-')).length).toBeGreaterThanOrEqual(7)
    for (const m of kept) for (const a of m.approaches) expect(a.steps, `${m.id}/${a.id}`).toEqual(writtenSteps(a))
    // and against the source itself: THE WORKER's Hapoel track built afresh from its stations
    const fresh = new Map(trackMissions(HAPOEL_TA).map(m => [m.id, m]))
    for (const m of kept.filter(x => fresh.has(x.id))) expect(m.approaches.map(a => [a.id, a.steps]), m.id).toEqual(fresh.get(m.id)!.approaches.map(a => [a.id, a.steps]))
    const wayIn = kept.find(m => m.id === 'the-way-in')!
    expect(wayIn.approaches.some(a => a.steps.length >= 3)).toBe(true)
  })
  it('a long walk is a cut from 40 units', () => { expect(CUT_MIN).toBe(40) })
})
