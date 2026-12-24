/**
 * LIFE · the run without a bus (lib/life/hood/acts3d/run.ts): the script sends him running on some thirty ways that never
 * mention one, so a race to the corner has a chalk line and a friend, and leaving has nothing at all, and a way back.
 */
import {describe, expect, it} from 'vitest'
import {ACTS3D_WORDS} from '@/lib/life/hood/acts3d/words'
import {canTurn, fetchPal, RUN, RUN_DEF, runHold, type RunS} from '@/lib/life/hood/acts3d/run'
import {entryOf} from '@/lib/life/hood/acts3d/film'
import {stat3d, story3d} from '@/lib/life/hood/acts3d/shell3d'

const start = (v: string, seed = 3): RunS => RUN_DEF.start({act: 'four-journeys' as RunS['act'], seed, level: 0, v})
const play = (s: RunS, hand: (s: RunS) => void): RunS => { for (let i = 0; i < 60 * 60 && !s.done; i++) { hand(s); RUN_DEF.step(s, 1 / 60) } return s }
/** a fair hand: sprints with breath, lets go before it is gone, and goes round what is in front */
const fair = (s: RunS): void => { runHold(s, s.breath > (s.held ? 0.08 : 0.5)); const o = s.obstacles.find(x => !x.hit && x.v > s.v && x.v - s.v < 4 && x.lane === s.lane); if (o) s.lane = [0, 1, 2].find(l => !s.obstacles.some(x => x.lane === l && Math.abs(x.v - o.v) < 1.5)) ?? s.lane }

describe('the run without a bus', () => {
  it('draws no bus, no stop and no clock; the race has a chalk line, leaving has nothing', () => {
    const a = RUN_DEF.scene(start('street')), b = RUN_DEF.scene(start('leave')), c = RUN_DEF.scene(start('bus'))
    expect(a).toMatchObject({k: 'run', bus: null, finish: RUN.stop}); expect(b).toMatchObject({k: 'run', bus: null, finish: null}); expect(c).toMatchObject({k: 'run', bus: {doors: true}})
    expect(RUN_DEF.cast(start('leave'))).toEqual([])
  })
  it('a race ends three ways, and all three are reached: first, together, second', () => {
    const ends = new Set<string>()
    for (let seed = 1; seed < 14; seed++) {
      ends.add(play(start('street', seed), fair).end!)
      ends.add(play(start('street', seed), s => { fair(s); if (s.pal.state === 'stitch') fetchPal(s) }).end!)
      ends.add(play(start('street', seed), () => {}).end!)
    }
    expect([...ends].sort()).toEqual(['first', 'second', 'together'])
  })
  it('leaving: the cry comes once; turning round is only possible after it, and both ends are remembered', () => {
    const on = play(start('leave'), fair); expect(on.end).toBe('gone'); expect(RUN_DEF.result(on).flags).toMatchObject({'act:run:leave': 'gone'})
    let early = 0, said = 0
    const back = play(start('leave'), s => { fair(s); if (!s.bark) { early += fetchPal(s).length } else if (canTurn(s) && s.v > RUN.cry + 5) said += fetchPal(s).length })
    expect(early).toBe(0); expect(said).toBeGreaterThan(0); expect(back.end).toBe('back'); expect(back.v).toBeLessThan(1); expect(RUN_DEF.stars(back)).toBe(3)
  })
  it('every ending has a number, a line and a film with words', () => {
    for (const v of ['street', 'leave']) for (let seed = 1; seed < 8; seed++) for (const go of [fair, () => {}, (s: RunS) => { fair(s); if (s.pal.state === 'stitch' || canTurn(s)) fetchPal(s) }, (s: RunS) => { RUN_DEF.tap(s) }]) {
      const s = play(start(v, seed), go); expect(s.done).toBe(true)
      expect(ACTS3D_WORDS[stat3d(s).key], stat3d(s).key).toBeTruthy()
      const r = story3d(s.act, RUN_DEF.result(s)); expect(ACTS3D_WORDS[r], r).toBeTruthy()
      expect(ACTS3D_WORDS[RUN_DEF.words(s).goal], RUN_DEF.words(s).goal).toBeTruthy(); expect(entryOf(s).length).toBe(2)
    }
  })
})
