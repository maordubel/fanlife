/**
 * LIFE · MISSED IT and the choice after it (rule life-missed-it-and-retry).
 * Every mission has a fail kind as data; MISSED IT only where a match moment is the anchor; the decision is saved before
 * it is played, the save round-trips through storage, and Try again gives back exactly the life before (no second keep).
 */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {MISSIONS, accept, newLife, resolve} from '@/lib/life/hood/story/director'
import {CHALLENGES} from '@/lib/life/hood/story/challenge/table'
import {OF_A_YEAR} from '@/lib/life/hood/story/order'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {HOOD_WORDS} from '@/lib/life/hood/words'
import {WRITTEN_FAILS, carryOn, failOf, hasFail, missCard, missCardFor, missNow, witnessFlag} from '@/lib/life/hood/story/miss'
import {trackOfMission} from '@/lib/life/hood/story/tracks'
import {TRACK_RECORDS} from '@/lib/clubs/life/tracks'
import {parseSave, readSave, writeSave, type HoodSave, type Store} from '@/lib/life/hood/save'
import {reduce, initialShell, type Shell} from '@/lib/life/hood/shell'
import type {Challenge} from '@/lib/life/hood/story/challenge/table'

const canSlip = (c: Challenge) => c.kind === 'timed' || c.kind === 'sneak' || c.kind === 'carry' || c.kind === 'promise' || ('clock' in c && !!c.clock)
const memStore = (): Store => { const m = new Map<string, string>(); return {getItem: k => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: k => void m.delete(k)} }

describe('every mission has a fail kind, as data', () => {
  it('no mission without one, and no fail table row for a mission that does not exist', () => {
    for (const m of MISSIONS) expect(hasFail(m), m.id).toBe(true)
    const ids = new Set(MISSIONS.map(m => m.id))
    for (const id of Object.keys(WRITTEN_FAILS)) expect(ids.has(id), id).toBe(true)
  })
  it('MISSED IT only where a match moment is the anchor: a matchday mission on a dated night', () => {
    for (const m of MISSIONS) {
      if (failOf(m).kind !== 'missed-moment') continue
      expect(m.day, m.id).toBe('matchday')
      const t = trackOfMission(m.id)
      // the written life: a chapter the Fitter dates; a track station: its own recorded night
      if (t) expect(TRACK_RECORDS[m.id]?.night, m.id).toBeTruthy(); else expect(m.template, m.id).toBeTruthy()
    }
  })
  it('a mission that can be failed has a way that can slip, and words for its moment and its hint', () => {
    for (const m of MISSIONS) {
      const f = failOf(m)
      if (f.kind === 'none') continue
      expect(m.approaches.some(a => { const c = CHALLENGES[`${m.id}/${a.id}`]; return !!c && canSlip(c) }), m.id).toBe(true)
      expect(f.words in STORY_WORDS, f.words).toBe(true)
      expect(f.hint && f.hint in STORY_WORDS, f.hint).toBe(true)
    }
  })
  it('on a club track’s MISSED IT station, a way that helps somebody is never one that can be missed', () => {
    for (const m of MISSIONS) if (failOf(m).kind === 'missed-moment' && trackOfMission(m.id)) expect(m.approaches.filter(a => !CHALLENGES[`${m.id}/${a.id}`]).length + m.approaches.filter(a => CHALLENGES[`${m.id}/${a.id}`]?.kind === 'play').length, m.id).toBeGreaterThanOrEqual(1)
  })
})

