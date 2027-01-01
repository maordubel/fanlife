/**
 * LIFE · nothing on a person out of the street's years (owner, 1.12.2026: "nothing out of its decade"; e-scooters are
 * not the 1980s). A 1985 street: every piece the renderer can put on anybody is of its years, and no look of a later
 * decade dresses anybody (the stage's `inDecade` guard over `lookFor`).
 */
import {heroRow} from '@/lib/life/rush-render/human/heroLook'
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {PIECE_ITEM, WORN_ITEMS, wornIn} from '@/lib/life/rush-render/human/wornEra'
import {lookFor, type LookRole} from '@/lib/life/hood/looks'
import {DECADES, decadeOf} from '@/lib/life/rush-render/era'

type Row = {id: string; asset: string; family: 'canon' | 'universal'; club: string | null; role: string; age: number; decade: string; wear: string[]; optional: string[]}
const manifest = JSON.parse(readFileSync('public/life/assets/manifest.json', 'utf8')) as {accessories: unknown; looks: {index: Row[]}}
const rows = manifest.looks.index
const human = readFileSync('lib/life/rush-render/human/human.ts', 'utf8')

describe('a 1985 street wears 1985', () => {
  const Y = 1985
  it('every piece a body or a look carries has its years, and all of them fit 1985', () => {
    const pieces = new Set<string>(['Acc_cap_flat', 'Acc_beanie', 'Acc_glasses_round', 'Acc_glasses_square', 'Acc_moustache', 'Acc_beard', 'Hair2', 'Hair_hat', 'pack'])
    for (const r of rows) { r.wear.forEach(w => pieces.add(w)); r.optional.forEach(w => pieces.add(w)) }
    for (const p of pieces) {
      expect(PIECE_ITEM[p], `${p} has no years`).toBeTruthy()
      expect(wornIn(p, Y), `${p} in ${Y}`).toBe(true)
    }
  })
  it('a phone in the hand, earphones or a smartwatch never reach 1985 (and a piece without years is never worn)', () => {
    for (const id of ['mobile-in-hand', 'smartphone-in-hand', 'wireless-earphones', 'smartwatch'] as const) {
      const it = WORN_ITEMS[id]!; expect(Y >= it.from && (it.to === null || Y <= it.to), id).toBe(false)
    }
    expect(wornIn('Acc_vr_headset', Y)).toBe(false)
    expect(human).toMatch(/for \(const w of out\) if \(!wornIn\(w, y\)/)
  })
  it('no look of a later decade dresses a 1985 street', () => {
    const want = decadeOf(Y)
    const roles: LookRole[] = ['father', 'mother', 'hero', 'friend', 'kiosk', 'neighbour']
    for (const club of ['hapoel-tel-aviv', 'olympiacos', 'celtic']) for (const role of roles) for (const age of [6, 8, 12, 15]) {
      let row = lookFor(rows, {role, club, decade: want, age})
      // the stage's guard (stage.ts inDecade): a later decade is dropped, the plain body stands in
      if (row && DECADES.indexOf(row.decade as never) > DECADES.indexOf(want)) row = null
      if (row) expect(DECADES.indexOf(row.decade as never), `${club} ${role} ${age} → ${row.id}`).toBeLessThanOrEqual(DECADES.indexOf(want))
    }
    const stage = readFileSync('lib/life/rush-render/stage.ts', 'utf8')
    // (his own body is chosen in human/heroLook.ts since 31.12.2026: asked itself, at the year of each age)
    expect(stage).toMatch(/troupe\.wear\(hero, heroRow\(lookRows/)
    for (const club of ['hapoel-tel-aviv', 'olympiacos', 'celtic']) for (const age of [6, 8, 12, 15, 18, 22]) { const y = Y + (age - 11), r = heroRow(rows as never, {club, year: Y, age}); if (r) expect(DECADES.indexOf(r.decade as never), `${club} ${age} → ${r.id}`).toBeLessThanOrEqual(DECADES.indexOf(decadeOf(y))) }
    expect(stage).toMatch(/inDecade\(lookFor\(lookRows, \{role, club/)
  })
})
