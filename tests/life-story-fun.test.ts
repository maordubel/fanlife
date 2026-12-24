/**
 * LIFE · round 3, group fun: the acts are high level and fun, the missions bite.
 *   · THE JUICE (acts/juice.ts): a touch squashes, the key moment holds still (60–90 ms), a slip shakes, a streak counts,
 *     the last seconds tick, the end lands as a stamp — clean, scrappy or missed;
 *   · every act ends on one of the three tiers, has a clock or a rhythm, and finishes by its tap way at every level of the
 *     light curve (`actLevel`); each new mechanic of the round does what it says (the rising beats, the merged sort);
 *   · a replayed act writes under the mission that opened it, so the first scene's memory stays (act-owner.ts);
 *   · the ten sharpened chapters: no way is only a walk, every dilemma costs something, the aftermath is not a flat
 *     line, and each choice is heard again in the next chapter's first line.
 */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {ACTS, CHAPTERS, CHAPTERS_LATE, SCRIPT_MISSIONS, actAfterSay, chapterOf, type ActId} from '@/lib/life/hood/story/script'
import {actDone, actInput, actLeft, actLevel, actResult, actStep, actTap, actTier, kickPace, newAct, radioSignal, boardNow, lastLeft, type ActState} from '@/lib/life/hood/acts/acts'
import {JUICE, juiceCues, juiceEnd, juiceStep, juiceTouch, newJuice, shakeAt} from '@/lib/life/hood/acts/juice'
import {actFlagFor, actFlagOwners, missionActEffects} from '@/lib/life/hood/story/script/act-owner'
import {FUN_MEMORIES, SHARPENED} from '@/lib/life/hood/story/script/fun'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {applyEffects, newLife} from '@/lib/life/hood/story/director'
import {remembered} from '@/lib/life/hood/story/remember'
import {WALL, gustOf, type Banner, type Spot, type Wall} from '@/lib/life/hood/acts/chapters2'
import {SORT, blinking, busAt, nextGust, type Counter, type Desk, type Column, type Exposure, type Mosaic, type Route, type Witness, type Steps} from '@/lib/life/hood/acts/paths'

const run = (s: ActState, sec: number) => { for (let i = 0; i < sec * 20; i++) actStep(s, 0.05) }
const tapThrough = (s: ActState) => { let t = 0; for (let i = 0; i < 1400 && !actDone(s); i++) { if (i % 10 === 0) actTap(s, {x: 0.5, y: 0.2}); actStep(s, 0.05); t += 0.05 } return t }

