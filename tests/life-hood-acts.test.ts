/**
 * LIFE · the acts (lib/life/hood/acts): the book's activities as real verbs on touch, at the wall's level. Each one: the
 * real verb works, the TAP way finishes it with no steady hand, it ends within its minute, its result is an object or a
 * memory the story says later, and every word it shows exists.
 */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {ACTS} from '@/lib/life/hood/story/script'
import {ECHO, KICK, RADIO, actDone, actInput, actResult, actStep, actTap, actWords, actEffects, beatOff, DRAWER, newAct, radioSignal, type ActState, type Pt} from '@/lib/life/hood/acts/acts'
import {ACT_BUZZ} from '@/lib/life/hood/acts/cue'
import {SFX} from '@/lib/life/hood/sfx'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {AFTER} from '@/lib/life/hood/story/remember'

const run = (s: ActState, sec: number) => { for (let i = 0; i < sec * 20; i++) actStep(s, 0.05) }
const drag = (s: ActState, from: Pt, to: Pt, ms = 400, t0 = 0) => { actInput(s, {k: 'down', p: from, t: t0}); for (let i = 1; i <= 8; i++) actInput(s, {k: 'move', p: {x: from.x + (to.x - from.x) * i / 8, y: from.y + (to.y - from.y) * i / 8}, t: t0 + ms * i / 8}); return actInput(s, {k: 'up', p: to, t: t0 + ms}) }

