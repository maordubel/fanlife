import {describe, expect, it} from 'vitest'
import {backStep, bind, boundTo, DEFAULT_KEYS, holdsBack, KEY_ACTIONS, readBinds, stickOf, translate, PAD} from '@/lib/life/hood/keymap'
import {HOOD_WORDS} from '@/lib/life/hood/words'

/** GOLD 22 "Controls and responsiveness" and "browser back hierarchy" */
describe('his own keys', () => {
  it('a bound key acts as its action, the old default goes quiet, nothing else moves', () => {
    const b = bind({}, 'interact', 'KeyF')
    expect(translate('KeyF', b)).toBe('KeyE'); expect(translate('KeyE', b)).toBe(''); expect(translate('KeyM', b)).toBe('KeyM')
    expect(translate('ArrowUp', b)).toBe('ArrowUp')
  })
  it('a key already in use swaps, so no action is ever left without a key; reserved keys are refused', () => {
    const b = bind({}, 'interact', 'KeyM')
    expect(boundTo(b, 'interact')).toBe('KeyM'); expect(boundTo(b, 'map')).toBe('KeyE')
    expect(new Set(KEY_ACTIONS.map(a => boundTo(b, a))).size).toBe(KEY_ACTIONS.length)
    expect(bind({}, 'pause', 'Escape')).toEqual({}); expect(bind({}, 'up', 'ArrowDown')).toEqual({})
    expect(bind(bind({}, 'map', 'KeyQ'), 'map', DEFAULT_KEYS.map)).toEqual({})
  })
  it('a stored binding is read back clean', () => {
    expect(readBinds({interact: 'KeyF', pause: 'Escape', junk: 'KeyZ', map: 3})).toEqual({interact: 'KeyF'})
    expect(readBinds(null)).toEqual({})
  })
  it('every action has a name on the settings row', () => {
    for (const a of KEY_ACTIONS) expect(HOOD_WORDS[`hood.keys.${a}` as never], a).toBeTruthy()
  })
})

describe('a pad', () => {
  it('nothing inside the deadzone; past it the stick starts from zero, never a jump; full tilt is full speed', () => {
    expect(stickOf(0.1, 0.1)).toEqual({x: 0, y: 0})
    const edge = stickOf(PAD.dead + 0.01, 0); expect(edge.x).toBeLessThan(0.05)
    expect(Math.hypot(stickOf(1, 0).x, stickOf(1, 0).y)).toBeCloseTo(1)
  })
})

describe('the browser’s back', () => {
  it('top panel first, then the pause, then (from the pause) he leaves; never trapped', () => {
    expect(backStep('playing', true)).toBe('close'); expect(backStep('map', false)).toBe('close'); expect(backStep('store', false)).toBe('close')
    expect(backStep('playing', false)).toBe('pause'); expect(backStep('pause', false)).toBe('leave'); expect(backStep('title', false)).toBe('leave')
    expect(holdsBack('playing')).toBe(true); expect(holdsBack('pause')).toBe(false); expect(holdsBack('title')).toBe(false)
  })
})
