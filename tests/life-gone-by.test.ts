/** LIFE · how long went by is said as the street comes back to him; the settings of the opening can always be closed; a Hebrew line is read from the right (owner, 28.12.2026) */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {goneWord, OPEN} from '@/lib/life/hood/accept'
import {hoodWord} from '@/lib/life/hood/words'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'

const read = (p: string) => readFileSync(p, 'utf8')
describe('LIFE · no jump without a word', () => {
  it('says the length of what went by, in every language', () => {
    expect([0, 1, 2, 5, 7, 13, 14].map(goneWord).map(k => k.split('.').pop())).toEqual(['later', 'next', 'two', 'days', 'week', 'week', 'weeks'])
    for (const d of [0, 1, 2, 5, 7, 14]) { const k = goneWord(d); expect(hoodWord(k, {n: String(d)})).not.toBe(k); for (const b of [he, el] as Record<string, string>[]) expect(b[k], k).toBeTruthy() }
    expect(OPEN.goneMs).toBeGreaterThan(OPEN.slateMs)
  })
  it('the settings sheet is never taller than the glass, and its close stands at its head', () => {
    const css = read('components/life/entry/entry.module.css'), tsx = read('components/life/entry/LifeEntry.tsx')
    expect(css).toMatch(/\.sheet \{[^}]*max-block-size: calc\(100dvh[^}]*overflow-y: auto/)
    expect(css).toMatch(/\.sheetHead \{ position: sticky/)
    expect(tsx).toContain('entry-settings-close')
  })
  it('a sentence is laid by its language, not by its first letter', () => {
    const css = read('components/clubs/life/hood/hood.module.css')
    expect(css).toMatch(/direction: rtl/); expect(css).toMatch(/unicode-bidi: isolate/)
    // the club's page round the game is laid from the left: only a box of the game's own may take a sentence out of this
    expect(css).not.toMatch(/[,(] ?\[dir='ltr'\] \*/); expect(css).toMatch(/\.lgRoot \[dir='ltr'\] \*/)
  })
})
