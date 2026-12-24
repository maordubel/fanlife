import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {isYellowHex} from '@/lib/isYellow'
import {
  actionView, becameReady, brightestOf, brightestUnder, MEASURE_HEADROOM, scrimNow, BREATH_OUT, cleanHud, DEFAULT_HUD, denyFor, DESK_ACTIONS, glassContrast, greetingKey, haptic, HOTKEYS,
  HUD_CONTRAST, hudKey, INK_DIM, PHONE_ACTIONS, pressOutcome, readHud, ringDeg, scrimFloor, scrimFor, scrimPct, SOLID, TEXT_SCALE, writeHud,
  type ActionInput, type HudGlass,
} from '@/lib/life/hood/hud'
import {HOOD_WORDS} from '@/lib/life/hood/words'
import {HUD_WORDS} from '@/lib/life/hood/hud-words'

const base: ActionInput = {stamina: 1, stagger: 0, staggerOf: 0, sprinting: false, near: false, eyes: false}
const H = (h: number, m = 0) => h * 60 + m

describe('LIFE · the action bar (lib/life/hood/hud.ts)', () => {
  it('reads every state off the sim, never inventing one', () => {
    expect(actionView('sprint', base).state).toBe('ready')
    expect(actionView('sprint', {...base, sprinting: true}).state).toBe('on')
    // the sim refuses a sprint at 5% breath: the button says so before he presses
    expect(actionView('sprint', {...base, stamina: BREATH_OUT}).state).toBe('lacking')
    expect(actionView('sprint', {...base, stamina: BREATH_OUT + 0.01}).state).toBe('ready')
    expect(actionView('sprint', {...base, stamina: 0.4}).gauge).toBeCloseTo(0.4)
    expect(actionView('talk', base).state).toBe('locked')
    expect(actionView('talk', {...base, near: true}).state).toBe('ready')
    expect(actionView('cam', {...base, eyes: true}).state).toBe('on')
    expect(actionView('map', base).state).toBe('ready')
  })

  it('a knock is a cooldown: the ring is the share of the wait still to come, and it beats being out of breath', () => {
    const v = actionView('sprint', {...base, stamina: 0, stagger: 0.6, staggerOf: 2.4})
    expect(v.state).toBe('cooling')
    expect(v.ring).toBeCloseTo(0.25)
    expect(actionView('sprint', {...base, stagger: 1, staggerOf: 0}).ring).toBe(1)
    expect(ringDeg(0.25)).toBe('90deg')
    expect(ringDeg(Number.NaN)).toBe('0deg')
  })

  it('a press fires only when it can; otherwise it is refused with a shake and a tick', () => {
    expect(pressOutcome('ready')).toBe('fire')
    expect(pressOutcome('on')).toBe('fire')
    for (const s of ['cooling', 'locked', 'lacking'] as const) expect(pressOutcome(s)).toBe('deny')
  })

  it('flashes once, at the moment a button comes back', () => {
    expect(becameReady('cooling', 'ready')).toBe(true)
    expect(becameReady('lacking', 'ready')).toBe(true)
    expect(becameReady('locked', 'ready')).toBe(true)
    expect(becameReady('ready', 'ready')).toBe(false)
    expect(becameReady('on', 'ready')).toBe(false)
    expect(becameReady(undefined, 'ready')).toBe(false)
  })

  it('ticks the phone only on a touch device, never with reduced motion, never on a fire', () => {
    const calls: (number | number[])[] = []
    const vibrate = (p: number | number[]) => { calls.push(p); return true }
    expect(haptic('deny', {touch: true, reduced: false, vibrate})).toBe(true)
    expect(haptic('deny', {touch: false, reduced: false, vibrate})).toBe(false)
    expect(haptic('deny', {touch: true, reduced: true, vibrate})).toBe(false)
    expect(haptic('fire', {touch: true, reduced: false, vibrate})).toBe(false)
    expect(haptic('deny', {touch: true, reduced: false})).toBe(false)
    expect(haptic('deny', {touch: true, reduced: false, vibrate: () => { throw new Error('blocked') }})).toBe(false)
    expect(calls).toHaveLength(1)
  })

  it('shows the phone four thumb buttons (the bag in reach since round 4) and the desk all five, each with the key the host listens to', () => {
    expect(PHONE_ACTIONS).toEqual(['talk', 'sprint', 'cam', 'bag'])
    expect(DESK_ACTIONS).toHaveLength(5)
    expect(HOTKEYS).toMatchObject({talk: 'E', cam: 'V', map: 'M', bag: 'B'})
    const host = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
    for (const code of ['KeyE', 'KeyV', 'KeyM', 'KeyB', 'ShiftLeft']) expect(host).toContain(code)
  })
})

