/** LIFE · close to somebody (mini-games wave 5): Dad's hand, one taxi, hold the result. Each has its own hand, a tap way, and two ways to end. */
import {describe, expect, it} from 'vitest'
import {createClose} from '@/lib/life/rush-render/acts/close'
import {drawn, lifeBench} from './fixtures/life-bench'
import {clearOf, coming, HAND, HAND_DEF, handInput, handStart, handStep, handTap, looking, type HandS} from '@/lib/life/hood/acts3d/hand'
import {bestPlan, CAB, CAB_DEF, cabInput, cabStart, cabStep, cabTap, drop, fare, moanOf, moans, outside, pick, ready, seatAt, shut, type CabS} from '@/lib/life/hood/acts3d/cab'
import {counted, MARK, MARK_DEF, markInput, markStart, markStep, markTap, pinning, tackle, WATCH, winnable, type MarkS} from '@/lib/life/hood/acts3d/mark'
import {def3d, frameOf, IN_WORLD, setOf} from '@/lib/life/hood/acts3d/index'
import {entryFilm, exitOf, SCORE} from '@/lib/life/hood/acts3d/film'
import {actControl, controlsNow} from '@/lib/life/hood/acts/controls'
import {ultraAsk, ultraDone} from '@/lib/life/hood/story/ultras'
import {missionById} from '@/lib/life/hood/story/director'
import {IN_FULL_AT, wayAct, wayActVariant} from '@/lib/life/hood/story/way-acts'

const DT = 1 / 30
const ID = {hand: 'dads-hand', cab: 'one-taxi', mark: 'hold-result'} as const
type Any = {t: number; done: boolean}
const run = <S extends Any>(s: S, step: (s: S, dt: number) => unknown, each: (s: S) => void, max = 140) => { while (!s.done && s.t < max) { each(s); step(s, DT) } return s }

