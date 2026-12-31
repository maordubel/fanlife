import {describe, expect, it} from 'vitest'
import {actDone, actInput, actResult, actStep, actTap, newAct, type ActState} from '@/lib/life/hood/acts/acts'
import {BIBLE_ACTS} from '@/lib/life/hood/acts/bible-ids'
import {CRATES, GIVE, MIC, PACE, REBUILD, RUN, TRIALS, boardShows, coneAt, fiftyY, type Crates, type Give, type Mic, type Pace, type Rebuild, type Run, type Trials} from '@/lib/life/hood/acts/bible'
import {extraDef} from '@/lib/life/hood/acts/registry'
import {CARDS} from '@/lib/life/hood/story/script/cards'
import {HANDS_WORDS} from '@/lib/life/hood/story/script/words-hands'
import {storyLineOf} from '@/lib/life/hood/acts/shell'

/**
 * LIFE GOLD · file 06 — the authored missions' own mini-games, played as the bible writes them (stages, ONE-SHOT stages
 * that keep the first answer, the timing that makes them a game), each with a tap way that reaches the end.
 */
const at = (x: number, y: number) => ({x, y})
const play = (s: ActState, n = 3000) => { for (let i = 0; i < n && !actDone(s); i++) actStep(s, 0.05); return s }
const tapThrough = (s: ActState) => { for (let i = 0; i < 2400 && !actDone(s); i++) { if (i % 8 === 0) actTap(s); actStep(s, 0.05) } return s }
const swipe = (s: ActState, a: {x: number; y: number}, b: {x: number; y: number}) => { actInput(s, {k: 'down', p: a, t: 0}); actInput(s, {k: 'move', p: b, t: 80}); return actInput(s, {k: 'up', p: b, t: 160}) }
const touch = (s: ActState, p: {x: number; y: number}) => { actInput(s, {k: 'down', p, t: 0}); return actInput(s, {k: 'up', p, t: 40}) }

describe('the bible’s mini-games are registered, worded and opened by their missions', () => {
  it('every act registers, has its words, and its tap way ends it with a story line', () => {
    for (const id of BIBLE_ACTS) {
      expect(extraDef(id), id).not.toBeNull()
      for (const k of ['title', 'tap', 'meter', 'scene', 'do']) expect(HANDS_WORDS[`story.act.${id}.${k}`], `${id}.${k}`).toBeTruthy()
      expect(HANDS_WORDS[`story.act.${id}.do`]!.split(/\s+/).length, id).toBeLessThanOrEqual(6)
      const s = tapThrough(newAct(id as never, {seed: 3}))
      expect(actDone(s), id).toBe(true)
      const r = actResult(s)
      for (const f of Object.keys(r.flags)) expect(f, id).toMatch(/^script:F\d\d:/)
      expect(storyLineOf(id, r).startsWith(`story.act.${id}.story.`), `${id} ${JSON.stringify(r.flags)}`).toBe(true)
    }
  })
  it('the missions open the bible’s verb, not a borrowed one', () => {
    const opens = (m: string) => Object.values(CARDS.find(c => c.id === m)!.acts)
    expect(opens('m03-rafis-bank')).toContain('cuff-roll')
    expect(opens('m07-chalk')).toEqual(['chalk-goal'])
    expect(opens('m08-dust-pitch')).toContain('dust-trials')
    // (the crowd between him and the last bus is played in the street, gap by gap: way-acts, through-crowd `against`)
    expect(opens('m10-rival-bus')).toEqual([])
    expect(opens('m12-paycheck')).toEqual(['crate-shift', 'kit-detective']) /* the foreman's notes, and then what he does with them */
    expect(opens('m13-one-chair')).toContain('keepsake-give')
    expect(opens('m15-espresso')).toEqual(['cup-table'])
    expect(opens('m16-twenty-seconds')).toEqual(['touchline-mic'])
    expect(opens('m21-alexs-shift')).toContain('encore-beat')
    // (the walk home beside him is played in the street since wave 5: way-acts, dads-hand `old`; the card opens nothing)
    expect(opens('m22-dads-pace')).toEqual([])
    expect(opens('m24-two-tickets')).toContain('concourse-walk')
  })
})

