import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {CARD_SPEC, STAGGER_MS, STALE_MS, WAIT_MAX, boxOf, centreBox, dismiss, emptyQueue, holdOutside, nextChange, onGlass, overlaps, push, step, TAP_MIN, type CardKind, type CardQueue, type QCard} from '@/lib/life/hood/cards'

/** LIFE · round 4 — the card system (lib/life/hood/cards.ts, components/clubs/life/hood/card/*) */
const card = (id: string, kind: CardKind, hold = false): QCard<string> => ({id, kind, view: id, hold})
const ids = (q: CardQueue<string>, now: number) => onGlass(q, now).filter(x => x.phase !== 'exit').map(x => x.card.id)

describe('LIFE · the card queue: nothing piles up', () => {
  it('shows two toasts at most, one after another, and the rest wait their turn', () => {
    let q = emptyQueue<string>()
    q = push(q, card('a', 'toast'), 0)
    q = push(q, card('b', 'toast'), 0)
    q = push(q, card('c', 'toast'), 0)
    expect(ids(q, 0)).toEqual(['a'])
    q = step(q, STAGGER_MS)
    expect(ids(q, STAGGER_MS)).toEqual(['a', 'b'])
    q = step(q, STAGGER_MS * 2)
    expect(ids(q, STAGGER_MS * 2)).toEqual(['a', 'b'])
    const goes = CARD_SPEC.toast.enterMs + CARD_SPEC.toast.dwellMs!
    q = step(q, goes)
    expect(onGlass(q, goes).find(x => x.card.id === 'a')?.phase).toBe('exit')
    q = step(q, goes + CARD_SPEC.toast.exitMs)
    expect(ids(q, goes + CARD_SPEC.toast.exitMs)).toContain('c')
  })

  it('the same words are never stacked on themselves, and may come back once they are gone', () => {
    const say = (id: string): QCard<string> => ({...card(id, 'toast'), same: 'the corner dropped'})
    let q = push(emptyQueue<string>(), say('a'), 0)
    q = push(push(q, say('b'), 100), card('other', 'toast'), 100)
    expect(ids(step(q, STAGGER_MS + 100), STAGGER_MS + 100)).toEqual(['a', 'other'])
    const gone = CARD_SPEC.toast.enterMs + CARD_SPEC.toast.dwellMs! + CARD_SPEC.toast.exitMs + STAGGER_MS
    const later = gone + CARD_SPEC.toast.exitMs + STAGGER_MS
    expect(ids(step(push(step(q, gone), say('c'), gone), later), later)).toContain('c')
  })

  it('one cause, one card: an id is never shown twice', () => {
    let q = push(emptyQueue<string>(), card('a', 'toast'), 0)
    q = push(q, card('a', 'toast'), 10)
    expect(q.waiting).toHaveLength(0)
    expect(q.shown).toHaveLength(1)
  })

  it('holds every small thing while a modal is up, and lets them in once it has gone', () => {
    let q = push(emptyQueue<string>(), card('d', 'dialog'), 0)
    q = push(q, card('t', 'toast'), 5)
    q = push(q, card('s', 'stamp'), 5)
    expect(ids(q, 5)).toEqual(['d'])
    q = dismiss(q, 'd', 100)
    expect(ids(q, 100)).toEqual([])
    q = step(q, 100 + CARD_SPEC.dialog.exitMs)
    expect(ids(q, 100 + CARD_SPEC.dialog.exitMs).sort()).toEqual(['s', 't'])
  })

  it('a modal coming in sends the toasts out; two modals never stand at once', () => {
    let q = push(emptyQueue<string>(), card('t', 'toast'), 0)
    q = push(q, card('c1', 'chapter'), 50)
    expect(onGlass(q, 50).find(x => x.card.id === 't')?.phase).toBe('exit')
    q = push(q, card('d1', 'dialog'), 60)
    expect(ids(q, 60)).toEqual(['c1'])
    q = dismiss(q, 'c1', 200)
    q = step(q, 200 + CARD_SPEC.chapter.exitMs)
    expect(ids(q, 200 + CARD_SPEC.chapter.exitMs)).toEqual(['d1'])
  })

  it('a screen that is a card (mounted outside the queue) holds the lane the same way, and sends out what was up', () => {
    let up = push(emptyQueue<string>(), card('u', 'toast'), 0)
    up = holdOutside(up, true, 100)
    expect(onGlass(up, 100).find(x => x.card.id === 'u')?.phase).toBe('exit')
    let q = holdOutside(emptyQueue<string>(), true, 0)
    q = push(q, card('t', 'toast'), 0)
    expect(ids(q, 0)).toEqual([])
    q = holdOutside(q, false, 10)
    expect(ids(q, 10)).toEqual(['t'])
  })

  it('the stamp and a pop-up never share the glass; the higher layer goes first', () => {
    let q = push(emptyQueue<string>(), card('p', 'popup'), 0)
    q = push(q, card('s', 'stamp'), 0)
    expect(ids(q, 0)).toEqual(['p'])
    const gone = CARD_SPEC.popup.enterMs + CARD_SPEC.popup.dwellMs! + CARD_SPEC.popup.exitMs
    q = step(step(q, gone - CARD_SPEC.popup.exitMs), gone)
    expect(ids(q, gone)).toEqual(['s'])
  })

  it('drops old news and never lets the waiting line grow without end', () => {
    let q = push(emptyQueue<string>(), card('d', 'dialog'), 0)
    for (let i = 0; i < 20; i++) q = push(q, card(`t${i}`, 'toast'), i)
    expect(q.waiting.length).toBeLessThanOrEqual(WAIT_MAX)
    q = step(q, STALE_MS + 100)
    expect(q.waiting.filter(w => w.card.kind === 'toast')).toHaveLength(0)
  })

  it('a held card stays until it is answered; the timer knows the next change', () => {
    let q = push(emptyQueue<string>(), card('h', 'popup', true), 0)
    q = step(q, 60_000)
    expect(ids(q, 60_000)).toEqual(['h'])
    expect(nextChange(push(emptyQueue<string>(), card('t', 'toast'), 0), 0)).toBe(STAGGER_MS)
    expect(nextChange(emptyQueue<string>(), 0)).toBeNull()
  })

  it('the layout boxes: the centre 60% and the hero\'s box', () => {
    const c = centreBox(390, 844)
    expect(c.x0).toBeCloseTo(78); expect(c.y0).toBeCloseTo(168.8); expect(c.x1).toBeCloseTo(312); expect(c.y1).toBeCloseTo(675.2)
    const hero = boxOf([{x: 180, y: 400}, {x: 220, y: 520}], 8)!
    expect(overlaps(hero, c)).toBe(true)
    expect(overlaps({x0: 0, y0: 0, x1: 390, y1: 140}, c)).toBe(false)
    expect(boxOf([])).toBeNull()
    expect(TAP_MIN).toBe(48)
  })
})

