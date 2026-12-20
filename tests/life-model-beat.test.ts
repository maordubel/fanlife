/**
 * LIFE · model-based story beat tests (fast-check, owner 20.12.2026). Generated sequences of double taps, Try again and
 * let-it-go on a story beat, run against the one story writer (story/play.ts: applyEffect, finishStory, the matchday
 * card's commit) and the save's snapshot before a decision (save.ts MissSnap).
 *
 * The beat commits once: however many taps, a chapter lands in `done` at most once, its keep is held at most once, its
 * money and its matchday card are written once; Try again puts back exactly the life from before the decision.
 */
import {describe, expect, it} from 'vitest'
import fc from 'fast-check'
import {loadClub} from '@/lib/clubs/resolver'
import {clubLife} from '@/lib/clubs/life/pack'
import {hoodLevel} from '@/lib/life/hood/level'
import {startHood, type HoodRun} from '@/lib/life/hood/run'
import {applyEffect, fastForward, finishStory, newPlay, storyLevel, type StoryLevel, type StoryPlay} from '@/lib/life/hood/story/play'
import {missionById, newLife, nextMissions} from '@/lib/life/hood/story/director'
import {mdFlag} from '@/lib/life/hood/story/matchday-card'
import {readSave, snapshot, writeSave, type Store} from '@/lib/life/hood/save'
import type {StoryState} from '@/lib/life/hood/story/types'

const RUNS = Number(process.env.LIFE_FC_RUNS ?? 60)
const mem = (): Store => { const m = new Map<string, string>(); return {getItem: k => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v) }, removeItem: k => { m.delete(k) }} }

/** a matchday chapter with a card (the-way-in), a quiet chapter that can be let go (the-empty-seat), a small job (six-short) */
const BEATS = ['the-way-in', 'the-empty-seat', 'six-short'] as const

/** every command checks the invariants after it runs */
abstract class Step implements fc.Command<Model, Real> {
  abstract check(m: Readonly<Model>): boolean
  abstract act(m: Model, r: Real): void
  run(m: Model, r: Real) { this.act(m, r); invariants(r) }
}

type Model = {open: boolean; landed: boolean; snap: boolean; skippable: boolean}
type Real = {id: string; run: HoodRun; sl: StoryLevel; play: StoryPlay; store: Store; before: StoryState; landedAs: StoryState | null; card: unknown}

const count = (s: StoryState, id: string) => s.done.filter(x => x === id).length
function invariants(r: Real) {
  const s = r.play.state
  expect(count(s, r.id)).toBeLessThanOrEqual(1)
  expect(new Set(s.keeps).size, 'a keep held twice').toBe(s.keeps.length)
  // once landed, the matchday card never changes
  if (r.card !== undefined) expect(s.flags[mdFlag(r.id)]).toBe(r.card)
}

/** he picks a way: the game saves the whole life first (MissSnap), then the chapter opens */
class Accept extends Step {
  constructor(readonly a: number, readonly taps: number) { super() }
  check(m: Readonly<Model>) { return !m.open && !m.landed }
  act(m: Model, r: Real) {
    const o = nextMissions(r.play.state).find(x => x.mission.id === r.id)!
    const way = o.approaches[this.a % o.approaches.length]!.id
    expect(writeSave(r.store, 'fc', snapshot(r.run, 'Fc', null, true, {state: r.play.state, plan: null, choice: null}))).toBe(true)
    m.snap = true
    for (let i = 0; i < this.taps; i++) r.play = applyEffect(r.run, r.sl, r.play, `story:accept:${r.id}:${way}`).play
    expect(r.play.plan).toBe(`${r.id}/${way}`)
    m.open = true
  }
  toString = () => `accept(${this.a})x${this.taps}`
}

/** the complication's answer, tapped once or several times (the last tap stands until the commit) */
class Answer extends Step {
  constructor(readonly c: number, readonly taps: number) { super() }
  check(m: Readonly<Model>) { return m.open }
  act(_m: Model, r: Real) {
    const ch = missionById(r.id)!.complication?.choices
    if (!ch?.length) return
    for (let i = 0; i < this.taps; i++) r.play = applyEffect(r.run, r.sl, r.play, `story:answer:${ch[(this.c + i) % ch.length]!.id}`).play
  }
  toString = () => `answer(${this.c})x${this.taps}`
}

