import {describe, expect, it} from 'vitest'
import {AIM, OFFER, aimAt, ambientKeys, ballAim, ballYours, hoodAmbient, stepAmbient, type AmbEvent} from '@/lib/life/hood/ambient'
import {hoodLevel} from '@/lib/life/hood/level'
import {hoodWord} from '@/lib/life/hood/words'

const level = hoodLevel({id: 'x', skin: {strings: {}}, cast: {}, born: 1978} as never, 2)
const fresh = () => { const a = hoodAmbient(level), k = a.spots.find(q => q.kind === 'kids')!; return {a, k} }
const DT = 1 / 60

describe('LIFE · the boy with the ball (lib/life/hood/ambient.ts) — the invitation is seen before it is needed', () => {
  it('stops the ball and invites him as he comes near, before any pass is played', () => {
    const {a, k} = fresh(); const ev: AmbEvent[] = []
    // he stands eight metres off: near enough to be seen, too far to be played to
    for (let i = 0; i < 60 * 9 && a.ball!.state !== 'offer'; i++) ev.push(...stepAmbient(a, {x: k.x + 8, z: k.z}, false, DT))
    expect(a.ball!.state).toBe('offer'); expect(ev.some(e => e.k === 'invite')).toBe(true); expect(ev.filter(e => e.k === 'caption' && e.key === 'hood.amb.kids.pass').length).toBe(1)
    const x0 = a.ball!.x; for (let i = 0; i < 60; i++) stepAmbient(a, {x: k.x + 8, z: k.z}, false, DT)
    expect(a.ball!.x).toBe(x0); expect(a.ball!.state).toBe('offer')         // the ball is still under his foot
  })
  it('lets a player who runs past run past: no pass, no line about it, and the boys are back at their wall', () => {
    const {a, k} = fresh(); const ev: AmbEvent[] = []
    for (let i = 0; i < 60 * 12; i++) { const z = k.z + 14 - i * DT * 5.2; ev.push(...stepAmbient(a, {x: k.x + 4.5, z}, false, DT)); expect(a.ball!.state === 'pass' || a.ball!.state === 'yours', `frame ${i}`).toBe(false) }
    expect(a.ball!.state).toBe('play'); expect(ev.some(e => e.k === 'caption' && e.key === 'hood.amb.kids.again')).toBe(false)
  })
  it('plays it when he slows down beside them, and it ends at his feet though he is still walking', () => {
    const {a, k} = fresh(); let me = {x: k.x + 5, z: k.z + 12}
    // he runs down the street, then slows to a walk as he reaches them
    for (let i = 0; i < 60 * 30 && a.ball!.state !== 'yours'; i++) { const near = Math.abs(me.z - k.z) < 5; me = {x: me.x, z: me.z - (near ? 1.2 : 5) * DT}; stepAmbient(a, me, false, DT) }
    expect(a.ball!.state).toBe('yours'); expect(ballYours(a, me)).toBe(true)
    expect(Math.hypot(a.ball!.x - me.x, a.ball!.z - me.z)).toBeLessThan(1.2)
  })
  it('plays it when he turns toward them, even at a run', () => {
    const {a, k} = fresh(); let me = {x: k.x + 9.5, z: k.z + 0.5}, passed = false
    for (let i = 0; i < 60 * 14 && !passed; i++) { if (me.x > k.x + 2) me = {x: me.x - 3.4 * DT, z: me.z}; stepAmbient(a, me, false, DT); passed = a.ball!.state === 'pass' || a.ball!.state === 'yours' }
    expect(passed).toBe(true)
  })
  it('becomes a rally if he stays: after his pass back the next invitation comes soon', () => {
    const {a, k} = fresh(); const me = {x: k.x + 3.5, z: k.z + 1}
    let n = 0; while (a.ball!.state !== 'yours' && n++ < 2400) stepAmbient(a, me, false, DT)
    stepAmbient(a, me, true, DT); expect(a.ball!.kicks).toBe(1)
    const t0 = a.t; n = 0; while (a.ball!.state !== 'yours' && n++ < 60 * 12) stepAmbient(a, me, false, DT)
    expect(a.ball!.state).toBe('yours'); expect(a.t - t0).toBeLessThan(OFFER.again + 5)
  })
  it('names the press on the glass the way the report asks', () => { expect(hoodWord('hood.hud.kick')).toBe('Pass back') })
  it('three at the wall: after three passes back the next three balls are shots, the press decides, and the boy counts', () => {
    // `good`: he presses when the aim is between the posts; else he presses the moment the ball stops (the aim is at a post's width out)
    const play = (good: boolean[]) => { const {a, k} = fresh(), me = {x: k.x + 3.5, z: k.z + 1}, ev: AmbEvent[] = []
      const wait = () => { let n = 0; while (a.ball!.state !== 'yours' && n++ < 60 * 20) ev.push(...stepAmbient(a, me, false, DT)); expect(a.ball!.state).toBe('yours') }
      for (let i = 0; i < AIM.after; i++) { wait(); expect(ballAim(a, me)).toBeNull(); ev.push(...stepAmbient(a, me, true, DT)) }
      expect(a.ball!.shoot).toEqual({n: 0, goals: 0})
      for (const g of good) { wait(); let n = 0
        while (n++ < 600) { const aim = ballAim(a, me)!; expect(aim).not.toBeNull(); if (g ? Math.abs(aim) < AIM.zone * 0.6 && n > 6 : Math.abs(aim) > 0.8) break; ev.push(...stepAmbient(a, me, false, DT)) }
        ev.push(...stepAmbient(a, me, true, DT)) }
      let n = 0; while (!ev.some(e => e.k === 'three') && n++ < 600) ev.push(...stepAmbient(a, me, false, DT))
      return {a, ev} }
    const all = play([true, true, true]), three = all.ev.find(e => e.k === 'three')
    expect(three).toEqual({k: 'three', goals: 3}); expect(all.ev.filter(e => e.k === 'shot').length).toBe(3)
    expect(all.a.ball!.shoot).toBeNull(); expect(all.a.ball!.kicks).toBe(0); expect(all.a.ball!.state).toBe('play')
    expect(play([true, false, false]).ev.find(e => e.k === 'three')).toEqual({k: 'three', goals: 1})
    expect(play([false, false, false]).ev.find(e => e.k === 'three')).toEqual({k: 'three', goals: 0})
    // the aim is a swing he can read: it crosses the posts and goes wide of them, and every line the boys say has words
    expect(Math.abs(aimAt(0))).toBeGreaterThan(0.99); expect(Math.abs(aimAt(Math.PI / 2 / AIM.speed))).toBeLessThan(AIM.zone)
    for (const key of ambientKeys(all.a)) expect(hoodWord(key), key).not.toBe(key)
    for (const key of ['hood.hud.shoot', 'hood.three.title', 'hood.three.sub', 'hood.three.best', 'hood.aim.label']) expect(hoodWord(key), key).not.toBe(key)
  })
})
