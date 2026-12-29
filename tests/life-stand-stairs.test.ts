import {existsSync, readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {LIFT, TOP, WAY, EYES, armTurn, eyesNow, passedBar, wayCeiling, wayDark, wayHalf, wayOpen, wayPeople, waySlope, wayStyle, wayX, wayY, seesHim} from '@/lib/life/hood/places/wayIn'
import {inStand, inTunnel, rowY, rowZ, STAND, standHeight, standPlan} from '@/lib/life/hood/places/stand'
import {filmFrame} from '@/lib/life/hood/film'
import {tripod} from '@/lib/life/rush-render/look/wayIn'
import {soundScene} from '@/lib/life/hood/soundScene'

/** the way in to the stand (owner, 25.12.2026): the gate, the turnstile, the stairs UP, the mouth the ground opens in */
const p = standPlan(-330), each = (f: (d: number) => void) => { for (let d = 0; d <= STAND.tunnel; d += 0.05) f(d) }

describe('LIFE · the way in to the stand', () => {
  it('climbs: flat to the turnstile, then a step at a time, and lands on the walkway', () => {
    expect(wayY(WAY.t1)).toBe(0); let last = 0
    each(d => { const y = wayY(d); expect(y - last).toBeGreaterThanOrEqual(-1e-9); expect(y - last).toBeLessThanOrEqual(WAY.riser + 1e-9); last = y; expect(Math.abs(waySlope(d) - y)).toBeLessThan(0.2) })
    expect(last).toBeCloseTo(LIFT); expect(p.floor).toBeCloseTo(LIFT); expect(TOP).toBeLessThan(STAND.tunnel - 2)
    // a stair a foot knows: twice the riser and a tread make a stride
    expect(2 * WAY.riser + WAY.tread).toBeGreaterThan(0.58); expect(2 * WAY.riser + WAY.tread).toBeLessThan(0.66)
    expect(standHeight(p, 0, p.pitch.z1 - 6)).toBe(p.pitch.y); expect(standHeight(p, 0, p.pitch.z1 + 1)).toBeNull()
    expect(standHeight(p, 0, p.wallZ - 6)).toBeCloseTo(wayY(6)); expect(standHeight(p, 0, p.walkway.z1 - 1)).toBe(p.floor); expect(standHeight(p, 0, p.wallZ + 2)).toBeNull()
  })
  it('leaves room over every step for a grown man', () => { each(d => expect(wayCeiling(d) - wayY(d), `at ${d}`).toBeGreaterThan(2.2)) })
  it('leads him through the one open lane both ways, and never stops him', () => {
    for (const dir of [1, -1]) for (const x0 of [-2.5, -1, 0, 1.7, 2.5]) { let x = x0; for (let k = 0; k <= 220; k++) { const d = dir > 0 ? k * 0.05 : 11 - k * 0.05; x = wayX(p, x, p.wallZ - d); expect(inStand(p, x, p.wallZ - d) || d === 0 || d >= 11).toBe(true); if (d > WAY.t0 && d < WAY.t1) expect(Math.abs(x)).toBeLessThanOrEqual(WAY.lane + 1e-9) } }
    expect(wayHalf(1, 2.6)).toBeGreaterThan(2); expect(wayHalf(7, 2.6)).toBeCloseTo(2.6)
    expect(wayX(p, 9, p.walkway.z0 + 2)).toBe(9); expect(wayX(p, 2.4, p.wallZ + 3)).toBe(2.4)
  })
  it('turns the bar a third of a circle as he passes, so the next arm waits where the last one was', () => {
    expect(armTurn(2)).toBe(0); expect(armTurn(6)).toBeCloseTo(1 / 3)
    expect(passedBar(3.3, 3.6)).toBe(true); expect(passedBar(3.6, 3.3)).toBe(true); expect(passedBar(2, 3)).toBe(false); expect(passedBar(-9, 9)).toBe(false)
    const {geo, axis} = tripod(); geo.computeBoundingBox(); expect(axis.length()).toBeCloseTo(1); expect(geo.boundingBox!.max.x).toBeGreaterThan(0.44); expect(geo.boundingBox!.max.x).toBeLessThan(0.52)
  })
  it('opens: dark and a hum below, all the light and all the crowd at the mouth', () => {
    expect(wayDark(3)).toBe(1); expect(wayDark(11)).toBe(0); expect(wayOpen(2)).toBeLessThan(0.2); expect(wayOpen(11)).toBeCloseTo(1)
    let e = 0; for (let t = 0; t < 4; t += 0.05) e = eyesNow(e, 1, 0.05); expect(e).toBeGreaterThan(0.9); const was = e; e = eyesNow(e, 0, 0.05); expect(e).toBeGreaterThan(was * 0.9)
    for (let t = 0; t < 3; t += 0.05) e = eyesNow(e, 0, 0.05); expect(e * EYES.open).toBeLessThan(0.02)
    const at = (way?: number) => soundScene({clock: 19 * 60, toGround: 4, matchday: true, live: true, speed: 1, sprinting: false, covered: false, talking: false, room: way === undefined || way > 0.7 ? 'stand' : 'tunnel', way})
    expect(at(wayOpen(3)).stand!.level).toBeLessThan(at().stand!.level * 0.3); expect(at(wayOpen(11)).stand!.level).toBeCloseTo(at().stand!.level)
  })
  it('gives every ground its own way: by how it was built and by whose ground it is tonight', () => {
    expect(wayStyle('hapoel-tel-aviv', 1986)).toBe('old'); expect(wayStyle('hapoel-tel-aviv', 2022)).toBe('new'); expect(wayStyle('panathinaikos', 1990)).toBe('leo')
    expect(wayStyle('panathinaikos', 1995, 'goumas')).toBe('old'); expect(wayStyle('panathinaikos', 2010, 'karaiskakis')).toBe('new'); expect(wayStyle('arsenal', 1980)).toBe('old'); expect(wayStyle('arsenal', 2015)).toBe('new')
    for (const s of ['old', 'leo', 'new']) for (const l of [0, 1]) expect(existsSync(`public/life/blender/rooms/way-${s}-lod${l}.glb`)).toBe(true)
  })
  it('has people on it out of his way, and only when the ground is full', () => {
    for (const w of wayPeople(p)) { expect(inTunnel(p, w.x, w.z)).toBe(true); expect(Math.abs(w.x) + 0.35).toBeGreaterThan(wayHalf(p.wallZ - w.z, 2.6) * 0.6); expect(Math.abs(w.x)).toBeGreaterThan(1.2) }
    expect(readFileSync('lib/life/hood/level.ts', 'utf8')).toMatch(/wayPeople\(plan\)\) standers\.push\(.*crew: 'terrace'/)
  })
  it('stands the lens of a film on the walkway, not in the street under it', () => {
    const w = {hero: {x: 0, z: -340}, who: {x: 0.6, z: -340}, toward: {x: 0, z: -400}}
    for (const id of ['street-to-stand', 'kick-off', 'the-goal'] as const) { const a = filmFrame(id, 0.5, w), b = filmFrame(id, 0.5, {...w, floor: LIFT}); expect(b.cam.y - a.cam.y).toBeCloseTo(LIFT); expect(b.cam.ly - a.cam.ly).toBeCloseTo(LIFT) }
  })
  it('draws of the terrace only what shows through the mouth, and all of it once he is out', () => {
    const all = Array.from({length: 40}, (_, i) => Array.from({length: 14}, (_, r) => ({x: -14 + i * 0.7, y: rowY(p, r), z: rowZ(p, r)}))).flat(), n = (x: number, y: number, d: number) => all.filter(s => seesHim(p, {x, y, z: p.wallZ - d}, s)).length
    expect(n(0, 2.2, -4)).toBeLessThan(all.length * 0.4); expect(n(0, 1.5, 2)).toBeLessThan(all.length * 0.4); expect(n(0, LIFT + 1.7, 8)).toBeGreaterThan(n(0, 1.5, 2))
    expect(n(0, LIFT + 1.7, 10.8)).toBe(all.length); expect(n(20, 2, -4)).toBeLessThan(all.length * 0.4); expect(n(20, 2, 4)).toBe(all.length); expect(n(0, 14, -20)).toBe(all.length)
    // whoever stands at the rail in front of the mouth is seen from half way up the stairs
    expect(seesHim(p, {x: 0, y: LIFT + 0.8, z: p.wallZ - 7}, {x: 0.5, y: rowY(p, 0), z: rowZ(p, 0)})).toBe(true)
  })
  it('is built in Blender to the same numbers', () => {
    const py = readFileSync('scripts/life/blender/rooms/wayin.py', 'utf8'); expect(py).toContain(`LIFT, STEPS, TREAD, FOOT = ${LIFT}, ${WAY.steps}, ${WAY.tread}, ${WAY.foot}`); expect(py).toContain(`T0, T1 = -${WAY.t0.toFixed(1)}, -${WAY.t1}`)
  })
})