describe("Dad's hand", () => {
  /** a finger that stays on the hands, and takes them out of the way in time */
  const close = (seed: number, v?: string) => run(handStart({act: ID.hand as never, seed, level: 1, v}), handStep, s => { const c = coming(s), near = c && c.v < 5 && !s.stop ? c : null
    if (s.phase === 'walk' || s.phase === 'lost') handInput(s, {k: s.finger ? 'move' : 'down', aim: {u: near?.k === 'left' ? 0.36 : near?.k === 'right' ? -0.36 : 0, y: s.phase === 'lost' ? 1.6 : near?.k === 'small' ? HAND.yUp : HAND.y, v: HAND.v}}) })
  it('a hand that is held gets both of them home, and hears what he says', () => { for (const v of ['first', 'old']) for (let seed = 1; seed < 9; seed++) { const s = close(seed, v); expect(s.done).toBe(true); expect(s.slips).toBe(0); expect(s.tales).toBe(3); expect(HAND_DEF.stars(s)).toBe(3); expect(s.t).toBeLessThan(HAND.limitS) } })
  it('a hand let go of is lost, and he finds whoever stands still with an arm up', () => {
    const s = handStart({act: ID.hand as never, seed: 3, level: 1}); while (s.phase === 'walk' && s.t < 30) handStep(s, DT); expect(s.phase).toBe('lost'); expect(s.chose).toBe(1)
    let seen = false; while (s.phase === 'lost') { seen ||= looking(s) > 0.5; handInput(s, {k: s.finger ? 'move' : 'down', aim: {u: 0, y: 1.6, v: 0.5}}); handStep(s, DT) } expect(seen).toBe(true); expect(s.phase).toBe('found'); expect(s.phaseT).toBeLessThan(1)
    expect(HAND_DEF.result(s).flags).toMatchObject({'hand:lost': true, 'hand:let-go': true}) })
  it('even a hand that never comes up is found: nobody is left there', () => { const s = run(handStart({act: ID.hand as never, seed: 3, level: 1}), handStep, () => {}, 200); expect(s.done).toBe(true) })
  it('the hands go to the other side of whoever comes, and over a small head', () => { const s = handStart({act: ID.hand as never, seed: 1, level: 1}), c = {id: 0, v: 3, who: 0, done: false, hit: false}; s.hand = {u: 0.4, y: HAND.y}; expect(clearOf(s, {...c, k: 'left'})).toBe(true); expect(clearOf(s, {...c, k: 'right'})).toBe(false); expect(clearOf(s, {...c, k: 'small'})).toBe(false); s.hand.y = HAND.yUp; expect(clearOf(s, {...c, k: 'small'})).toBe(true) })
  it('forty years later the thing to do is not to pull', () => { const s = handStart({act: ID.hand as never, seed: 1, level: 1, v: 'old'}); while (!s.stop && s.t < 40) { handInput(s, {k: s.finger ? 'move' : 'down', aim: {u: 0, y: HAND.y, v: 0.5}}); handStep(s, DT) } const g = s.grip, left = s.stop!.left; for (let i = 0; i < 20; i++) { handInput(s, {k: 'move', aim: {u: i % 6 < 3 ? 0.5 : -0.5, y: HAND.y, v: 0.5}}); handStep(s, DT) } expect(s.grip).toBeLessThan(g); expect(s.stop!.left).toBeGreaterThan(left - 0.5) })
  it('the tap way finishes it', () => { let at = 0; const s = run(handStart({act: ID.hand as never, seed: 4, level: 1}), handStep, (x: HandS) => { if (x.t > at) { at = x.t + 0.7; handTap(x) } }); expect(HAND_DEF.stars(s)).toBeGreaterThan(0) })
})
describe('one taxi', () => {
  const seat = (s: CabS, who: Parameters<typeof pick>[1], to: {u: number; v: number}) => { pick(s, who, {u: 0, y: 1, v: 0}); return drop(s, to) }
  it('there is a way to sit all of them, and who finds it hears no complaint', () => { for (const v of ['first', 'pool']) { const s = cabStart({act: ID.cab as never, seed: 1, level: 1, v}); for (const p of bestPlan(s)) seat(s, p.who, CAB.seat[p.seat]); seat(s, 'flag', v === 'pool' ? CAB.flagAt.out : CAB.flagAt.out); expect(outside(s)).toHaveLength(0); expect(moans(s)).toBe(0); expect(ready(s)).toBe(true); shut(s); run(s, cabStep, () => {}); expect(CAB_DEF.stars(s)).toBe(3); expect(CAB_DEF.result(s).flags).toMatchObject({'taxi:all': true}) } })
  it('long legs, a window, and two who are not speaking', () => { const s = cabStart({act: ID.cab as never, seed: 1, level: 1}), of = (w: string) => s.all.find(x => x.who === w)!
    seat(s, 'long', CAB.seat.left); expect(moanOf(s, of('long'))).toBe('legs'); seat(s, 'long', CAB.seat.mid); expect(moanOf(s, of('long'))).toBeNull()
    seat(s, 'green', CAB.seat.mid); expect(moanOf(s, of('green'))).toBe('window'); expect(of('long').seat).toBeNull()
    seat(s, 'green', CAB.seat.right); seat(s, 'mate', CAB.seat.mid); expect(moanOf(s, of('mate'))).toBe('him') })
  it('somebody in a taken seat changes places with whoever was there', () => { const s = cabStart({act: ID.cab as never, seed: 1, level: 1}); seat(s, 'mate', CAB.seat.left); seat(s, 'hero', CAB.seat.right); seat(s, 'hero', CAB.seat.left); expect(s.all.find(x => x.who === 'hero')!.seat).toBe('left'); expect(s.all.find(x => x.who === 'mate')!.seat).toBe('right') })
  it('the small one goes on a knee, and off it when the knee goes', () => { const s = cabStart({act: ID.cab as never, seed: 1, level: 1, v: 'pool'}), small = () => s.all.find(x => x.who === 'small')!; seat(s, 'hero', CAB.seat.left); seat(s, 'small', CAB.seat.left); expect(small().knee).toBe(true); pick(s, 'hero', {u: 0, y: 1, v: 0}); expect(small().knee).toBe(false); expect(small().seat).toBe('left') })
  it('a real finger: from the pavement to the seat, then the driver', () => { const s = cabStart({act: ID.cab as never, seed: 2, level: 1}); run(s, cabStep, () => {}, 0.5); const m = s.all[0]!; cabInput(s, {k: 'down', p: {x: 0.5, y: 0.8}, aim: {u: m.at.u, y: CAB.lift, v: m.at.v + 0.3}}); expect(s.held?.who).toBe(m.who); cabInput(s, {k: 'move', p: {x: 0.5, y: 0.5}, aim: {u: 0.5, y: CAB.lift, v: 2.6}}); expect(seatAt(s.held!.at)).toBe('right'); cabInput(s, {k: 'up', p: {x: 0.5, y: 0.5}, aim: {u: 0.5, y: CAB.lift, v: 2.6}}); expect(m.seat).toBe('right') })
  it('the driver goes in the end, and whoever stands there is remembered by name', () => { const s = cabStart({act: ID.cab as never, seed: 2, level: 1}); seat(s, 'hero', CAB.seat.front); run(s, cabStep, () => {}); expect(s.done).toBe(true); expect(CAB_DEF.result(s).flags['taxi:left']).toBe('mate'); expect(fare(s)).toBeGreaterThan(CAB.fare) })
  it('the tap way finishes it', () => { let at = 0; const s = run(cabStart({act: ID.cab as never, seed: 4, level: 1, v: 'pool'}), cabStep, x => { if (x.t > at) { at = x.t + 0.8; cabTap(x) } }); expect(outside(s)).toHaveLength(0); expect(CAB_DEF.stars(s)).toBeGreaterThan(0) })
})
describe('hold the result', () => {
  const stay = (s: MarkS, to: number) => { s.want = Math.max(-MARK.uMax, Math.min(MARK.uMax, to)) }
  it('who waits for the ball takes it', () => { for (let seed = 1; seed < 9; seed++) { const s = run(markStart({act: ID.mark as never, seed, level: 1}), markStep, x => { stay(x, x.him.u * 0.96); if (winnable(x) && x.open > 0.75) tackle(x) }); expect(s.done).toBe(true); expect(s.goals).toBe(0); expect(s.wins + s.corners).toBeGreaterThan(2); expect(MARK_DEF.stars(s)).toBeGreaterThan(1) } })
  it('a leg too early opens the way', () => { const s = markStart({act: ID.mark as never, seed: 2, level: 1}); while (s.phase !== 'come' || s.him.v - s.at.v > 2.4) { stay(s, s.him.u); markStep(s, DT) } while (winnable(s) || s.open > 0.3) markStep(s, DT); tackle(s); expect(s.phase).toBe('past'); expect(s.early).toBe(1) })
  it('a boy who stands still is walked past, and the ones that go in go in the net', () => { let goals = 0; for (let seed = 1; seed < 9; seed++) { const s = run(markStart({act: ID.mark as never, seed, level: 1}), markStep, x => { if (x.phase === 'past' && x.shot && !x.saved && x.phaseT > MARK.shotAt + MARK.flyS + 0.1) expect(x.ball.v).toBeLessThan(MARK.goalV + 1.8) }); expect(s.done).toBe(true); goals += s.goals; expect(MARK_DEF.stars(s)).toBeLessThan(3) } expect(goals).toBeGreaterThan(0) })
  it('against the line a friend comes and takes it', () => { let corners = 0; for (let seed = 1; seed < 12; seed++) { const s = run(markStart({act: ID.mark as never, seed, level: 1}), markStep, x => { stay(x, x.him.u - Math.sign(x.him.u) * 0.5); if (pinning(x)) stay(x, x.him.u - Math.sign(x.him.u) * 0.45) }); corners += s.corners } expect(corners).toBeGreaterThan(3) })
  it('before the last one the lens goes to the watch, and they count him home from ten (the court, 27)', () => {
    let held = 0
    for (let seed = 1; seed < 9; seed++) { const heard: number[] = []; let looked = false, past = false, at = 0
      const s = run(markStart({act: ID.mark as never, seed, level: 1}), markStep, x => { stay(x, x.him.u * 0.96); if (winnable(x) && x.open > 0.75 && x.n < MARK.attacks - 1) tackle(x); if (x.phase === 'past') past = true; const n = counted(x)
        if (n) { expect(x.n).toBe(MARK.attacks - 1); if (heard.at(-1) !== n) heard.push(n); expect(MARK_DEF.say!(x)).toEqual({key: `story.act3d.mark.say.count.${n}`, who: 'row:0'}); expect(MARK_DEF.cast(x).find(c => c.who === 'row:0')!.pose.reachL).toBeTruthy(); at = x.t }
        if (x.phase === 'set' && x.n === MARK.attacks - 1 && x.phaseT < 1) { looked = true; expect(MARK_DEF.cam(x, 0.46).look.u).toBeGreaterThan(4) } })
      expect(looked).toBe(true); expect(s.done).toBe(true)
      // nobody got through: every number was said, and the whistle came on the last of them
      if (!past) { held++; expect(heard, `${seed}`).toEqual([10, 9, 8, 7, 6, 5, 4, 3, 2, 1]); expect(s.t - at).toBeLessThan(6) } }
    expect(held).toBeGreaterThan(2)
  })
  it('one watch, on that wrist, only while there is something to count', () => {
    const set = createClose(lifeBench()), s = markStart({act: ID.mark as never, seed: 3, level: 1}), at = (): ReturnType<typeof drawn> => { set.draw(frameOf(s, {x: 0, z: 0, yaw: 0} as never, {aspect: 0.46, still: false, entry: null, shake: {u: 0, y: 0}} as never)); return drawn(set.groups.mark) }
    set.need('mark'); expect(at().has('acts3d-watch')).toBe(false)
    run(s, markStep, x => { stay(x, x.him.u * 0.96); if (x.n === MARK.attacks - 1 && x.phase === 'set' && x.phaseT > 0.4 && x.phaseT < 0.4 + DT) { const w = at().get('acts3d-watch')!; expect(Math.hypot(w.x + WATCH.wrist.u, w.y - WATCH.wrist.y, w.z - WATCH.wrist.v)).toBeLessThan(0.05) } })
  })
  it('a flick is a leg, a slide is his feet', () => { const s = markStart({act: ID.mark as never, seed: 2, level: 1}); while (s.phase !== 'come' || s.him.v - s.at.v > 2) { stay(s, s.him.u); markStep(s, DT) } markInput(s, {k: 'down', p: {x: 0.5, y: 0.7}, t: 0, aspect: 0.46}); markInput(s, {k: 'move', p: {x: 0.7, y: 0.7}, t: 60, aspect: 0.46}); expect(s.want).toBeGreaterThan(s.at.u); expect(s.lunge).toBe(0); markInput(s, {k: 'move', p: {x: 0.7, y: 0.4}, t: 110, aspect: 0.46}); expect(s.lunge).toBe(1) })
  it('the tap way finishes it', () => { const s = run(markStart({act: ID.mark as never, seed: 5, level: 1}), markStep, x => { if (Math.floor(x.t * 8) !== Math.floor((x.t - DT) * 8)) markTap(x) }); expect(MARK_DEF.stars(s)).toBeGreaterThan(0) })
})
describe('on the one engine, and in the story', () => {
  it.each(Object.values(ID))('%s: its own place, its film in and two ways out, its keys, and every frame a number', id => {
    expect(IN_WORLD.includes(id as never)).toBe(true); expect(SCORE[id]).toBeTruthy()
    const d = def3d(id as never), s = d.start({act: id as never, seed: 3, level: 1} as never); expect(setOf(d.kind)).toBeTruthy(); expect(entryFilm(id, s).length).toBe(2)
    expect(JSON.stringify(exitOf(s, {u: 0, y: 0, v: 0}, true))).not.toBe(JSON.stringify(exitOf(s, {u: 0, y: 0, v: 0}, false)))
    let at = 0; while (!s.done && s.t < 130) { if (s.t > at) { at = s.t + 0.6; const c = controlsNow(s as never)[0]!; actControl(s as never, c.id, true); actControl(s as never, c.id, false) } d.step(s, 0.1); for (const aspect of [0.46, 1.7]) { const f = frameOf(s, {x: 0, z: 0, yaw: 0} as never, {aspect, still: false, entry: null, shake: {u: 0, y: 0}}); expect(Number.isFinite(f.cam.at.u + f.cam.look.v + f.hero.at.v + f.hero.face)).toBe(true); expect(JSON.stringify(f)).not.toContain('null,null') } }
    expect(s.done).toBe(true)
  })
  it.each(Object.entries(IN_FULL_AT))('%s opens it on the line of whoever asks, where he has to be, or with what he was sent for in his hands', (key, o) => { const [m, way] = key.split('/') as [string, string], mission = missionById(m)!, a = wayAct(mission, way); expect(a?.act).toBe(o.act); const st = mission.approaches.find(x => x.id === way)!.steps[a!.at]!; expect(st.do === 'talk' ? st.say : st.at).toBe(o.say ?? o.go ?? o.get); if (o.get) expect(st.do).toBe('collect'); if (o.go) expect(st.do).toBe('reach'); expect(wayActVariant(mission, way, o.act)).toBe(o.v) })
  it('five and one cab: asked after a late night, and it is about friends, not about the end', () => { const state = {age: 19, flags: {}} as never; expect(ultraAsk({id: 'midweek-game', way: 'play', giver: 'mate', state, flares: false})).toBe('cab'); expect(ultraDone({job: 'cab', tier: 'clean', state}).fx).toEqual([{bond: 'mate', n: 1}]) })
})

describe('two hands that hold', () => {
  it('are where both of them reach: a grown man with a straight arm, a small boy with a bent one', () => {
    for (const v of ['first', 'old'] as const) { const s = handStart({act: ID.hand as never, seed: 1, level: 1, v}), d = HAND_DEF.cast!(s).find(c => c.who === 'dad')!, h = HAND_DEF.hero(s)
      const grown = v === 'first' ? {at: d.at, side: 0.19, j: d.pose.reachR!} : {at: h.at, side: 0.19, j: h.pose.reachR!}
      // shoulder 1.42 up and 0.19 out, an arm to the wrist 0.54
      expect(Math.hypot(grown.j.u - (grown.at.u + (v === 'first' ? 1 : 1) * grown.side), grown.j.y - 1.42, grown.j.v - grown.at.v), v).toBeLessThan(0.54) }
  })
})