describe('the card and the choice', () => {
  const big = MISSIONS.find(m => failOf(m).kind === 'missed-moment')!, soft = MISSIONS.find(m => failOf(m).kind === 'soft')!, none = MISSIONS.find(m => failOf(m).kind === 'none')!
  it('shows only after a slip, only for the decision that was saved, never for a mission that cannot be failed', () => {
    expect(missCardFor(big, {slip: true, snapFor: big.id})?.kind).toBe('missed-moment')
    expect(missCardFor(big, {slip: false, snapFor: big.id})).toBeNull()
    expect(missCardFor(big, {slip: true, snapFor: 'something-else'})).toBeNull()
    expect(missCardFor(none, {slip: true, snapFor: none.id})).toBeNull()
  })
  it('a soft slip is told as it happens; a night at the ground waits for its end', () => {
    const m = MISSIONS.find(x => x.id === 'six-short')!
    expect(missNow(m, {said: ['feel.n.late'], snapFor: m.id})?.kind).toBe('soft'); expect(missNow(m, {said: ['feel.n.warn'], snapFor: m.id})).toBeNull()
    expect(missNow(m, {said: ['feel.n.late'], snapFor: null})).toBeNull(); expect(missNow(big, {said: ['feel.n.late'], snapFor: big.id})).toBeNull()
    for (const x of MISSIONS) if (x.day === 'matchday') expect(missNow(x, {said: ['feel.n.late'], snapFor: x.id}), x.id).toBeNull()
    const host = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8'); expect(host).toContain('missNow(ms, {said: fe.notes.map(q => q.what)'); expect(host).toContain('held: !!actOpen.current')
  })
  it('the big word only on MISSED IT; two buttons, both with words', () => {
    expect(missCard(failOf(big)).big).toBe('hood.miss.big')
    expect(missCard(failOf(soft)).big).toBeNull()
    for (const k of ['hood.miss.big', 'hood.miss.retry', 'hood.miss.carry', 'hood.miss.kicker.big', 'hood.miss.kicker.soft', 'hood.miss.carried', 'hood.miss.label']) expect(k in HOOD_WORDS, k).toBe(true)
  })
  it('Carry on keeps the way he lived it', () => {
    expect(carryOn(big)).toEqual([{flag: witnessFlag(big.id), v: 'heard-outside'}])
    expect(carryOn(soft)).toEqual([{flag: witnessFlag(soft.id), v: 'late'}])
    expect(carryOn(none)).toEqual([])
  })
  it('the shell holds the card until a button is pressed (Escape does not dismiss it)', () => {
    let s: Shell = {...initialShell, screen: 'playing'}
    s = reduce(s, {t: 'missed'}); expect(s.screen).toBe('missed')
    expect(reduce(s, {t: 'esc'}).screen).toBe('missed')
    expect(reduce(s, {t: 'missedDone'}).screen).toBe('playing')
  })
})

describe('the snapshot round-trip', () => {
  const save = (state: ReturnType<typeof newLife>, x: number): HoodSave => ({v: 1, name: 'Rafi', job: 'idle', step: 0, got: [false, true], x, z: -4, t: 12, waypoint: null, wear: true, story: {state, plan: null, choice: null}, clock: 1020})
  it('a reload mid-decision resumes the same promise and the same keep', () => {
    const before = {...newLife(), money: 5, keeps: ['scarf'], done: ['open-radio', 'open-wall', 'first-noise', ...OF_A_YEAR], flags: {'story:done:open-radio': true, 'story:done:open-wall': true, 'story:done:first-noise': true, 'feel:promise': 'mate'}, bonds: {dad: 3}}
    const pre = save(before, 1.5)
    const opened = accept(before, 'six-short', 'crates')
    const live: HoodSave = {...save(opened, 9), job: 'active', story: {state: opened, plan: 'six-short/crates', choice: null}, miss: {mission: 'six-short', at: pre}}
    const store = memStore()
    expect(writeSave(store, 'celtic', live)).toBe(true)
    const back = readSave(store, 'celtic')!
    expect(back.miss?.mission).toBe('six-short')
    expect(back.miss?.at).toEqual(pre)
    expect(back.story?.state.open).toEqual({id: 'six-short', approach: 'crates'})
    // Try again: exactly the life before the decision — same keep, same money, same promise, same place, same hour
    const again = back.miss!.at
    expect(again.story!.state).toEqual(before)
    expect([again.x, again.z, again.clock]).toEqual([1.5, -4, 1020])
    expect(again.miss).toBeUndefined()
  })
  it('no second ticket or keep after trying again', () => {
    const before = {...newLife(), keeps: ['scarf'], done: ['open-radio', 'open-wall', 'first-noise', ...OF_A_YEAR], flags: {'story:done:open-radio': true, 'story:done:open-wall': true, 'story:done:first-noise': true}}
    const first = resolve(accept(before, 'six-short', 'crates')).state
    expect(first.keeps.filter(k => k === 'shirt')).toHaveLength(1)
    // he tried again from the snapshot: the state is the one before, and the same mission lands once
    const second = resolve(accept(before, 'six-short', 'bottles')).state
    expect(second.keeps.filter(k => k === 'shirt')).toHaveLength(1)
    expect(second.keeps).toEqual(first.keeps)
  })
  it('a garbled snapshot never breaks the save, and a snapshot never nests', () => {
    const raw = JSON.stringify({...save(newLife(), 0), miss: {mission: 'six-short', at: {...save(newLife(), 2), miss: {mission: 'x', at: save(newLife(), 3)}}}})
    const p = parseSave(raw)!
    expect(p.miss?.at.miss).toBeUndefined()
    expect(parseSave(JSON.stringify({...save(newLife(), 0), miss: {mission: 'Bad Id!', at: {}}}))!.miss).toBeUndefined()
  })
})
