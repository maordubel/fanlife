/**
 * LIFE · the hood — the big night is a heist (story round 1.12.2026, `lib/life/hood/story/heist.ts`).
 * Every big night: the word in the street, a kitchen table with three questions, three prep missions reachable from it
 * (any order, two always-open ways, one last step; one of them, the lead, is the step the night waits for, the other two
 * are errands that never block it), a road hitch with a person at its centre, a version for every way it
 * can go short, and a Monday talk of two answers. Nothing in them carries a score.
 */
import {describe, expect, it} from 'vitest'
import {accept, ahead, applyEffects, missionById, MISSIONS, newLife, nextMissions, resolve} from '@/lib/life/hood/story/director'
import {HEISTS, LEAD, NEEDS, leadOf, tableWho, tableView, isMonday, VERSIONS, VERSION_HOW, heistBeat, mondayId, prepId, streetAfter, tableFlag, versionOf, versionsFor, wasOf, wordFlag} from '@/lib/life/hood/story/heist'
import {fastForward, storyTalk, newPlay} from '@/lib/life/hood/story/play'
import {STORY_WORDS as WORDS} from '@/lib/life/hood/story/words'
import {HEIST_WORDS} from '@/lib/life/hood/story/heist-words'
import type {StoryState} from '@/lib/life/hood/story/types'

const SEASONS_1_2 = ['the-way-in', 'no-ticket', 'first-away', 'too-dear', 'the-end']
/** walked up to the eve of a big night: the director's own fast-forward, nothing faked */
const at = (night: string): StoryState => fastForward(newLife(), night)
/** the week of a big night, before anything is done in it: the night ahead, its lead offered, the table not sat at */
const eve = (night: string): StoryState => fastForward(newLife(), prepId(night, leadOf(night)))
const sit = (s: StoryState, night: string): StoryState => ({...s, flags: {...s.flags, [wordFlag(night)]: true, [tableFlag(night)]: true}})
/** a mission played through by its first open way */
const play = (s: StoryState, id: string, way?: string): StoryState => {
  const o = nextMissions(s).find(x => x.mission.id === id)
  expect(o, `${id} is offered`).toBeTruthy()
  return resolve(accept(s, id, way ?? o!.approaches[0]!.id)).state
}

