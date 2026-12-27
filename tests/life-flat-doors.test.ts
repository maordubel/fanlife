import {describe, expect, it} from 'vitest'
import {actStep, newAct, type ActState} from '@/lib/life/hood/acts/acts'
import {actControl, controlsFor, controlValue} from '@/lib/life/hood/acts/controls'
import {demoOf} from '@/lib/life/hood/acts/demos'
import {askOf, PAPER} from '@/lib/life/hood/acts/people'
import {variantOf, variants} from '@/lib/life/hood/acts/registry'
import {variantCue} from '@/lib/life/hood/acts/scenes/variants'
import {liveCue} from '@/lib/life/hood/acts/touchGuide'
import {command, handleTouch, type Grip} from '@/lib/life/hood/acts/touchInput'
import {VARIANT_WORDS} from '@/lib/life/hood/acts/variant-words'
import {readFileSync, readdirSync} from 'node:fs'

/**
 * LIFE · THE DOORS OF THE CARD (26.12.2026). Fifteen scenes of the script had rules, words, pictures and forty tests of
 * their own, and the card never called one of them: its coach line, its finger, its keys and its ghost hand went to the
 * plain game. Six took the page down, the rest were played with another game's hand. So this test comes in by the same
 * four doors the card uses, never by the variant's own.
 */
describe('a scene of the script, through the doors the card uses', () => {
  for (const d of variants()) it(`${d.id}/${d.v}: the line, the finger, the keys and the ghost hand are its own`, () => {
    const s = newAct(d.id as never, {seed: 7, v: d.v}) as ActState, grip: Grip = {}
    expect(variantOf(s)?.v).toBe(d.v)
    expect(demoOf(s)).toEqual(d.demo(s as never))
    const keys = controlsFor(s); expect(keys.map(k => k.id)).toEqual(d.keys.map(k => k.id))
    for (const k of keys) { expect(VARIANT_WORDS[k.label], k.label).toBeTruthy(); expect(controlValue(s, k.id)).toBeNull() }
    for (let n = 0; n < 240 && !s.done; n++) {
      expect(liveCue(d.id as never, s)).toEqual(variantCue(s))
      const p = {x: 0.5 + 0.3 * Math.sin(n / 9), y: 0.55 + 0.3 * Math.cos(n / 13)}, k = n % 30
      if (k === 0) handleTouch(s, grip, 'down', p, s.t * 1000, 1); else if (k === 20) handleTouch(s, grip, 'up', p, s.t * 1000, 1); else if (k < 20) handleTouch(s, grip, 'move', p, s.t * 1000, 1)
      if (n % 47 === 40) { const c = keys[n % keys.length]!; actControl(s, c.id, true); actControl(s, c.id, false) }
      expect(command(s, 1)).toEqual([])
      actStep(s, 1 / 15)
    }
  })
  it('the card asks for the controls of the game as it is played now', () => {
    const card = readFileSync('components/clubs/life/hood/ActCard.tsx', 'utf8')
    expect(card).toContain('controlsFor(st.current)'); expect(card).not.toMatch(/controlsOf\(act\)/)
  })
})

describe('who is in a flat picture is photographed today (rule life-games-one-cast 16)', () => {
  const src = readdirSync('lib/life/hood/acts/scenes').filter(f => f.endsWith('.ts')).map(f => readFileSync('lib/life/hood/acts/scenes/' + f, 'utf8')).join('\n')
  const drawn = [...new Set([...src.matchAll(/'([fuwbrksn]-[a-z]+\d?)'/g)].map(m => m[1]!))]
  it('every person a scene draws has a photograph to ask for', () => {
    expect(drawn.length).toBeGreaterThan(12)
    expect(drawn.filter(id => !askOf(id) && !/-lad\d?$/.test(id))).toEqual([])
  })
  it('the hero and his father wear their own clothes, and are never the sheet’s boy while a street is there', () => {
    for (const id of drawn.filter(x => /-(me|dad)\d?$/.test(x))) { expect(askOf(id)?.who, id).toMatch(/^(me|dad)$/); expect(PAPER[id] ?? PAPER[id + '0'], id).toBeTruthy() }
  })
})