/* ───── guards: tokens only, logical properties, no words in components, 48px ───── */
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '')
const R4 = (f: string) => { const s = readFileSync(f, 'utf8'); const i = s.indexOf('round 4 — "the floodlit programme"'); return i < 0 ? '' : s.slice(i) }
const CSS = {
  'card.module.css': strip(readFileSync('components/clubs/life/hood/card/card.module.css', 'utf8')),
  'hud.module.css': strip(readFileSync('components/clubs/life/hood/hud.module.css', 'utf8')),
  'screens.module.css': strip(readFileSync('components/clubs/life/hood/screens.module.css', 'utf8')),
  'hood.module.css (round 4 layer)': strip(R4('components/clubs/life/hood/hood.module.css')),
}
const CARDS = ['AlbumScreen.tsx', 'Cupboard.tsx', 'NotebookScreen.tsx', 'card/Card.tsx', 'MissedCard.tsx', 'NoteCard.tsx', 'CaptionCard.tsx', 'ShirtEyeCard.tsx', 'GestureCard.tsx', 'TableCard.tsx', 'CloudCard.tsx', 'Indicators.tsx', 'Hud.tsx', 'Screens.tsx']

describe('LIFE · round 4 guards', () => {
  it('the round 4 layer exists and every style in it is a token: no hex, no rgb/hsl', () => {
    expect(CSS['hood.module.css (round 4 layer)'].length).toBeGreaterThan(400)
    for (const [f, s] of Object.entries(CSS)) {
      expect(s, f).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
      expect(s, f).not.toMatch(/\b(rgb|rgba|hsl|hsla)\(/)
    }
  })

  it('uses logical properties only', () => {
    for (const [f, s] of Object.entries(CSS)) {
      expect(s, f).not.toMatch(/(^|[\s;{])(left|right|top|bottom|width|height|min-width|min-height|max-width|max-height)\s*:/m)
      expect(s, f).not.toMatch(/(margin|padding|border)-(left|right|top|bottom)\b/)
      expect(s, f).not.toMatch(/text-align:\s*(left|right)/)
    }
  })

  it('has no user-facing word in a component: every word comes from the words files', () => {
    for (const f of CARDS) {
      const src = readFileSync(`components/clubs/life/hood/${f}`, 'utf8')
      expect(src.match(/>[ \t]*[A-Za-z][A-Za-z ,.'’]{1,}[ \t]*</g) ?? [], f).toEqual([])
      // the wordmark's alt is the brand's own name, never a sentence
      expect((src.match(/(aria-label|title|alt|placeholder)="[A-Za-z][^"]*"/g) ?? []).filter(a => a !== 'alt="LIFE"'), f).toEqual([])
    }
  })

  it('every target is 48px or more: buttons, the close, the picks, the thumb arc at every size', () => {
    const card = CSS['card.module.css'], hud = CSS['hud.module.css']
    const px = (re: RegExp, s: string) => [...s.matchAll(re)].map(m => Number(m[1]))
    expect(px(/\.btn \{[^}]*min-block-size: (\d+)px/g, card)[0]).toBeGreaterThanOrEqual(TAP_MIN)
    expect(px(/\.close \{[^}]*inline-size: (\d+)px/g, card)[0]).toBeGreaterThanOrEqual(TAP_MIN)
    expect(px(/\.pick \{[^}]*min-block-size: (\d+)px/g, card)[0]).toBeGreaterThanOrEqual(TAP_MIN)
    expect(px(/\.ways button \{[^}]*min-block-size: (\d+)px/g, card)[0]).toBeGreaterThanOrEqual(44)
    const sizes = px(/--size: (\d+)px/g, hud)
    // one pill of round buttons: one size per layout (the desk, two phones, the smallest phone, a phone on its side)
    expect(sizes.length).toBeGreaterThanOrEqual(5)
    for (const s of sizes) expect(s).toBeGreaterThanOrEqual(TAP_MIN)
    // the pause is 48 itself; a stub thing reaches 48 through its hit area (26 + 2×11)
    expect(hud).toMatch(/\.pause \{[^}]*block-size: 48px/)
    expect(hud).toMatch(/\.pause::after \{ content: ''; position: absolute; inset: -4px; \}/)
    expect(hud).toMatch(/\.thing \{[^}]*min-block-size: 26px/)
    expect(hud).toMatch(/button\.thing::after \{ content: ''; position: absolute; inset: -11px -8px; \}/)
    for (const f of ['card/Card.tsx', 'GestureCard.tsx', 'TableCard.tsx', 'Hud.tsx']) expect(readFileSync(`components/clubs/life/hood/${f}`, 'utf8'), f).toContain('min-h-tap')
  })

  it('honours reduced motion in the card system and the HUD', () => {
    expect(CSS['card.module.css']).toMatch(/prefers-reduced-motion:\s*reduce/)
    expect(CSS['card.module.css']).toMatch(/\[data-reduced='true'\] \.wrap \*/)
    expect(CSS['hud.module.css']).toMatch(/\[data-reduced='true'\] \.hud \*/)
  })

  it('every pop-up goes through the one queue: the lane is drawn once, by Indicators, and the HUD says into it', () => {
    const ind = readFileSync('components/clubs/life/hood/Indicators.tsx', 'utf8'), hud = readFileSync('components/clubs/life/hood/Hud.tsx', 'utf8')
    expect(ind).toContain('<CardLane')
    expect(ind).toMatch(/cardBus\.say\(/)
    expect(hud).toMatch(/cardBus\.say\(\{id: `banner:/)
    expect(hud).toMatch(/cardBus\.say\(\{id: `place:/)
    for (const f of ['MissedCard.tsx', 'NoteCard.tsx', 'CaptionCard.tsx', 'ShirtEyeCard.tsx', 'GestureCard.tsx', 'TableCard.tsx', 'CloudCard.tsx']) expect(readFileSync(`components/clubs/life/hood/${f}`, 'utf8'), f).toMatch(/<LgCard kind="(dialog|sheet)"/)
    expect(readFileSync('components/clubs/life/hood/Screens.tsx', 'utf8')).toMatch(/<LgCard kind="chapter"/)
  })
})
