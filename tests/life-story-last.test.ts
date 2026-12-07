/**
 * LIFE · round 3, the last rows: FAMEND (the person at the door before the last away day, Dad waiting) and FOUND.01–03
 * (the founding in the hall, Hapoel Tel Aviv only), with their two acts. Each is a mission of the loop; FAMEND sits on the
 * road to LAST, so every life still ends at the last away day; the founding is open on its own club only.
 */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {FAMEND, FOUND, FOUND_CLUB, doorPerson, actAfterSay, ACTS} from '@/lib/life/hood/story/script'
import {FOUND_WORDS} from '@/lib/life/hood/story/script/words-found'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {failOf} from '@/lib/life/hood/story/miss'
import {CHALLENGES} from '@/lib/life/hood/story/challenge/table'
import {accept, applyEffects, endDay, missionById, newLife, nextMissions, resolve} from '@/lib/life/hood/story/director'
import {complicationTalk, startAt} from '@/lib/life/hood/story/play'
import {remembered, afterLines} from '@/lib/life/hood/story/remember'
import {withTrack} from '@/lib/life/hood/story/tracks'
import {actDone, actInput, actResult, actStep, actTap, actWords, newAct, type ActState} from '@/lib/life/hood/acts/acts'
import {extraIds} from '@/lib/life/hood/acts/registry'
import {POCKET, YES, jobX} from '@/lib/life/hood/acts/last'
import type {StoryState} from '@/lib/life/hood/story/types'

const PERSONS = ['dad', 'mate', 'kiosk', 'neighbour'], PLACES = ['home', 'kiosk', 'corner', 'school', 'pitch', 'ground']
const NAMES = /Olympiacos|Petah|AEK|Panathinaikos|Atalanta|Celtic|Pauli|Partizan|Fenerbah|Raja|Zrinjski|Hapoel|Ussishkin|Pogi|Kobi|Rachel|Rafi|Ofir|Batya|Maor/i
const DEATH = /\b(die|died|dies|dying|death|dead|funeral|grave|buried|passed away|coffin|mourn\w*)\b/i
const ALL = [FAMEND, ...FOUND]