/** the beat's button, tapped 1 to 4 times in one frame: one landing, the other taps find nothing open */
class Commit extends Step {
  constructor(readonly taps: number) { super() }
  check() { return true }
  act(m: Model, r: Real) {
    for (let i = 0; i < this.taps; i++) {
      const before = r.play
      try {
        r.play = finishStory(r.run, r.sl, r.play).play
        expect(m.open, 'a commit landed with nothing open').toBe(true)
        m.open = false; m.landed = true; r.landedAs = r.play.state
        if (r.card === undefined && r.play.state.flags[mdFlag(r.id)] !== undefined) r.card = r.play.state.flags[mdFlag(r.id)]
      } catch (e) {
        expect(String(e)).toContain('STORY_NOTHING_OPEN')
        expect(r.play).toBe(before)
      }
    }
    // landed means landed once: in `done` once (or, for the week's work, one more time done)
    if (m.landed) expect(missionById(r.id)!.kind === 'standing' ? (r.play.state.times[r.id] ?? 0) - (r.before.times[r.id] ?? 0) : count(r.play.state, r.id)).toBe(1)
  }
  toString = () => `commit x${this.taps}`
}

/** TRY AGAIN: the life from before the decision comes back from the save, exactly */
class Retry extends Step {
  check(m: Readonly<Model>) { return m.snap }
  act(m: Model, r: Real) {
    const s = readSave(r.store, 'fc')!
    r.play = newPlay(s.story!.state)
    expect(r.play.state).toEqual(r.before)
    m.open = false; m.landed = false; r.landedAs = null; r.card = undefined
  }
  toString = () => 'retry'
}

/** let a quiet chapter go, tapped 1 to 3 times, then the host lands it on its next tick */
class Skip extends Step {
  constructor(readonly taps: number) { super() }
  check(m: Readonly<Model>) { return m.skippable && !m.open && !m.landed }
  act(m: Model, r: Real) {
    expect(writeSave(r.store, 'fc', snapshot(r.run, 'Fc', null, true, {state: r.play.state, plan: null, choice: null}))).toBe(true)
    m.snap = true
    for (let i = 0; i < this.taps; i++) r.play = applyEffect(r.run, r.sl, r.play, `story:skip:${r.id}`).play
    expect(r.play.plan).toBe(`${r.id}/skip`)
    m.open = true
  }
  toString = () => `skip x${this.taps}`
}

describe('LIFE story beats, model-based (fast-check)', async () => {
  const club = (await loadClub('olympiacos'))!, pack = clubLife(club.data)
  const base = hoodLevel({id: 'olympiacos', skin: pack.skin, cast: pack.cast}, 1)
  const starts = BEATS.map(id => ({id, state: fastForward(newLife(), id)})), sl = storyLevel(base)
  it('every beat is offered where the sequences start', () => {
    for (const s of starts) expect(nextMissions(s.state).some(o => o.mission.id === s.id), s.id).toBe(true)
  })
  it('double taps, Try again and let it go: the beat commits once', () => {
    const cmds = [
      fc.tuple(fc.nat(5), fc.integer({min: 1, max: 3})).map(([a, t]) => new Accept(a, t)),
      fc.tuple(fc.nat(5), fc.integer({min: 1, max: 3})).map(([c, t]) => new Answer(c, t)),
      fc.integer({min: 1, max: 4}).map(t => new Commit(t)),
      fc.constant(new Retry()),
      fc.integer({min: 1, max: 3}).map(t => new Skip(t)),
    ]
    fc.assert(fc.property(fc.constantFrom(...starts), fc.commands(cmds, {maxCommands: 20, size: 'max'}), (start, seq) => {
      // the story level is built once (it is the slow part); each sequence gets its own run on it
      const run = startHood(sl.level)
      const real: Real = {id: start.id, run, sl, play: newPlay(start.state), store: mem(), before: start.state, landedAs: null, card: undefined}
      const model: Model = {open: false, landed: false, snap: false, skippable: !!missionById(start.id)!.quiet}
      fc.modelRun(() => ({model, real}), seq)
    }), {numRuns: RUNS})
  })
})
