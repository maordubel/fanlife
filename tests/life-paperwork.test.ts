/**
 * LIFE · our own paper of a neighbourhood (rule life-town-paper): the sheets are the ones the code asks for, fit a phone,
 * carry no yellow and no picture that is not ours; what hangs hangs once, where a place has it.
 */
import {createHash} from 'node:crypto'
import {readdirSync, readFileSync} from 'node:fs'
import sharp from 'sharp'
import {describe, expect, it} from 'vitest'
import {isYellow} from '@/lib/isYellow'
import {fridgeNotes, PAPER_BUILD, PAPER_CELLS, PAPER_SHEET, paperSheet, paperTown, CUTTINGS, OVER_DESK, PAPER_INK, POSTERS, priced, type PaperTown} from '@/lib/life/paperwork'
import {lay, paperQuads, pin} from '@/lib/life/rush-render/look/housePrint'

const TOWNS = Object.keys(PAPER_BUILD) as PaperTown[], file = (t: string, w: number) => `public/life/paperwork/${t}-${w}.webp`

describe('the sheets', () => {
  it('are asked for by the hash of what ships and fit the card', () => {
    expect(readdirSync('public/life/paperwork').length).toBe(TOWNS.length * 2)
    for (const t of TOWNS) { const h = createHash('sha256'); for (const w of [2048, 1024]) h.update(readFileSync(file(t, w)))
      expect(h.digest('hex').slice(0, 8), t).toBe(PAPER_BUILD[t]); expect(paperSheet(t, true)).toContain(`${t}-1024`)
      expect(readFileSync(file(t, 1024)).length).toBeLessThan(250_000); expect(readFileSync(file(t, 2048)).length).toBeLessThan(800_000) }
  })
  it('give each paper its own place', () => {
    const c = Object.entries(PAPER_CELLS)
    for (const [id, [x, y, w, h]] of c) { expect(x + w, id).toBeLessThanOrEqual(PAPER_SHEET.w); expect(y + h, id).toBeLessThanOrEqual(PAPER_SHEET.h)
      for (const [other, [a, b, d, e]] of c) if (other !== id) expect(x < a + d && a < x + w && y < b + e && b < y + h, `${id} over ${other}`).toBe(false) }
  })
  it.each(TOWNS)('%s carries no yellow', async t => {
    for (const w of [2048, 1024]) { const {data} = await sharp(file(t, w)).removeAlpha().raw().toBuffer({resolveWithObject: true}); let n = 0
      for (let i = 0; i < data.length; i += 3) if (isYellow(data[i]!, data[i + 1]!, data[i + 2]!)) n++
      expect(n, String(w)).toBe(0) }
  }, 60_000)
})

describe('what hangs', () => {
  it('names papers of the sheet, none twice, and one language a town', () => {
    for (const list of [[...POSTERS, ...OVER_DESK], CUTTINGS, fridgeNotes(8), fridgeNotes(15), fridgeNotes(40)]) { expect(new Set(list).size).toBe(list.length); for (const id of list) expect(PAPER_CELLS[id], id).toBeTruthy() }
    expect([paperTown('tlv'), paperTown('ath'), paperTown('mil'), paperTown(null)]).toEqual(['tlv', 'ath', 'other', 'other'])
  })
  it('knows the ink each sheet is loudest in, so a club that bans it gets its own', () => {
    const src = readFileSync('scripts/life/paperwork/sheet.mjs', 'utf8'); for (const t of TOWNS) expect(src).toContain(`${t}: {hot: '${PAPER_INK[t]}'`)
  })
  it('shows a price only in the years of that money', () => {
    expect([priced('tlv', 1980), priced('tlv', 1995), priced('tlv', 2020), priced('ath', 1995), priced('ath', 2004), priced('other', 1995)]).toEqual([false, true, false, true, false, false])
  })
  it('a paper faces the way it is told, keeps its shape and lies face up', () => {
    const g = paperQuads([pin('p-band', 'x+', 1, 1, 0, 0.6), lay('m-line', 'x+', 0, 1, 0, 0.32)]), n = g.getAttribute('normal'), p = g.getAttribute('position')
    expect(n.getX(0)).toBeCloseTo(1); expect(n.getY(4)).toBeCloseTo(1); expect(Math.abs(p.getZ(1) - p.getZ(0))).toBeCloseTo(0.4); expect(p.getY(2) - p.getY(1)).toBeCloseTo(0.6)
  })
})
