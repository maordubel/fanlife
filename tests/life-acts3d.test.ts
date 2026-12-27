/**
 * LIFE · the acts in the street (lib/life/hood/acts3d): the physical acts played in the world. The mechanics are pure,
 * so they are proved here: a well-aimed kick lands on its square, a bad power misses, the ball comes back, the carry
 * drops a crate when nobody steadies it, the run makes the bus with good taps and misses it jogging, the rope climbs on
 * the call and slips off it, the chant scores on the ring. Same seed, same act; the card's flag keys, unchanged.
 */
import {describe, expect, it} from 'vitest'
import {PLUGS, plugOf} from '@/lib/life/hood/acts3d/plugs'
import {endsAt, newAct3d, def3d, IN_WORLD, isInWorld, setOf, anchorFor, toWorld, toLocal, frameOf, lensOf, tierOf, type Act3dState} from '@/lib/life/hood/acts3d'
import {hud3d, stat3d, story3d} from '@/lib/life/hood/acts3d/shell3d'
import {SCRIPT_WORDS} from '@/lib/life/hood/story/script/words'
import {storyWord} from '@/lib/life/hood/story/words'
import {KICK3, dive, drawnWay, guessOf, kickInput, kickStart, strike, kickStep, kickTap, kickPlane, lateOn, type KickS} from '@/lib/life/hood/acts3d/kick'
import {CARRY, carryStart, carryStep, carryInput, carryTap, homeWord, type CarryS} from '@/lib/life/hood/acts3d/carry'
import {RUN, canFetch, fetchPal, runHold, runStart, runStep, stride, runTap, type RunS} from '@/lib/life/hood/acts3d/run'
import {holdsTwo, loose, pull, beatOf, ROPE, ROPE_DEF, ropeInput, ropeStart, ropeStep, type RopeS} from '@/lib/life/hood/acts3d/rope'
import {allUp, CHANT, chantInput, chantStart, chantStep, chantTap, ripe, waiting, type ChantS} from '@/lib/life/hood/acts3d/chant'
import {rayAt, touchOn, glassOf} from '@/lib/life/hood/acts3d/project'
import {ACTS3D_WORDS} from '@/lib/life/hood/acts3d/words'
import {newAct, actResult, actTap, actStep, actDone} from '@/lib/life/hood/acts/acts'
import {HOOD} from '@/lib/life/hood/level'

const run = (s: Act3dState, secs: number, dt = 1 / 60, each?: (i: number) => void) => { const d = def3d(s.act); for (let i = 0; i < secs / dt && !s.done; i++) { each?.(i); d.step(s, dt) } }

