/**
 * LIFE · THE FINGER ON THE PICTURE (24.12.2026). The flat games' canvas is the whole phone and the picture sits in the middle
 * of it. Bots drive the rules and never touch the glass, so a hand measured against the wrong box passed every test and
 * every photograph while no tap on a phone landed where it was aimed. This reads the one line that decides it.
 */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'

const card = readFileSync('components/clubs/life/hood/ActCard.tsx', 'utf8')

describe('the flat games', () => {
  it('a finger is measured on the picture, never on the whole phone', () => {
    const at = card.slice(card.indexOf('const at = ('), card.indexOf('const at = (') + 220)
    expect(at).toContain('pic.current!.getBoundingClientRect()'); expect(at).not.toContain('cv.current')
    expect(card.match(/<div ref=\{pic\}/g)).toHaveLength(1)
  })
  it('his clock waits for the people to come down, and not for ever', () => {
    expect(card).toMatch(/empty\.current < SHEETS_S && !\(warmSprites\(\) && !coming && peopleIn\(\)\)/); expect(Number(card.match(/SHEETS_S = (\d+)/)![1])).toBeLessThanOrEqual(10)
  })
  it('on a wide screen the line and the controls stand beside the picture, never on it', () => {
    const css = readFileSync('components/clubs/life/hood/acts/GlassShell.module.css', 'utf8'), wide = css.slice(css.indexOf('/* a close-up on a wide screen'))
    for (const k of ['.near', '.coach', '.hands']) expect(wide, k).toContain(k); expect(card).toContain("className={css.lgAct} data-tier={tier ?? undefined} style={{'--aspect'")
  })
})
