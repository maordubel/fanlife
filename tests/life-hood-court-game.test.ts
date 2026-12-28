import {describe, expect, it} from 'vitest'
import {MOVES_DEF, TWO, movesInput, movesStart, movesStep, movesTap, movesStars, type MovesS} from '@/lib/life/hood/acts3d/moves'
import {ACTS3D_WORDS} from '@/lib/life/hood/acts3d/words'
import {COURT_ACT, WINS_FLAG, WON_FLAG, courtEnd, inCircle} from '@/lib/life/hood/courtGame'
import {newLife} from '@/lib/life/hood/story/director'
import {hoodLevel} from '@/lib/life/hood/level'
import {onLines} from '@/lib/life/hood/places/court'
import {hoodWord} from '@/lib/life/hood/words'

const c = hoodLevel({id: 'x', skin: {strings: {}}, cast: {}, born: 1978} as never, 7).hood!.court!
/** play it out: `press` is what he does whenever the ball is his */
function play(seed: number, press: (s: MovesS) => void): MovesS {
  const s = movesStart({act: COURT_ACT as never, seed, level: 1, v: 'two'}); let n = 0
  while (!s.done && n++ < 60 * 400) { if (s.phase === 'give' || s.phase === 'go') press(s); movesStep(s, 1 / 60) }
  expect(s.done, `seed ${seed}`).toBe(true); return s
}

describe('LIFE · to two, on the court (lib/life/hood/courtGame.ts, acts3d/moves.ts v two)', () => {
  it('is offered in the centre circle, which is on the lines', () => {
    expect(inCircle(c, c.centre.x + 1, c.centre.z)).toBe(true); expect(inCircle(c, c.lines.x0, c.lines.z0)).toBe(false); expect(onLines(c, c.centre.x, c.centre.z)).toBe(true)
  })
  it('ends at two for one of them, never both, and the ways through win it', () => {
    let won = 0
    for (let seed = 1; seed <= 24; seed++) { const s = play(seed, x => { if (x.pt > 0.3) movesTap(x) }), {us, them} = {us: s.goals, them: s.two!.them}
      expect(Math.max(us, them), `seed ${seed}`).toBe(TWO.to); expect(us === TWO.to && them === TWO.to).toBe(false); if (us === TWO.to) won++
      expect(s.log.filter(Boolean)).toHaveLength(us) }
    expect(won).toBeGreaterThan(12)
  })
  it('a ball he never plays is a break: the boy who has it runs past him, and it is theirs', () => {
    const s = movesStart({act: COURT_ACT as never, seed: 3, level: 0, v: 'two'})
    let n = 0; while (s.two!.run === null && n++ < 6000) movesStep(s, 1 / 60)
    const who = s.two!.run!, v0 = s.boys[who]!.v; for (let i = 0; i < 90; i++) movesStep(s, 1 / 60)
    expect(s.boys[who]!.v).toBeLessThan(v0 - 1.5); expect(Math.hypot(s.ball.u - s.boys[who]!.u, s.ball.v - s.boys[who]!.v)).toBeLessThan(1.3)
    expect(s.two!.them).toBe(1); expect(s.call?.key).toBe('story.act3d.call.moves.two.0-1')
    while (!s.done) movesStep(s, 1 / 60)
    expect([s.goals, s.two!.them]).toEqual([0, 2]); expect(movesStars(s)).toBe(0)
  })
  it('a drawn ball straight at the boy in the way is his', () => {
    const s = movesStart({act: COURT_ACT as never, seed: 5, level: 1, v: 'two'}); while (s.phase !== 'give') movesStep(s, 1 / 60)
    const b = s.boys[0]!; s.draw = {path: [{u: b.u, y: 0.11, v: b.v}, {u: b.u, y: 0.11, v: b.v + 1.5}], t: 0, moved: true}; movesInput(s, {k: 'up', p: {x: -9, y: -9}, t: 1})
    const phase = (): string => s.phase
    let n = 0; while (phase() !== 'after' && n++ < 600) movesStep(s, 1 / 60)
    expect(s.how).toBe('cut'); expect(s.two!.run).toBe(0)
  })
  it('the yard of the story is as it was: five moves, no score against him, its own flags', () => {
    const s = movesStart({act: COURT_ACT as never, seed: 1, level: 1, mode: 'shoot'}); let n = 0
    while (!s.done && n++ < 60 * 400) { if (s.phase === 'give' || s.phase === 'go') movesTap(s); movesStep(s, 1 / 60) }
    expect(s.two).toBeUndefined(); expect(s.log).toHaveLength(5); expect(Object.keys(MOVES_DEF.result(s).flags)).toContain('script:OPEN:first-touch')
  })
  it('its end lands on his life: a win is counted, the first is remembered, a loss and a walk-off change nothing', () => {
    const st = newLife(), s = play(2, x => { if (x.pt > 0.3) movesTap(x) }), r = MOVES_DEF.result(s)
    expect(r.flags['court:us']).toBe(s.goals); expect(Object.keys(r.flags).some(k => k.startsWith('script:'))).toBe(false)
    const a = courtEnd({'court:us': 2, 'court:them': 1}, st), b = courtEnd({'court:us': 2, 'court:them': 0}, a.state)
    expect(a).toMatchObject({won: true, key: 'won', sub: 'won.first'}); expect(a.state.flags).toMatchObject({[WON_FLAG]: true, [WINS_FLAG]: 1}); expect(a.state.rep).toBe(st.rep + 1)
    expect(b.sub).toBe('won.sub'); expect(b.state.flags[WINS_FLAG]).toBe(2); expect(b.state.rep).toBe(a.state.rep)
    expect(courtEnd({'court:us': 1, 'court:them': 2}, st)).toMatchObject({key: 'lost', state: st}); expect(courtEnd({}, st)).toMatchObject({key: 'left', state: st})
  })
  it('has words for every line', () => {
    for (const k of ['use', 'won', 'won.sub', 'won.first', 'lost', 'lost.sub', 'left']) expect(hoodWord(`hood.court.${k}`), k).not.toBe(`hood.court.${k}`)
    for (const k of ['say.to-two', 'say.dark']) expect(ACTS3D_WORDS).toHaveProperty([`story.act3d.moves.${k}`])
    for (const x of ['1-0', '2-0', '2-1', '1-1', '0-1', '0-2', '1-2']) expect(ACTS3D_WORDS).toHaveProperty([`story.act3d.call.moves.two.${x}`])
  })
})