describe('FAMEND and FOUND', () => {
  it('play FAMEND, FAMEND.01 and FOUND, FOUND.01–03', () => {
    const scenes = ALL.flatMap(c => c.scenes)
    for (const id of ['FAMEND', 'FAMEND.01', 'FOUND', 'FOUND.01', 'FOUND.02', 'FOUND.03']) expect(scenes).toContain(id)
  })

  for (const c of ALL) it(`${c.id}: a giver, two open ways, a complication, the last word, a fail kind, words, all in the street`, () => {
    const m = missionById(c.id)!
    expect(m).toBeTruthy(); expect(PERSONS).toContain(m.giver)
    expect(m.approaches.filter(a => !a.needs).length).toBeGreaterThanOrEqual(2)
    expect(m.complication!.choices.length).toBeGreaterThanOrEqual(2); expect(m.close!.choices.length).toBeGreaterThanOrEqual(2)
    const f = failOf(m)
    expect(['soft', 'none']).toContain(f.kind)
    if (f.kind === 'soft') expect(m.approaches.some(a => ['carry', 'promise', 'sneak'].includes(CHALLENGES[`${m.id}/${a.id}`]?.kind ?? '')), c.id).toBe(true)
    for (const a of m.approaches) { const ch = CHALLENGES[`${m.id}/${a.id}`]; if (ch) expect(ch.kind).not.toBe('timed') }
    for (const a of m.approaches) for (const st of [...a.steps, m.converge]) { if (st.do === 'talk') expect(PERSONS).toContain(st.who); else expect(PLACES).toContain(st.at) }
    const keys = [`story.m.${m.id}.title`, `story.m.${m.id}.offer`, `story.m.${m.id}.again`, `story.m.${m.id}.done`, `story.m.${m.id}.c`, `story.m.${m.id}.aftermath`, `story.m.${m.id}.z`,
      ...m.approaches.map(a => `story.m.${m.id}.a.${a.id}`), ...m.complication!.choices.map(x => `story.m.${m.id}.c.${x.id}`), ...m.close!.choices.map(x => `story.m.${m.id}.z.${x.id}`),
      ...[...m.approaches.flatMap(a => a.steps), m.converge].flatMap(s => s.do === 'talk' ? [s.say] : []),
      ...[...m.aftermath, ...m.close!.choices.flatMap(x => x.effects), ...m.complication!.choices.flatMap(x => x.effects), ...m.approaches.flatMap(a => a.effects)].flatMap(e => 'keep' in e ? [`story.keep.${e.keep}`] : 'flag' in e && /^promise:/.test(e.flag) ? [`story.promise.${e.flag.slice(8)}`] : [])]
    if (f.kind !== 'none') keys.push(f.words, f.hint!)
    for (const k of keys) expect(k in STORY_WORDS, k).toBe(true)
  })

  it('words: short, no year, score, club, real name, and nothing of a death', () => {
    for (const [k, v] of Object.entries(FOUND_WORDS)) { expect(v, k).not.toMatch(/\b(19|20)\d\d\b/); expect(v, k).not.toMatch(/\b\d+\s*[-–]\s*\d+\b/); expect(v, k).not.toMatch(NAMES); expect(v, k).not.toMatch(DEATH); expect(v.length, k).toBeLessThanOrEqual(170) }
  })

  it('FAMEND stands between the knock and the tunnel, Dad gives it, and every life still ends at LAST', () => {
    expect(missionById('famend-door')!.giver).toBe('dad')
    expect(missionById('famend-door')!.needs?.has).toContain('story:done:last-knock')
    expect(missionById('last-away')!.needs?.has).toContain('story:done:famend-door')
    for (let seed = 1; seed <= 4; seed++) {
      let s: StoryState = newLife(), r = seed * 104729
      const rnd = (n: number) => { r = (Math.imul(r, 1103515245) + 12345) >>> 0; return (r >>> 8) % n }
      for (let i = 0; i < 4000 && !s.done.includes('last-away'); i++) {
        const offers = nextMissions(s)
        const o = offers.find(x => x.mission.shared) ?? offers.find(x => x.why === 'main') ?? offers.find(x => x.why !== 'standing')
        if (!o) { s = endDay(s).state; continue }
        s = accept(s, o.mission.id, o.approaches[rnd(o.approaches.length)]!.id)
        if (o.mission.close) s = applyEffects(s, o.mission.close.choices[rnd(o.mission.close.choices.length)]!.effects).state
        s = resolve(s, o.mission.complication?.choices[rnd(o.mission.complication.choices.length)]!.id).state
      }
      expect(s.done, `seed ${seed}`).toContain('famend-door'); expect(s.done).toContain('last-away')
    }
  })

  it('the person at the door is the one his life has: trainee, partner, child, or nobody', () => {
    expect(doorPerson({'bio:yard': 'BIO-01'})).toBe('trainee')
    expect(doorPerson({'script:F14:tie': 'deeper'})).toBe('partner')
    expect(doorPerson({'story:done:their-first': true})).toBe('child')
    expect(doorPerson({})).toBe('alone')
    const m = missionById('famend-door')!
    for (const [flags, who] of [[{}, 'alone'], [{'story:done:their-first': true}, 'child'], [{'script:F18:home': 'planned'}, 'partner']] as const) {
      const t = complicationTalk(m, {...newLife(), flags})!
      expect(t.nodes.c!.line).toBe(`story.m.famend-door.c.${who}`); expect(t.nodes.c!.line in STORY_WORDS).toBe(true)
    }
    // what he took from the door comes back at the last table
    expect(afterLines({flags: {'script:FAMEND:token': true}, keeps: []}, 'last-away')).toContain('story.mem.famend.token')
  })

  it('the founding is Hapoel Tel Aviv’s only, after the hard season, in order; Efi remembers how he came to the hall', () => {
    for (const c of FOUND) expect(missionById(c.id)!.needs?.has, c.id).toContain(`track:${FOUND_CLUB}`)
    const hta = startAt(FOUND_CLUB, 'found-whistle')
    expect(nextMissions(hta).some(o => o.mission.id === 'found-whistle')).toBe(true)
    const celtic = startAt('celtic', 'f22-left')
    const done = resolve(accept(celtic, 'f22-left', missionById('f22-left')!.approaches[0]!.id)).state
    expect(nextMissions({...done, age: 39}).some(o => o.mission.id.startsWith('found-'))).toBe(false)
    expect(remembered({flags: {'bio:hall': 'BIO-05'}, keeps: []}, 'story.m.found-morning.offer')).toBe('story.m.found-morning.offer.hall')
    expect(remembered({flags: {'script:OPEN:hall-invite': true}, keeps: []}, 'story.m.found-morning.offer')).toBe('story.m.found-morning.offer.ball')
    // the hall key kept opens a way at the first whistle; given to Efi, the indicator says so
    const w = missionById('found-whistle')!
    expect(w.approaches.find(a => a.id === 'turn-the-key')!.needs?.has).toContain('script:FOUND:steward')
    const given = applyEffects(withTrack(newLife(), FOUND_CLUB), w.complication!.choices.find(c => c.id === 'give-the-key')!.effects).state
    expect(given.flags['owner:hall-key']).toBe('efi')
  })
})