describe('the big night is a heist', () => {
  it('covers the big nights of seasons one and two, each a main chapter on a night template', () => {
    for (const id of SEASONS_1_2) expect(HEISTS.some(h => h.night === id), id).toBe(true)
    for (const h of HEISTS) { const m = missionById(h.night)!; expect(m.kind, h.night).toBe('main'); expect(m.template, h.night).toBeTruthy() }
  })

  it('every big night has its word in the street, then the kitchen table with three questions', () => {
    for (const h of HEISTS) {
      expect(WORDS[`story.heist.${h.night}.word`], h.night).toBeTruthy()
      const s = at(h.night)
      expect(ahead(s).map(m => m.id)).toContain(h.night)
      expect(heistBeat(s, ahead(s), h.word)).toEqual({night: h.night, what: 'word'})
      const word = storyTalk(newPlay(s), h.word)
      expect(word.nodes[word.start]!.line).toBe(`story.heist.${h.night}.word`)
      const heard = applyEffects(s, [{flag: wordFlag(h.night)}]).state
      const table = storyTalk(newPlay(heard), tableWho(missionById(h.night)!.age)), node = table.nodes[table.start]!
      expect(node.line).toBe('story.heist.table')
      expect(node.choices!.filter(c => c.effect === `story:heist:${h.night}:table`).map(c => c.key)).toEqual(NEEDS.map(n => `story.heist.q.${n}`))
    }
  })

  it('the table opens three prep missions in the street, in any order, each with two always-open ways ending at the table', () => {
    for (const h of HEISTS) {
      const night = missionById(h.night)!
      const before = eve(h.night)
      // before the table only the lead is there (a life that never sits at it still lives the night); the night waits for it
      for (const n of NEEDS) expect(nextMissions(before).some(o => o.mission.id === prepId(h.night, n)), `${h.night} ${n} before the table`).toBe(n === leadOf(h.night))
      expect(nextMissions(before).some(o => o.mission.id === h.night), `${h.night} waits for its lead`).toBe(false)
      const s = sit(before, h.night)
      for (const n of NEEDS) {
        const p = missionById(prepId(h.night, n))!
        expect(p.kind).toBe('side'); expect(p.template).toBe(night.template); expect(p.prep).toBe(h.night)
        expect(p.approaches.filter(a => !a.needs).length, p.id).toBeGreaterThanOrEqual(2)
        expect(p.converge).toEqual({do: 'reach', at: 'home'})
        expect(nextMissions(s).some(o => o.mission.id === p.id), p.id).toBe(true)
        for (const k of ['title', 'offer', 'again', 'done', 'aftermath', ...p.approaches.map(a => `a.${a.id}`)]) expect(WORDS[`story.m.${p.id}.${k}`], `${p.id}.${k}`).toBeTruthy()
      }
      // any order, and the week does not move on under him
      let t = s
      for (const n of [...NEEDS].reverse()) { const day = t.day; t = play(t, prepId(h.night, n)); expect(t.day).toBe(day) }
      expect(versionOf(t, h.night)).toBe('inside')
    }
  })

  it('every big night has a road: one hitch, a person at its centre, before the last step', () => {
    for (const h of HEISTS) {
      const m = missionById(h.night)!
      expect(WORDS[`story.s.heist.${h.night}.road`], h.night).toBeTruthy()
      // (a way that stays where it is meets the road first: no-ticket's radio ends on the kiosk's crate, not on the road)
      for (const a of m.approaches) expect(a.steps[a.stays ? 0 : a.steps.length - 1], `${h.night}.${a.id}`).toEqual({do: 'talk', who: h.hitch, say: `story.s.heist.${h.night}.road`})
    }
  })

  it('nothing fails: no money, no ride, a shift — each a whole night with its own way of knowing and its own stub', () => {
    expect(VERSION_HOW).toEqual({inside: 'seen', gate: 'heard', radio: 'radio', witness: 'work'})
    for (const v of VERSIONS) for (const k of [`story.heist.was.${v}`, `story.heist.stub.${v}`, `story.heist.street.${v}`]) expect(WORDS[k], k).toBeTruthy()
    for (const h of HEISTS) {
      const s = sit(eve(h.night), h.night)
      // (before anything is done the table reads short of everything; the night itself waits for its lead: rule life-matchday-day B)
      // (a night whose ticket is already his never leaves him outside the wall: with nobody asked yet it reads the radio)
      expect(versionOf(s, h.night), 'no money: the gate').toBe(h.ticket ? 'radio' : 'gate')
      const paid = play(s, prepId(h.night, 'money'), 'coupon')
      expect(versionOf(paid, h.night), 'no ride: the radio').toBe('radio')
      const shift = play(s, prepId(h.night, 'money'), 'shift')
      expect(versionOf(play(shift, prepId(h.night, 'people')), h.night), 'on shift: the witness').toBe('witness')
      // the night lands the version he prepared, and how he knew it (the lead done first, by the night's own fast-forward)
      const ready = leadOf(h.night) === 'people' ? play(play(s, prepId(h.night, 'money'), 'coupon'), prepId(h.night, 'people')) : paid
      const night = fastForward(ready, h.night), o = nextMissions(night).find(x => x.mission.id === h.night)
      if (!o) continue
      const after = resolve(accept(night, h.night, o.approaches[0]!.id)).state
      const want = leadOf(h.night) === 'people' ? 'inside' : 'radio'
      expect(wasOf(after.flags, h.night), h.night).toBe(want)
      expect(after.flags[`stand:goal:${h.night}`], h.night).toBe(VERSION_HOW[want])
    }
    // a life that never sat at the table lives the night as before
    expect(versionOf(at('the-way-in'), 'the-way-in')).toBeNull()
  })

  it('a night whose ticket is already his is lived inside, whatever he earned: his first match is never a wall', () => {
    expect(HEISTS.filter(h => h.ticket).map(h => h.night)).toEqual(['the-way-in', 'first-away', 'away-abroad'])
    for (const h of HEISTS.filter(x => x.ticket)) {
      expect(versionsFor(h.night), h.night).not.toContain('gate')
      const s = play(sit(eve(h.night), h.night), prepId(h.night, 'people'))
      expect(versionOf(s, h.night), h.night).toBe('inside')
    }
  })

  it('on Monday the street talks, and the one he gave up waits with a talk of two answers', () => {
    for (const h of HEISTS) {
      const m = missionById(mondayId(h.night))!
      expect(m.giver).toBe(h.gaveUp); expect(m.approaches.map(a => a.id)).toEqual(['own-it', 'make-it-up'])
      expect(m.approaches.every(a => !a.needs)).toBe(true)
    }
    const s = sit(at('the-way-in'), 'the-way-in')
    const o = nextMissions(s).find(x => x.mission.id === 'the-way-in')!
    expect(LEAD).toBe('thing')
    const after = resolve(accept(s, 'the-way-in', o.approaches[0]!.id)).state
    // Dad has the tickets: the first time in is INSIDE, money or no money (27.12.2026)
    expect(streetAfter(after)).toBe('inside')
    // (somebody with nothing to offer him today: since the shared chapters are lived at their age, the kiosk may have one, story/order.ts)
    const free = (['kiosk', 'neighbour', 'mate', 'dad'] as const).find(p => !nextMissions(after).some(x => x.mission.giver === p))!
    const idle = storyTalk(newPlay(after), free)
    expect(idle.nodes[idle.start]!.line).toBe('story.heist.street.inside')
    expect(nextMissions(after).some(x => x.mission.id === mondayId('the-way-in'))).toBe(true)
    const done = play(after, mondayId('the-way-in'))
    expect(streetAfter(done)).toBeNull()
  })

  it('carries no score, no date, no club in its words', () => {
    for (const [k, v] of Object.entries(HEIST_WORDS)) {
      expect(v, k).not.toMatch(/\d/)
      expect(v, k).not.toMatch(/\{/)
    }
    expect(MISSIONS.filter(m => m.prep).length).toBe(HEISTS.length * 4)
  })

  it('the kitchen table shows each thing open, being done or done (and how), and the night it adds up to; its errands are offered there only, its lead also by the table person', () => {
    const s0 = sit(eve('the-way-in'), 'the-way-in')
    const v = tableView(s0, ahead(s0), nextMissions(s0))!
    // the lead first, then the two errands
    // the first time in, the night is who takes you (rule life-matchday-day B): who comes is the lead
    expect(v.items.map(i => [i.need, i.lead])).toEqual([['people', true], ['money', false], ['thing', false]])
    expect(v.why).toBe('story.heist.the-way-in.first'); expect(WORDS[v.why]).toBeTruthy()
    expect(v.items.map(i => i.state)).toEqual(['open', 'open', 'open']); expect(v.version).toBe('radio')
    expect(v.items[1]!.ways.map(w => w.effect)).toContain(`story:accept:${prepId('the-way-in', 'money')}:coupon`)
    const s1 = play(s0, prepId('the-way-in', 'money'), 'coupon'), v1 = tableView(s1, ahead(s1), nextMissions(s1))!
    expect(v1.items[1]).toMatchObject({state: 'done', way: 'coupon'}); expect(v1.version).toBe('radio')
    const t = storyTalk(newPlay(s1), 'dad')
    // what Dad has for him comes first (the lead among it); the table is one more choice beside it, before "not now"
    const first = t.nodes[t.start]!.choices!.map(c => String(c.effect ?? c.key))
    expect(first).toContain('hood:table')
    expect(first.indexOf('hood:table')).toBeGreaterThan(0)
    expect(first.at(-1)).toBe('story.talk.later')
    // the errands only at the table; the lead (the night's own step) is also among Dad's own offers
    const effects = Object.values(t.nodes).flatMap(n => n.choices ?? []).map(c => String(c.effect))
    expect(effects.some(e => e.includes(prepId('the-way-in', 'thing')))).toBe(false)
    expect(effects.some(e => e.startsWith(`story:accept:${prepId('the-way-in', 'people')}:`))).toBe(true)
    for (const k of ['story.heist.table.must', 'story.heist.table.extra', 'story.heist.table.again', 'story.heist.table.open', 'story.heist.table.title', 'story.heist.table.hud', 'story.heist.table.as-it-stands', 'story.heist.table.close', 'story.heist.table.doing']) expect(WORDS[k], k).toBeTruthy()
  })

  it('the Monday talk is put first, before the next chapter, by the one he gave up', () => {
    const s = fastForward(newLife(), 'too-dear-monday')
    expect(isMonday(nextMissions(s)[0]!.mission)).toBe(true)
    const t = storyTalk(newPlay(s), 'dad')
    expect(t.start).toBe('m:too-dear-monday')
  })
})
