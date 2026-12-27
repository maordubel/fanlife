/**
 * LIFE · longer than you (`lib/life/hood/acts3d/wind.ts`): the boy turns, his father holds the end, and the scarf goes round
 * him twice. Played to its end by a thumb, by a wild thumb, by the buttons, by the tap and by nobody; and the cloth lies on
 * him, under his chin, in every frame of it (rule life-mini-games-hand, 48).
 */
import * as THREE from 'three'
import {describe, expect, it} from 'vitest'
import {frameOf} from '@/lib/life/hood/acts3d/index'
import {BOY, doneOf, FACE, FULL, nextStop, WIND, WIND_ID, WIND_PLUG, type WindS} from '@/lib/life/hood/acts3d/wind'
import {drawWind} from '@/lib/life/rush-render/acts/wind'
import {CLOSING, closeFlag, closingBefore, closingOwed} from '@/lib/life/hood/story/closing'
import {missionById, newLife} from '@/lib/life/hood/story/director'
import type {ActId} from '@/lib/life/hood/story/script/types'
import {lifeBench} from './fixtures/life-bench'

const ASPECT = 390 / 844, DT = 1 / 60, P = WIND_PLUG, D = P.def
const make = (seed = 7, level = 0) => D.start({act: WIND_ID as unknown as ActId, seed, level}) as WindS
/** a thumb that slides `w` of the glass in `sec`, lifts, and does it again. A careful one hears “slow down” and half a second later
 *  rests on the glass, then walks him in; a wild one hears nothing */
function thumb(s: WindS, o: {w?: number; sec?: number; way?: 1 | -1; careful?: boolean; stop?: (s: WindS) => boolean}, max = 60) {
  const {w = 0.5, sec = 0.3, way = 1, careful = true} = o; let k = 0, x = 0.5, heard = 0
  const send = (kind: 'down' | 'move' | 'up') => D.input(s, {k: kind, p: {x, y: 0.6}, t: s.t * 1000, aim: null, aspect: ASPECT})
  while (!s.done && s.t < max && !o.stop?.(s)) {
    heard = careful && s.phase === 'wind' && nextStop(s) - s.yaw < 3 ? heard + DT : 0
    if (heard > 0.5) { k = 0; if (s.om > 1.6) { if (!s.hand) send('down') } else if (s.om < 0.7) { if (!s.hand) send('down'); x += 0.004; send('move') } else if (s.hand) send('up') }
    else { if (k === 0) { x = 0.5 - (way * w) / 2; send('down') } else if (k < sec) { x += (way * w * DT) / sec; send('move') } else if (s.hand) send('up'); k = k > sec + 0.12 ? 0 : k + DT }
    D.step(s, DT)
  }
  return s
}
const flag = (s: WindS) => D.result(s).flags['script:first-noise:scarf']

describe('longer than you · it plays to its end', () => {
  it('a careful thumb is wound before they come out; a wild one spins himself out of it and is wound again', () => {
    const a = thumb(make(), {}); expect(a.done).toBe(true); expect(D.stars(a), `${a.slips} ${a.at.toFixed(1)}`).toBe(3); expect(flag(a)).toBe('clean')
    const b = make(); let wild = true; thumb(b, {w: 0.8, sec: 0.16, careful: false, stop: s => (wild = s.slips === 0) === false}); expect(wild).toBe(false); thumb(b, {}); expect(b.done).toBe(true); expect(D.stars(b), `${b.slips} ${b.at} ${b.assist}`).toBe(2); expect(flag(b)).toBe('giddy')
  })
  it('the buttons finish it as well as a finger; the tap and an idle hand are finished by his father, and nobody loses', () => {
    const c = make(); P.press(c, 'right', true); while (!c.done && c.t < 60) { if (nextStop(c) - c.yaw < 1.6 && c.key) P.press(c, 'right', false); if (!c.key && c.om < 0.3 && c.phase === 'wind' && nextStop(c) - c.yaw > 0.3) { P.press(c, 'right', true); D.step(c, DT); P.press(c, 'right', false) } D.step(c, DT) }
    expect(c.done).toBe(true); expect(D.stars(c)).toBeGreaterThanOrEqual(1)
    for (const every of [0.8, 1e9]) { const s = make(); let k = 0; while (!s.done && s.t < 80) { D.step(s, DT); if ((k += DT) > every) { k = 0; D.tap(s) } } expect(s.done).toBe(true); expect(s.phase).toBe('on'); expect(D.stars(s)).toBe(1); expect(flag(s)).toBe('dad') }
  })
  it('a slide away from his father winds nothing: the cloth holds him, he is told which way, and he comes back', () => {
    const s = make(); thumb(s, {way: -1, stop: q => q.t > 2.2}); expect(s.yaw).toBeGreaterThan(-0.8); expect(doneOf(s)).toBe(0); expect(D.say!(s)?.key).toMatch(/say\.other$/)
    thumb(s, {}); expect(s.done).toBe(true); expect(D.stars(s)).toBeGreaterThanOrEqual(2)
  })
  it('the first time round ends face to face: he stands before his father until he has been looked at, and then it is his turn again', () => {
    const s = make(); thumb(s, {stop: q => q.phase === 'face'}); expect(s.phase).toBe('face'); expect(FACE).toBeLessThan(FULL); expect(D.say!(s)?.key).toMatch(/say\.once$/)
    for (let i = 0; i < 70; i++) D.step(s, DT); expect(s.yaw).toBeCloseTo(FACE, 1); thumb(s, {stop: q => q.phase !== 'face'}); expect(s.phase).toBe('wind'); expect(s.n).toBe(1)
  })
  it('a finger that never leaves the glass goes on turning him after his father has looked at him, and a circle turns him as a slide does', () => {
    const go = (x: (t: number) => number, y: (t: number) => number) => { const s = make(); D.input(s, {k: 'down', p: {x: x(0), y: y(0)}, t: 0, aim: null, aspect: ASPECT}); while (!s.done && s.t < 60) { D.input(s, {k: 'move', p: {x: x(s.t), y: y(s.t)}, t: s.t * 1000, aim: null, aspect: ASPECT}); D.step(s, DT) } return s }
    const rub = go(t => 0.5 + 0.3 * Math.sin(t * 4), () => 0.6), ring = go(t => 0.5 + 0.25 * Math.cos(t * 5), t => 0.6 + 0.1 * Math.sin(t * 5))
    for (const s of [rub, ring]) { expect(s.done).toBe(true); expect(s.t, `${s.t} ${s.slips}`).toBeLessThan(32) }
  })
  it('a finger that lies there, or goes the wrong way for good, is turned by his father, and it is over in time', () => {
    const rest = make(); D.input(rest, {k: 'down', p: {x: 0.5, y: 0.6}, t: 0, aim: null, aspect: ASPECT}); while (!rest.done && rest.t < 60) D.step(rest, DT)
    const idle = make(); while (!idle.done && idle.t < 60) D.step(idle, DT)
    const other = thumb(make(), {way: -1, careful: false})
    for (const [k, s] of Object.entries({rest, idle, other})) { expect(s.done, k).toBe(true); expect(s.t, k).toBeLessThan(30) }
  })
  it('a finger that rests is a foot on the floor', () => { const s = make(); thumb(s, {stop: q => q.yaw > 2}); const y = s.yaw; D.input(s, {k: 'down', p: {x: 0.5, y: 0.5}, t: 0, aim: null, aspect: ASPECT}); for (let i = 0; i < 60; i++) D.step(s, DT); expect(Math.abs(s.om)).toBeLessThan(0.05); expect(s.yaw - y).toBeLessThan(1.7) })
})