describe('the stages play as written', () => {
  it('chalk goal: a look first, then memory; pieces dropped on their spots draw it true', () => {
    const s = newAct('chalk-goal' as never, {seed: 9}) as unknown as Rebuild
    expect(s.phase).toBe('look')
    actStep(s as never, REBUILD.lookS + 0.05)
    expect(s.phase).toBe('place')
    for (const q of s.pieces) { actInput(s as never, {k: 'down', p: q.tray, t: 0}); actInput(s as never, {k: 'up', p: q.home, t: 50}) }
    expect(actDone(s as never)).toBe(true)
    expect(actResult(s as never).flags['script:F05:chalk']).toBe('true')
  })
  it('cup table: the rival shoves pieces back off; ONE-SHOT toast keeps the first touch', () => {
    const s = newAct('cup-table' as never, {seed: 4}) as unknown as Rebuild
    actStep(s as never, REBUILD.lookS + 0.05)
    for (const q of s.pieces) { actInput(s as never, {k: 'down', p: q.tray, t: 0}); actInput(s as never, {k: 'up', p: q.home, t: 50}) }
    expect(s.phase).toBe('place')
    // he shoves; you put it back, until the argument is spent
    for (let i = 0; i < 400 && s.phase === 'place'; i++) { actStep(s as never, 0.05); const q = s.pieces.find(x => !x.set); if (q) { actInput(s as never, {k: 'down', p: q.p, t: 0}); actInput(s as never, {k: 'up', p: q.home, t: 50}) } }
    expect(s.shoves).toBeGreaterThanOrEqual(2)
    expect(s.phase).toBe('toast')
    // touch while his glass is far from the middle: walked, and no second chance
    for (let i = 0; i < 100 && Math.abs(s.glass) < 0.3; i++) actStep(s as never, 0.02)
    touch(s as never, at(0.5, 0.6))
    expect(s.clink).toBe('walked'); expect(actDone(s as never)).toBe(true)
    expect(actResult(s as never).flags['script:F16:toast']).toBe('walked')
  })
  it('dust trials: cut on the cone, a tackle too early is a foul, the 50/50 is one touch', () => {
    const s = newAct('dust-trials' as never, {seed: 2}) as unknown as Trials
    for (let k = 0; k < TRIALS.cones; k++) { actStep(s as never, coneAt(k) - s.pt); touch(s as never, at(s.sides[k] === 'L' ? 0.2 : 0.8, 0.6)) }
    expect(s.cut).toBe(TRIALS.cones); expect(s.phase).toBe('tackle')
    actStep(s as never, 0.2); touch(s as never, at(0.5, 0.5))
    expect(s.fouls).toBe(1)
    actStep(s as never, s.loose[1]! + 0.1 - s.pt); touch(s as never, at(0.5, 0.5))
    expect(s.tackled).toBe(true); expect(s.phase).toBe('fifty')
    actStep(s as never, 0.3); expect(fiftyY(s.pt)).toBeLessThan(TRIALS.fiftyWin[0])
    touch(s as never, at(0.5, 0.5)); expect(s.fifty).toBe('lost'); expect(s.phase).toBe('sign')
    play(s as never); expect(actResult(s as never).flags['script:F07:trial']).toBe('late')
  })
  it('platform: miss the bus and the rival bus comes; wait it out and the cab carries the kid if you pay', () => {
    const s = newAct('platform-run' as never, {seed: 5}) as unknown as Run
    actStep(s as never, RUN.busS + 0.1)
    expect(s.phase).toBe('rival')
    actStep(s as never, RUN.rivalS + 0.1)
    expect(s.phase).toBe('cab')
    const kid = s.fans.findIndex(f => f.kid), others = s.fans.map((_, i) => i).filter(i => i !== kid).slice(0, 2)
    for (const [k, f] of [kid, ...others].entries()) { actInput(s as never, {k: 'down', p: s.fans[f]!.p, t: 0}); actInput(s as never, {k: 'up', p: RUN.seats[k]!, t: 50}) }
    for (let c = 0; c < 3; c++) { actInput(s as never, {k: 'down', p: s.coins[0]!, t: 0}); actInput(s as never, {k: 'up', p: RUN.dash, t: 50}) }
    expect(actDone(s as never)).toBe(true)
    expect(actResult(s as never).flags).toMatchObject({'script:F10:way': 'cab', 'script:F11:kid': 'carried'})
  })
  it('platform: a swipe up in the bay is the rival bus, a choice the story keeps', () => {
    const s = newAct('platform-run' as never, {seed: 5}) as unknown as Run
    actStep(s as never, RUN.busS + 0.1)
    swipe(s as never, at(0.5, 0.8), at(0.5, 0.4))
    expect(actResult(s as never).flags['script:F10:way']).toBe('rival-bus')
  })
  it('crate shift: a hurried swipe breaks the glass; with the last crate up the foreman counts the notes into his palm, and that is the end (court 21)', () => {
    const shift = (fling: boolean) => { const s = newAct('crate-shift' as never, {seed: 8}) as unknown as Crates, g = s.kinds.indexOf('glass')
      for (let k = 0; k < s.kinds.length; k++) {
        if (!fling || k !== g) { touch(s as never, at(s.kinds[k] === 'glass' ? 0.2 : 0.8, 0.5)); continue }
        // a fling, not a lift: under a tenth of a second across the stockroom
        actInput(s as never, {k: 'down', p: at(0.9, 0.4), t: 0}); actStep(s as never, 0.05); actInput(s as never, {k: 'up', p: at(0.1, 0.4), t: 50})
      }
      expect(s.phase).toBe('pay'); expect(s.paid).toBe(0); expect(actDone(s as never)).toBe(false)
      // one by one, without a touch of his: nothing is split here (that is the kitchen table's, `kit-detective` wages)
      const seen: number[] = []; for (let i = 0; i < 400 && !actDone(s as never); i++) { touch(s as never, at(0.2, 0.8)); actStep(s as never, 0.05); if (seen[seen.length - 1] !== s.paid) seen.push(s.paid) }
      expect(seen).toEqual(Array.from({length: s.paid + 1}, (_, n) => n)); return s }
    const well = shift(false), broken = shift(true)
    expect(well.paid).toBe(CRATES.notes); expect(actResult(well as never)).toMatchObject({grade: 'clean', flags: {'script:F13:van': 'whole'}})
    expect(broken.dropped).toBe(1); expect(broken.paid).toBe(CRATES.notes - 1); expect(actResult(broken as never).flags['script:F13:van']).toBe('glass')
    for (const s of [well, broken]) expect(Object.keys(actResult(s as never).flags).join()).not.toMatch(/debt|split|pocket|shirt/)
    const idle = play(newAct('crate-shift' as never, {seed: 8})) as unknown as Crates; expect(actDone(idle as never)).toBe(true); expect(actResult(idle as never).flags['script:F13:van']).toBe('behind')
  })
  it('touchline mic: the call is one touch, only his number counts, and twenty seconds is the cut', () => {
    const s = newAct('touchline-mic' as never, {seed: 12}) as unknown as Mic
    actStep(s as never, MIC.holdS + 0.01)
    expect(s.phase).toBe('board')
    // tap the board on a number that is not his: missed, and the board is done with you
    while (boardShows(s) === s.amit) actStep(s as never, 0.1)
    touch(s as never, at(0.5, 0.25))
    expect(s.called).toBe(false)
    expect(s.phase).toBe('pull')
    play(s as never)
    expect(s.t).toBeLessThanOrEqual(MIC.live + 0.1)
    expect(actResult(s as never).flags['script:F17:live']).toBe('missed')
  })
  it('touchline mic: his number, then the mic back in time', () => {
    const s = newAct('touchline-mic' as never, {seed: 12}) as unknown as Mic
    actStep(s as never, MIC.holdS + 0.01)
    while (boardShows(s) !== s.amit) actStep(s as never, 0.05)
    touch(s as never, at(0.5, 0.25))
    swipe(s as never, at(0.5, 0.5), at(0.5, 0.8))
    expect(actResult(s as never).flags['script:F17:live']).toBe('called')
  })
  it('Dad’s pace: steps on his footfall are in step; rushing runs ahead', () => {
    const on = newAct('dads-pace' as never, {seed: 1}) as unknown as Pace
    for (let k = 1; k <= 8; k++) { actStep(on as never, k * on.period - on.pt); actInput(on as never, {k: 'down', p: at(0.5, 0.5), t: 0}) }
    play(on as never)
    expect(actResult(on as never).flags['script:F27:pace']).toBe('with-him')
    const fast = newAct('dads-pace' as never, {seed: 1}) as unknown as Pace
    for (let k = 1; k <= 8; k++) { actStep(fast as never, k * fast.period - 0.45 - fast.pt); actInput(fast as never, {k: 'down', p: at(0.5, 0.5), t: 0}) }
    play(fast as never)
    expect(actResult(fast as never).flags['script:F27:pace']).toBe('ahead')
    expect(PACE.walkS).toBe(12)
  })
  it('cuffs: even short rolls are neat; a long yank creases', () => {
    const s = newAct('cuff-roll' as never, {seed: 1})
    for (let k = 0; k < 6; k++) { const x = k % 2 ? 0.73 : 0.27, y = 0.8 - Math.floor(k / 2) * 0.06; swipe(s, at(x, y), at(x, y - 0.12)) }
    expect(actResult(s).flags['script:F03:cuffs']).toBe('neat')
    const c = newAct('cuff-roll' as never, {seed: 1})
    swipe(c, at(0.27, 0.8), at(0.27, 0.45))
    for (let k = 1; k < 6; k++) actTap(c)
    expect(actResult(c).flags['script:F03:cuffs']).toBe('creased')
  })
  it('keepsake: let go too soon and it comes back; held in that hand, it is theirs for good', () => {
    const s = newAct('keepsake-give' as never, {seed: 1})
    actInput(s, {k: 'down', p: GIVE.home, t: 0}); actInput(s, {k: 'move', p: GIVE.hands, t: 50}); actStep(s, 0.3); actInput(s, {k: 'up', p: GIVE.hands, t: 100})
    expect(actDone(s)).toBe(false)
    actInput(s, {k: 'down', p: GIVE.home, t: 0}); actInput(s, {k: 'move', p: GIVE.hands, t: 50}); actStep(s, 1)
    expect(actResult(s).flags['script:F14:gave']).toBe('scarf')
    // the hand closes before the card turns, and there is no taking it back
    expect(actDone(s)).toBe(false); actInput(s, {k: 'up', p: GIVE.home, t: 200}); expect(actResult(s).flags['script:F14:gave']).toBe('scarf'); play(s); expect(actDone(s)).toBe(true)
  })
  it('keepsake: one object, the scene’s, and the hand is that person’s (court 36)', () => {
    const met = new Set<string>()
    for (let seed = 0; seed < 6; seed++) { const s = newAct('keepsake-give' as never, {seed}) as unknown as Give; met.add(`${s.k}-${s.to}`); expect(s).not.toHaveProperty('items') }
    expect(met.size).toBe(6)
    for (const v of ['badge-old', 'shirt-child']) for (const seed of [1, 2, 3]) { const s = tapThrough(newAct('keepsake-give' as never, {seed, v})) as unknown as Give, r = actResult(s as never); expect(`${r.flags['script:F14:gave']}-${r.flags['script:F14:to']}`).toBe(v); expect(s.bk!.key).toBe(`story.act.keepsake-give.bark.to.${s.to}`) }
  })
})