const drag = (s: ActState, from: {x: number; y: number}, to: {x: number; y: number}) => { actInput(s, {k: 'down', p: from, t: 0}); for (let i = 1; i <= 6; i++) actInput(s, {k: 'move', p: {x: from.x + (to.x - from.x) * i / 6, y: from.y + (to.y - from.y) * i / 6}, t: i * 40}); return actInput(s, {k: 'up', p: to, t: 300}) }

describe('the two acts', () => {
  it('are registered and opened by their own step lines; the tap way finishes each inside a minute', () => {
    for (const id of ['pocket-check', 'three-yeses'] as const) {
      expect(extraIds()).toContain(id); expect(ACTS).toContain(id)
      const s = newAct(id, {seed: 3})
      for (let i = 0; i < 1200 && !actDone(s); i++) { if (i % 10 === 0) actTap(s); actStep(s, 0.05) }
      expect(actDone(s)).toBe(true); expect(actResult(s).grade).toBe('clean')
      for (const k of Object.keys(actResult(s).flags)) expect(k).toMatch(/^script:(FAMEND|FOUND):/)
      expect(JSON.stringify(newAct(id, {seed: 8}))).toBe(JSON.stringify(newAct(id, {seed: 8})))
      for (const k of ['title', 'how', 'tap', 'meter', 'scene']) expect(`story.act.${id}.${k}` in STORY_WORDS).toBe(true)
      const w = actWords(s); expect(w.goal in STORY_WORDS).toBe(true); expect(w.hint in STORY_WORDS).toBe(true)
    }
    for (const [say, act] of [['story.s.famend-door.check', 'pocket-check'], ['story.s.found-yeses.table', 'three-yeses'], ['story.s.found-whistle.kit', 'spot-the-shirt']]) expect(actAfterSay(say)).toBe(act)
    const src = readFileSync('lib/life/hood/acts/last.ts', 'utf8'); expect(src).not.toMatch(/#[0-9a-f]{3,8}\b/i); expect(src).not.toMatch(/rgba?\(/)
  })

  it('pocket check: the essentials, then the fourth place is his choice; a wrong thing is a slip', () => {
    const s = newAct('pocket-check', {seed: 2}) as ActState & {items: {kind: string; p: {x: number; y: number}; in: boolean}[]; wrong: number}
    for (const kind of ['keys', 'ticket', 'ticket', 'card']) { const k = s.items.find(x => x.kind === kind && !x.in)!; drag(s, {...k.p}, POCKET.at) }
    expect(actWords(s).goal).toBe('story.act.pocket-check.goal.fourth')
    const token = s.items.find(x => x.kind === 'token')!; drag(s, {...token.p}, POCKET.at)
    expect(actDone(s)).toBe(true); expect(actResult(s)).toMatchObject({grade: 'clean', flags: {'script:FAMEND:pocket': 'token', 'script:FAMEND:token': true}, keep: 'door-token'})
    const b = newAct('pocket-check', {seed: 2}) as typeof s
    const remote = b.items.find(x => x.kind === 'remote')!; drag(b, {...remote.p}, POCKET.at); expect(b.wrong).toBe(1)
  })

  it('three yeses: a job dragged to someone not free that evening is a no; the right evenings make three yeses', () => {
    const s = newAct('three-yeses', {seed: 5}) as ActState & {jobs: {id: number; night: number; to: number | null}[]; free: number[][]; refusals: number}
    expect(s.jobs[0]!.night).toBe(1) // Tuesday is the opening
    const wrong = [0, 1, 2].find(p => !s.free[p]!.includes(s.jobs[0]!.night))!
    drag(s, {x: jobX(0), y: YES.jobY}, {x: jobX(wrong), y: YES.personY}); expect(s.refusals).toBe(1); expect(s.jobs[0]!.to).toBeNull()
    for (const j of s.jobs) { const p = [0, 1, 2].find(q => s.free[q]!.includes(j.night))!; drag(s, {x: jobX(j.id), y: YES.jobY}, {x: jobX(p), y: YES.personY}) }
    expect(actDone(s)).toBe(true); expect(actResult(s)).toMatchObject({grade: 'part', flags: {'script:FOUND:yeses': 3}})
  })
})
