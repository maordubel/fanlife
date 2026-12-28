/**
 * LIFE · over the hats (`lib/life/hood/acts3d/lift.ts`): the finger leaves the glass and the boy flies, it comes back and his
 * father has him. Played to its end by a good hand, a late one, one that never comes, the button, the tap and by nobody; and in
 * every frame of it his father's hands are where he is going to be (rule life-mini-games-hand).
 */
import {describe, expect, it} from 'vitest'
import {BOY, DAD, handsOf, LIFT, LIFT_ID, LIFT_PLUG, liftCam, sightFor, toldOf, type LiftS} from '@/lib/life/hood/acts3d/lift'
import {missionById, newLife} from '@/lib/life/hood/story/director'
import {complicationTalk} from '@/lib/life/hood/story/play'
import {afterLines} from '@/lib/life/hood/story/remember'
import type {ActId} from '@/lib/life/hood/story/script/types'
import {wayAct} from '@/lib/life/hood/story/way-acts'

const ASPECT = 390 / 844, DT = 1 / 60, P = LIFT_PLUG, D = P.def
const make = (level = 0) => D.start({act: LIFT_ID as unknown as ActId, seed: 7, level}) as LiftS
const touch = (s: LiftS, k: 'down' | 'move' | 'up', x = 0.5) => D.input(s, {k, p: {x, y: 0.8}, t: s.t * 1000, aim: null, aspect: ASPECT})
/** a hand: how long it holds, how long it dares to look, whether it comes back at all */
function play(s: LiftS, o: {hold?: number; look?: number; back?: boolean; x?: number[]; each?: (s: LiftS) => void} = {}) {
  const {hold = 0.7, look = 0.9, back = true, x = [0.5]} = o
  while (!s.done && s.t < 60) {
    if (s.phase === 'hold' && !s.hand && s.pt > 0.2) touch(s, 'down', x[s.n % x.length])
    else if (s.phase === 'hold' && s.hand && s.dip >= Math.min(1, hold / LIFT.full)) { touch(s, 'move', x[s.n % x.length]); touch(s, 'up') }
    else if (s.phase === 'air' && back && !s.hand && s.seenFor > look) touch(s, 'down', x[s.n % x.length])
    D.step(s, DT); o.each?.(s)
  }
  return s
}
const seen = (s: LiftS) => s.saw.map(q => q.k)

describe('over the hats · it plays to its end', () => {
  it('a good hand sees three things in three throws, each higher than the last', () => {
    const tops = [0, 0, 0], s = play(make(), {each: q => { if (q.phase === 'air') tops[q.n] = Math.max(tops[q.n]!, q.y) } })
    expect(s.done).toBe(true); expect(D.stars(s), JSON.stringify(s.saw)).toBe(3); expect(new Set(seen(s)).size).toBe(3); expect(tops[1]!).toBeGreaterThan(tops[0]! + 0.2); expect(tops[2]!).toBeGreaterThan(tops[1]! + 0.2); expect(s.t).toBeLessThan(26)
  })
  it('a hand that never comes back is caught every time, and only the next throw is lower', () => {
    const tops = [0, 0, 0], s = play(make(), {back: false, each: q => { expect(q.y).toBeGreaterThanOrEqual(0); if (q.phase === 'air') tops[q.n] = Math.max(tops[q.n]!, q.y) }})
    expect(s.done).toBe(true); expect(s.late).toBe(3); expect(D.stars(s)).toBe(2); expect(tops[1]!).toBeLessThan(LIFT.top[1] - 0.05); expect(tops[1]!).toBeGreaterThan(LIFT.hands + 0.3)
  })
  it('nobody waits for ever: an idle hand, and one that lies there and never lifts, are thrown by his father and still see', () => {
    for (const rest of [false, true]) { const s = make(); if (rest) touch(s, 'down'); let first = 0; while (!s.done && s.t < 60) { D.step(s, DT); if (!first && s.phase === 'air') first = s.t }
      expect(first).toBeLessThanOrEqual(3.05); expect(s.done).toBe(true); expect(s.t).toBeLessThan(30); expect(s.saw.length).toBe(3); expect(D.stars(s)).toBe(1) }
  })
  it('the button and the tap finish it as well, and a quick nervous hand does too', () => {
    const b = make(); while (!b.done && b.t < 60) { if (b.phase === 'hold') { if (b.pt < 0.02) P.press(b, 'hold', true); else if (b.pt > 0.7 && b.hand) P.press(b, 'hold', false) } else if (b.phase === 'air' && b.seenFor > 0.8 && !b.hand) P.press(b, 'hold', true); D.step(b, DT) } expect(b.done).toBe(true); expect(D.stars(b)).toBe(3); expect(new Set(seen(b)).size).toBe(3)
    const t = make(); let k = 0; while (!t.done && t.t < 60) { D.step(t, DT); if ((k += DT) > 1.1) { k = 0; D.tap(t) } } expect(t.done).toBe(true); expect(D.stars(t)).toBeGreaterThanOrEqual(1)
    const n = make(); k = 0; let on = false; while (!n.done && n.t < 60) { D.step(n, DT); if ((k += DT) > 0.09) { k = 0; on = !on; touch(n, on ? 'down' : 'up') } } expect(n.done).toBe(true); expect(n.t).toBeLessThan(26)
  })
  it('a finger that comes back on the way up buys no look: only the hand that stays away sees, and lifted again before the top it does', () => {
    const early = make(); while (!early.done && early.t < 60) { if (early.phase === 'hold' && !early.hand && early.pt > 0.2) touch(early, 'down'); else if (early.phase === 'hold' && early.dip >= 1) touch(early, 'up'); else if (early.phase === 'air' && !early.hand && early.pt > 0.03) touch(early, 'down'); else if (early.phase === 'catch' && early.hand) touch(early, 'up'); D.step(early, DT) }
    expect(early.done).toBe(true); expect(early.saw).toEqual([]); expect(early.late).toBe(0); expect(D.stars(early)).toBe(1); expect(D.result(early).flags['act:lift:how']).toBe('sky'); expect(D.words(early).goal).toContain('goal.flew')
    const again = make(); touch(again, 'down'); for (let i = 0; i < 50; i++) D.step(again, DT); touch(again, 'up'); D.step(again, DT); touch(again, 'down'); D.step(again, DT); touch(again, 'up'); while (again.n < 1) D.step(again, DT); expect(again.saw.length).toBe(1)
  })
  it('a hand that is only just late is still there', () => {
    const s = make(); touch(s, 'down'); for (let i = 0; i < 50; i++) D.step(s, DT); touch(s, 'up'); while (s.phase !== 'catch') D.step(s, DT); expect(s.late).toBe(1); touch(s, 'down'); expect(s.late).toBe(0); expect(s.clean).toBe(1)
  })
  it('the last card says how it went: his own hand, a late one, his father’s count; and nobody says a thing twice', () => {
    const how = (s: LiftS) => D.result(s).flags['act:lift:how'], idle = make(); while (!idle.done) D.step(idle, DT)
    expect([how(play(make())), how(play(make(), {back: false})), how(idle)]).toEqual(['clean', 'late', 'dad'])
    for (const o of [{}, {back: false}]) { const said: string[] = []; play(make(), {...o, each: q => { const k = D.say!(q)?.key; if (k && k !== said.at(-1)) said.push(k) }}); expect(new Set(said).size, said.join(' ')).toBe(said.length) }
  })
  it('at the top time stands almost still while the hand is off the glass, and goes on the moment it comes back', () => {
    const long = play(make(), {look: 9}), short = play(make(), {look: 0.05}); expect(Math.max(...long.saw.map(q => q.s))).toBeGreaterThan(1); expect(short.saw).toEqual([]); expect(short.done).toBe(true); expect(short.t).toBeLessThan(long.t - 2)
  })
  it('where he lets go is where he looks; the same side again is what is nearer, and nothing is seen twice', () => {
    expect([0.1, 0.5, 0.9].map(x => sightFor({x, saw: []}, true))).toEqual(['scorer', 'net', 'keeper'])
    expect(seen(play(make(), {x: [0.1, 0.5, 0.9]}))).toEqual(['scorer', 'net', 'keeper']); const same = seen(play(make(), {x: [0.9]})); expect(same.slice(0, 2)).toEqual(['keeper', 'man']); expect(new Set(same).size).toBe(3)
  })
})

