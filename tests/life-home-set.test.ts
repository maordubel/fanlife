import {READY} from '@/lib/life/hood/ready'
import {describe, expect, it} from 'vitest'
import {homePlan, homeSetTown, onHomeFloor, roomAt} from '@/lib/life/hood/places/home'
import {catSpot, dogBed} from '@/lib/life/hood/pets'

// this file judges the new places themselves, shown or not (lib/life/hood/ready.ts)
READY.home = true; READY.homeSet = true

const WALK = 11, door = {x: -WALK + 0.4, z: 6.5}, p = homePlan(door, WALK, true)
const pavement = (x: number, z: number) => x >= -WALK + 0.5 && x <= -WALK + 3 && z >= door.z - 3 && z <= door.z + 3
/** room to walk: his body (0.22 m) clear of every block, on a 0.1 m grid */
const clear = (x: number, z: number) => pavement(x, z) || [[0, 0], [0.22, 0], [-0.22, 0], [0, 0.22], [0, -0.22]].every(([dx, dz]) => onHomeFloor(p, x + dx!, z + dz!))
function reach(a: {x: number; z: number}, b: {x: number; z: number}): boolean {
  const S = 0.1, seen = new Set<string>(), q: [number, number][] = [[Math.round(a.x / S), Math.round(a.z / S)]]
  const gi = Math.round(b.x / S), gj = Math.round(b.z / S)
  while (q.length) { const [i, j] = q.pop()!; if (Math.abs(i - gi) <= 3 && Math.abs(j - gj) <= 3) return true
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const ni = i + di, nj = j + dj, k = `${ni},${nj}`; if (seen.has(k) || !clear(ni * S, nj * S)) continue; seen.add(k); q.push([ni, nj]) } }
  return false
}

describe('LIFE · the flat as the baked set: its own furniture is solid (places/home.ts set-*)', () => {
  it('builds the set only for the Israeli towns, and only then adds its blocks', () => {
    expect(homeSetTown('tlv') && homeSetTown('hfa') && homeSetTown('ptk')).toBe(true)
    expect(homeSetTown('ath') || homeSetTown(null)).toBe(false)
    expect(homePlan(door, WALK).things.some(t => t.id.startsWith('set-'))).toBe(false)
    expect(p.things.filter(t => t.id.startsWith('set-')).length).toBeGreaterThanOrEqual(10)
  })
  it('stands every set piece inside one room of the flat', () => {
    for (const t of p.things.filter(b => b.id.startsWith('set-'))) {
      const a = roomAt(p, t.x0 + 0.01, t.z0 + 0.01), b = roomAt(p, t.x1 - 0.01, t.z1 - 0.01)
      expect(a, t.id).not.toBeNull(); expect(b, t.id).toBe(a)
    }
  })
  it('still lets him walk from the pavement to every named spot with room for his body', () => {
    const from = {x: -WALK + 1.5, z: door.z}
    for (const [name, s] of Object.entries(p.spots)) expect(reach(from, s), name).toBe(true)
  })
  it('keeps the dog\'s bed floor (1.1 x 0.8 m) free beside the sofa and his way to it open', () => {
    const b = dogBed(p), hit = p.things.filter(t => t.x0 < b.x + 0.55 && t.x1 > b.x - 0.55 && t.z0 < b.z + 0.4 && t.z1 > b.z - 0.4)
    expect(hit.map(t => t.id)).toEqual([])
    expect(reach({x: -WALK + 1.5, z: door.z}, b)).toBe(true)
  })
  it('leaves the cat her end of the sofa', () => {
    const c = catSpot(p), sofa = p.things.find(t => t.id === 'sofa')!
    expect(c.x > sofa.x0 && c.x < sofa.x1 && c.z > sofa.z0 && c.z < sofa.z1).toBe(true)
    expect(p.things.filter(t => t.id.startsWith('set-') && c.x > t.x0 && c.x < t.x1 && c.z > t.z0 && c.z < t.z1)).toEqual([])
  })
})
