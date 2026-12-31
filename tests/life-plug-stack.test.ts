/**
 * LIFE · you say when (`lib/life/hood/acts3d/stack.ts`): whoever waits for the middle builds it straight, whoever slides blindly
 * is left with a man who holds the tower, nothing ever falls, and the only thing a finger that is gone does is let it float back up.
 */
import {describe, expect, it} from 'vitest'
import * as THREE from 'three'
import {CRATE, leanOf, liftAt, STACK, STACK_ID, STACK_PLUG, stackCam, swingOf, swingV, topOf, TOWER, trues, turns, wayOf, widthOf, WINDOW, type StackS, type StackScene, type Ver} from '@/lib/life/hood/acts3d/stack'
import {glassOf} from '@/lib/life/hood/acts3d/project'
import {TEMPO} from '@/lib/life/hood/acts3d/film'
import {heroBody} from '@/lib/life/rush-render/human/age'
import {SFX} from '@/lib/life/hood/sfx'
import {createFilm} from '@/lib/life/rush-render/acts/film'
import {createUltras} from '@/lib/life/rush-render/acts/ultras'
import {drawStack} from '@/lib/life/rush-render/acts/stack'
import type {ActId} from '@/lib/life/hood/story/script/types'
import type {ArenaActor, L3} from '@/lib/life/hood/acts3d/types'

const P = STACK_PLUG, D = P.def, DT = 1 / 60, SEEDS = [1, 2, 3, 7, 11, 42, 99, 1234, 5150, 90210], TALL = 390 / 844, WIDE = 844 / 390
const WAYS: readonly Ver[] = ['grown', 'kiosk', 'empties', 'seat', 'his']
/** how high he is when he plays it, and the other one */
const AGE: Readonly<Record<Ver, number>> = {grown: 30, kiosk: 7, empties: 7, seat: 12, his: 45}, high = (v: Ver) => heroBody(AGE[v]).height
const make = (seed = 11, level = 0, v: Ver = 'grown', again = false): StackS => D.start({act: STACK_ID as unknown as ActId, seed, level, ...(v === 'grown' ? {} : {v}), again}) as unknown as StackS
const step = (s: StackS) => D.step(s as never, DT), wait = (s: StackS, sec: number) => { for (let i = 0; i < sec / DT && !s.done; i++) step(s) }
const send = (s: StackS, k: 'down' | 'move' | 'up', y: number, aspect = TALL) => D.input(s as never, {k, p: {x: 0.5, y}, t: s.t * 1000, aim: null, aspect} as never)
const to = (s: StackS, phase: StackS['phase']) => { for (let i = 0; i < 60 * 30 && s.phase !== phase && !s.done; i++) step(s) }
const press = (s: StackS, id: string, on: boolean) => P.press(s as never, id, on)
const dice = (seed: number) => { let r = seed >>> 0 || 1; return () => { r = (Math.imul(r, 1664525) + 1013904223) >>> 0; return r / 4294967296 } }
/** somebody who comes close, stops, and touches as it passes the middle: `err` seconds out, one way or the other */
function reader(s: StackS, err = 0, seed = 1, aspect = TALL): void {
  const r = dice(seed * 97), g = STACK.gain[aspect > 1 ? 1 : 0]; let y = 0.4, on = false, e = 0, go = false
  for (let i = 0; i < 60 * 200 && !s.done; i++) {
    if (s.phase === 'work') { if (!on) { y = 0.4; send(s, 'down', y, aspect); on = true; go = false; e = (r() + r() + r() - 1.5) * 2 * err }
      else { const over = s.to - topOf(s); if (over > 0.013) y += Math.min(over - 0.012, 0.6 * DT) / g; else { const x = swingOf(s), v = swingV(s); if (!go && Math.abs(x) < s.amp * 0.75 && Math.abs(-x / (v || 1e-6) - 0.055 - e) < 0.012) go = true; if (go) y += (0.4 / g) * DT } send(s, 'move', y, aspect) }
    } else if (on) { send(s, 'up', y, aspect); on = false }
    step(s) }
}
/** a slide down that looks at nothing: `v` metres a second */
function blind(s: StackS, v: number): void { let y = 0.3, on = false; for (let i = 0; i < 60 * 200 && !s.done; i++) { if (s.phase === 'work') { if (!on) { y = 0.3; send(s, 'down', y); on = true } else send(s, 'move', y = Math.min(1, y + (v / STACK.gain[0]) * DT)) } else if (on) { send(s, 'up', y); on = false } step(s) } }
const finite = (x: unknown, at: string): void => { if (typeof x === 'number') { if (!Number.isFinite(x)) throw new Error(`${at} is ${x}`) } else if (x && typeof x === 'object') for (const [k, q] of Object.entries(x)) finite(q, `${at}.${k}`) }
/** the whole of a head, from its crown to its chin and ear to ear */
const headOf = (a: ArenaActor, h: number): L3[] => { const low = a.pose.sit ? 0.36 * h : (a.pose.crouch ?? 0) * 0.3 * h, y = (k: number) => a.at.y + h * k - low; return [{...a.at, y: y(1.01)}, {...a.at, y: y(0.86)}, {...a.at, u: a.at.u - 0.1, y: y(0.93)}, {...a.at, u: a.at.u + 0.1, y: y(0.93)}] }

