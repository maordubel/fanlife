/**
 * LIFE · THE OPENING FILM (owner, 29.12.2026; lib/life/hood/birthFilm.ts, rush-render/birth.ts): one film for every club, each in its
 * own colours, town and ground. Held here: its length, that a line can be read, that two lines never lie on each other, and
 * that no club, year or name is written into it.
 */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {BIRTH_SHOTS, BIRTH_TITLES, birthAt, birthDark, birthLength, birthStart, birthTitles} from '@/lib/life/hood/birthFilm'

describe('LIFE · the opening film', () => {
  it('is half a minute, every shot in its turn', () => {
    expect(birthLength()).toBeGreaterThan(24); expect(birthLength()).toBeLessThanOrEqual(30)
    for (const s of BIRTH_SHOTS) { const a = birthAt(birthStart(s.id) + 0.01); expect(a.id).toBe(s.id); expect(a.k).toBeLessThan(0.05) }
    expect(birthAt(birthLength() + 5).id).toBe(BIRTH_SHOTS.at(-1)!.id)
  })
  it('a line stands long enough to be read, and never on another one in the same place', () => {
    for (const x of BIRTH_TITLES) { expect(x.to - x.from, x.k).toBeGreaterThanOrEqual(1.1); expect(x.to, x.k).toBeLessThanOrEqual(birthLength()) }
    for (let t = 0; t < birthLength(); t += 0.05) { const at = birthTitles(t).map(x => x.as); expect(new Set(at).size, t.toFixed(2)).toBe(at.length) }
  })
  it('goes up from black and down to it', () => {
    expect(birthDark(0)).toBe(1); expect(birthDark(birthLength())).toBe(1); expect(birthDark(birthStart('walk') + 1)).toBe(0)
  })
  it('names no person, no year and no words of its own: they come from the club', () => {
    for (const f of ['lib/life/hood/birthFilm.ts', 'lib/life/rush-render/birth.ts', 'components/clubs/life/hood/BirthGlass.tsx']) {
      const code = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '')
      expect(code, f).not.toMatch(/[\u0590-\u05ff\u0370-\u03ff]/); expect(code, f).not.toMatch(/\b(19[4-9]\d|20[0-3]\d)\b/); expect(code, f).not.toMatch(/Kobi|Rachel|Pogi/)
    }
  })
})