describe('over the hats · the two of them', () => {
  it('his father’s hands are on him whenever he is in them, and wait under his arms while he is not; he is over no edge', () => {
    play(make(), {each: s => { const h = handsOf(s); for (const p of [h.l, h.r]) { expect(Math.hypot(p.u - DAD.u, p.v - DAD.v)).toBeLessThan(0.62); expect(p.y).toBeLessThan(1.75); if (s.phase === 'hold' || s.phase === 'catch') expect(Math.abs(p.y - (Math.min(s.y, LIFT.hands) + 0.9))).toBeLessThan(0.02) }
      expect(h.l.v).toBeLessThan(BOY.v); expect(h.r.v).toBeGreaterThan(BOY.v); if (s.phase === 'end' && s.pt > 1) expect(D.hero(s).at.y).toBeCloseTo(0, 2) }})
  })
  it('the lens goes up with him, is his own eyes at the top, and is back on the two of them for the catch', () => {
    const at: Record<string, number> = {}; play(make(), {look: 1.1, each: s => { const c = liftCam(s, ASPECT); if (s.phase === 'hold') at.hold = c.at.v; if (s.slow > 0.9) at.top = c.at.v; if (s.phase === 'catch' && s.pt < 0.05) at.catch = c.at.v }})
    expect(at.hold!).toBeLessThan(-3); expect(at.top!).toBeGreaterThan(0); expect(at.catch!).toBeLessThan(-2.6)
  })
})

describe('over the hats · in his life', () => {
  it('it stands on the way with his father, and on no other way', () => {
    const m = missionById('md08-goal')!; expect(wayAct(m, 'arms')).toEqual({act: LIFT_ID, at: 1}); /* at the ground, never at the door where his father said it */ for (const a of m.approaches) if (a.id !== 'arms') expect(wayAct(m, a.id)?.act, a.id).not.toBe(LIFT_ID)
  })
  it('what he saw is what he can tell, and his father tells it back the day he carries his own', () => {
    const s = play(make(), {x: [0.1]}), k = toldOf(s)!; expect(k).toBeTruthy(); expect(D.result(s).flags['script:MD08:seen']).toBe(k); expect(D.result(make()).flags).toEqual({})
    const life = newLife(), m = missionById('md08-goal')!, st = {...life, flags: {...life.flags, 'script:MD08:seen': k}}
    const c = complicationTalk(m, st)!.nodes.c!.choices!; expect(c.map(x => x.key)).toContain(`story.mem.md08.told.${k}`); expect(complicationTalk(m, life)!.nodes.c!.choices!.map(x => x.key)).toContain('story.m.md08-goal.c.did-you')
    expect(afterLines({...st, flags: {...st.flags, 'script:MD08:told': 'yes'}}, 'their-first')).toContain(`story.mem.md08.later.${k}`); expect(complicationTalk(m, {...life, flags: {'script:MD08:seen': 'dad'}})!.nodes.c!.choices!.map(x => x.key)).toContain('story.mem.md08.told.dad'); expect(afterLines(st, 'their-first')).not.toContain(`story.mem.md08.later.${k}`)
  })
})
