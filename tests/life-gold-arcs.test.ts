import {describe, expect, it} from 'vitest'
import {actDone, actInput, actResult, actStep, actTap, newAct} from '@/lib/life/hood/acts/acts'
import {ARC_ACTS} from '@/lib/life/hood/acts/arc-ids'
import {RAID, beamAt, inBeam, LOST, SIGN, signY, COMBO, CREST, LEDGER, lastShirt, rackAt, type Raid, type Lost, type Combo, type Crest, type Ledger} from '@/lib/life/hood/acts/arcs'
import {ARCS} from '@/lib/life/hood/story/script/arcs'
import {missionActEffects} from '@/lib/life/hood/story/script/act-owner'
import {actAfterSay} from '@/lib/life/hood/story/script'
import {missionById} from '@/lib/life/hood/story/director'
import {HANDS_WORDS} from '@/lib/life/hood/story/script/words-hands'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {storyLineOf} from '@/lib/life/hood/acts/shell'

/** GOLD file 06, Part III: the optional arcs A–F, each beat a chapter with its own act */
const at = (x: number, y: number) => ({x, y})
const swipe = (s: never, a: {x: number; y: number}, b: {x: number; y: number}) => { actInput(s, {k: 'down', p: a, t: 0}); actInput(s, {k: 'move', p: b, t: 60}); return actInput(s, {k: 'up', p: b, t: 120}) }

describe('the arcs are in the life', () => {
  it('nine beats, A to F, each a mission with words, opened after the chapter the bible names', () => {
    expect(ARCS.map(a => a.id.split('-')[1])).toEqual(['a', 'a', 'b', 'c', 'c', 'd', 'e', 'f', 'f'])
    for (const a of ARCS) {
      expect(missionById(a.id), a.id).toBeTruthy(); expect(missionById(a.after!), `${a.id} after ${a.after}`).toBeTruthy()
      for (const k of ['title', 'offer', 'again', 'done', 'c', 'aftermath']) expect(STORY_WORDS[`story.m.${a.id}.${k}`], `${a.id}.${k}`).toBeTruthy()
      for (const wy of a.ways) { expect(STORY_WORDS[`story.m.${a.id}.a.${wy.id}`], `${a.id}.a.${wy.id}`).toBeTruthy(); for (const st of wy.steps) if (st.do === 'talk') expect(STORY_WORDS[st.say], st.say).toBeTruthy() }
      for (const t of a.turn) expect(STORY_WORDS[`story.m.${a.id}.c.${t.id}`], `${a.id}.c.${t.id}`).toBeTruthy()
      expect(Object.values(a.acts ?? {}).length, a.id).toBeGreaterThan(0)
      for (const [say, act] of Object.entries(a.acts ?? {})) expect(actAfterSay(say)).toBe(act)
    }
    // B's beat is the press box: the touchline mic
    expect(Object.values(ARCS.find(a => a.id === 'arc-b-commentary')!.acts!)).toContain('touchline-mic')
  })
  it('every arc act ends by its tap way, with words and a story line', () => {
    for (const id of ARC_ACTS) {
      for (const k of ['title', 'tap', 'meter', 'scene', 'do']) expect(HANDS_WORDS[`story.act.${id}.${k}`], `${id}.${k}`).toBeTruthy()
      const s = newAct(id as never, {seed: 4})
      for (let i = 0; i < 2400 && !actDone(s); i++) { if (i % 8 === 0) actTap(s); actStep(s, 0.05) }
      expect(actDone(s), id).toBe(true)
      expect(storyLineOf(id, actResult(s)).startsWith(`story.act.${id}.story.`), `${id} ${JSON.stringify(actResult(s).flags)}`).toBe(true)
    }
  })
})

