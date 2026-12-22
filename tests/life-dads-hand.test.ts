/** LIFE · Dad's hand (rule life-dads-hand): the crowd at the gate, played inside the walk with him. */
import {describe, expect, it} from 'vitest'
import {PRESS, pressBot, pressPhase, pressStart, pressStep, pressWalk, type Press} from '@/lib/life/hood/press'
import {glassHold, glassBot, glassPressView, glassStart, glassStep, glassView, glassWords, type Glass} from '@/lib/life/hood/playGlass'
import {GATHER, gatherStart, gatherStep} from '@/lib/life/rush-render/look/gather'
import {handJoin} from '@/lib/life/rush-render/held'
import * as THREE from 'three'

const DT = 1 / 60, dir = {x: 0, z: -1}
const run = (thumb: (p: Press) => boolean, together = true): {p: Press; ev: string[]; t: number} => {
  let p = pressStart(), t = 0; const ev: string[] = []
  for (; t < 60 && !p.over; t += DT) { const r = pressStep(p, DT, {held: thumb(p), dir, together}); p = r.p; ev.push(...r.ev.map(e => e.k)) }
  return {p, ev, t}
}
/** the whole walk on a straight street, the gate at z = 0 */
const walk = (thumb: (g: Glass) => boolean, press = true, wallAt = -99): {g: Glass; ev: string[]; t: number; apart: number} => {
  let g = glassStart({skill: 'pace', at: 'ground', who: 'dad', press}, {from: {x: 1, z: 91}}), z = 90, x = 0, t = 0, apart = 0; const ev: string[] = []
  for (; t < 200 && !g.result; t += DT) {
    const k = g.skill === 'pace' ? g.press ?? null : null, v = 3 * pressWalk(k)
    z = Math.max(0, z - v * DT); g = glassHold(g, thumb(g))
    const r = glassStep(g, DT, {x, z, sprinting: false, places: [{id: 'ground', x: 0, z: 0, r: 26}], crossings: [], open: (_x, oz) => oz > wallAt}); g = r.g; ev.push(...r.ev.map(e => e.k))
    if (g.skill === 'pace') apart = Math.max(apart, Math.hypot(g.c.x - x, g.c.z - z))
  }
  return {g, ev, t, apart}
}

describe('the hand', () => {
  it('rested in the calm and held through the push, it never opens', () => { const r = run(pressBot); expect(r.p.slips).toBe(0); expect(r.ev.filter(e => e === 'push')).toHaveLength(PRESS.waves); expect(r.ev.at(-1)).toBe('clear') })
  it('never let go, it tires and opens; never held, the first push parts them', () => {
    expect(run(() => true).p.slips).toBeGreaterThan(0); const r = run(() => false); expect(r.p.slips).toBe(PRESS.waves); expect(r.p.over).toBe(true) })
  it('every push is warned of first', () => { const e = run(pressBot).ev.filter(k => k === 'swell' || k === 'push'); e.forEach((k, i) => expect(k).toBe(i % 2 ? 'push' : 'swell')) })
  it('parted, it waits for him however long he takes', () => { let p = pressStart(); for (let t = 0; t < 40; t += DT) p = pressStep(p, DT, {held: false, dir, together: false}).p; expect(p.gone).toBe(true); expect(p.slips).toBe(1); p = pressStep(p, DT, {held: false, dir, together: true}).p; expect(p.gone).toBe(false) })
  it('a small boy walks slower the closer they stand, and never stops', () => { expect(pressWalk(null)).toBe(1); expect(pressWalk({...pressStart(), k: 1})).toBeCloseTo(PRESS.walk) })
})
describe('inside the walk with Dad', () => {
  it('held well: all three waves before the gate, and clean', () => { const r = walk(g => glassBot(g).hold); expect(r.ev.filter(e => e === 'push')).toHaveLength(3); expect(r.ev).toContain('clear'); expect(r.g.result).toBe('clean') })
  it('let go: Dad is carried on, found again, and the ending is the partial', () => { const r = walk(() => false); expect(r.ev).toContain('slip'); expect(r.ev).toContain('found'); expect(r.apart).toBeGreaterThan(4); expect(r.g.result).toBe('part'); expect(r.t).toBeLessThan(90) })
  it('the crowd never carries him through a wall, and nobody is stuck', () => { const r = walk(() => false, true, 20); expect(r.g.result).toBe('part') })
  it('without it the walk is the walk it was', () => { const r = walk(() => false, false); expect(r.ev).not.toContain('crowd'); expect(r.g.result).toBe('clean'); expect(glassPressView(r.g)).toBeNull() })
  it('the button is the hand, held', () => { let g = glassStart({skill: 'pace', at: 'ground', who: 'dad', press: true}, {from: {x: 1, z: 41}}); for (let i = 0; i < 30; i++) g = glassStep(g, DT, {x: 0, z: 40, sprinting: false, places: [{id: 'ground', x: 0, z: 0, r: 26}]}).g
    const v = glassView(g); expect(v.press).toBe(true); expect(glassWords(v).btn).toBe('hood.play.press.btn'); expect(g.skill === 'pace' && g.press && pressPhase(g.press)).toBe('calm') })
})
describe('the picture', () => {
  it('the crowd comes from behind, walks with him clear of his body, and all of it leaves', () => {
    let ws = gatherStart(); expect(ws.every(w => w.a <= GATHER.from)).toBe(true)
    for (let t = 0; t < 14; t += DT) ws = ws.map((w, i) => gatherStep(w, i, DT, {k: 1, gone: false, leaving: false, speed: 1.6}))
    ws.forEach(w => expect(Math.hypot(w.a, w.b)).toBeGreaterThan(1.2))
    for (let t = 0; t < 40; t += DT) ws = ws.map((w, i) => w.on ? gatherStep(w, i, DT, {k: 0, gone: false, leaving: true, speed: 0}) : w)
    expect(ws.some(w => w.on)).toBe(false) })
  it('each takes the hand on the other’s side', () => { const o = new THREE.Vector3(), boy = {x: 0, y: 0, z: 0}, dad = {x: 0.7, y: 0, z: 0}
    // facing -z, +x is the right hand
    expect(handJoin(boy, Math.PI, dad, o).reach).toBeTruthy(); expect(handJoin(dad, Math.PI, boy, o).reachL).toBeTruthy() })
})

