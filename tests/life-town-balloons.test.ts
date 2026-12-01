import {describe, expect, it} from 'vitest'
import {balloonColours, hueSat, litBy, yellowUnder} from '@/lib/life/rush-render/look/balloons'
import {LIFE_TOWNS} from '@/lib/life/flowArtSpec'
import {TOWN_TABLE} from '@/lib/life/rush-render/look/townTable'
import {isYellowHex} from '@/lib/isYellow'
import {flowTown} from '@/lib/life/rush-render/look/flowArt'

// the no-yellow rule is Hapoel Tel Aviv's only (rule yellow-hapoel-only, owner 1.12.2026)
const HTA = 'hapoel-tel-aviv'

describe('LIFE · the stall balloons under the amber glow (QA 01.12.2026, Mostar)', () => {
  const clubs: [string, string][] = [['#c8102e', '#ffffff'], ['#1b6e3a', '#ffffff'], ['#0d2f6e', '#f2c200'], ['#ffffff', '#efe6da'], ['#e2001a', '#000000'], ['#5c2d91', '#ffffff'], ['#f7d117', '#1d1d1b']]
  it('Hapoel Tel Aviv: the club\'s own colours, never white or cream, never a colour that turns yellow under the amber', () => {
    for (const c of clubs) { const out = balloonColours(c, l => l, HTA); expect(out.length).toBeGreaterThan(0)
      for (const b of out) { const lit = hueSat(litBy(b)); expect(lit.h >= 38 && lit.h <= 70 && lit.s > 0.2, `${c} → ${b} lit ${lit.h.toFixed(0)}°`).toBe(false); expect(yellowUnder(b)).toBe(false); expect(['#ffffff', '#efe6da']).not.toContain(b.toLowerCase()) } }
    expect(balloonColours(['#c8102e', '#ffffff'], l => l, HTA)).toEqual(['#c8102e'])
  })
  it('any other club hangs its own yellow as itself (AEK, Fenerbahçe), still never white or cream', () => {
    expect(balloonColours(['#f7d117', '#1d1d1b'], l => l, 'aek-athens')).toEqual(['#f7d117'])
    expect(balloonColours(['#f7d117', '#1d1d1b'], l => l, HTA)).toEqual(['#2b3a52', '#3a5e88'])
    expect(balloonColours(['#0d2f6e', '#f2c200'], l => l, 'fenerbahce')).toEqual(['#0d2f6e', '#f2c200'])
    expect(balloonColours(['#c8102e', '#ffffff'], l => l, 'olympiacos')).toEqual(['#c8102e'])
    // a club's own policy still takes a rival's colour away first
    expect(balloonColours(['#f7d117', '#c8102e'], l => l.filter(c => c !== '#f7d117'), 'aek-athens')).toEqual(['#c8102e'])
  })
})

describe('LIFE · each town recognisable from the pavement (townTable facade, trees, posts, landmark)', () => {
  it('Hapoel Tel Aviv\'s town: walls, frames, shutters and posts are never yellow, lit or not', () => {
    for (const t of LIFE_TOWNS.filter(t => t === flowTown(HTA))) { const r = TOWN_TABLE[t]; for (const c of [r.facade.frames, ...r.facade.shutters, r.post]) { expect(isYellowHex(c), `${t} ${c}`).toBe(false); expect(yellowUnder(c), `${t} ${c} lit`).toBe(false) } expect(isYellowHex(r.facade.tint), t).toBe(false) }
  })
  it('every town but Athens and the Israeli three has its landmark; the looks differ', () => {
    for (const t of LIFE_TOWNS) expect(TOWN_TABLE[t].landmark === null, t).toBe(['ath', 'tlv', 'hfa', 'ptk'].includes(t))
    const looks = new Set(LIFE_TOWNS.filter(t => !['tlv', 'hfa', 'ptk', 'ath'].includes(t)).map(t => { const r = TOWN_TABLE[t]; return `${r.facade.tex}|${r.facade.tint}|${r.landmark}` }))
    expect(looks.size).toBe(LIFE_TOWNS.length - 4)
    expect(TOWN_TABLE.gla.rigTree).toBe('none'); expect(TOWN_TABLE.mos.rigTree).toBe('plane')
  })
  it('a town that plants its own kerb trees gets no second row from the rig (Haifa and Petah Tikva were doubled)', () => {
    for (const t of ['hfa', 'ptk', 'cas', 'cai'] as const) expect(TOWN_TABLE[t].trees, t).not.toBeNull()
  })
})