describe('you say when', () => {
  it('is what it is when nobody says otherwise: a man, his mate, a tower of a metre and a half and not a word about a boy', () => {
    const s = make(); expect(s.v).toBe('grown'); expect(D.cast(s as never)[0]!.who).toBe('mate'); expect((s.n + STACK.base) * CRATE.h).toBeCloseTo(1.435, 2); expect(turns(s)).toBe(false)
    for (const v of WAYS) for (const lv of [0, 1, 2, 3]) expect(make(1, lv, v).n + STACK.base, v).toBeLessThanOrEqual(9)
    for (const v of ['kiosk', 'empties', 'seat', 'his'] as const) expect(D.cast(make(1, 0, v) as never)[0]!.who).toBe('kiosk')
  })
  it('whoever waits for the middle builds it straight, at every level and in every way of it', () => {
    for (const v of WAYS) for (const level of [0, 1, 2]) for (const seed of SEEDS.slice(0, 5)) { const s = make(seed, level, v); reader(s); const at = `${v}/${level}/${seed}`; expect(s.done, at).toBe(true); expect(wayOf(s), at).toBe('stands'); expect(D.stars(s as never), at).toBe(3); expect(trues(s), at).toBeGreaterThanOrEqual(s.n - 1); expect(D.result(s as never).flags).toEqual({'act:tower:end': 'stands', 'script:F13:van': 'whole', 'script:F13:dropped': 0}) }
  })
  it('and lying down, with its own measure for the thumb', () => { const s = make(4, 1, 'kiosk'); reader(s, 0, 1, WIDE); expect(D.stars(s as never)).toBe(3) })
  it('somebody small, a tenth of a second out, still builds it on the first level most of the time', () => {
    let n = 0; for (let seed = 1; seed <= 40; seed++) { const s = make(seed, 0, 'kiosk'); reader(s, 0.1, seed); if (wayOf(s) === 'stands') n++ } expect(n / 40).toBeGreaterThan(0.75)
  })
  it('a fast blind sweep never leaves a tower that stands by itself; it is still finished, and he still has a star', () => {
    for (const v of WAYS) for (const seed of SEEDS) { const s = make(seed, 0, v); blind(s, 1.6); expect(s.done).toBe(true); expect(wayOf(s), `${v}/${seed}`).toBe('held'); expect(D.stars(s as never)).toBe(1); expect(D.result(s as never).flags).toMatchObject({'act:tower:end': 'held', 'script:F13:van': 'behind'}); expect(s.sets).toHaveLength(s.n) }
  })
  it('a slow slide that looks at nothing is never three stars', () => { let three = 0, two = 0, all = 0; for (const v of ['grown', 'kiosk'] as const) for (const lv of [0, 1, 2]) for (let seed = 1; seed <= 25; seed++) { const s = make(seed, lv, v); blind(s, 0.3); all++; expect(s.done).toBe(true); if (D.stars(s as never) === 3) three++; if (D.stars(s as never) === 2) two++ } expect(three / all).toBeLessThan(0.02); expect(two / all).toBeLessThan(0.4) })
  it('the first flick only teaches: bangs count from the third crate, and they never stop the round', () => {
    const s = make(5, 0, 'kiosk'); to(s, 'work'); send(s, 'down', 0.2); for (let i = 1; i <= 6; i++) { send(s, 'move', 0.2 + i * 0.09); step(s) } for (let i = 0; i < 60 && s.phase === 'work'; i++) step(s); expect(s.shiver).toBeLessThan(1); expect(s.bangs).toBe(0); expect(s.said?.key).toBe('bang')
  })
  it('mashing the glass moves nothing: a tap has no way down in it', () => {
    const s = make(7); to(s, 'work'); for (let i = 0; i < 400; i++) { send(s, 'down', 0.3 + 0.5 * ((i * 7) % 10) / 10); step(s); send(s, 'up', 0.5); step(s) } expect(s.sets).toHaveLength(0); expect(s.phase).toBe('work'); expect(s.y).toBeGreaterThan(topOf(s) + 0.2)
  })
  it('a finger that is gone, or that the system took, never sets it down: it floats back up', () => {
    for (const how of ['up', 'cancel', 'button'] as const) { const s = make(3); to(s, 'work'); if (how === 'button') { press(s, 'lower', true); for (let i = 0; i < 120 && s.y > topOf(s) + 0.06; i++) step(s) } else { send(s, 'down', 0.3); for (let i = 1; i <= 30; i++) { send(s, 'move', 0.3 + (i / 30) * 0.165); step(s) } } expect(s.y - topOf(s)).toBeLessThan(0.12)
      // (even as it is on its way through the top)
      if (how === 'up') { send(s, 'move', 0.52); send(s, 'up', 0.52) } else P.cancel(s as never); const stars = D.stars(s as never); wait(s, 2); expect(s.sets, how).toHaveLength(0); expect(s.y, how).toBeCloseTo(topOf(s) + liftAt(topOf(s)), 2); expect(D.stars(s as never)).toBe(stars); expect(s.down || !!s.btn).toBe(false) }
  })
  it('a finger that never lifts stalls nobody: it plays on from where it is, is told to start higher, and the help works under it', () => {
    const s = make(6); to(s, 'work'); send(s, 'down', 0.3); let y = 0.3, told = false; for (let i = 0; i < 60 * 60 && s.sets.length < 3; i++) { y = Math.min(0.97, y + 0.15 * DT); send(s, 'move', y); step(s); if (P.cue(s as never, k => k).line === 'stack-higher') { told = true; for (let q = 0; q < 20; q++) send(s, 'move', y -= 0.03); } } expect(s.sets.length).toBe(3); expect(told).toBe(true)
    to(s, 'work'); const n = s.sets.length; for (let i = 0; i < 60 * 8 && s.sets.length === n; i++) { if (i % 60 === 0) D.tap(s as never); send(s, 'move', y); step(s) } expect(s.sets.length).toBe(n + 1)
  })
  it('no finger at all: nothing is lost, somebody says so after a while, and it is never finished without him', () => {
    for (const v of WAYS) { const s = make(2, 0, v); wait(s, 60); expect(s.done).toBe(false); expect(s.phase).toBe('work'); expect(s.sets).toHaveLength(0); expect(D.stars(s as never)).toBe(0); expect(D.result(s as never).flags).toEqual({}); expect(P.cue(s as never, k => k)).toMatchObject({line: 'stack-down', hot: true}) }
    const s = make(2); to(s, 'work'); wait(s, 5); expect(P.cue(s as never, k => k).hot).toBeFalsy(); wait(s, 2.4); expect(P.cue(s as never, k => k).hot).toBe(true)
  })
  it('too far out it does not sit: it comes back with half the sway, and always sits in the end', () => {
    const s = make(8, 1, 'kiosk'); to(s, 'work'); while (s.phase === 'work' && !s.sets.length && !s.backs) { for (let i = 0; i < 240 && Math.abs(swingOf(s)) < s.amp * 0.985; i++) step(s); s.sets.length; D.tap(s as never); s.auto = 0; send(s, 'down', 0.3); for (let i = 0; i < 40 && s.phase === 'work'; i++) { send(s, 'move', 0.3 + i * 0.012); step(s) } send(s, 'up', 0.7); if (s.backs) break; to(s, 'work') }
    for (const lv of [0, 1, 2]) for (const v of WAYS) { const q = make(1, lv, v); q.k = q.n - 1; const a = widthOf(q); q.backs = 1; expect(widthOf(q)).toBeLessThan(STACK.sits); expect(widthOf(q)).toBeLessThanOrEqual(a * 0.51); q.tire = STACK.tireMost; expect(widthOf(q)).toBeLessThan(0.13) }
  })
  it('a lean is mended by the next one, and is said while it is there', () => { const s = make(); s.xs = [0, 0, 0.09]; expect(Math.abs(leanOf(s))).toBeCloseTo(0.09, 5); expect(wayOf(s)).toBe('held'); s.xs.push(0.05, 0.01); expect(Math.abs(leanOf(s))).toBeLessThan(STACK.held); expect(wayOf(s)).toBe('stands') })
  it('the buttons alone win it, with the same swing and the same stars', () => {
    for (const v of ['grown', 'kiosk', 'seat'] as const) { const s = make(9, 0, v); let on = ''; const hold = (id: string) => { if (on === id) return; if (on) press(s, on, false); if (id) press(s, id, true); on = id }
      // (he knows how long it takes to come down from there: what he sees a quarter of a second ahead is what he sets)
      const lands = (): number => { const q = JSON.parse(JSON.stringify(s)) as StackS; press(q, 'lower', true); for (let i = 0; i < 90 && q.phase === 'work'; i++) step(q); return q.sets.length > s.sets.length && q.phase === 'sit' ? (q.sets.at(-1)!.true ? 0 : 1) : 2 }
      let sure = false; for (let i = 0; i < 60 * 200 && !s.done; i++) { if (s.phase !== 'work') { hold(''); sure = false } else if (!sure) { const over = s.y - topOf(s); if (over < 0.14 && over > 0.05 && i % 3 === 0 && lands() === 0) { sure = true; hold('lower') } else hold(over > 0.12 ? 'lower' : over < 0.06 ? 'up' : on) } step(s) }
      expect(s.done, v).toBe(true); expect(s.assist).toBe(false); expect(wayOf(s), v).toBe('stands'); expect(D.stars(s as never), v).toBeGreaterThanOrEqual(2) }
  })
  it('holding one button down blindly never bangs, and is not a way to three stars', () => { let three = 0; for (const seed of SEEDS) { const s = make(seed, 1); for (let i = 0; i < 60 * 200 && !s.done; i++) { if (s.phase === 'work' && !s.btn) press(s, 'lower', true); step(s) } expect(s.done).toBe(true); expect(s.bangs).toBe(0); if (D.stars(s as never) === 3) three++ } expect(three).toBe(0) })
  it('the help brings it close and waits for him; the next touch has it back; and it is two stars at the very most', () => {
    const s = make(3, 0, 'kiosk'); to(s, 'work'); D.tap(s as never); wait(s, 10); expect(s.sets).toHaveLength(0); expect(s.y - topOf(s)).toBeCloseTo(STACK.close, 2); expect(P.cue(s as never, k => k).line).toBe('stack-touch')
    D.tap(s as never); for (let i = 0; i < 60 && s.phase === 'work'; i++) step(s); expect(s.sets).toHaveLength(1); expect(Math.abs(s.sets[0]!.x)).toBeLessThanOrEqual(STACK.kind + 1e-9)
    to(s, 'work'); D.tap(s as never); wait(s, 0.3); expect(s.auto).toBe(1); send(s, 'down', 0.4); expect(s.auto).toBe(0); send(s, 'up', 0.4); reader(s); expect(D.stars(s as never)).toBe(2); expect(wayOf(s)).toBe('stands')
    for (const v of WAYS) { const q = make(5, 1, v); for (let i = 0; i < 60 * 240 && !q.done; i++) { if (i % 50 === 0) D.tap(q as never); step(q) } expect(q.done, v).toBe(true); expect(D.stars(q as never)).toBeLessThanOrEqual(2) }
  })
  it('the change of hands is quick, is seen, and costs no input: a thumb that is already down goes on', () => {
    for (const v of ['kiosk', 'empties'] as const) { const s = make(4, 0, v), h = high(v); expect(STACK.turn).toBeLessThan(2.2); let hid = 0, back = 0
      for (let i = 0; i < 60 * 60 && !(s.phase === 'turn'); i++) { if (s.phase === 'work' && !s.auto) D.tap(s as never); else if (s.phase === 'work' && s.y - topOf(s) < 0.05) D.tap(s as never); step(s) } expect(s.k).toBe(2); send(s, 'down', 0.45); const t0 = s.t
      while (s.phase === 'turn') { const a = D.scene(s as never) as StackScene, me = D.hero(s as never), eyes = h * 0.92, c = a.air!.at, before = c.v < me.at.v && Math.abs(c.u - me.at.u) < 0.15; if (before && c.y < eyes && c.y + CRATE.h > eyes) hid++; if (Math.abs(me.at.u) > 0.45) back++; step(s) }
      expect(hid * DT, 'the crate is before his eyes').toBeGreaterThan(0.2); expect(back * DT, 'and then he is out beside it').toBeGreaterThan(0.2); expect(s.t - t0).toBeLessThan(2.2); expect(s.down).toBe(true); expect(s.phase).toBe('work'); const y = s.y; for (let i = 0; i < 20; i++) { send(s, 'move', 0.45 + i * 0.004); step(s) } expect(s.y).toBeLessThan(y - 0.05)
      // from here on he says when: his palm goes where the crate goes, and the man has it
      const me = D.hero(s as never), he = D.cast(s as never)[0]!; expect(me.pose.reachR).toBeTruthy(); expect(me.pose.reachL).toBeFalsy(); expect(he.pose.reachR && he.pose.reachL).toBeTruthy() }
  })
  it('the tower ends over a small boy and under a man; the boy of twelve has his seat and his radio on top', () => {
    for (const lv of [0, 1, 2]) expect((make(1, lv, 'kiosk').n + 2) * CRATE.h).toBeGreaterThan(heroBody(9).height + 0.2); expect((make().n + 2) * CRATE.h).toBeLessThan(high('grown') - 0.2)
    const s = make(3, 0, 'seat'); reader(s); const c = D.scene(s as never) as StackScene; expect(c.seat).toHaveLength(2); expect(c.radio!.y).toBeGreaterThan(c.top); expect(D.hero(s as never).pose.sit).toBe(true); expect(D.hero(s as never).at.u).toBeCloseTo(s.seat!, 1)
    const q = make(3, 0, 'seat'); blind(q, 1.6); expect(wayOf(q)).toBe('held'); const h = D.hero(q as never), r = (D.scene(q as never) as StackScene).radio!; expect(h.pose.reachR && h.pose.reachL).toBeTruthy(); expect(Math.hypot(h.pose.reachR!.u - r.u, h.pose.reachR!.v - r.v)).toBeLessThan(0.15)
  })
  it('the glass goes on last, everywhere, and nobody sits on any', () => {
    for (const v of WAYS) { const s = make(2, 0, v); reader(s); const c = D.scene(s as never) as StackScene, g = c.tower.slice(2).map(x => x.glass); expect(g.at(-1), v).toBe(true); if (v !== 'empties') { expect(g.indexOf(true), v).toBeGreaterThanOrEqual(g.length - 2) } }
  })
  it('two hands on the two ends of whatever is carried, all the way down', () => {
    for (const v of WAYS) { const s = make(5, 1, v); let n = 0; for (let i = 0; i < 60 * 120 && s.phase !== 'end'; i++) { if (i % 40 === 0) D.tap(s as never); step(s); if (s.phase !== 'work') continue; n++; const a = (D.scene(s as never) as StackScene).air!.at, who = (turns(s) && s.k >= 2 ? D.cast(s as never)[0]! : D.hero(s as never)) as ArenaActor, q = who.pose
      expect(q.reachR!.u).toBeCloseTo(a.u - CRATE.w / 2, 3); expect(q.reachL!.u).toBeCloseTo(a.u + CRATE.w / 2, 3); expect(q.reachR!.y).toBeGreaterThan(a.y); expect(q.reachR!.y).toBeLessThan(a.y + CRATE.h); expect(Math.abs(who.at.u - a.u)).toBeLessThan(0.16); expect(who.at.v).toBeGreaterThan(a.v) } expect(n).toBeGreaterThan(100) }
  })
  it('lengths and swings are the seed’s own, and the same seed is the same game', () => {
    const t = SEEDS.map(x => { const s = make(x, 0, 'kiosk'); reader(s); return Number(s.t.toFixed(2)) }); expect(new Set(t).size).toBeGreaterThan(7); expect(Math.max(...t)).toBeLessThan(45); expect(Math.min(...t)).toBeGreaterThan(12)
    const a = make(42, 1, 'kiosk'), b = make(42, 1, 'kiosk'); reader(a); reader(b); expect(a).toEqual(b); expect(JSON.parse(JSON.stringify(a))).toEqual(a)
  })
  it('another go begins with the first one in his hands', () => { const s = make(3, 0, 'kiosk', true); expect(s.phase).toBe('give'); wait(s, 1); expect(s.phase).toBe('work'); expect(s.xs).toHaveLength(2) })
  it('what he judges is on the glass, over the thumb and behind nobody: upright and lying down, from the first to the last', () => {
    for (const v of WAYS) for (const aspect of [TALL, 0.56, WIDE]) { const s = make(3, 1, v); for (let i = 0; i < 60 * 120 && s.phase !== 'end'; i++) { if (i % 40 === 0) D.tap(s as never); step(s); if (s.phase !== 'work' || s.auto === 2 || i % 11) continue
      const c = stackCam(s, aspect), sc = D.scene(s as never) as StackScene, a = sc.air!.at, front = TOWER.v - CRATE.d / 2, at = `${v} ${aspect.toFixed(2)} ${s.k}`
      for (const u of [-0.2, 0.2]) for (const y of [topOf(s), a.y, a.y + CRATE.h]) { const g = glassOf(c, aspect, {u: a.u + u, y, v: front}); expect(g.x, at).toBeGreaterThan(0.015); expect(g.x, at).toBeLessThan(0.985); expect(g.y, at).toBeGreaterThan(0.12); expect(g.y, at).toBeLessThan(aspect > 1 ? 0.8 : 0.7) }
      // nobody and no arm stands between the lens and the line
      const me0 = D.hero(s as never) as ArenaActor; for (const w of [me0, ...D.cast(s as never)] as ArenaActor[]) if (w.at.v < front + 0.1) { // (the tower is over him by then: his hair is under the line, on the glass and not only in the street)
        const crown = glassOf(c, aspect, {...w.at, y: (w === me0 ? high(v) : 1.75) + 0.03}).y; if (Math.abs(w.at.u - a.u) <= 0.38) expect(crown, `${at} a body`).toBeGreaterThan(glassOf(c, aspect, {u: a.u, y: topOf(s), v: front}).y); if (w.pose.reachR) expect(w.pose.reachR.u, `${at} a hand`).toBeLessThan(-0.36) } } }
  })
  it('his whole head is in the last picture, and so is the head of whoever he did it with', () => {
    for (const v of WAYS) for (const lv of [0, 1]) for (const how of ['stands', 'held'] as const) for (const aspect of [TALL, WIDE]) { const s = make(6, lv, v); if (how === 'stands') reader(s); else blind(s, 1.6); expect(wayOf(s)).toBe(how); s.aspect = aspect; const me = D.hero(s as never), he = D.cast(s as never)[0]!, film = P.exit(s as never, me.at, D.stars(s as never) >= 2).at(-1)!
      for (const l of [film.a, film.b]) for (const [who, a, h] of [['he', me, high(v)], ['the other', he, 1.72]] as const) for (const p of headOf(a, h)) { const g = glassOf({...l, rate: 1}, aspect, p), at = `${v} ${how} ${aspect.toFixed(2)} ${who} ${g.x.toFixed(2)} ${g.y.toFixed(2)}`; expect(g.front, at).toBe(true); expect(g.x, at).toBeGreaterThan(0.01); expect(g.x, at).toBeLessThan(0.99); expect(g.y, at).toBeGreaterThan(0.01); expect(g.y, at).toBeLessThan(0.8) }
      // and neither of them stands before the other's face, nor the tower before his
      const L = film.b, x = (p: L3) => glassOf({...L, rate: 1}, aspect, p).x; expect(Math.abs(x(headOf(me, high(v))[2]!) - x(headOf(he, 1.72)[2]!)), `${v} ${how}`).toBeGreaterThan(aspect > 1 ? 0.05 : 0.1) }
  })
  it('a good end and a poor one are two films, no lens is under the pavement, and the entry is on a beat with its lines short', () => {
    for (const v of WAYS) { const s = make(3, 0, v), h = D.hero(s as never).at; expect(P.exit(s as never, h, true)).not.toEqual(P.exit(s as never, h, false)); expect(P.exit(s as never, {...h, u: -0.56}, true)).not.toEqual(P.exit(s as never, {...h, u: -0.56}, false))
      for (const a of [TALL, WIDE]) { s.aspect = a; const f = P.entry(s as never), S = f.reduce((q, x) => q + x.s, 0); expect(f).toHaveLength(2); expect(S).toBeGreaterThan(2.5); expect(S).toBeLessThan(6.5); for (const x of [...f, ...P.exit(s as never, h, true), ...P.exit(s as never, h, false)]) { if (x.cue) expect(x.cue in SFX).toBe(true); for (const q of [x.a, x.b]) { expect(q.at.y).toBeGreaterThan(0.2); expect(Math.hypot(q.at.u - q.look.u, q.at.y - q.look.y, q.at.v - q.look.v)).toBeGreaterThan(0.6) } }
        const last = f.at(-1)!.b, c = stackCam(s, a); expect(last.at).toEqual(c.at); expect(last.fov).toBe(c.fov) } }
    expect(TEMPO[P.track]).toBeGreaterThan(0)
    // the shirt is in the first picture, whole, and over his head
    for (const v of ['kiosk', 'empties'] as const) for (const a of [TALL, WIDE]) { const s = make(3, 0, v); s.aspect = a; const f = P.entry(s as never)[0]!, me = D.hero(s as never, true); for (const q of [f.a, f.b]) { for (const [u, y] of [[-0.33, 0], [0.33, 0], [0, 0.32], [0, -0.33]] as const) { const g = glassOf({...q, rate: 1}, a, {u: WINDOW.u + u, y: WINDOW.y + y, v: WINDOW.v + 0.2}); expect(g.x).toBeGreaterThan(0.02); expect(g.x).toBeLessThan(0.98); expect(g.y).toBeGreaterThan(0.02); expect(g.y).toBeLessThan(0.9) }
      const crown = glassOf({...q, rate: 1}, a, {...me.at, y: high(v) + 0.02}), hem = glassOf({...q, rate: 1}, a, {u: WINDOW.u, y: WINDOW.y - 0.33, v: WINDOW.v + 0.2}); if (crown.front && Math.abs(crown.x - hem.x) < 0.2) expect(crown.y, `${v} his hair is under the hem`).toBeGreaterThan(hem.y - 0.02) } }
  })
  it('what is said is short, in the house’s own quotes, and every line it asks for is written', () => {
    const words = P.words, keys = new Set(Object.keys(words)); for (const [k, t] of Object.entries(words)) { expect(t, k).not.toMatch(/[—"]/); if (k.includes('.say.')) { expect(t.split(/\s+/).length, k).toBeLessThanOrEqual(8); expect(t.length, k).toBeLessThanOrEqual(46); expect(t, k).toMatch(/^“.*”$/) } if (k.includes('.cut.')) expect(t.length, k).toBeLessThanOrEqual(28) } expect(P.guide[2].length).toBeLessThanOrEqual(170)
    for (const v of WAYS) for (const how of [0, 1.6]) { const s = make(5, 1, v); let on = false, y = 0.3, i = 0; const look = () => { const w = D.words(s as never), q = D.say!(s as never), c = P.cue(s as never, k => { expect(keys.has(`story.act.cue.${k}`), k).toBe(true); return k }); expect(keys.has(w.goal), w.goal).toBe(true); expect(keys.has(w.hint)).toBe(true); if (q) { expect(keys.has(q.key), q.key).toBe(true); expect(['hero', ...D.cast(s as never).map(x => x.who)]).toContain(q.who) } expect(c).toBeTruthy() }
      for (; i < 60 * 120 && !s.done; i++) { if (how) { if (s.phase === 'work') { if (!on) { send(s, 'down', y = 0.3); on = true } else send(s, 'move', y = Math.min(1, y + 0.015)) } else if (on) { send(s, 'up', y); on = false } } else if (i % 40 === 0) D.tap(s as never); for (const e of step(s)) expect(e in SFX, e).toBe(true); look() } expect(s.done).toBe(true) }
  })
  it('every number of every frame is a number', () => {
    for (const v of WAYS) for (const how of [0, 1]) { const s = make(8, 2, v); let on = false, y = 0.3; for (let i = 0; i < 60 * 120 && !s.done; i++) { if (how) { if (s.phase === 'work') { if (!on) { send(s, 'down', y = 0.3); on = true } else send(s, 'move', y = Math.min(1, y + 0.012)) } else if (on) { send(s, 'up', y); on = false } } else if (i % 40 === 0) D.tap(s as never); step(s); if (i % 3) continue; finite({c: D.cam(s as never, TALL), h: D.hero(s as never), q: D.cast(s as never), s: D.scene(s as never), m: D.meter(s as never)}, `${v} ${s.phase} ${s.pt.toFixed(2)}`) } expect(s.done).toBe(true) }
  })
  it('nobody jumps from one picture to the next', () => {
    for (const v of WAYS) for (const how of [0, 1.6]) { const s = make(8, 1, v); let was: L3[] = [], on = false, y = 0.3, air: L3 | null = null; for (let i = 0; i < 60 * 120 && !s.done; i++) { if (how) { if (s.phase === 'work') { if (!on) { send(s, 'down', y = 0.3); on = true } else send(s, 'move', y = Math.min(1, y + 0.015)) } else if (on) { send(s, 'up', y); on = false } } else if (i % 40 === 0) D.tap(s as never); const ph = s.phase; step(s)
      const now = [D.hero(s as never).at, D.cast(s as never)[0]!.at]; was.forEach((a, q) => { const d = Math.hypot(a.u - now[q]!.u, a.v - now[q]!.v); if (d > 0.12) throw new Error(`${v} ${how} ${q ? 'the other' : 'he'} ${ph} to ${s.phase} ${s.k} at ${s.pt.toFixed(2)}: ${d.toFixed(2)}`) }); was = now
      const a = (D.scene(s as never) as StackScene).air?.at ?? null; if (a && air) { const d = Math.hypot(a.u - air.u, a.y - air.y, a.v - air.v); if (d > 0.12) throw new Error(`${v} ${how} the crate ${ph} to ${s.phase} ${s.k}: ${d.toFixed(2)}`) } air = a } }
  })
  it('it can be drawn, every frame of it, inside its budget', () => {
    const keep = <T extends {dispose(): void}>(x: T): T => x, film = createFilm({keep, lite: false, chalk: '#eeeeee'}), tex = () => new THREE.CanvasTexture(null as never), ring = tex(), blob = tex(), soft = tex(), c = {cA: '#aa2222', cB: '#eeeeee', accent: '#dd3333', strong: '#aa2222', chalk: '#eeeeee'}
    const basic = (p: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial({transparent: true, depthWrite: false, ...p}), {bench} = createUltras({keep, root: new THREE.Group(), lite: false, year: () => null, ...c, bright: c.cA, film, basic, soft, pool: tex(), blob, ring, model: async () => {}})
    let full = ''; const pic = drawStack({keep, lite: false, bench: {...bench, more: (im, ...a) => { const i = bench.more(im, ...a); if (i < 0) full = im.name; return i }}, end: {} as never, ball: {} as never, ...c, dark: '#222222', warn: '#dd8833', paint: film.paint, stone: film.stone, basic, blob, ring, arrow: tex(), soft, paper: () => new THREE.MeshStandardMaterial(), banned: () => false})
    const up = (x: THREE.Object3D): boolean => x.visible && (!x.parent || up(x.parent)), k = new THREE.Color(), hsl = {h: 0, s: 0, l: 0}
    for (const v of WAYS) { const s = make(4, 1, v); for (let i = 0; i < 60 * 90 && !s.done; i++) { if (i % 50 === 0) D.tap(s as never); step(s); if (i % 6) continue
      pic.draw({act: STACK_ID as never, anchor: {} as never, cam: D.cam(s as never, 0.46), hero: D.hero(s as never), cast: D.cast(s as never), scene: D.scene(s as never), fx: s.fx, t: s.t, still: false, filmT: null} as never)
      let calls = 0, tris = 0, glass = 0; pic.group.traverse(x => { const m = x as THREE.InstancedMesh; if (!m.isMesh || !up(m) || (m.isInstancedMesh && !m.count)) return; calls++; if (m.name.endsWith('bottles')) glass = m.count; const g = m.geometry; tris += ((g.index?.count ?? g.getAttribute('position').count) / 3) * (m.isInstancedMesh ? m.count : 1); if (m.isInstancedMesh) for (let q = 0; q < m.count * 16; q++) if (Number.isNaN(m.instanceMatrix.array[q]!)) full = `${m.name}: not a number` })
      expect(full, `${v} ${s.t.toFixed(1)}`).toBe(''); expect(calls).toBeLessThanOrEqual(18); expect(tris).toBeLessThan(20000); expect(glass, 'the bottles are most of its weight').toBeLessThanOrEqual(4) } expect(s.done).toBe(true) }
    // nothing on either front is yellow
    pic.group.traverse(x => { const m = x as THREE.Mesh, a = m.isMesh ? m.geometry.getAttribute('color') : null; if (a) for (let i = 0; i < a.count; i += 3) { k.setRGB(a.getX(i), a.getY(i), a.getZ(i)).getHSL(hsl, THREE.SRGBColorSpace); const V = hsl.l + hsl.s * Math.min(hsl.l, 1 - hsl.l), S = V ? 2 * (1 - hsl.l / V) : 0; expect(hsl.h * 360 >= 38 && hsl.h * 360 <= 70 && S > 0.35 && V > 0.35, m.name).toBe(false) } })
  })
})