describe('in the real city', () => {
  for (const club of ['hapoel-tel-aviv', 'panathinaikos']) it(`${club}: the last stretch to the gate holds all three waves, held or lost`, async () => {
    const {readFileSync} = await import('node:fs')
    const {hoodLevel} = await import('@/lib/life/hood/level'), {cityLevel} = await import('@/lib/life/hood/district/level'), {storyLevel, applyEffect, newPlay} = await import('@/lib/life/hood/story/play')
    const {startHood, stepHood} = await import('@/lib/life/hood/run'), {routeTo} = await import('@/lib/life/hood/district'), {openGround, IDLE, STEP} = await import('@/lib/life/rush/sim')
    const {startAt: lifeAt} = await import('@/lib/life/hood/story/play')
    const d = JSON.parse(readFileSync(`public/life/city/${club}.json`, 'utf8'))
    for (const well of [true, false]) {
      const sl = storyLevel(cityLevel(hoodLevel({id: club, skin: {} as never, cast: {}, given: {}, nights: {}, things: null, born: 1978} as never, 1), d, 1)), level = sl.level, run = startHood(level)
      const out = applyEffect(run, sl, newPlay(lifeAt(club, 'the-way-in')), 'story:accept:the-way-in:with-dad'); expect(out.act?.k).toBe('accepted')
      const gate = level.hood!.places.find(p => p.id === 'ground')!, long = (w: {x: number; z: number}[]) => w.reduce((n, q, i) => i ? n + Math.hypot(q.x - w[i - 1]!.x, q.z - w[i - 1]!.z) : 0, 0)
      // set down on a real street about 70 metres off, the gate reached on foot from there
      const spots = level.paths!.flatMap(c => Array.from({length: 21}, (_, i) => ({x: c.ax + (c.bx - c.ax) * i / 20, z: c.az + (c.bz - c.az) * i / 20}))).filter(q => { const l = Math.hypot(q.x - gate.x, q.z - gate.z); return l > 66 && l < 76 && openGround(level, q.x, q.z) })
      const clear = (w: {x: number; z: number}[]) => w.every((q, i) => !i || Array.from({length: 40}, (_, j) => j / 39).every(k => openGround(level, w[i - 1]!.x + (q.x - w[i - 1]!.x) * k, w[i - 1]!.z + (q.z - w[i - 1]!.z) * k)))
      const ways = spots.map(q => [q, ...routeTo(level, q, gate)]).filter(clear).sort((m, n) => long(m) - long(n)); expect(ways.length, club).toBeGreaterThan(0)
      const way = ways[0]!.slice(1), at = ways[0]![0]!
      const sim = run.sim; sim.x = at.x; sim.z = at.z; sim.step++
      let g = glassStart({skill: 'pace', at: 'ground', who: 'dad', press: true}, {from: {x: at.x + 1, z: at.z}}), t = 0, still = 0; const ev: string[] = []
      for (; t < 150 && !g.result; t += STEP) {
        const pr = g.skill === 'pace' ? g.press ?? null : null
        // along the way, a boy's walk in a crowd; apart, he walks to Dad
        if (way.length > 1 && Math.hypot(way[0]!.x - sim.x, way[0]!.z - sim.z) < 1.5) way.shift()
        const dad = g.skill === 'pace' && g.p.away ? g.c : null, v = pressWalk(pr), to = dad ?? way[0]!, l = Math.hypot(to.x - sim.x, to.z - sim.z) || 1
        const x0 = sim.x, z0 = sim.z
        stepHood(run, {...IDLE, x: (to.x - sim.x) / l * v, z: (to.z - sim.z) / l * v}); if (Math.hypot(sim.x - x0, sim.z - z0) < 1e-3) still += STEP
        g = glassHold(g, well && glassBot(g).hold)
        const r = glassStep(g, STEP, {x: sim.x, z: sim.z, sprinting: false, places: level.hood!.places, crossings: level.crossings, open: (x, z) => openGround(level, x, z)}); g = r.g; ev.push(...r.ev.map(e => e.k))
      }
      const say = `${club} ${well} t=${t.toFixed(1)} still=${still.toFixed(1)} ${ev.join(',')}`
      expect(ev, say).toContain('clear'); expect(g.result, say).toBe(well ? 'clean' : 'part'); expect(ev.includes('slip'), say).toBe(!well)
    }
  }, 120_000)
})
