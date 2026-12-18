import {describe, expect, it} from 'vitest'
import {actCard, cardReady, LINES, searchHelp, TOPICS} from '@/lib/life/hood/help/guide'
import {lookPrompt} from '@/lib/life/hood/help/prompts'
import {ACTS} from '@/lib/life/hood/story/script/types'
import {HOOD_WORDS} from '@/lib/life/hood/words'
import {storyWord} from '@/lib/life/hood/story/words'
import {replayTips, firstUse, firstUseKey} from '@/lib/life/hood/firstUse'

/** GOLD 27 — the player guide, onboarding and help */
const w = (k: string) => (k.startsWith('story.') ? storyWord(k as never, {mate: 'Amit', kiosk: 'Rafi', neighbour: 'Shula', dad: 'Dad'}) : (HOOD_WORDS as Record<string, string>)[k] ?? k)

describe('Pause → Help', () => {
  it('twelve topics in the bible’s order, each with its title, aliases and every line', () => {
    expect(TOPICS.map(t => w(`hood.guide.${t}.title`))).toEqual(['Getting started', 'Controls', 'World & people', 'Missions', 'Challenges', 'Matchday', 'Life & work', 'Collection & archive', 'Shops', 'Save & resume', 'Accessibility', 'Troubleshooting'])
    for (const t of TOPICS) { expect(HOOD_WORDS[`hood.guide.${t}.aka` as never], t).toBeTruthy(); for (let i = 1; i <= LINES[t]; i++) expect(HOOD_WORDS[`hood.guide.${t}.${i}` as never], `${t}.${i}`).toBeTruthy() }
  })
  it('search finds by name and alias, and finds challenges', () => {
    expect(searchHelp('captions', w).topics).toContain('access')
    expect(searchHelp('ticket', w).topics).toContain('matchday')
    expect(searchHelp('radio', w).acts).toContain('radio-dial')
    expect(searchHelp('zzzz', w)).toEqual({topics: [], acts: []})
  })
  it('every enabled challenge has a card ready to publish: the three questions answered, no raw token', () => {
    const bad = ACTS.filter(a => !cardReady(actCard(a, w, true)) || !cardReady(actCard(a, w, false)))
    expect(bad).toEqual([])
    const c = actCard('radio-dial', w, true)
    expect(c.what && c.how && c.leave).toBeTruthy(); expect(c.more.length).toBe(3)
  })
  it('the FAQ answers the bible’s four questions', () => {
    const faq = Array.from({length: LINES.trouble}, (_, i) => w(`hood.guide.trouble.${i + 1}`)).join(' ')
    for (const q of ['Can I play without paying? Yes.', 'Can I replay tips? Yes', 'Can I change a real match score? No.', 'Does practice count as a story result? No.']) expect(faq).toContain(q)
  })
})

describe('start, skip and resume — the bible’s own lines', () => {
  it('the first moments say what the bible says', () => {
    expect(w('story.entry.hint.walk.touch').startsWith('Move a little, then look around.')).toBe(true)
    expect(w('story.entry.hint.walk.keys').startsWith('Move a little, then look around.')).toBe(true)
    expect(w('hood.hint.later')).toBe('Show me later'); expect(w('hood.film.look')).toBe('Look toward the stand.')
    expect(lookPrompt('on-the-shoulders', 2)).toBe('hood.film.look'); expect(lookPrompt('on-the-shoulders', 0)).toBeNull(); expect(lookPrompt('the-goal', 2)).toBeNull()
    expect(w('hood.title.continue.sub')).toBe('Continue from your last saved moment.'); expect(w('hood.pause.welcome')).toBe('Welcome back. Resume when you’re ready.')
    expect(w('hood.tips.skip')).toBe('Skip tips'); expect(w('hud.set.tips.off')).toBe('Skip tips'); expect(w('hood.tips.replay')).toBe('Replay tips')
  })
  it('the six mini-game first prompts are the challenge’s own first words', () => {
    expect(w('story.act.tile-flick.how').startsWith('Aim at the target, then release.')).toBe(true)
    expect(w('story.act.sticker-triangle.how').startsWith('Choose what to offer, then inspect what you’ll get back.')).toBe(true)
    expect(w('story.act.first-touch.how').startsWith('Pass to the marked spot, then get ready for the return.')).toBe(true)
    expect(w('story.act.radio-dial.how').startsWith('Move through the dial until the signal comes through.')).toBe(true)
    expect(w('hood.pitch.first')).toMatch(/Pass to find a teammate, or Shoot to aim at goal/); expect(w('hood.terrace.first')).toBe('Match the beat shown on screen.')
  })
  it('Replay tips brings the first-time lines back and touches nothing else', () => {
    const mem = new Map<string, string>([['fanlife.life.hood.save.x', 'LIFE']]), st = {getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k)}
    expect(firstUse(st, 'map', true)).toBe('hood.first.map'); expect(firstUse(st, 'map', true)).toBeNull()
    replayTips(st); expect(mem.has(firstUseKey)).toBe(false); expect(firstUse(st, 'map', true)).toBe('hood.first.map')
    expect(mem.get('fanlife.life.hood.save.x')).toBe('LIFE')
  })
})

describe('save copy (GOLD 27)', () => {
  it('saved only on confirmation, and the failure says stay and retry', () => {
    expect(HOOD_WORDS['hood.pause.saved']).toBe('Progress saved')
    expect(HOOD_WORDS['hood.savefail.title']).toBe('We couldn’t confirm your latest save.')
    expect((HOOD_WORDS['hood.savefail.sub'] ?? '').startsWith('Stay here and retry before leaving.')).toBe(true)
  })
})