describe('the scene talks back (banter)', () => {
  it('every line somebody says during a bible act has words', () => {
    for (const id of BIBLE_ACTS) for (let seed = 1; seed <= 6; seed++) {
      const s = newAct(id as never, {seed}) as ActState & {bk?: {key: string}}, said = new Set<string>()
      let r = seed
      const rnd = () => { r = (Math.imul(r, 1103515245) + 12345) >>> 0; return (r >>> 8) / 16777216 }
      for (let i = 0; i < 900 && !actDone(s); i++) {
        actStep(s, 0.05)
        if (i % 5 === 0) { const a = at(rnd(), rnd()), b = at(rnd(), rnd()); actInput(s, {k: 'down', p: a, t: 0}); actInput(s, {k: 'move', p: b, t: 30}); actInput(s, {k: 'up', p: b, t: 60}) }
        if (i % 37 === 0) actTap(s)
        if (s.bk) said.add(s.bk.key)
      }
      for (const k of said) expect(HANDS_WORDS[k], k).toBeTruthy()
    }
  })
})

describe('a game in every way (way-acts.ts)', () => {
  it('every way of every mission plays something: an act on a line, a skill, the wall, or its own game', async () => {
    const {MISSIONS} = await import('@/lib/life/hood/story/director')
    const {wayAct, CHAPTER_ACTS, HAND_ACTS} = await import('@/lib/life/hood/story/way-acts')
    const {actAfterSay} = await import('@/lib/life/hood/story/script')
    const {CHALLENGES} = await import('@/lib/life/hood/story/challenge/table')
    const plain: string[] = [], count: Record<string, number> = {}
    for (const m of MISSIONS) for (const a of m.approaches) {
      const own = a.steps.some(st => st.do === 'talk' && actAfterSay(st.say)) || CHALLENGES[`${m.id}/${a.id}`]?.kind === 'play' || m.id.endsWith('-wall')
      const w = wayAct(m, a.id)
      if (w) { expect(extraDef(w.act) ?? w.act, `${m.id}/${a.id}`).toBeTruthy(); expect(w.at).toBeGreaterThanOrEqual(0); expect(w.at).toBeLessThan(a.steps.length); count[w.act] = (count[w.act] ?? 0) + 1 }
      if (!own && !w && a.steps.length) plain.push(`${m.id}/${a.id}`)
    }
    // (two scenes of his first day are lived and not played: at his father's table, and the ticket that is given away. The game of that day is its evening: first-day.ts)
    const {WRITTEN_LATER} = await import('@/lib/life/hood/story/first-day')
    expect(plain.filter(k => !WRITTEN_LATER.includes(k.split('/')[0]!))).toEqual([])
    // the written life's chapters are chosen by hand, every one of them a real act (one game, or a hand's list way by way)
    for (const m of MISSIONS.filter(q => q.kind === 'main')) if (!m.id.endsWith('-wall') && m.id !== 'the-way-in') expect(CHAPTER_ACTS[m.id] ?? HAND_ACTS[m.id], m.id).toBeTruthy()
    // variety: no one game is more than a fifth of the ways
    const total = Object.values(count).reduce((a, b) => a + b, 0)
    for (const [k, n] of Object.entries(count)) expect(n / total, k).toBeLessThan(0.2)
  })
})