describe('acts3d · the kick', () => {
  const g = (seed = 5) => def3d('street-football').start({act: 'street-football', seed, level: 0}) as KickS
  it('the ball comes back to his feet when it is over', () => {
    const s = g(3); strike(s, {u: -1.1, y: 0.5, v: KICK3.goalV}, 0.6, 0, [0, 0.5, 0.9, 1.1, 1, 0.8, 0.5, 0.2, 0]); expect(s.ball.rest).toBe(false)
    for (let i = 0; i < 60 * (KICK3.backS + 0.2); i++) kickStep(s, 1 / 60)
    expect(s.hits).toBe(1); expect(s.ball.rest).toBe(true)
  })
  it('no clock: nobody is hurried, and the last three balls are the hard ones', () => {
    const s = g(2); run(s, 120); expect(s.done).toBe(false); expect(lateOn(s)).toBe(false)
    let guard = 0
    while (!lateOn(s) && guard++ < 60 * 120) { if (s.ball.rest && !s.his) kickTap(s); kickStep(s, 1 / 60) }
    expect(s.balls - s.shots).toBeLessThanOrEqual(KICK3.late)
  })
  it('the ball flies the line that was drawn: a bowed finger is a bowed flight that lands where it ended', () => {
    const path = Array.from({length: 24}, (_, i) => ({x: 0.5 + 0.2 * Math.sin((Math.PI * i) / 23), y: 0.8 - (0.4 * i) / 23}))
    const off = drawnWay(path), flat = drawnWay(path.map(p => ({x: 0.5, y: p.y})))
    expect(Math.abs(off[4]!)).toBeGreaterThan(0.25); expect(off[0]).toBe(0); expect(off[8]).toBe(0); expect(Math.max(...flat.map(Math.abs))).toBeLessThan(0.01)
    // to the right on the glass is to the right in the street, both ways
    expect(Math.sign(drawnWay(path.map(p => ({x: 1 - p.x, y: p.y})))[4]!)).toBe(-Math.sign(off[4]!)); expect(off[4]!).toBeGreaterThan(0)
    const s = g(7), to = {u: -1.1, y: 0.5, v: KICK3.goalV}
    path.forEach((p, i) => kickInput(s, {k: i ? 'move' : 'down', p, t: i * 12, aim: {...to}}))
    expect(s.draw).not.toBeNull(); expect((def3d('street-football').scene(s) as {path: unknown[]}).path.length).toBeGreaterThan(10)
    kickInput(s, {k: 'up', p: path[23]!, t: 290, aim: {...to}})
    let wide = 0
    for (let i = 0; i < 120 && !s.hits; i++) { kickStep(s, 1 / 60); const w = s.ball.p; wide = Math.max(wide, Math.abs(w.u - to.u * Math.min(1, w.v / KICK3.goalV))) }
    expect(s.hits).toBe(1); expect(wide).toBeGreaterThan(0.25)
  })
  it('the boy in goal: straight at a corner he reads, one way and back sends him the wrong way, and not three times running', () => {
    const feint = [0, 0.5, 0.9, 1.1, 1, 0.8, 0.5, 0.2, 0]
    const shoot = (s: KickS, u: number, off: number[]) => { const n = s.hits; strike(s, {u, y: 0.5, v: KICK3.goalV}, 0.6, 0, off); for (let i = 0; i < 400 && !(s.ball.rest || s.done); i++) kickStep(s, 1 / 60); if (s.his) { dive(s, -s.his.side || 1); while (s.his) kickStep(s, 1 / 60) } return s.hits > n }
    const a = g(); expect(shoot(a, 0.5, feint.map(() => 0))).toBe(false)
    const b = g(); expect(shoot(b, -1.1, feint)).toBe(true); expect(shoot(b, 1.1, feint.map(x => -x))).toBe(true)
    b.t += 1; strike(b, {u: -1.1, y: 0.5, v: KICK3.goalV}, 0.6, 0, feint); expect(b.fooled).toBe(false)
    expect(guessOf([1, 1])).toBe(1); expect(guessOf([1, -1, 1])).toBe(-1); expect(guessOf([1])).toBe(0)
  })
  it('a miss gives him his turn: dive where he looks and the ball is yours again; no clock anywhere', () => {
    const s = def3d('street-football' as never).start({act: 'street-football' as never, seed: 5, level: 0}) as KickS
    strike(s, {u: 3, y: 0.5, v: KICK3.goalV}, 0.6, 0, Array(9).fill(0)); for (let i = 0; i < 600 && !s.his; i++) kickStep(s, 1 / 60)
    expect(s.his).not.toBeNull(); const balls = s.balls
    for (let i = 0; i < 40; i++) kickStep(s, 1 / 60)
    dive(s, s.his!.look); while (s.his) kickStep(s, 1 / 60)
    expect(s.balls).toBe(balls + 1); expect(s.ball.rest).toBe(true)
    run(s, 300); expect(s.done).toBe(false)
  })
  it('aiming: a touch on the glass meets the goal where the lens sees it (and back)', () => {
    const s = kickStart({seed: 1, level: 0, act: 'street-football'}), cam = def3d('street-football').cam(s, 0.5)
    const p = touchOn(cam, 0.5, 0.5, 0.4, kickPlane())!
    expect(p.v).toBeCloseTo(KICK3.goalV, 5)
    const g = glassOf(cam, 0.5, p); expect(g.x).toBeCloseTo(0.5, 4); expect(g.y).toBeCloseTo(0.4, 4)
    // right on the glass is right in the goal
    expect(touchOn(cam, 0.5, 0.8, 0.4, kickPlane())!.u).toBeGreaterThan(p.u)
    expect(rayAt(cam, 0.5, 0.5, 0.5).d.v).toBeGreaterThan(0)
  })
})

