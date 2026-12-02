import {describe, expect, it} from 'vitest'
import {LIFE_TOWNS} from '@/lib/life/flowArtSpec'
import {isYellowHex} from '@/lib/isYellow'
import {flowTown} from '@/lib/life/rush-render/look/flowArt'
import {EXTRA_KINDS, TOWN_TABLE, townExtras, townRow, type TownRow} from '@/lib/life/rush-render/look/townTable'
import {extraGeo} from '@/lib/life/rush-render/look/town'

const colours = (r: TownRow) => [r.plate.bg, r.plate.ink, ...r.paper, ...r.extras.flatMap(e => e.body)]
const tris = (g: {index: {count: number} | null; attributes: {position?: {count: number}}}) => (g.index ? g.index.count : g.attributes.position?.count ?? 0) / 3

describe('LIFE · the town table (look/townTable.ts): one row per town, data instead of a switch', () => {
  it('every LifeTown has its own row, and an unknown town stands on the European one', () => {
    for (const t of LIFE_TOWNS) { expect(TOWN_TABLE[t], t).toBeTruthy(); expect(TOWN_TABLE[t].town).toBe(t); expect(TOWN_TABLE[t].extras.length, t).toBeGreaterThan(2) }
    expect(townRow('nowhere').town).toBe('eur'); expect(townRow(null).town).toBe('eur')
  })
  // the no-yellow rule is Hapoel Tel Aviv's only (rule yellow-hapoel-only): its town is held to it in full
  it('nothing in Hapoel Tel Aviv\'s town row is yellow (taxis, buses, trams, phone boxes included)', () => {
    const hta = LIFE_TOWNS.filter(t => t === flowTown('hapoel-tel-aviv')); expect(hta).toHaveLength(1)
    for (const t of hta) for (const c of colours(TOWN_TABLE[t])) expect(isYellowHex(c), `${t} ${c}`).toBe(false)
  })
  it('no item before its era, none after it', () => {
    for (const t of LIFE_TOWNS) for (const e of TOWN_TABLE[t].extras) {
      if (e.from !== undefined) { expect(townExtras(TOWN_TABLE[t], e.from - 1)).not.toContain(e); expect(townExtras(TOWN_TABLE[t], e.from)).toContain(e) }
      if (e.to !== undefined) { expect(townExtras(TOWN_TABLE[t], e.to + 1)).not.toContain(e); expect(townExtras(TOWN_TABLE[t], e.to)).toContain(e) }
    }
    expect(townExtras(TOWN_TABLE.eur, 2020).some(e => e.kind === 'phone')).toBe(false)
    expect(townExtras(TOWN_TABLE.tlv, 1986).some(e => e.kind === 'phone')).toBe(true)
  })
  it('each town keeps its own things: the periptero and the fish cart are Athens\', the sherut Israel\'s, the simit Istanbul\'s', () => {
    const where = (k: string) => LIFE_TOWNS.filter(t => TOWN_TABLE[t].extras.some(e => e.kind === k))
    expect(LIFE_TOWNS.filter(t => TOWN_TABLE[t].kiosk === 'periptero')).toEqual(['ath'])
    expect(where('fishCart')).toEqual(['ath']); expect(where('simit')).toEqual(['ist']); expect(where('cityTaxi')).toEqual(['cai'])
    expect(where('sherut').sort()).toEqual(['hfa', 'ptk', 'tlv']); expect(where('falafel').sort()).toEqual(['hfa', 'tlv'])
    for (const t of LIFE_TOWNS) for (const k of ['shutterGhost', 'notice', 'paperRack']) expect(TOWN_TABLE[t].extras.some(e => e.kind === k), `${t} ${k}`).toBe(true)
  })
  it('every kind is one painted figure under 300 triangles', () => {
    let a = 7; const rnd = () => (a = (a * 16807) % 2147483647) / 2147483647
    for (const k of EXTRA_KINDS) { const g = extraGeo(k, ['#8a8f99', '#c9c6bf', '#5f646c', '#e8e2d4', '#2b3a52'], rnd); expect(tris(g), k).toBeLessThan(300); expect(tris(g), k).toBeGreaterThan(0); expect(g.attributes.color, k).toBeTruthy() }
  })
})