describe('the beats play as written', () => {
  it('A1 raid: creeping in the torch is caught, ONE-SHOT; a swipe down walks out of it', () => {
    const s = newAct('raid-slip' as never, {seed: 2}) as unknown as Raid
    for (let i = 0; i < 400 && !inBeam({...s, pos: 0.3}); i++) actStep(s as never, 0.02)
    s.pos = 0.3; actInput(s as never, {k: 'down', p: at(0.5, 0.5), t: 0}); actStep(s as never, 0.02)
    expect(s.out).toBe('caught'); expect(actDone(s as never)).toBe(true)
    const r = newAct('raid-slip' as never, {seed: 2}); swipe(r as never, at(0.5, 0.3), at(0.5, 0.7))
    expect(actResult(r).flags['script:F09:raid']).toBe('refused')
    expect(beamAt({t: 0, beamSpeed: 1})).toBeCloseTo(0.5); expect(RAID.len).toBe(1)
  })
  it('C1 guarantee: the name follows the line to its end; a swipe down puts the pen down', () => {
    const s = newAct('guarantee-sign' as never, {seed: 1})
    actInput(s, {k: 'down', p: at(SIGN.x0, signY(SIGN.x0)), t: 0})
    for (let x = SIGN.x0; x <= SIGN.x1 && !actDone(s); x += 0.01) actInput(s, {k: 'move', p: at(x, signY(x)), t: 0})
    expect(actResult(s)).toMatchObject({grade: 'clean', flags: {'script:F21:guarantee': 'signed'}})
    const d = newAct('guarantee-sign' as never, {seed: 1}); swipe(d as never, at(0.5, 0.3), at(0.5, 0.7))
    expect(actResult(d).flags['script:F21:guarantee']).toBe('declined')
  })
  it('C2 crest: a sketch on the shirt, the leak runs if not hushed, seven shirts, and the last badge is upside down (court 43)', () => {
    const kit = (turn: boolean) => { const s = newAct('crest-kit' as never, {seed: 1}) as unknown as Crest
      actInput(s as never, {k: 'down', p: at(0.5, 0.8), t: 0}); actInput(s as never, {k: 'up', p: CREST.shirt, t: 50})
      expect(s.crest).toBe('star'); expect(s.phase).toBe('radio')
      actStep(s as never, CREST.radioS + 0.1); expect(s.hushed).toBe(false); expect(s.phase).toBe('rack')
      for (let k = 0; k < 7; k++) { expect(lastShirt(s)).toBe(false); actInput(s as never, {k: 'up', p: rackAt(k), t: 0}) }
      // on its head, in front of him, and still his to turn
      expect(lastShirt(s)).toBe(true); expect(s.turned).toBeNull(); expect(actDone(s as never)).toBe(false)
      if (turn) actInput(s as never, {k: 'up', p: at(0.6, 0.4), t: 0})
      for (let i = 0; i < 200 && !actDone(s as never); i++) actStep(s as never, 0.05)
      expect(actDone(s as never)).toBe(true); return actResult(s as never).flags }
    expect(kit(true)).toMatchObject({'script:F22:crest': 'star', 'script:F22:leak': 'ran', 'script:F22:kit': 7, 'script:F22:badge': 'turned'})
    expect(kit(false)).toMatchObject({'script:F22:kit': 7, 'script:F22:badge': 'upside-down'})
  })
  it('D1 lost child: the one place both sightings name is where he is; the pick is final', () => {
    const s = newAct('lost-child' as never, {seed: 7}) as unknown as Lost
    const both = s.a.find(x => s.b.includes(x))!
    expect(both).toBe(s.truth)
    const wrong = (['stall', 'gate', 'steps', 'toilets'] as const).find(x => x !== s.truth)!
    actInput(s as never, {k: 'up', p: LOST.at[wrong], t: 0})
    expect(actResult(s as never).flags['script:JOB:child']).toBe('late'); expect(actDone(s as never)).toBe(true)
  })
  it('E1 leaflets: the empty hand is the end, seen for a breath, with no ledger after it (court 43)', () => {
    const s = newAct('leaflet-ledger' as never, {seed: 3}) as unknown as Ledger
    for (let i = 0; i < 400 && s.phase === 'hand'; i++) { actStep(s as never, 0.05); const x = s.passers.find(q => q > 0.1 && q < 0.9); if (x !== undefined) actInput(s as never, {k: 'up', p: at(x, 0.5), t: 0}) }
    expect(s.given).toBe(LEDGER.leaflets); expect(s.phase).toBe('empty'); expect(actDone(s as never)).toBe(false); expect(s.bk!.key).toBe('story.act.leaflet-ledger.bark.empty')
    actInput(s as never, {k: 'up', p: at(s.passers.find(q => q > 0 && q < 1) ?? 0.5, 0.5), t: 0}); expect(s.given).toBe(LEDGER.leaflets)
    actStep(s as never, LEDGER.breath + 0.1); expect(actDone(s as never)).toBe(true); expect(actResult(s as never)).toMatchObject({grade: 'clean', flags: {'script:ARC:pile': 'empty', 'script:ARC:leaflets': 6}})
    const idle = newAct('leaflet-ledger' as never, {seed: 3}); actStep(idle, LEDGER.handS + 0.1); expect(actDone(idle)).toBe(true); expect(actResult(idle).flags['script:ARC:pile']).toBe('left')
  })
  it('F1 tournament: pass, one-two, shot, each swiped in its window; a late move breaks it (ONE-SHOT)', () => {
    const s = newAct('combo-two' as never, {seed: 1}) as unknown as Combo
    const dirs = {L: [at(0.6, 0.5), at(0.3, 0.5)], U: [at(0.5, 0.6), at(0.5, 0.3)], R: [at(0.3, 0.5), at(0.6, 0.5)]} as const
    for (let k = 0; k < 3; k++) { actStep(s as never, s.at[k]! - s.t); const [a, b] = dirs[COMBO.dir[COMBO.moves[k]!]]; swipe(s as never, a, b) }
    expect(actResult(s as never)).toMatchObject({grade: 'clean', keep: 'tournament-shirt'})
    // the prize is the tournament's: the same three moves in the yard at fifteen win no shirt
    const keeps = (m: string) => missionActEffects(m, actResult(s as never)).flatMap(e => ('keep' in e ? [e.keep] : []))
    expect(keeps('arc-f-tournament')).toEqual(['tournament-shirt']); expect(keeps('md21-first-touch')).toEqual([])
    const l = newAct('combo-two' as never, {seed: 1}) as unknown as Combo
    actStep(l as never, l.at[0]! + COMBO.win + 0.1); expect(actResult(l as never).flags['script:ARC:tournament']).toBe('lost')
  })
})

import {demoInputs, demoOf} from '@/lib/life/hood/acts/demos'
import {DEMO} from '@/lib/life/hood/acts/shell'
import {BIBLE_ACTS} from '@/lib/life/hood/acts/bible-ids'

describe('the ghost hand teaches the new acts', () => {
  it('every bible and arc act has a demo inside the loop, the same each time, and its inputs run', () => {
    for (const a of [...BIBLE_ACTS, ...ARC_ACTS]) {
      const d = demoOf(newAct(a as never, {seed: DEMO.seed}))
      expect(d, a).not.toBeNull(); expect(d!.length, a).toBeGreaterThan(0)
      for (const k of d!) expect(k.at + k.dur, a).toBeLessThan(DEMO.loopS)
      expect(JSON.stringify(demoOf(newAct(a as never, {seed: DEMO.seed})))).toBe(JSON.stringify(d))
      const s = newAct(a as never, {seed: DEMO.seed})
      for (let t = 0; t < DEMO.loopS; t += 0.05) { for (const i of demoInputs(d!, t, t + 0.05)) actInput(s, i); actStep(s, 0.05) }
    }
  })
})