describe('acts3d · the carry', () => {
  it('walked with nobody steadying, the stack loses crates; steadied (the tap way), they all get there', () => {
    const a = carryStart({seed: 4, level: 0, act: 'shirt-rescue'})
    carryInput(a, {k: 'down', p: {x: 0.5, y: 0.5}, t: 0})
    run(a, 40)
    expect(a.dropped).toBeGreaterThan(0)
    const b = carryStart({seed: 4, level: 0, act: 'shirt-rescue'})
    run(b, 40, 1 / 60, i => { if (i % 30 === 0) carryTap(b) })
    expect(b.arrived).toBe(true); expect(b.crates).toBe(b.start)
    expect(def3d('shirt-rescue').stars(b)).toBe(2); expect(def3d('shirt-rescue').result(b).tier).toBe('scrappy')
    expect(def3d('shirt-rescue').result(b).flags).toEqual({'script:shirt:rescued': 'saved'})
  })
  it('the man of the stall talks him home: before every kerb, on the wet, and what a fallen crate is worth (the court, 10)', () => {
    const s = carryStart({seed: 4, level: 0, act: 'shirt-rescue'}) as CarryS, D = def3d('shirt-rescue'), heard = new Set<string>()
    run(s, 40, 1 / 60, i => { if (i % 30 === 0) carryTap(s); const w = homeWord(s), man = D.cast(s).find(c => c.who === 'guard:1')!; expect(man.at.v).toBeGreaterThan(CARRY.route); if (w) { heard.add(w); expect(D.say!(s)).toEqual({key: `story.act3d.carry.say.${w}`, who: 'guard:1'}) } })
    expect([...heard].sort()).toEqual(['home', 'kerb', 'wet'])
    const f = carryStart({seed: 4, level: 0, act: 'shirt-rescue'}) as CarryS; let said = false; carryInput(f, {k: 'down', p: {x: 0.5, y: 0.5}, t: 0}); run(f, 40, 1 / 60, () => { if (f.dropped && homeWord(f) === 'fall') said = true }); expect(said).toBe(true)
  })
  it('a finger under the lean keeps it up (the hands push back)', () => {
    const s = carryStart({seed: 4, level: 0, act: 'shirt-rescue'}) as CarryS
    carryInput(s, {k: 'down', p: {x: 0.5, y: 0.5}, t: 0})
    run(s, 40, 1 / 60, () => { carryInput(s, {k: 'move', p: {x: 0.5 + Math.max(-0.25, Math.min(0.25, s.tilt * 0.7 + s.spin * 0.25)), y: 0.5}, t: 0}) })
    expect(s.arrived).toBe(true); expect(s.dropped).toBeLessThanOrEqual(1)
  })
})

