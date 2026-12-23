import {describe, expect, it} from 'vitest'
import {readFileSync, statSync} from 'node:fs'
import {BAY, STOREY, MANNERS, frontPieces, roofPieces, storeysOf, type FrontTown, type FrontWall} from '@/lib/life/rush-render/look/cityFronts'
import {AWNED, farCell} from '@/lib/life/rush-render/look/cityKit'

/** the city kit (owner, 22.12.2026): fronts laid from Blender's pieces by lib/life/rush-render/look/cityFronts.ts */
const kit = JSON.parse(readFileSync('public/life/city/kit/kit.json', 'utf8')) as {pieces: Record<string, unknown>}
const wall = (id: number, k: Partial<FrontWall> = {}): FrontWall => ({id, a: {x: 0, z: 0}, e: {x: 13.6, z: 0}, nx: 0, nz: 1, L: 13.6, h: 12.4, main: true, open: true, ...k})
const TOWNS: FrontTown[] = ['tlv', 'ath']

describe('the city kit\'s fronts', () => {
  it('lays only pieces Blender baked, for every wall of both towns', () => {
    for (const town of TOWNS) for (let id = 0; id < 300; id++) for (const k of [{}, {main: false}, {side: true, yard: true}, {side: true}, {open: false}, {h: 3.2}, {L: 27, e: {x: 27, z: 0}}])
      { const year = 1960 + id % 60; for (const p of [...frontPieces(wall(id, k), {town, year}), ...roofPieces({id, x: 0, z: 0, h: 12, r: 6, ry: 0}, town, year)]) expect(kit.pieces, p.m).toHaveProperty(p.m) }
  })
  it('gives the same wall the same front every time', () => {
    expect(frontPieces(wall(7), {town: 'tlv', year: 1986})).toEqual(frontPieces(wall(7), {town: 'tlv', year: 1986}))
  })
  it('covers every bay and storey exactly once: no hole and no doubled wall', () => {
    for (const town of TOWNS) for (let id = 0; id < 200; id++) for (const side of [false, true]) {
      const seen = new Map<string, number>()
      for (const p of frontPieces(wall(id, {side}), {town, year: 1986})) if (p.cell) {
        const wide = p.m === 't_bal2' || p.m === 't_round' ? 2 : 1
        for (let k = 0; k < wide; k++) { const key = `${p.cell[0] + k}:${p.cell[1]}`; seen.set(key, (seen.get(key) ?? 0) + 1) }
      }
      const fl = storeysOf(12.4)
      for (let b = 0; b < Math.round(13.6 / BAY); b++) for (let f = 0; f <= fl; f++) expect(seen.get(`${b}:${f}`), `${town} ${id} ${side} ${b}:${f}`).toBe(1)
    }
  })
  it('has at least six manners in Tel Aviv and a second hand in Athens, and every front has a way in', () => {
    expect(new Set(MANNERS.tlv).size).toBeGreaterThanOrEqual(6); expect(new Set(MANNERS.ath).size).toBe(2)
    for (const town of TOWNS) for (let id = 0; id < 200; id++) expect(frontPieces(wall(id), {town, year: 1986}).some(p => /door|g_wood/.test(p.m))).toBe(true)
  })
  it('keeps Greek on Athens and Hebrew on Tel Aviv', () => {
    const names = (town: FrontTown) => new Set(Array.from({length: 300}, (_, id) => frontPieces(wall(id, {side: id % 3 === 0}), {town, year: 1986})).flat().map(p => p.m))
    const tlv = names('tlv'), ath = names('ath')
    for (const m of ['s_kafeneio', 's_fournos', 's_books', 's_panto', 'd_billsG']) expect(tlv.has(m), m).toBe(false)
    for (const m of ['s_records', 's_cafe', 's_grocer', 's_barber', 'd_bills']) expect(ath.has(m), m).toBe(false)
  })
  it('puts sun boilers on the roofs by the year: rare in 1968, common in 1990', () => {
    const n = (year: number) => Array.from({length: 400}, (_, id) => roofPieces({id, x: 0, z: 0, h: 12, r: 6, ry: 0}, 'tlv', year)).filter(l => l.some(p => p.m === 'r_solar')).length
    expect(n(1968)).toBeLessThan(80); expect(n(1990)).toBeGreaterThan(280)
  })
  it('hangs nothing over the walk below head height that stands out from the wall', () => {
    for (let id = 0; id < 200; id++) for (const p of frontPieces(wall(id, {main: false}), {town: 'tlv', year: 1986})) if (p.m === 'd_ac') expect(p.y).toBeGreaterThan(STOREY * 0.7)
  })
  it('weighs what a phone can take', () => {
    const phone = ['wall-a', 'wall-b', 'trim', 'leaf', 'pave', 'road'].flatMap(n => [`${n}-col-m`, `${n}-nr-m`]).concat('far-col', 'far-mask', 'kit-ao').reduce((s, n) => s + statSync(`public/life/city/kit/${n}.webp`).size, statSync('public/life/city/kit/kit.glb').size)
    expect(phone).toBeLessThan(4.2e6)
  })
})

describe('the far wall is whole', () => {
  const pieces = kit.pieces as Record<string, {cell: number}>
  it('an awning keeps the bay it hangs over', () => {
    const bal = pieces.a_bal!.cell, wide = pieces.a_balw!.cell
    expect([farCell('a_tentG', pieces.a_tentG!.cell, bal, pieces), farCell('a_tentR', pieces.a_tentR!.cell, bal, pieces), farCell('a_tentG', pieces.a_tentG!.cell, wide, pieces), farCell('a_tentR', pieces.a_tentR!.cell, wide, pieces)]).toEqual([AWNED, AWNED + 1, AWNED + 2, AWNED + 3])
    expect(farCell('a_bal', bal, 127, pieces)).toBe(bal)
    expect(Object.values(pieces).every(p => p.cell < AWNED)).toBe(true) // nobody else's cell
  })
  it('an awning is always laid after a bay of its own, and only the sky over a parapet is cut out', () => {
    for (let id = 0; id < 300; id++) { const under = new Map<string, string>()
      for (const p of frontPieces(wall(id), {town: 'ath', year: 1986})) if (p.cell) { if (p.m.startsWith('a_tent')) expect(under.get(String(p.cell))).toMatch(/^a_balw?$/); under.set(String(p.cell), p.m) } }
    for (const [m, p] of Object.entries(pieces)) if (p.cell > 38) expect(m).toMatch(/^(r_|y_)/)
    expect(readFileSync('lib/life/rush-render/look/cityKit.ts', 'utf8')).toContain('if ((id > 38.5 && id < 43.5 || id > 62.5) &&')
  })
})
