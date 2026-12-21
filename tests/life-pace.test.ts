/**
 * LIFE · the pace pass (lib/life/hood/story/pace.ts; owner, 20.12.2026: activity almost all the time, far less walking and
 * far less dialogue, nothing of the canon lost). Every way of the assembled life is paced once: no walk that leads only to
 * another walk, no two lines in a row to one person, no extra line before the chapter's own last word; a line that opens
 * its own game, every fetch, every effect, challenge, choice and converge stay; the pilots keep their steps.
 */
import {describe, expect, it} from 'vitest'
import {LIFE_MISSIONS, paceKeep, paceHold} from '@/lib/life/hood/story/stages'
import {deepCut, PACE_KEEP, pacedSteps, writtenSteps, layoutOf, mapStep, savedLayout, PACE_LAYOUT, FIRST_PASS_AT, lineHolds} from '@/lib/life/hood/story/pace'
import {LINE_HOLDS} from '@/lib/life/hood/story/pace-lines'
import {challengeFor} from '@/lib/life/hood/story/challenge/table'
import {hallVisit} from '@/lib/life/hood/places/hallStory'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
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

describe('the paced life', () => {
  const live = LIFE_MISSIONS.filter(m => !PACE_KEEP(m.id))
  it('every way of the life is already paced, and still has something to do', () => {
    for (const m of live) { const end = m.converge.do === 'talk' ? m.converge.who : null
      for (const a of m.approaches) {
        expect(pacedSteps(a.steps, end, paceKeep(m, a), deepCut(m), paceHold(m, a)), `${m.id}/${a.id}`).toEqual(a.steps)
        expect(a.steps.length, `${m.id}/${a.id}`).toBeGreaterThan(0)
        expect(stepsOf(m, a.id).at(-1)).toEqual(m.converge)
      } }
  })
  it('the whole life, measured: walks 1200 → 1181 (20.12) → 948 (the deep cut, −20%: every game, hall and spoken-of walk kept), lines 850 → 683, on 1111 ways', () => {
    const ways = live.flatMap(m => m.approaches), legs = ways.flatMap(a => a.steps.filter(s => s.do !== 'talk')).length, lines = ways.flatMap(a => a.steps.filter(s => s.do === 'talk')).length
    expect(legs).toBeLessThanOrEqual(Math.floor(1181 * 0.81))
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
  const placeOf = (m: (typeof LIFE_MISSIONS)[number], a: {id: string}): string | null => { const c = challengeFor(m, a.id)
    return !c ? null : c.kind === 'sneak' || c.kind === 'spend' || c.kind === 'bargain' ? c.at : c.kind === 'play' && c.skill !== 'pace' ? c.at : null }
  it('a game bound to a place (PLAY but a pace, SNEAK, SPEND, BARGAIN) still has its place on the way, or as the end', () => {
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
    const fresh: Record<string, number[]> = {}
    for (const m of LIFE_MISSIONS) { if (PACE_KEEP(m.id) || !deepCut(m)) continue
      for (const a of m.approaches) { const h = lineHolds(m, a, writtenSteps(a), k => STORY_WORDS[k]); if (h.length) fresh[`${m.id}/${a.id}`] = h } }
    expect(LINE_HOLDS).toEqual(fresh)
    for (const [k, ix] of Object.entries(LINE_HOLDS)) { const [id, way] = k.split('/'), a = LIFE_MISSIONS.find(x => x.id === id)!.approaches.find(x => x.id === way)!
      for (const i of ix) expect(layoutOf(a).now, `${k} step ${i}`).toContain(i) }
    // the two the review named: "Wrong gate, son" keeps the walk to the ground; "walk slowly the other way" keeps its walk
    const way = (id: string, w: string) => LIFE_MISSIONS.find(x => x.id === id)!.approaches.find(x => x.id === w)!
    expect(way('the-promise', 'both-halves').steps).toContainEqual({do: 'reach', at: 'ground'})
    expect(way('their-banner', 'the-decoy').steps).toContainEqual({do: 'reach', at: 'school'})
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