describe('acts3d · the run', () => {
  it('jogging misses the bus; quick taps make it with time to spare; the tap way makes it too', () => {
    const jog = runStart({seed: 9, level: 0, act: 'last-bus'}); run(jog, 40)
    expect(jog.made).toBeNull()
    const quick = runStart({seed: 9, level: 0, act: 'last-bus'}) as RunS
    run(quick, 40, 1 / 60, i => { if (i % 15 === 0) stride(quick, i * 16) })
    expect(quick.made).not.toBeNull()
    const auto = runStart({seed: 9, level: 0, act: 'four-journeys'}); runTap(auto); run(auto, 40)
    expect(auto.made).toBe('early')
    expect(Object.keys(def3d('four-journeys').result(auto).flags).sort()).toEqual(['act:four-journeys:route', 'act:four-journeys:stops', 'crew:run:back'])
    expect(def3d('last-bus').result(quick).flags['script:F11:timetable']).toBe('read')
  })
  it('sprinting costs breath: held to the end it runs dry and he walks; let go in time and he keeps it', () => {
    const s = runStart({seed: 9, level: 0, act: 'last-bus'}); runHold(s, true)
    let dry = false; for (let i = 0; i < 60 * 9; i++) { runStep(s, 1 / 60); dry ||= s.winded }
    expect(dry).toBe(true)
    const r = runStart({seed: 9, level: 0, act: 'last-bus'}); runHold(r, true); run(r, 3); const low = r.breath; runHold(r, false); run(r, 4)
    expect(low).toBeLessThan(0.7); expect(r.breath).toBeGreaterThan(low); expect(r.winded).toBe(false)
  })
  it('the friend stops half way: go back and you run it out together, go on and he waves you on; neither fails the act', () => {
    const go = (back: boolean) => { const s = runStart({seed: 9, level: 0, act: 'last-bus'}); let said = ''
      for (let i = 0; i < 60 * 40 && !s.done; i++) { if (s.breath < 0.08) runHold(s, false); else if (s.breath > 0.45 && !s.pal.fetch) runHold(s, true); if (back && canFetch(s)) fetchPal(s); runStep(s, 1 / 60); said += def3d('last-bus').say?.(s)?.key ?? '' }
      return {s, said} }
    const on = go(false), back = go(true)
    expect(on.s.pal.state).toBe('left'); expect(on.s.made).not.toBeNull(); expect(on.said).toContain('.say.stitch'); expect(on.said).toContain('.say.on')
    expect(def3d('last-bus').result(on.s).flags['crew:run:back']).toBeUndefined()
    expect(back.s.pal.state).toBe('with'); expect(back.said).toContain('.say.with'); expect(def3d('last-bus').result(back.s).flags['crew:run:back']).toBe(true)
    expect(def3d('last-bus').stars(back.s)).toBeGreaterThanOrEqual(1); expect(back.s.t).toBeGreaterThan(on.s.t)
  })
  it('the alley is a quicker line, and the bus pulls away at its time', () => {
    const s = runStart({seed: 9, level: 0, act: 'last-bus'})
    expect(s.alleys.length).toBe(2)
    run(s, RUN.depart + 2)
    expect(s.busV).toBeGreaterThan(RUN.stop)
  })
})