describe('LIFE · the glass: smart transparency at 4.5:1', () => {
  it('keeps even the quiet words at 4.5:1 over the brightest thing under a corner, every ten minutes, for every choice', () => {
    for (let m = 0; m < 1440; m += 10) for (const g of ['clear', 'balanced', 'solid'] as HudGlass[]) {
      const a = scrimFor(m, g), bg = brightestUnder(m)
      expect(glassContrast(a, bg, INK_DIM), `${m} ${g}`).toBeGreaterThanOrEqual(HUD_CONTRAST)
      expect(a).toBeLessThanOrEqual(SOLID)
    }
  })

  it('is thicker in the noon sun than at night (it adapts), and holds over pure white', () => {
    const noon = scrimFor(H(12, 30), 'clear'), night = scrimFor(H(22), 'clear')
    expect(noon).toBeGreaterThan(night + 0.2)
    expect(night).toBeGreaterThan(0.3)
    expect(glassContrast(scrimFloor(1), 1, INK_DIM)).toBeGreaterThanOrEqual(HUD_CONTRAST)
    expect(brightestUnder(H(12, 30))).toBeGreaterThan(0.8)
  })

  it('trusts what is measured under the corners: a lit room at night thickens the glass, a dark corner at noon still holds', () => {
    const white = [255, 255, 255, 255, 40, 40, 60, 255], dark = [20, 24, 40, 255, 10, 12, 20, 255]
    expect(brightestOf(white)).toBeCloseTo(1)
    expect(brightestOf([0, 0, 0, 0])).toBeNull()
    const room = scrimNow(H(22), 'clear', brightestOf(white))
    expect(room).toBeGreaterThan(scrimFor(H(22), 'clear') + 0.2)
    expect(glassContrast(room, 1, INK_DIM)).toBeGreaterThanOrEqual(HUD_CONTRAST)
    const shade = brightestOf(dark)!
    expect(glassContrast(scrimNow(H(12, 30), 'clear', shade), Math.min(1, shade + MEASURE_HEADROOM), INK_DIM)).toBeGreaterThanOrEqual(HUD_CONTRAST)
    expect(scrimNow(H(12, 30), 'balanced', null)).toBe(scrimFor(H(12, 30), 'balanced'))
    for (let b = 0; b <= 1; b += 0.05) expect(glassContrast(scrimNow(H(18), 'clear', b), Math.min(1, b + MEASURE_HEADROOM), INK_DIM)).toBeGreaterThanOrEqual(HUD_CONTRAST)
  })

  it('his choice only ever adds navy', () => {
    for (const m of [H(8), H(12, 30), H(18, 40), H(22)]) {
      expect(scrimFor(m, 'clear')).toBeLessThanOrEqual(scrimFor(m, 'balanced'))
      expect(scrimFor(m, 'balanced')).toBeLessThanOrEqual(scrimFor(m, 'solid'))
      expect(scrimFor(m, 'solid')).toBe(SOLID)
    }
    expect(scrimPct(0.712)).toBe('71.2%')
  })
})

