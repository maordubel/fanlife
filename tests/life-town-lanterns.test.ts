import {describe, expect, it} from 'vitest'
import * as THREE from 'three'
import {glowKeepHue, LANTERN_HANG, LANTERN_PAPER, lanternColours, lanternGeometry} from '@/lib/life/rush-render/look/lanterns'
import {hueSat} from '@/lib/life/rush-render/look/balloons'
import {SCOOTER, scooterGeometry} from '@/lib/life/rush-render/look/scooter'
import {isYellowHex} from '@/lib/isYellow'

const rgb = (h: string): [number, number, number] => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255] }

describe('LIFE · Mostar\'s lanterns (QA 01.12.2026: pale yellow, orange and mint discs over the pavement)', () => {
  it('a lit lantern keeps its hue: no channel clips, so orange never turns pale yellow and green never turns mint', () => {
    for (const p of LANTERN_PAPER) for (const gain of [1.1, 2.2]) {
      const g = glowKeepHue(p, gain), a = hueSat(rgb(p)), b = hueSat(rgb(g))
      expect(Math.abs(a.h - b.h), `${p} → ${g}`).toBeLessThan(2.5)
      expect(Math.max(...rgb(g))).toBeLessThanOrEqual(255)
    }
  })
  it('on Hapoel Tel Aviv\'s street no lantern colour is or reads yellow, lit or not, even when a yellow is handed in (rule yellow-hapoel-only)', () => {
    for (const gain of [1.1, 2.2]) for (const list of [[...LANTERN_PAPER], ['#c9772e', '#f2c200', '#d2462e']]) {
      const out = lanternColours(list, gain, 'hapoel-tel-aviv'); expect(out.length).toBeGreaterThan(0)
      for (const c of out) { const o = hueSat(rgb(c)); expect(isYellowHex(c), c).toBe(false); expect(o.h >= 38 && o.h <= 70 && o.s > 0.2, c).toBe(false) }
    }
    expect(LANTERN_PAPER).not.toContain('#c9772e')
  })
  it('on any other street the paper is lit as it is, a yellow one included', () => {
    const list = ['#c9772e', '#f2c200', '#d2462e']
    for (const id of ['aek-athens', 'zrinjski-mostar', null]) expect(lanternColours(list, 1.1, id)).toEqual(list.map(p => glowKeepHue(p, 1.1)))
    // the bazaar's own paper is unchanged by the decision: nothing in it was being dropped
    expect(lanternColours(LANTERN_PAPER, 2.2, 'zrinjski-mostar')).toEqual(lanternColours(LANTERN_PAPER, 2.2, 'hapoel-tel-aviv'))
  })
  it('hangs on its cord above a grown man\'s head, close to the wall, shaded from the waist to the caps', () => {
    const g = lanternGeometry(); g.computeBoundingBox(); const bb = g.boundingBox!
    expect(LANTERN_HANG.y + bb.min.y).toBeGreaterThan(2.45)
    expect(LANTERN_HANG.out).toBeLessThan(0.6)
    const col = g.attributes.color!, pos = g.attributes.position!; let lo = 1, hi = 0
    for (let i = 0; i < col.count; i++) if (pos.getY(i) < LANTERN_HANG.r * LANTERN_HANG.tall + 0.001) { lo = Math.min(lo, col.getX(i)); hi = Math.max(hi, col.getX(i)) }
    expect(hi).toBeCloseTo(1, 2); expect(lo).toBeLessThan(0.6)
  })
})

describe('LIFE · the parked kick scooter (QA 01.12.2026: a dark bar on two big discs across the lane)', () => {
  it('has a scooter\'s measures: wheels on the ground, a thin low deck, small wheels, the bar at about a metre', () => {
    const g = scooterGeometry(); g.computeBoundingBox(); const bb = g.boundingBox!
    expect(bb.min.y).toBeCloseTo(0, 3)
    expect(bb.max.y).toBeLessThan(1.1); expect(bb.max.y).toBeGreaterThan(0.9)
    expect(SCOOTER.wheelR).toBeLessThan(0.12); expect(SCOOTER.deckT).toBeLessThan(0.05); expect(SCOOTER.deckY + SCOOTER.deckT / 2).toBeLessThan(0.16)
    expect(bb.max.z - bb.min.z).toBeLessThan(0.95)
  })
  it('is two tones, not one dark block', () => {
    const g = scooterGeometry(), c = g.attributes.color!, tones = new Set<string>()
    for (let i = 0; i < c.count; i++) tones.add(new THREE.Color(c.getX(i), c.getY(i), c.getZ(i)).getHexString())
    expect(tones.size).toBe(2)
  })
})