describe('acts3d · the rope and the chant', () => {
  it('pulls on the call raise the banner; pulls off it jerk it crooked and slip', () => {
    const s = ropeStart({level: 0, act: 'banner-crew', seed: 1}) as RopeS
    let guard = 0
    while (!s.done && guard++ < 4000) { ropeStep(s, 1 / 60); if (s.phase < 1 / 60 / beatOf(s) * 1.5) pull(s) }
    expect(s.up).toBe(true); expect(def3d('banner-crew').stars(s)).toBe(3)
    const b = ropeStart({level: 0, act: 'banner-crew', seed: 1}); ropeStep(b, beatOf(b) * 0.5); pull(b)
    expect(b.off).toBe(1); expect(Math.abs(b.tilt)).toBeGreaterThan(0)
  })
  it('a little over half way the boy next to him loses his rope: held, the banner waits; let go, that side falls (the court, 9)', () => {
    const up = () => { const s = ropeStart({level: 0, act: 'banner-crew', seed: 1}); for (let g = 0; !s.slip && g < 4000; g++) { ropeStep(s, 1 / 60); if (s.phase < 1 / 60 / beatOf(s) * 1.5) pull(s) } return s }
    const s = up(), h = s.h, on = (k: 'down' | 'move' | 'up', y = 0.4) => ropeInput(s, {k, p: {x: 0.5, y}, t: 0})
    expect(h).toBeGreaterThanOrEqual(ROPE.slipAt); expect(loose(s)).toBe(true); expect(holdsTwo(s)).toBe(false); expect(ROPE_DEF.say!(s)).toEqual({key: 'story.act3d.rope.say.slip', who: 'mate'}); expect(ROPE_DEF.words(s).goal).toMatch(/two$/)
    on('down'); expect(holdsTwo(s)).toBe(true)
    // both ropes are in his hands: the boy has none
    const his = ROPE_DEF.hero(s).pose, boy = ROPE_DEF.cast(s)[0]!.pose; expect(his.reachL!.u).toBeLessThan(his.reachR!.u - 0.5); expect(boy.reachR).toBeUndefined()
    for (let t = 0; t < ROPE.twoS + 0.1; t += 1 / 60) ropeStep(s, 1 / 60)
    expect(loose(s)).toBe(false); expect(s.h).toBeGreaterThan(h - 0.02); expect(ROPE_DEF.cast(s)[0]!.pose.reachR).toBeTruthy()
    const b = up(), was = b.h, tilt = b.tilt; for (let t = 0; t < 3; t += 1 / 60) ropeStep(b, 1 / 60); expect(b.h).toBeLessThan(was - 0.1); expect(b.tilt).toBeLessThan(tilt - 0.3); expect(loose(b)).toBe(true)
  })
  it('the call is a voice and their shoulders: they come up before it, and it is said again to whoever lost it (the court, 9)', () => {
    const s = ropeStart({level: 0, act: 'banner-crew', seed: 1}), y = (p: number) => { s.phase = p; return ROPE_DEF.cast(s)[1]!.pose.reachR!.y }
    expect(ROPE_DEF.say!(s)).toEqual({key: 'story.act3d.rope.say.start', who: 'neighbour'}); expect(y(0.85)).toBeGreaterThan(y(0.4) + 0.1); expect(y(0)).toBeLessThan(y(0.4) - 0.3)
    s.t = 9; expect(ROPE_DEF.say!(s)).toBeNull(); s.phase = 0.5; pull(s); expect(ROPE_DEF.say!(s)?.key).toBe('story.act3d.rope.say.start')
  })
  /** he leads every song: up, across the end, held until the drum stops (or let go `early`), and left alone in the song `lazy` */
  const conduct = (o: {early?: boolean; lazy?: number; still?: boolean} = {}) => {
    const s = chantStart({level: 0, act: 'terrace-echo', seed: 1}) as ChantS; let k = 0
    for (let g = 0; !s.done && g < 20000; g++) {
      chantStep(s, 1 / 60); if (s.phase === 'rest' || s.round === o.lazy) { k = 0; continue }
      if (!s.hand) { k = 0; chantInput(s, {k: 'down', p: {x: 0.5, y: 0.75}}) }
      if (s.phase === 'raise') { k += 1 / 60; chantInput(s, {k: 'move', p: {x: o.still || s.round === 0 ? 0.5 : 0.5 + 0.34 * Math.sin(k * 4), y: 0.75 - Math.min(0.32, k * 0.8)}}) }
      else if (o.early || ripe(s)) chantInput(s, {k: 'up', p: {x: 0.5, y: 0.4}})
    }
    return s
  }
  it('he leads the end with his hands: raise, hold, let go; every song that roared is the flag the story reads', () => {
    const s = conduct(); expect(s.inTime).toBe(s.rounds); expect(s.loud).toBe(s.rounds)
    expect(def3d('terrace-echo').result(s)).toMatchObject({grade: 'clean', tier: 'clean', flags: {'script:F09:echo': s.rounds}})
    // let go before the drum stops and they only half roar; a song nobody led dies, and the others still count
    const e = conduct({early: true}); expect(e.inTime).toBe(e.rounds); expect(def3d('terrace-echo').stars(e)).toBe(2)
    const m = conduct({lazy: 1}); expect(m.inTime).toBe(m.rounds - 1); expect(def3d('terrace-echo').stars(m)).toBe(2)
  })
  it('the first song is understood by moving a finger up once; from the second he has to reach all of them', () => {
    const s = chantStart({level: 0, act: 'terrace-echo', seed: 4}) as ChantS
    chantInput(s, {k: 'down', p: {x: 0.5, y: 0.75}}); for (let t = 0; t < 1.5 && s.phase === 'raise'; t += 1 / 60) { chantInput(s, {k: 'move', p: {x: 0.5, y: 0.4}}); chantStep(s, 1 / 60) }
    expect(s.phase).toBe('hold')
    const st = conduct({still: true}); expect(st.inTime).toBe(1)
    const two = chantStart({level: 0, act: 'terrace-echo', seed: 4}) as ChantS; two.round = 1
    chantInput(two, {k: 'down', p: {x: 0.2, y: 0.75}}); for (let t = 0; t < 1; t += 1 / 60) { chantInput(two, {k: 'move', p: {x: 0.34, y: 0.4}}); chantStep(two, 1 / 60) }
    expect(two.lift[0]).toBeGreaterThan(0.6); expect(two.lift[2]).toBeLessThan(0.1); expect(waiting(two)).toBe(2)
  })
  it('nobody is hurried and no tap is on a beat: a finger lifted too soon only sits them down, held too long his arms give', () => {
    const s = chantStart({level: 0, act: 'terrace-echo', seed: 2}) as ChantS
    for (let t = 0; t < CHANT.patience; t += 1 / 60) chantStep(s, 1 / 60)
    expect(s.phase).toBe('raise')
    chantInput(s, {k: 'down', p: {x: 0.5, y: 0.75}}); chantInput(s, {k: 'up', p: {x: 0.5, y: 0.75}}); expect(s.phase).toBe('raise'); expect(s.inTime).toBe(0)
    const h = chantStart({level: 0, act: 'terrace-echo', seed: 2}) as ChantS; h.lift = [1, 1, 1]; h.hand = {x: 0.5, from: 0.8, h: 1}
    chantStep(h, 1 / 60); expect(h.phase).toBe('hold'); for (let t = 0; t < CHANT.tire + 0.1; t += 1 / 60) chantStep(h, 1 / 60); expect(allUp(h)).toBe(false); expect(h.phase).toBe('raise')
    const t = chantStart({level: 0, act: 'terrace-echo', seed: 2}) as ChantS
    for (let k = 0; !t.done && k < 9000; k++) { chantStep(t, 1 / 60); if (k % 24 === 0) chantTap(t) }
    expect(t.inTime).toBe(t.rounds); expect(def3d('terrace-echo').stars(t)).toBe(2)
  })
  it('the acts of the end are played at the end, the others where he stands', () => {
    // a game with a set of its own is played out past the city: it leaves him where he stood, never at the city's edge
    for (const id of IN_WORLD) { const k = def3d(id)!.kind, a = {x: 5, z: 7, yaw: 0}; if (setOf(k)) expect(endsAt(k, setOf(k)!, {u: 1, v: 2}), id).toBeNull(); else expect(endsAt(k, a, {u: 1, v: 2}), id).toEqual(toWorld(a, {u: 1, v: 2})) }
    expect(setOf('chant')).toBe(setOf('rope')); expect(setOf('chant')).not.toBeNull(); for (const k of ['kick', 'run', 'carry', 'spray'] as const) expect(setOf(k)).toBeNull()
  })
})