describe('LIFE · the HUD is his', () => {
  it('keeps his layout on the device and survives junk', () => {
    const mem = new Map<string, string>()
    const store = {getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, v) }, removeItem: (k: string) => { mem.delete(k) }}
    expect(readHud(store)).toEqual(DEFAULT_HUD)
    writeHud(store, {hand: 'left', text: 'l', glass: 'solid', tips: 'off'})
    expect(readHud(store)).toEqual({hand: 'left', text: 'l', glass: 'solid', tips: 'off'})
    // a layout kept before the tips setting existed plays with the tips on
    mem.set(hudKey, '{"hand":"left","text":"s","glass":"clear"}')
    expect(readHud(store)).toEqual({hand: 'left', text: 's', glass: 'clear', tips: 'on'})
    mem.set(hudKey, '{"hand":"up","text":9,"glass":"mirror"}')
    expect(readHud(store)).toEqual(DEFAULT_HUD)
    mem.set(hudKey, 'not json')
    expect(readHud(store)).toEqual(DEFAULT_HUD)
    expect(readHud(null)).toEqual(DEFAULT_HUD)
    expect(cleanHud(null)).toEqual(DEFAULT_HUD)
    expect(TEXT_SCALE.l).toBeGreaterThan(TEXT_SCALE.m)
  })

  it('greets him by the part of the day, with his name, in words that exist', () => {
    for (const m of [H(3), H(7), H(12), H(15), H(18), H(21)]) {
      const k = greetingKey(m)
      expect(HOOD_WORDS[k], k).toContain('{name}')
    }
  })

  it('refuses red as the deny colour where red is the rival', () => {
    expect(denyFor({rivals: [], policy: []})).toBe('red')
    expect(denyFor({rivals: ['red'], policy: []})).toBe('cream')
    expect(denyFor({rivals: [], policy: [{hue: [340, 20], minSaturation: 0.3, minValue: 0.3}]})).toBe('cream')
  })

  it('has every word the HUD and its settings ask for, in the merged words', () => {
    const keys = ['hud.you', 'hud.breath', 'hud.heart', 'hud.bag', 'hud.keys.title', 'hud.key.esc', 'hud.set.head', 'hud.set.note', 'hud.act.label', 'hud.act.label.touch', 'hud.hello.anon', 'hud.people.label']
    for (const id of DESK_ACTIONS) keys.push(`hud.act.${id}`)
    for (const s of ['ready', 'on', 'cooling', 'locked', 'lacking']) keys.push(`hud.state.${s}`)
    for (const s of ['hand.right', 'hand.left', 'text.s', 'text.m', 'text.l', 'glass.clear', 'glass.balanced', 'glass.solid']) keys.push(`hud.set.${s}`)
    for (const k of keys) expect(HOOD_WORDS[k], k).toBe(HUD_WORDS[k])
  })
})

describe('LIFE · the HUD is built from tokens (hud.module.css, Hud.tsx)', () => {
  const css = readFileSync('components/clubs/life/hood/hud.module.css', 'utf8')
  const noComments = css.replace(/\/\*[\s\S]*?\*\//g, '')

  it('has no raw colour: no hex, no rgb/hsl, nothing yellow', () => {
    expect(noComments).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
    expect(noComments).not.toMatch(/\b(rgb|rgba|hsl|hsla)\(/)
    for (const h of css.match(/#[0-9a-fA-F]{6}\b/g) ?? []) expect(isYellowHex(h)).toBe(false)
  })

  it('uses logical properties only', () => {
    expect(noComments).not.toMatch(/(^|[\s;{])(left|right|top|bottom|width|height|min-width|min-height|max-width|max-height)\s*:/m)
    expect(noComments).not.toMatch(/(margin|padding|border)-(left|right|top|bottom)\b/)
    expect(noComments).not.toMatch(/text-align:\s*(left|right)/)
  })

  it('sets 48px targets with 8px between, and turns motion off for reduced motion', () => {
    expect(noComments).toMatch(/--tap:\s*48px/)
    expect(noComments).toMatch(/--tap-gap:\s*8px/)
    expect(noComments).toMatch(/prefers-reduced-motion:\s*reduce/)
    expect(noComments).toMatch(/\[data-reduced='true'\] \.hud \*/)
  })

  it('every file with a HUD button carries min-h-tap, and the HUD has no hard-coded words', () => {
    for (const f of ['Hud.tsx', 'HudSettings.tsx']) {
      const src = readFileSync(`components/clubs/life/hood/${f}`, 'utf8')
      expect(src).toContain('min-h-tap')
      // no text between tags that is not an expression
      expect(src.match(/>\s*[A-Za-z][A-Za-z ,.'’]{1,}\s*</g) ?? [], f).toEqual([])
    }
  })
})

// the owner, 23.12.2026: on a phone "Talk" could not be pressed, the glass took the tap for the stick
describe('LIFE · every button wins over the stick', () => {
  it('lays the stick\'s ground and the view\'s drag under every button', async () => {
    const {readFileSync} = await import('node:fs'), src = readFileSync('components/clubs/life/hood/Hud.tsx', 'utf8')
    const at = (q: string) => { const i = src.indexOf(q); expect(i, q).toBeGreaterThan(0); return i }
    for (const button of ['className={ui.top}', 'className={ui.thumbs}', 'className={ui.use}', "ui.coach}"]) { expect(at('className={ui.stickZone}')).toBeLessThan(at(button)); expect(at('className={ui.lookZone}')).toBeLessThan(at(button)) }
  })
})
