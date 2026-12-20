import {afterEach, describe, expect, it} from 'vitest'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'
import {holes, screenLines} from '@/lib/life/hood/i18n/lines'
import {clubLang, setScreenLang} from '@/lib/life/hood/lang'
import {hoodWord} from '@/lib/life/hood/words'
import {storyWord} from '@/lib/life/hood/story/words'

const en = screenLines()

describe('LIFE · the texts on the screen in his own language (lang.ts, rule life-screen-language)', () => {
  afterEach(() => setScreenLang('en', {}))
  for (const [name, t] of [['he', he], ['el', el]] as const) {
    it(`${name}: every line is a line LIFE has, with the same placeholders, never empty`, () => {
      for (const [k, v] of Object.entries(t as Record<string, string>)) {
        expect(en[k], `${name}:${k} is not an English line`).toBeDefined()
        expect(holes(v), `${name}:${k}`).toEqual(holes(en[k]!))
        if (en[k]!.trim()) expect(v.trim(), `${name}:${k}`).not.toBe('')
      }
    })
  }
  it('reads the table first and falls back to English key by key', () => {
    setScreenLang('he', {'hood.hud.done': 'סיימנו', 'story.m.the-way-in.title': 'הדרך פנימה'})
    expect(hoodWord('hood.hud.done')).toBe('סיימנו'); expect(storyWord('story.m.the-way-in.title')).toBe('הדרך פנימה')
    expect(hoodWord('hood.hud.map')).toBe(en['hood.hud.map'])
    setScreenLang('en', {'hood.hud.done': 'x'}); expect(hoodWord('hood.hud.done')).toBe(en['hood.hud.done'])
  })
  it('gives each club its supporters\' language first', () => {
    expect(clubLang('hapoel-tel-aviv')).toBe('he'); expect(clubLang('aek-athens')).toBe('el'); expect(clubLang('st-pauli')).toBe('en')
  })
})
