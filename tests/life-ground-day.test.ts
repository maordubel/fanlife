/** LIFE · the ground on a matchday (groundDay.ts): both pilot grounds get their stalls, police, ticket windows and flags; other clubs nothing */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {groundDay} from '@/lib/life/rush-render/look/groundDay'

type P = {x: number; z: number}
const along = (p: P[], step: number, off: number, start = step / 2) => {
  const out: {x: number; z: number; ry: number; nx: number; nz: number}[] = []; let carry = start
  for (let i = 0; i + 1 < p.length; i++) { const a = p[i]!, b = p[i + 1]!, L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 0.01) continue
    const dx = (b.x - a.x) / L, dz = (b.z - a.z) / L
    for (let t = carry; t < L; t += step) out.push({x: a.x + dx * t + dz * off, z: a.z + dz * t - dx * off, ry: Math.atan2(dx, dz), nx: dz, nz: -dx})
    carry = ((carry - L) % step + step) % step }
  return out
}
const run = (club: string, banned = () => false) => {
  const d = JSON.parse(readFileSync(`public/life/city/${club}.json`, 'utf8'))
  const n: Record<string, number> = {}
  const G = groundDay({d: {...d, club}, lite: false, night: false, rnd: () => 0.5, keep: x => x, banned, lay: (_g, _geo, _m, list, _s, nm) => { n[nm ?? '?'] = list.length }, along})
  return {G, n}
}

describe('the ground on a matchday', () => {
  it('dresses both pilot grounds, hidden until the day is a matchday', () => {
    for (const club of ['hapoel-tel-aviv', 'panathinaikos']) {
      const {G, n} = run(club)
      expect(G, club).not.toBeNull(); expect(G!.visible).toBe(false)
      for (const k of ['matchday-stall-table', 'matchday-barriers', 'matchday-police-van', 'matchday-ticket-hut', 'matchday-flags']) expect(n[k], `${club} ${k}`).toBeGreaterThan(0)
    }
  })
  it('leaves a club without a pilot ground alone', () => {
    const d = JSON.parse(readFileSync('public/life/city/hapoel-tel-aviv.json', 'utf8'))
    expect(groundDay({d: {...d, club: 'somewhere-else'}, lite: true, night: false, rnd: () => 0.5, keep: x => x, banned: () => false, lay: () => null, along})).toBeNull()
  })
})