describe('the juice', () => {
  it('a touch squashes, a clean touch stops the clock for a heartbeat and counts, a slip shakes and breaks the run', () => {
    const j = newJuice()
    juiceTouch(j, {x: 0.3, y: 0.4}); expect(j.pop).toBe(1); expect(j.at).toEqual({x: 0.3, y: 0.4})
    juiceCues(j, ['coins'], 'touch', {x: 0.3, y: 0.4}); juiceCues(j, ['sticker'], 'touch', null)
    expect(j.streak).toBe(2); expect(j.stop).toBeGreaterThanOrEqual(0.06); expect(j.sparks.length).toBeGreaterThan(0)
    expect(juiceStep(j, 0.016, null, false).frozen).toBe(true)
    juiceCues(j, ['bounce'], 'touch', null); expect(j.streak).toBe(0); expect(j.best).toBe(2); expect(j.shake).toBe(1)
    expect(shakeAt(j, 1.3, true)).toEqual({x: 0, y: 0})
    expect(Math.hypot(shakeAt(j, 1.3, false).x, shakeAt(j, 1.3, false).y)).toBeGreaterThan(0)
  })

  it('the key moment holds 60–90 ms; the act’s own call does not count as his touch', () => {
    const j = newJuice()
    juiceCues(j, ['objective'], 'step', null)
    expect(j.stop).toBeGreaterThanOrEqual(0.06); expect(j.stop).toBeLessThanOrEqual(0.09); expect(j.streak).toBe(0)
    juiceCues(j, ['clap'], 'step', null); expect(j.streak).toBe(0)
  })

  it('the last seconds tick once each, and the end lands one stamp', () => {
    const j = newJuice(); let ticks = 0
    for (let left = 7; left > 0; left -= 0.05) if (juiceStep(j, 0.05, left, false).tick) ticks++
    expect(ticks).toBe(JUICE.finalS)
    juiceEnd(j, 'clean'); juiceEnd(j, 'missed'); expect(j.stamp).toBe('clean')
    for (let i = 0; i < 20; i++) juiceStep(j, 0.05, null, true)
    expect(j.stampT).toBe(1)
  })

  it('sparks fly the same way every time (no dice)', () => {
    const a = newJuice(), b = newJuice()
    for (const j of [a, b]) { juiceCues(j, ['objective'], 'touch', {x: 0.5, y: 0.5}); juiceStep(j, 0.1, null, false) }
    expect(JSON.stringify(a.sparks)).toBe(JSON.stringify(b.sparks))
  })

  it('the juice and the acts write no colour of their own', () => {
    for (const f of ['lib/life/hood/acts/juice.ts', 'lib/life/hood/acts/acts.ts', 'lib/life/hood/acts/last.ts', 'lib/life/hood/acts/scenes/crowds.ts', 'lib/life/hood/acts/scenes/tables.ts', 'lib/life/hood/acts/scenes/plays.ts', 'components/clubs/life/hood/ActCard.tsx', 'components/clubs/life/hood/SprayWall.tsx']) {
      const src = readFileSync(f, 'utf8'); expect(src, f).not.toMatch(/#[0-9a-f]{3,8}\b/i); expect(src, f).not.toMatch(/rgba?\(|hsla?\(/)
    }
  })
})

describe('every act: three tiers, a clock, a curve', () => {
  it('ends clean, scrappy or missed (clean only when its grade is clean), at every level, inside a minute', () => {
    for (const id of ACTS) for (const level of [0, 1, 2]) {
      const s = newAct(id, {seed: 7, level})
      expect(JSON.stringify(newAct(id, {seed: 7, level})), `${id}@${level}`).toBe(JSON.stringify(s))
      const t = tapThrough(s)
      expect(actDone(s), `${id}@${level}`).toBe(true); expect(t, `${id}@${level}`).toBeLessThanOrEqual(61)
      const tier = actTier(s), r = actResult(s)
      expect(['clean', 'scrappy', 'missed']).toContain(tier)
      expect(tier === 'clean', id).toBe(r.grade === 'clean'); expect(r.tier).toBe(tier)
    }
  })

  it('has a clock the last seconds can pulse on (the rhythm act keeps its own count)', () => {
    for (const id of ACTS) { const left = actLeft(newAct(id, {seed: 3})); if (id === 'terrace-echo') expect(left).toBeNull(); else expect(left, id).toBeGreaterThanOrEqual(20) }
  })

  it('left alone, every act still ends, and missing is never a lock: the tier says missed and the story goes on', () => {
    for (const id of ACTS) { const s = newAct(id, {seed: 4}); run(s, 61); expect(actDone(s), id).toBe(true); expect(['scrappy', 'missed', 'clean']).toContain(actTier(s)) }
  })

  it('the light curve: a first life plays level 0; a life that keeps acts clean plays sharper', () => {
    expect(actLevel({})).toBe(0)
    const clean = (n: number) => Object.fromEntries(Array.from({length: n}, (_, i) => [`act:m${i}`, 'clean']))
    expect(actLevel(clean(3))).toBe(1); expect(actLevel(clean(9))).toBe(2)
    expect(actLevel({...clean(3), 'act:x': 'part', 'act:y': 'part'})).toBe(0)
    expect(actLevel({'act:four-journeys:route': 'made', 'act-tier:m': 'clean'})).toBe(0)
  })
})

describe('the rising beats', () => {
  it('first touch: each goal or assist makes the older boys sharper; two of three is clean', () => {
    expect(kickPace({hits: 2, level: 0})).toBeGreaterThan(kickPace({hits: 0, level: 0}))
  })
  it('the radio drifts further as the match goes on, and the band is narrower on a sharper life', () => {
    const at = (t: number, level = 0) => radioSignal({dial: 0.5, aerial: 1, station: 0.5, t, mumHolds: false, level})
    expect(Math.min(...[30, 31, 32, 33].map(t => at(t)))).toBeLessThan(Math.min(...[1, 2, 3, 4].map(t => at(t))))
    expect(radioSignal({dial: 0.53, aerial: 1, station: 0.5, t: 0, mumHolds: false, level: 2})).toBeLessThan(radioSignal({dial: 0.53, aerial: 1, station: 0.5, t: 0, mumHolds: false, level: 0}))
  })
  it('the timetable clock walks on while he reads; a sharper life finds the last one struck off', () => {
    const s = newAct('last-bus', {seed: 9}) as Extract<ActState, {act: 'last-bus'}>, n0 = boardNow(s); run(s, 9); expect(boardNow(s)).toBeGreaterThan(n0)
    const hard = newAct('last-bus', {seed: 9, level: 1}) as Extract<ActState, {act: 'last-bus'}>
    expect(lastLeft(hard)).toBe(hard.rows.length - 2)
  })
  it('the tin holds a washer on a sharper life; it goes back, and the count is not done until the real coins are in', () => {
    const s = newAct('coin-count', {seed: 5, level: 1}) as Extract<ActState, {act: 'coin-count'}>
    const w = s.coins.find(c => c.washer)!
    actInput(s, {k: 'down', p: w.p, t: 0}); actInput(s, {k: 'up', p: {x: 0.5, y: 0.8}, t: 10})
    expect(w.onSill).toBe(false); expect(s.wrong).toBe(1)
  })
  it('the terrace answers each clap at once: on a beat it rings, off it, it thuds', () => {
    const s = newAct('terrace-echo', {seed: 0}) as Extract<ActState, {act: 'terrace-echo'}>
    while (s.phase !== 'answer') actStep(s, 0.05)
    expect(actInput(s, {k: 'down', p: {x: 0.5, y: 0.5}, t: 0})).toContain('clap')
    s.phaseT = 0.25; expect(actInput(s, {k: 'down', p: {x: 0.5, y: 0.5}, t: 0})).toContain('bounce')
  })
  it('the stall shuffles the shirts and the real one is still the one he picks by where it went', () => {
    const s = newAct('spot-the-shirt', {seed: 3}) as unknown as Spot
    run(s, 13); expect(s.shuffles).toBe(1); expect(s.pos).not.toEqual([0, 1, 2])
  })
  it('the banner: the gusts grow the longer it is up; the wall: each square hit, the next is smaller; the power swings', () => {
    const b = newAct('banner-crew', {seed: 2}) as unknown as Banner
    const avg = (up: number) => [0, 1, 2, 3, 4, 5, 6, 7].reduce((a, k) => a + Math.abs(gustOf(b, k, up)), 0)
    expect(avg(18)).toBeGreaterThan(avg(0))
    const w = newAct('penalty-wall', {seed: 4}) as unknown as Wall, r0 = w.r
    actInput(w, {k: 'down', p: w.targets[0]!, t: 0}); w.charge = 0.7; actInput(w, {k: 'up', p: w.targets[0]!, t: 10})
    expect(w.r).toBeCloseTo(r0 * WALL.shrink)
    actInput(w, {k: 'down', p: {x: 0.5, y: 0.3}, t: 0}); run(w, 1.4); expect(w.charge).toBeLessThan(1); expect(w.charge).toBeGreaterThan(0.5)
  })
  it('the route: after a few seconds a bus crosses; a line drawn into it is cut back to the last stop', () => {
    const s = newAct('four-journeys', {seed: 5}) as unknown as Route
    expect(busAt(s, 0).x).toBeLessThan(0)
    run(s, 8); const b = busAt(s, 0); expect(b.x).toBeGreaterThan(-0.3)
    s.drawing = true; s.trail.push({x: 0.1, y: 0.1}); expect(actInput(s, {k: 'move', p: b, t: 9000})).toContain('bounce'); expect(s.cut).toBe(1); expect(s.drawing).toBe(false)
  })
  it('the sort: one engine for the counter and the desk; the rush joins halfway and the pile grows', () => {
    const c = newAct('late-shift', {seed: 5}) as unknown as Counter, d = newAct('ticket-desk', {seed: 5}) as unknown as Desk
    const n0 = c.slips.length, d0 = d.cards.length
    run(c, SORT.rushAt[0] + 0.1); run(d, SORT.rushAt[0] + 0.1)
    expect(c.slips.length).toBe(n0 + SORT.rushN); expect(d.cards.length).toBe(d0 + SORT.rushN)
  })
  it('one exposure: somebody blinks now and then; a press on a blink is not the whole picture', () => {
    const s = newAct('one-exposure', {seed: 5}) as unknown as Exposure
    const blinkT = [...Array(200).keys()].map(i => i * 0.05).find(t => blinking(t))!
    run(s, blinkT + 0.01); s.cx = 0.5; s.w = 0.8; s.people = s.people.map(() => 0.5)
    actInput(s, {k: 'down', p: {x: 0.5, y: 0.95}, t: 0}); expect(s.blinked).toBe(true); expect(actResult(s).grade).toBe('part')
  })
  it('who was there: the marks show, then the places go blank (memory); the mosaic’s wind flips a right card wrong', () => {
    const w = newAct('who-was-there', {seed: 5}) as unknown as Witness
    expect(new Set(w.places.map(p => p.clue)).size).toBe(4)
    const m = newAct('tifo-mosaic', {seed: 5}) as unknown as Mosaic, wrong0 = m.now.filter((v, i) => v !== m.plan[i]).length
    run(m, nextGust(m) + 0.06); expect(m.gusts).toBe(1); expect(m.now.filter((v, i) => v !== m.plan[i]).length).toBe(wrong0 + 1)
  })
  it('make it fit: a late line comes in; sightlines: a latecomer pushes to the front', () => {
    const c = newAct('fanzine-deadline', {seed: 5}) as unknown as Column; run(c, 15); expect(c.lines.length).toBe(11)
    const s = newAct('four-sightlines', {seed: 5}) as unknown as Steps; run(s, 17); expect(s.late).toBe(1)
  })
})

describe('a replayed act keeps the first scene’s memory', () => {
  it('the first mission of a life to write a key owns it; the scene owners stay the readers’ owners', () => {
    const own = actFlagOwners()
    expect(own.get('script:OPEN:station')).toBe('open-radio')
    expect(own.get('script:F01:thing')).toBe('f01-drawer')
    expect(own.get('script:F03:gap')).toBe('f03-window')
    expect(own.get('script:F03:honest')).toBe('m03-rafis-bank')
    expect(own.get('script:F22:key')).toBe('m19-ghost-hall')
    // a key a replay also remembers is read through its own copy (the card's banner is its own banner)
    expect(own.get('script:banner:held')).toBeTruthy()
  })

  it('playing the same act from two missions leaves the first mission’s flags intact', () => {
    // open-radio holds the station clean; the card that replays the radio (M01) loses it in the hiss
    const first = newAct('radio-dial', {seed: 3}) as Extract<ActState, {act: 'radio-dial'}>
    first.dial = first.station; first.aerial = 1; first.grabbed = 'aerial'; run(first, 2.5)
    const second = newAct('radio-dial', {seed: 4}); run(second, 46)
    let s = applyEffects(newLife(), missionActEffects('open-radio', actResult(first))).state
    expect(s.flags['script:OPEN:station']).toBe('clear')
    s = applyEffects(s, missionActEffects('m01-frequency', actResult(second))).state
    expect(s.flags['script:OPEN:station']).toBe('clear')
    expect(s.flags['script:m01-frequency:act:OPEN:station']).toBe('hiss')
    expect(s.flags['act:open-radio']).toBe('clean'); expect(s.flags['act:m01-frequency']).toBe('part')
    // a key only a replay writes is the replay's own; a path act replayed by a card writes under the card
    expect(actFlagFor('m03-rafis-bank', 'script:F03:honest')).toBe('script:F03:honest')
    const route = [...actFlagOwners().entries()].find(([k]) => k === 'act:four-journeys:route')![1]
    const other = SCRIPT_MISSIONS.find(m => m.id !== route && m.approaches.some(a => a.steps.some(st => st.do === 'talk' && actAfterSay(st.say) === 'four-journeys')))!
    expect(actFlagFor(other.id, 'act:four-journeys:route')).toBe(`script:${other.id}:act:four-journeys:route`)
  })
})

describe('the ten sharpened chapters', () => {
  const all = [...CHAPTERS, ...CHAPTERS_LATE]
  it('keep their ids, and no way is only a walk: every way has somebody to talk to, and each opens a real act on one way at least', () => {
    for (const id of SHARPENED) {
      const c = chapterOf(id)!; expect(c, id).toBeTruthy(); expect(SCRIPT_MISSIONS.some(m => m.id === id)).toBe(true)
      for (const w of c.ways) expect(w.steps.some(s => s.do === 'talk'), `${id}/${w.id}`).toBe(true)
      expect(Object.keys(c.acts ?? {}).length, id).toBeGreaterThan(0)
      for (const [say, act] of Object.entries(c.acts ?? {})) { expect(ACTS).toContain(act as ActId); expect(actAfterSay(say)).toBe(act); expect(say in STORY_WORDS, say).toBe(true) }
      for (const w of c.ways) for (const st of w.steps) if (st.do === 'talk') expect(st.say in STORY_WORDS, st.say).toBe(true)
      if (c.converge.do === 'talk') expect(c.converge.say in STORY_WORDS).toBe(true)
    }
    expect(all.length).toBeGreaterThan(SHARPENED.length)
  })

  it('the dilemma costs something: some answer of the middle scene lowers a bond, the name or the purse', () => {
    for (const id of SHARPENED) {
      const c = chapterOf(id)!
      const costs = c.turn.flatMap(t => t.fx ?? []).filter(e => ('bond' in e && e.n < 0) || ('rep' in e && e.rep < 0) || ('money' in e && e.money < 0))
      expect(costs.length, id).toBeGreaterThan(0)
    }
  })

  it('the aftermath is not a flat line: it reads the choice, and the next chapter’s first line remembers it', () => {
    for (const id of SHARPENED) {
      const c = chapterOf(id)!
      expect(c.aftermath.length, id).toBeGreaterThanOrEqual(3)
      expect(c.aftermath.some(e => 'flag' in e && e.when) || c.close?.choices.some(x => (x.fx ?? []).some(e => 'flag' in e && /F18:square/.test(e.flag))), id).toBe(true)
    }
    for (const m of FUN_MEMORIES) expect(m.to in STORY_WORDS, m.to).toBe(true)
    // lived: the tall tale of the day after is what the new boy has heard
    const s = applyEffects(newLife(), [...chapterOf('f05-after')!.ways.find(w => w.id === 'bigger')!.fx!, ...chapterOf('f05-after')!.aftermath]).state
    expect(s.flags['script:F05:tale']).toBe('tall')
    expect(remembered(s, 'story.m.f08-table.offer')).toBe('story.m.f08-table.offer.tall')
  })

  it('say no year, no score, no club and no real name, and Dad is alive in every line', () => {
    const src = readFileSync('lib/life/hood/story/script/words-fun.ts', 'utf8')
    expect(src).not.toMatch(/\b(19|20)\d\d\b/); expect(src).not.toMatch(/\b\d+\s*[-–:]\s*\d+\b/)
    expect(src).not.toMatch(/Olympiacos|Panathinaikos|AEK|Celtic|Pauli|Partizan|Fenerbah|Raja|Zrinjski|Hapoel|Atalanta/i)
    expect(src).not.toMatch(/\b(die|died|dies|dying|death|dead|funeral|grave|buried|passed away|coffin)\b/i)
  })
})

describe('no new replay takes an earlier scene’s keys', () => {
  it('every key a card or a chapter reads from an act is owned by the mission that reads it (or read through its own copy)', () => {
    const own = actFlagOwners()
    // the keys the cards' own lines and turns read (cards.ts), with the card that reads them
    const reads: [string, string][] = [['script:F03:honest', 'm03-rafis-bank'], ['script:F08:paste', 'm04-last-square'], ['script:F08:flick', 'm04-last-square'], ['script:F02:kid', 'm06-double-knot'], ['script:F13:debt', 'm12-paycheck'], ['script:F14:gift', 'm13-one-chair'], ['script:F18:call', 'm17-two-circles'], ['script:F22:key', 'm19-ghost-hall']]
    for (const [k, m] of reads) expect(own.get(k), k).toBe(m)
    for (const [k, m] of [['script:OPEN:station', 'open-radio'], ['script:OPEN:first-touch', 'open-wall'], ['script:F01:thing', 'f01-drawer'], ['script:F03:gap', 'f03-window'], ['script:F06:opened', 'f06-envelope'], ['script:F09:echo', 'f09-place'], ['script:F11:timetable', 'f11-last']] as [string, string][]) expect(own.get(k), k).toBe(m)
  })
})
