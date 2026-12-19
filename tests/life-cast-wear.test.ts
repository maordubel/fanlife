import {describe, expect, it} from 'vitest'
import {CAST_WEAR, MIEN} from '@/lib/life/rush-render/human/castWear'
import {CAST_BOOK} from '@/lib/life/hood/castBook'
import {isYellowHex as isYellow} from '@/lib/isYellow'

const people = Object.entries(CAST_WEAR)

describe('LIFE cast book: every person his own look', () => {
  it('every person of the book stands in his own look', () => {
    // Mum too: her own body and height (a woman's), and on THE WORKER's club her family look over it (storyLook)
    for (const c of CAST_BOOK) if (c.name || c.kind === 'role') expect(CAST_WEAR[c.id], c.id).toBeTruthy()
  })
  it('no two faces alike: face, features or resting expression differ for every pair', () => {
    const key = (w: (typeof people)[number][1]) => [...w.face, ...w.shape].map(v => v.toFixed(2)).join(',')
    const keys = new Set(people.map(([, w]) => key(w)))
    expect(keys.size).toBe(people.length)
    for (let i = 0; i < people.length; i++) for (let j = i + 1; j < people.length; j++) {
      const a = people[i]![1], b = people[j]![1], d = [...a.face, ...a.shape].reduce((s, v, k) => s + Math.abs(v - [...b.face, ...b.shape][k]!), 0)
      expect(d, `${people[i]![0]} vs ${people[j]![0]}`).toBeGreaterThan(0.6)
    }
  })
  it('every resting expression is a known set, and the cast uses at least ten of them', () => {
    for (const [id, w] of people) expect(MIEN[w.mien], id).toBeTruthy()
    expect(new Set(people.map(([, w]) => w.mien)).size).toBeGreaterThanOrEqual(10)
  })
  it('no yellow in any hair, eye or garment (rule 8)', () => {
    for (const [id, w] of people) for (const hex of [w.hair, w.top, w.pants, w.eyes]) if (hex) expect(isYellow(hex), `${id} ${hex}`).toBe(false)
  })
})