describe('acts3d · the door the host uses', () => {
  it('every physical act is in the world; every act writes exactly the card version\'s flag keys', () => {
    expect(IN_WORLD.filter(x => !PLUGS.some(p => p.id === x)).sort()).toEqual(['alley-run', 'ball-back', 'banner-crew', 'bus-list', 'capo-lead', 'cloth-roll', 'convoy-ride', 'dads-hand', 'derby-eve', 'drive-dad', 'first-touch', 'four-journeys', 'gate-flare', 'hold-result', 'last-bus', 'march-walk', 'mosaic-raise', 'on-shoulders', 'one-taxi', 'penalty-wall', 'press-night', 'raid-slip', 'roof-run', 'shelter-shift', 'shirt-rescue', 'stall-shift', 'storeroom-raid', 'street-football', 'swap-wall', 'terrace-echo', 'tile-flick'])
    expect(isInWorld('radio-dial')).toBe(false)
    // (the flare and the end's big nights were born in the world: no card version to agree with, `life-gate-flare`, `life-ultras`)
    for (const id of IN_WORLD.filter(x => !plugOf(def3d(x).kind) && !['frisk', 'convoy', 'march', 'wake', 'cloth', 'mosaic', 'press', 'capo', 'stall', 'swap', 'toss', 'paw', 'hand', 'cab', 'mark', 'up', 'ride', 'bus', 'rally', 'moves', 'roof'].includes(def3d(x).kind) && !['alley-run', 'storeroom-raid'].includes(x))) {
      const a = newAct3d(id, {seed: 21}), d = def3d(id)
      run(a, 60, 1 / 30, i => { if (i % 15 === 0) d.tap(a) })
      expect(a.done).toBe(true)
      const card = newAct(id, {seed: 21})
      for (let i = 0; i < 2000 && !actDone(card); i++) { if (i % 10 === 0) actTap(card, {x: 0.5, y: 0.2}); actStep(card, 0.05) }
      expect(Object.keys(d.result(a).flags).filter(k => !k.startsWith('crew:')).sort(), id).toEqual(Object.keys(actResult(card).flags).sort())
      expect(['clean', 'scrappy', 'missed']).toContain(d.result(a).tier)
    }
  })
  it('the same seed plays the same act', () => {
    for (const id of IN_WORLD) {
      const a = newAct3d(id, {seed: 5}), b = newAct3d(id, {seed: 5}), d = def3d(id)
      run(a, 20, 1 / 30, i => { if (i % 20 === 0) d.tap(a) }); run(b, 20, 1 / 30, i => { if (i % 20 === 0) d.tap(b) })
      expect(JSON.stringify(d.scene(a))).toBe(JSON.stringify(d.scene(b)))
    }
  })
  it('the anchor puts the wall acts in the road facing the houses and the runs on the pavement, off the crossings', () => {
    const st = {half: HOOD.half, walk: HOOD.walk, gateZ: -HOOD.length, top: 20, crossings: [-62, -134, -212], sideW: HOOD.sideW}
    const k = anchorFor('kick', {x: -9, z: -100}, st), wall = toWorld(k, {u: 0, v: 7.5})
    expect(Math.abs(wall.x)).toBeGreaterThan(HOOD.walk - 1); expect(Math.abs(k.x)).toBeLessThan(HOOD.half)
    const r = anchorFor('run', {x: -9, z: -100}, st), bus = toWorld(r, {u: RUN.busU, v: RUN.stop})
    expect(Math.abs(bus.x)).toBeLessThan(HOOD.half); expect(Math.abs(r.x)).toBeGreaterThan(HOOD.half)
    for (const x of [-9, 9]) for (const z of [-20, -140, -300, 15]) {
      const a = anchorFor('carry', {x, z}, st), end = toWorld(a, {u: 0, v: 22})
      for (const c of st.crossings) expect(Math.min(a.z, end.z) > c + st.sideW || Math.max(a.z, end.z) < c - st.sideW).toBe(true)
      expect(toWorld(a, {u: 1, v: 0}).x - a.x).toBeCloseTo(-Math.sign(a.x), 5)
    }
    const p = toLocal(k, toWorld(k, {u: 1.3, v: -2}))
    expect(p.u).toBeCloseTo(1.3, 6); expect(p.v).toBeCloseTo(-2, 6)
  })
  it('a wall act and its lens keep clear of what stands in the road (playtest r5: the pitch kick filmed from inside the bus)', () => {
    const bus = {x0: 3.55, x1: 6.05, z0: -116.6, z1: -105.4}, kiosk = {x0: -10.8, x1: -9, z0: -57.8, z1: -55.2}
    const st = {half: HOOD.half, walk: HOOD.walk, gateZ: -HOOD.length, top: 18, crossings: [-62, -129, -212], sideW: HOOD.sideW, blocks: [bus, kiosk]}
    for (const kind of ['kick', 'rope', 'chant', 'spray'] as const) for (const at of [{x: -54, z: -129}, {x: -9, z: -112}, {x: 9, z: -110}, {x: -9, z: -56}]) {
      const a = anchorFor(kind, at, st), lens = toWorld(a, {u: 0, v: -8}), x0 = Math.min(a.x, lens.x), x1 = Math.max(a.x, lens.x)
      for (const b of st.blocks) expect(b.x1 > x0 && b.x0 < x1 && b.z1 > a.z - 3 && b.z0 < a.z + 3, `${kind} at ${at.x},${at.z} → ${a.x},${a.z}`).toBe(false)
      for (const c of st.crossings) expect(Math.abs(a.z - c)).toBeGreaterThanOrEqual(st.sideW + 6 - 1e-6)
    }
  })
  it('the lens frames the act in the part of the glass the shell leaves open (the stub covers the rest)', () => {
    const s = newAct3d('street-football', {seed: 1}), c0 = def3d('street-football').cam(s, 0.46)
    for (const center of [{x: 0.5, y: 0.36}, {x: 0.36, y: 0.5}]) {
      const g = glassOf(lensOf(s, 0.46, center), 0.46, c0.look)
      expect(g.x).toBeCloseTo(center.x, 1); expect(g.y).toBeCloseTo(center.y, 1)
    }
  })
  it('the shell reads the act: three stars are clean, none is missed; a HUD, a number and a story line with words', () => {
    expect([tierOf(3), tierOf(2), tierOf(1), tierOf(0)]).toEqual(['clean', 'scrappy', 'scrappy', 'missed'])
    for (const id of IN_WORLD) {
      const s = newAct3d(id, {seed: 4}), d = def3d(id)
      run(s, 60, 1 / 30, i => { if (i % 15 === 0) d.tap(s) })
      const h = hud3d(s); expect(h.progress).toBeGreaterThanOrEqual(0)
      const st = stat3d(s), line = story3d(id, d.result(s))
      expect(SCRIPT_WORDS[st.key], st.key).toBeTruthy(); expect(SCRIPT_WORDS[line] ?? '', line).not.toBe('')
      expect(SCRIPT_WORDS[`story.act3d.do.${id}`]).toBeTruthy(); expect(storyWord(`story.act.${id}.title`), id).not.toBe(`story.act.${id}.title`)
    }
  })
  it('the frame glides in: he walks from where he stood to his mark', () => {
    const s = newAct3d('street-football', {seed: 1}), a = {x: 0, z: 0, yaw: 0}
    const f0 = frameOf(s, a, {aspect: 0.5, still: false, entry: {k: 0, from: {u: 2, y: 0, v: -3}}, shake: {u: 0, y: 0}})
    expect(f0.hero.at.u).toBe(2); expect(f0.cam.rate).toBeLessThan(5)
    const f1 = frameOf(s, a, {aspect: 0.5, still: false, entry: null, shake: {u: 0, y: 0}})
    // his mark is off the ball, so the ball and the goal are open to the eye; the finger down brings him in to it
    expect(f1.hero.at.u).toBeLessThan(-0.1); expect(f1.hero.at.v).toBeLessThan(-0.4)
    const k = s as unknown as {swipe: unknown}; k.swipe = {from: {x: 0.6, y: 0.8}, t: 0, path: []}; for (let i = 0; i < 12; i++) kickStep(s as unknown as KickS, 1 / 60)
    expect(frameOf(s, a, {aspect: 0.5, still: false, entry: null, shake: {u: 0, y: 0}}).hero.at.u).toBeCloseTo(0, 1)
  })
  it('every goal, hint, how and button has words', () => {
    const keys = new Set(Object.keys(ACTS3D_WORDS))
    for (const id of IN_WORLD) {
      const d = def3d(id), s = newAct3d(id, {seed: 3, mode: 'shoot'})
      const seen = new Set<string>()
      run(s, 60, 1 / 30, i => { const w = d.words(s), say = d.say?.(s); if (say) seen.add(say.key); seen.add(w.goal); seen.add(w.hint); if (i % 15 === 0) d.tap(s) })
      seen.add(d.words(s).goal)
      for (const k of seen) expect(keys.has(k), k).toBe(true)
      expect(keys.has(`story.act3d.tap.${d.kind}`)).toBe(true)
    }
  })
})
