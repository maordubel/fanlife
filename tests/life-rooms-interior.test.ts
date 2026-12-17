import {describe, expect, it} from 'vitest'
import {heldIn, interiorKit, kitItems, ROOM_ITEMS} from '@/lib/life/hood/places/interior'
import {CLUB_TOWN} from '@/lib/life/flowArtSpec'

const YEARS = [1984, 1986, 1989, 1992, 1995, 1998, 2001, 2004, 2007, 2010, 2014, 2019]
const CLUBS = Object.keys(CLUB_TOWN)

describe('LIFE rooms — what a flat holds in its year', () => {
  it('every item of every kit is inside its own years (nothing out of its decade)', () => {
    for (const club of CLUBS) for (const y of YEARS) for (const it of kitItems(interiorKit(club, y)))
      expect(heldIn(it, y), `${club} ${y} ${it}`).toBe(true)
  })
  it('a 1985 flat has no cordless phone, no split air conditioner and no CD tower; a 2015 flat no rotary phone', () => {
    const k85 = interiorKit('hapoel-tel-aviv', 1985), k15 = interiorKit('hapoel-tel-aviv', 2015)
    expect(kitItems(k85)).not.toContain('phone-cordless'); expect(kitItems(k85)).not.toContain('ac-split'); expect(kitItems(k85)).not.toContain('cd-tower')
    expect(k85.phone).toBe('phone-rotary'); expect(k15.phone).toBe('phone-cordless')
  })
  it('the town builds the shell: trisim in Israel, louvres in Athens, a sash in the north, radiators where it is cold', () => {
    expect(interiorKit('hapoel-tel-aviv', 1990).window).toBe('trisim')
    expect(interiorKit('maccabi-haifa', 1990).window).toBe('trisim')
    expect(interiorKit('olympiacos', 1990).window).toBe('louvre')
    expect(interiorKit('celtic', 1990).window).toBe('sash')
    expect(interiorKit('celtic', 1990).warmth).toEqual(['radiator-panel'])
    expect(interiorKit('raja-casablanca', 1990).kitchen.tile).toBe('zellige')
  })
  it('Tel Aviv and Athens are not one template', () => {
    const t = interiorKit('hapoel-tel-aviv', 1990), a = interiorKit('olympiacos', 1990)
    expect([t.window, t.walls.plaster, t.walls.dado]).not.toEqual([a.window, a.walls.plaster, a.walls.dado])
  })
  it('no colour of the kit is yellow', () => {
    const yellow = (hex: string) => { const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return r > 180 && g > 160 && b < 90 }
    for (const club of CLUBS) for (const y of YEARS) { const k = interiorKit(club, y)
      for (const hex of [k.walls.plaster, k.walls.dado, k.sofa, k.wood]) if (hex) expect(yellow(hex), `${club} ${y} ${hex}`).toBe(false) }
  })
  it('every item names a real span', () => { for (const it of Object.values(ROOM_ITEMS)) expect(it.to === null || it.to >= it.from).toBe(true) })
})