describe('the acts', () => {
  it('the tap way finishes every act inside a minute, with a result the story keeps', () => {
    for (const id of ACTS) {
      const s = newAct(id, {seed: 7})
      for (let i = 0; i < 1200 && !actDone(s); i++) { if (i % 10 === 0) actTap(s, {x: 0.5, y: 0.1}); actStep(s, 0.05) }
      expect(actDone(s), id).toBe(true)
      const r = actResult(s)
      expect(['clean', 'part']).toContain(r.grade)
      expect(Object.keys(r.flags).length, id).toBeGreaterThan(0)
      for (const k of Object.keys(r.flags)) expect(k, id).toMatch(/^(script|act):/)
      expect(actEffects('m', r).some(e => 'flag' in e && e.flag === 'act:m')).toBe(true)
    }
  })

  it('radio: drag the dial onto the station, lift the aerial, hold two beats: clear; losing it twice brings Mum', () => {
    const s = newAct('radio-dial', {seed: 3}) as Extract<ActState, {act: 'radio-dial'}>
    actInput(s, {k: 'down', p: {x: s.station, y: 0.9}, t: 0}); actInput(s, {k: 'up', p: {x: s.station, y: 0.9}, t: 10})
    actInput(s, {k: 'down', p: {x: 0.5, y: 0.0}, t: 20})
    run(s, RADIO.holdS + 0.5)
    expect(s.done).toBe(true); expect(actResult(s)).toMatchObject({grade: 'clean', flags: {'script:OPEN:station': 'clear'}})
    const m = newAct('radio-dial', {seed: 3}) as Extract<ActState, {act: 'radio-dial'}>
    m.aerial = 1; m.grabbed = 'aerial'
    for (let k = 0; k < 2; k++) { m.dial = m.station; actStep(m, 0.05); m.dial = 0; actStep(m, 0.05) }
    expect(m.mumHolds).toBe(true)
    expect(radioSignal({...m, dial: m.station, aerial: 0})).toBeGreaterThan(0.9)
  })

  it('first touch: a flick into his run is an assist; a slow tap wide of the jackets is a miss', () => {
    const s = newAct('first-touch', {seed: 1, mode: 'pass'}) as Extract<ActState, {act: 'first-touch'}>
    let hit = false
    for (let i = 0; i < 400 && !hit; i++) {
      if (!s.moving) { const lead = {x: 0.5 + Math.sin((s.t + 0.35) * 0.9) * 0.32, y: KICK.runnerY}; drag(s, s.ball, {x: s.ball.x + (lead.x - s.ball.x) * 0.15, y: s.ball.y + (lead.y - s.ball.y) * 0.15}, 60, s.t * 1000) }
      actStep(s, 0.02); hit = s.last === 'assist'
    }
    expect(hit).toBe(true)
    const sh = newAct('first-touch', {seed: 1, mode: 'shoot'}) as Extract<ActState, {act: 'first-touch'}>
    actTap(sh, {x: 0.02, y: 0.1}); run(sh, 3)
    expect(sh.last).toBe('miss')
  })

  it('the drawer gives to pulls on the count of two, and jams on pulls off it', () => {
    const on = newAct('drawer-pull', {seed: 2}) as Extract<ActState, {act: 'drawer-pull'}>
    for (let i = 0; i < 4; i++) { on.t = (i + 1) * DRAWER.beatS; drag(on, {x: 0.5, y: 0.3}, {x: 0.5, y: 0.6}) }
    expect(on.done).toBe(true); expect(actResult(on).grade).toBe('clean'); expect(actResult(on).flags['script:F01:thing']).toBeTruthy()
    const off = newAct('drawer-pull', {seed: 2}) as Extract<ActState, {act: 'drawer-pull'}>
    off.t = DRAWER.beatS * 0.5; expect(beatOff(off.t, DRAWER.beatS)).toBeCloseTo(0.5)
    drag(off, {x: 0.5, y: 0.3}, {x: 0.5, y: 0.6}); expect(off.jams).toBe(1); expect(off.stuck).toBeGreaterThan(0.9)
  })

  it('coins dragged onto the sill count against the card; the gap is a number the story keeps', () => {
    const s = newAct('coin-count', {seed: 5}) as Extract<ActState, {act: 'coin-count'}>
    for (const c of s.coins) drag(s, {...c.p}, {x: 0.5, y: 0.8})
    expect(s.done).toBe(true)
    const r = actResult(s), total = s.coins.reduce((a, c) => a + c.v, 0)
    expect(r.flags['script:F03:gap']).toBe(Math.max(0, 6 - total)); expect(r.grade).toBe('clean')
    const d = newAct('coin-count', {seed: 5}) as Extract<ActState, {act: 'coin-count'}>
    drag(d, {...d.coins[0]!.p}, {x: 0.5, y: 0.2}); expect(d.dropped).toBe(1)
  })

  it('the packet: slow along the seam is careful, fast tears; turned stickers sorted left and right', () => {
    const slow = newAct('packet-open', {seed: 4}) as Extract<ActState, {act: 'packet-open'}>
    drag(slow, {x: 0.2, y: 0.32}, {x: 0.95, y: 0.32}, 2000)
    expect(slow.open).toBe(true); expect(slow.torn).toBe(false)
    slow.stickers.forEach((k, j) => { const p = {x: 0.2 + j * 0.2, y: 0.45}; drag(slow, p, p, 50); drag(slow, p, {x: p.x + (k.double ? -0.3 : 0.3), y: 0.45}, 100) })
    expect(slow.done).toBe(true); expect(actResult(slow)).toMatchObject({grade: 'clean', flags: {'script:F06:opened': 'careful'}})
    const fast = newAct('packet-open', {seed: 4}) as Extract<ActState, {act: 'packet-open'}>
    drag(fast, {x: 0.2, y: 0.32}, {x: 0.95, y: 0.32}, 80)
    expect(fast.torn).toBe(true)
  })

  it('the terrace echo: claps answered in time count; claps out of time do not', () => {
    const s = newAct('terrace-echo', {seed: 0}) as Extract<ActState, {act: 'terrace-echo'}>
    for (let i = 0; i < 2000 && !s.done; i++) {
      if (s.phase === 'answer') for (const b of s.pattern) if (Math.abs(s.phaseT - b * ECHO.beatS) < 0.026) actInput(s, {k: 'down', p: {x: 0.5, y: 0.5}, t: 0})
      actStep(s, 0.05)
    }
    expect(s.inTime).toBe(ECHO.rounds); expect(actResult(s).grade).toBe('clean')
    const late = newAct('terrace-echo', {seed: 0}) as Extract<ActState, {act: 'terrace-echo'}>
    for (let i = 0; i < 2000 && !late.done; i++) { if (late.phase === 'answer' && i % 3 === 0) actInput(late, {k: 'down', p: {x: 0.5, y: 0.5}, t: 0}); actStep(late, 0.05) }
    expect(late.inTime).toBe(0)
  })

  it('the timetable: letting go on the night’s last row reads it right first time', () => {
    const s = newAct('last-bus', {seed: 9}) as Extract<ActState, {act: 'last-bus'}>
    const n = s.rows.length, y = 0.15 + (n - 0.5) * (0.75 / n)
    drag(s, {x: 0.5, y: 0.2}, {x: 0.5, y})
    expect(s.done).toBe(true); expect(actResult(s)).toMatchObject({grade: 'clean', flags: {'script:F11:timetable': 'read'}})
    expect(s.now).toBeLessThan(s.rows[n - 1]!)
  })

  it('the same seed, the same act (no dice)', () => {
    for (const id of ACTS) expect(JSON.stringify(newAct(id, {seed: 11}))).toBe(JSON.stringify(newAct(id, {seed: 11})))
  })

  it('every word an act shows exists, every sound has a sample, and the card writes no colour of its own', () => {
    for (const id of ACTS) {
      for (const k of ['title', 'how', 'tap', 'meter', 'scene']) expect(`story.act.${id}.${k}` in STORY_WORDS, `${id}.${k}`).toBe(true)
      const s = newAct(id, {seed: 1})
      const w = actWords(s); expect(w.goal in STORY_WORDS, w.goal).toBe(true); expect(w.hint in STORY_WORDS, w.hint).toBe(true)
    }
    for (const k of ['story.act.packet-open.goal.sort', 'story.act.packet-open.hint.sort', 'story.act.terrace-echo.goal.answer', 'story.act.terrace-echo.goal.rest', 'story.act.radio-dial.hint.mum', 'story.act.first-touch.goal.shoot', 'story.act.done', 'story.act.carry-on', 'story.act.leave']) expect(k in STORY_WORDS, k).toBe(true)
    // every act sound is one of the game's named sounds (the type holds it; this holds the buzzing ones too)
    for (const k of Object.keys(ACT_BUZZ)) expect(k in SFX, k).toBe(true)
    const src = readFileSync('components/clubs/life/hood/ActCard.tsx', 'utf8')
    expect(src).not.toMatch(/#[0-9a-f]{3,8}\b/i); expect(src).not.toMatch(/rgba?\(/)
    // what an act leaves is said on the card after it
    for (const a of AFTER.filter(x => x.key.startsWith('story.mem.act.'))) expect(a.key in STORY_WORDS, a.key).toBe(true)
  })
})