describe('longer than you · the cloth', () => {
  const at = (yaw: number, phase: WindS['phase'] = 'wind', pt = 0) => { const s = make(); Object.assign(s, {yaw, phase, pt, t: 4}); return s }
  it('is one length, on him and under his chin, off the floor, with slack in it at every moment', () => {
    const pic = drawWind(lifeBench() as never), cloth = pic.group.getObjectByName('acts3d-scarf') as THREE.Mesh; expect(cloth).toBeTruthy()
    for (const s of [...Array.from({length: 26}, (_, i) => at((FULL * i) / 25)), at(-0.7), at(FULL, 'loose', 0.5), at(FULL, 'on', 0.4), at(FULL, 'on', 2)]) {
      pic.draw(frameOf(s as never, {x: 0, z: 0, yaw: 0} as never, {aspect: ASPECT, still: true, entry: null, shake: {u: 0, y: 0}} as never) as never); const p = cloth.geometry.getAttribute('position'), n = p.count / 8, mid = (i: number) => new THREE.Vector3(p.getX(i * 8) + p.getX(i * 8 + 1), p.getY(i * 8) + p.getY(i * 8 + 1), p.getZ(i * 8) + p.getZ(i * 8 + 1)).multiplyScalar(0.5)
      let long = 0, low = 9, high = 0, apart = 0
      for (let i = 0; i < n; i++) { const v = mid(i); low = Math.min(low, v.y); if (Math.hypot(v.x + BOY.u, v.z - BOY.v) < 0.2) high = Math.max(high, v.y); if (i) { const d = v.distanceTo(mid(i - 1)); long += d; apart = Math.max(apart, d) } expect(Number.isFinite(v.y)).toBe(true) }
      const say = `${s.phase} ${(s.yaw / 6.283).toFixed(2)}: ${long.toFixed(2)} m, ${low.toFixed(2)}–${high.toFixed(2)}, step ${apart.toFixed(3)}`
      // the chin of a boy this tall is a hand over the foot of his neck (0.9 on this bench)
      expect(high, say).toBeLessThan(0.98); expect(low, say).toBeGreaterThan(0.02); expect(apart, say).toBeLessThan(0.07); expect(long, say).toBeGreaterThan(1.6); expect(long, say).toBeLessThan(3)
      // round him, never into him: no point of it nearer the middle of his neck than his neck is
      for (let i = 0; i < n; i++) { const v = mid(i); if (v.y > 0.84) expect(Math.hypot(v.x + BOY.u, v.z - BOY.v), say).toBeGreaterThan(0.055) }
    }
  })
})

describe('the game at the end of an errand', () => {
  it('is played before the chapter’s last line, once in a life, on every way, and a closed page opens on it', () => {
    for (const c of CLOSING) { const m = missionById(c.mission)!; expect(m, c.mission).toBeTruthy()
      for (const a of m.approaches) expect(JSON.stringify([a, m]), `${c.mission}/${a.id}`).toContain(c.line)
      const s = newLife(), plan = `${c.mission}/${m.approaches[0]!.id}`
      expect(closingBefore(c.line, plan, s)).toEqual(c); expect(closingBefore(c.line, 'six-short/kiosk', s)).toBeNull(); expect(closingOwed(plan, s)).toBeNull()
      const owed = {...s, flags: {...s.flags, [closeFlag(c.mission)]: 'owed'}}; expect(closingOwed(plan, owed)).toEqual(c)
      const said = {...s, flags: {...s.flags, [closeFlag(c.mission)]: 'said'}}; expect(closingOwed(plan, said)).toBeNull(); expect(closingBefore(c.line, plan, said)).toBeNull() }
  })
  it('its own numbers', () => { expect(WIND.turns).toBe(2); expect(WIND.limit).toBeLessThanOrEqual(45) })
})
