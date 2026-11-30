import {describe, expect, it} from 'vitest'
import {TO_TWO, gameAim, gameBall, gamePress, gameStart, gameStep, inCircle, type CourtEvent, type CourtGame} from '@/lib/life/hood/courtGame'
import {hoodLevel} from '@/lib/life/hood/level'
import {onLines} from '@/lib/life/hood/places/court'
import {hoodWord} from '@/lib/life/hood/words'

const c = hoodLevel({id: 'x', skin: {strings: {}}, cast: {}, born: 1978} as never, 7).hood!.court!

/** play a game: `good[i]` is whether he waits for the posts on chance i */
function play(good: boolean[]): {g: CourtGame; ev: CourtEvent[]} {
  let g = gameStart(0), t = 0; const ev: CourtEvent[] = []
  for (const ok of good) { if (g.phase === 'done') break
    let n = 0; while (n++ < 4000) { const a = gameAim(g, t)!; if (ok ? Math.abs(a) < TO_TWO.zone * 0.5 : Math.abs(a) > 0.9) break; t += 1 / 60 }
    g = gamePress(g, t); expect(g.phase).toBe('fly')
    n = 0; while (g.phase === 'fly' && n++ < 4000) { t += 1 / 60; const r = gameStep(g, t); g = r.g; ev.push(...r.ev) } }
  return {g, ev}
}

describe('LIFE · to two, on the court (lib/life/hood/courtGame.ts)', () => {
  it('begins in the centre circle, which is on the lines', () => {
    expect(inCircle(c, c.centre.x + 1, c.centre.z)).toBe(true); expect(inCircle(c, c.lines.x0, c.lines.z0)).toBe(false); expect(onLines(c, c.centre.x, c.centre.z)).toBe(true)
  })
  it('two in the posts wins it two–nil; wide and they break; first to two ends it either way', () => {
    const w = play([true, true, true]); expect(w.ev.at(-1)).toEqual({k: 'full', won: true, us: 2, them: 0}); expect(w.g.phase).toBe('done'); expect(w.g.n).toBe(2)
    const l = play([false, false]); expect(l.ev.at(-1)).toEqual({k: 'full', won: false, us: 0, them: 2})
    const m = play([false, true, true]); expect(m.ev.filter(e => e.k === 'goal').map(e => e.k === 'goal' ? e.side : '')).toEqual(['them', 'us', 'us']); expect(m.ev.at(-1)).toMatchObject({k: 'full', won: true, us: 2, them: 1})
  })
  it('a press without looking is wide, each chance swings quicker, and a press with no ball at his feet changes nothing', () => {
    const g = gameStart(5); expect(Math.abs(gameAim(g, 5)!)).toBeGreaterThan(0.99)
    const fly = gamePress(g, 5); expect(fly.last).toBe('them'); expect(gamePress(fly, 5.1)).toBe(fly); expect(gameAim(fly, 5.1)).toBeNull()
    const q0 = Math.PI / 2 / TO_TWO.speed, g2: CourtGame = {...g, n: 2}
    expect(Math.abs(gameAim(g, 5 + q0)!)).toBeLessThan(0.01); expect(Math.abs(gameAim(g2, 5 + q0)!)).toBeGreaterThan(0.2)
  })
  it('the ball is where the picture needs it: at his feet, then into the far goal or away into ours, and gone when it is over', () => {
    const me = {x: c.centre.x, z: c.centre.z}, g = gameStart(0)
    expect(gameBall(g, 0, c, me)!.x).toBeCloseTo(me.x + 0.35, 5)
    const ours: CourtGame = {...g, phase: 'fly', t0: 1, last: 'us'}, theirs: CourtGame = {...ours, last: 'them'}
    expect(gameBall(ours, 1 + TO_TWO.fly, c, me)!.x).toBeCloseTo(c.lines.x1, 5); expect(gameBall(theirs, 1 + TO_TWO.fly, c, me)!.x).toBeCloseTo(c.lines.x0, 5)
    expect(gameBall(ours, 1 + TO_TWO.fly / 2, c, me)!.y).toBeGreaterThan(0.5); expect(gameBall({...g, phase: 'done'}, 9, c, me)).toBeNull()
  })
  it('has words for every line', () => {
    for (const k of ['hood.court.use', 'hood.court.shoot', 'hood.court.start', 'hood.court.start.sub', 'hood.court.goal.us', 'hood.court.goal.them', 'hood.court.score', 'hood.court.won', 'hood.court.won.sub', 'hood.court.won.first', 'hood.court.lost', 'hood.court.lost.sub', 'hood.court.left']) expect(hoodWord(k), k).not.toBe(k)
  })
})
