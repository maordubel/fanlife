import {describe, expect, it} from 'vitest'
import {CAP, CAPTIONED, capOf, capShowing, crowdRose, captionWanted} from '@/lib/life/hood/soundCaption'
import {HOOD_WORDS} from '@/lib/life/hood/words'
import {DEFAULT_SETTINGS, readSettings} from '@/lib/life/hood/save'

/** GOLD 11 U10 "captions, visual sound cues"; 26 P1 Audio "visual equivalent" */
describe('story sounds as words', () => {
  it('every captioned sound has its words; a click or a stamp gets none', () => {
    for (const k of Object.values(CAPTIONED)) expect(HOOD_WORDS[k as keyof typeof HOOD_WORDS], k).toMatch(/^\[.+\]$/)
    expect(capOf('click', 1, null)).toBeNull(); expect(capOf('stamp-new', 1, null)).toBeNull()
  })
  it('the same sound again too soon does not flicker; another sound replaces it; it fades on time', () => {
    const a = capOf('roar', 10, null)!
    expect(capOf('roar', 11, a)).toBe(a); expect(capOf('roar', 10 + CAP.sameS + 0.1, a)).not.toBe(a)
    expect(capOf('whistle', 11, a)?.key).toBe('hood.cap.whistle')
    expect(capShowing(a, 10 + CAP.showS - 0.1)).toBe(true); expect(capShowing(a, 10 + CAP.showS + 0.1)).toBe(false)
  })
  it('the crowd beyond the wall is said once, as it comes into hearing', () => {
    expect(crowdRose(0, 0.3)).toBe(true); expect(crowdRose(0.3, 0.4)).toBe(false); expect(crowdRose(0.05, 0.08)).toBe(false)
  })
  it('captions are on by default and survive a reload; the pause menu names both states', () => {
    expect(DEFAULT_SETTINGS.captions).toBe(true)
    const mem = new Map<string, string>(), store = {getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k)}
    expect(readSettings(store as never).captions).toBe(true)
    mem.set('fanlife.life.hood.settings.v1', JSON.stringify({captions: false})); expect(readSettings(store as never).captions).toBe(false)
    expect(HOOD_WORDS['hood.pause.captions.on']).toBeTruthy(); expect(HOOD_WORDS['hood.pause.captions.off']).toBeTruthy()
  })
  it('the town\'s background is written only while the sound is off; the story\'s sounds always', () => {
    for (const n of ['turnstile', 'crowd', 'gulls']) { expect(captionWanted(n, true), n).toBe(false); expect(captionWanted(n, false), n).toBe(true) }
    for (const n of ['whistle', 'roar', 'radio']) expect(captionWanted(n, true), n).toBe(true)
  })
})
