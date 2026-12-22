import {READY} from '@/lib/life/hood/ready'
import {describe, expect, it} from 'vitest'
import {shopPlan, shopKeep} from '@/lib/life/hood/places/shop'
import {SET, SET_SLOTS, SET_THINGS} from '@/lib/life/hood/places/shopSet'

// this file judges the new places themselves, shown or not (lib/life/hood/ready.ts)
READY.shop = true

/** the FAN LIFE store laid out as its Blender set (rule life-visual-target §4; the coordinator's shop rules) */
describe('the FAN LIFE store on its set', () => {
  for (const dir of [1, -1] as const) {
    const p = shopPlan('fanlife', -40, 12, dir)
    const inR = (r: {x0: number; x1: number; z0: number; z1: number}, x: number, z: number) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1
    it(`stands inside its lot, door on the plan's door (dir ${dir})`, () => {
      expect(p.set).toBeTruthy()
      const inner = p.inner!
      expect(inner.x0).toBeGreaterThanOrEqual(p.lot.x0); expect(inner.x1).toBeLessThanOrEqual(p.lot.x1)
      expect(Math.abs(inner.x1 - inner.x0 - (SET.W - 0.19))).toBeLessThan(1e-6)
      expect(p.door.x).toBeGreaterThan(inner.x0); expect(p.door.x).toBeLessThan(inner.x1)
      const k = shopKeep(p); expect(k.x0).toBeGreaterThanOrEqual(inner.x0); expect(k.x1).toBeLessThanOrEqual(inner.x1)
    })
    it(`every slot is reachable: in the walls, its stand clear of every fixture (dir ${dir})`, () => {
      expect(p.slots!.length).toBe(SET_SLOTS.length); expect(p.slots!.length).toBeLessThanOrEqual(44)
      expect(new Set(p.slots!.map(s => s.id)).size).toBe(p.slots!.length)
      for (const s of p.slots!) {
        expect(inR(p.inner!, s.stand.x, s.stand.z), s.id).toBe(true)
        for (const t of p.things) expect(inR(t, s.stand.x, s.stand.z), `${s.id} stands in ${t.id}`).toBe(false)
        // its shown side looks toward where he stands
        const dx = s.stand.x - s.x, dz = s.stand.z - s.z
        expect(Math.sin(s.face) * dx + Math.cos(s.face) * dz, s.id).toBeGreaterThan(0)
      }
    })
    it(`the clerk, the elder, the customers and every spot stand on the floor, out of the fixtures (dir ${dir})`, () => {
      for (const at of [p.clerk, p.elder, ...(p.browse ?? []), ...p.spots.filter(s => s.use !== 'door' && s.use !== 'sign')]) {
        expect(inR(p.inner!, at.x, at.z)).toBe(true)
        for (const t of p.things) if (t.kind !== 'booth') expect(inR(t, at.x, at.z), `${JSON.stringify(at)} in ${t.id}`).toBe(false)
      }
    })
  }
  it('lanes of at least 1.2 m between the fixtures that face each other across the shop', () => {
    const t = (id: string) => SET_THINGS.find(q => q.id === id)!
    expect(t('rack').x0 - t('table').x1).toBeGreaterThanOrEqual(1.2)
    expect(t('rack-b').x0 - t('case').x1).toBeGreaterThanOrEqual(1.2)
    expect(t('case').x0 - t('piles-l').x1).toBeGreaterThanOrEqual(1.2)
    expect(t('counter').y0 - t('case').y1).toBeGreaterThanOrEqual(1.2)
  })
  it('he sees the counter from the door: nothing taller than 1.2 m on the line between them', () => {
    const c = SET_THINGS.find(q => q.id === 'counter')!, from = [(SET.door[0] + SET.door[1]) / 2, 0], to = [(c.x0 + c.x1) / 2, c.y0]
    for (const q of SET_THINGS) {
      if (q.h <= 1.2 || q.id === 'counter') continue
      for (let k = 0; k <= 100; k++) { const x = from[0]! + (to[0]! - from[0]!) * k / 100, y = from[1]! + (to[1]! - from[1]!) * k / 100
        expect(x > q.x0 && x < q.x1 && y > q.y0 && y < q.y1, q.id).toBe(false) }
    }
  })
})
