/**
 * LIFE · FOOTBALL FIRST (owner, 22.12.2026: "ובכללי תמיד להקפיד לחבר הכל למשחקים גדולים ולאווירת כדורגל";
 * rule docs/rules/life-football-first.md). Every mission, errand and scene is tied to a match, a ground, a club object or
 * a matchday (`lib/life/hood/story/football-first.ts → footballLink`). Every chapter is; the side missions with no tie yet
 * are named below, and the list may only shrink: a new mission with no tie fails here.
 */
import {describe, expect, it} from 'vitest'
import {MISSIONS} from '@/lib/life/hood/story/director'
import {footballLink} from '@/lib/life/hood/story/football-first'

/** found on 22.12.2026 (42 of 473): side missions of work, home and the hall's founding with no match in them yet */
const NOT_YET: readonly string[] = [
  'pay-back',
  'fen-unsent',
  'f12-face',
  'f13-wage',
  'f21-place',
  'f27-favour',
  'm19-ghost-hall',
  'kit-bag',
  'hall-last-hands',
  'loyal-waited',
  'home-a-sentence',
  'home-small-boots',
  'draw-the-window',
  'press-shorter',
  'away-somewhere',
  'civic-their-money',
  'crowd-the-work',
  'bus-envelope',
  'agent-rank',
  'sponsor-second',
  'life-adaptor',
  'life-three-chairs',
  'life-tuesday',
  'turn-to-duty',
  'scout-report',
  'kiosk-reserved',
  'kiosk-till',
  'curator-opening',
  'r-ter-s5',
  'r-create-s3',
  'r-story-s4',
  'r-comm-s2',
  'r-comm-s3',
  'r-comm-s4',
  'r-abroad-s1',
  'r-owner-s3',
  'found-morning',
  'found-yeses',
  'ul08-loud-one',
  'ul10-interview',
  'drive-the-retest',
  'move-up-across',
]

describe('every mission is tied to football', () => {
  it('every chapter of the life is tied to a match, a ground, a club object or a matchday', () => {
    const chapters = MISSIONS.filter(m => m.kind === 'main')
    expect(chapters.length).toBeGreaterThan(40)
    expect(chapters.filter(m => !footballLink(m)).map(m => m.id)).toEqual([])
  })

  it('the missions with no tie are exactly the named list (fix one: take it off the list; a new one fails)', () => {
    const none = MISSIONS.filter(m => !footballLink(m)).map(m => m.id)
    expect([...none].sort()).toEqual([...NOT_YET].sort())
    for (const id of NOT_YET) expect(MISSIONS.find(m => m.id === id)?.kind, id).not.toBe('main')
  })

  it('reads each kind of tie', () => {
    const by = (id: string) => footballLink(MISSIONS.find(m => m.id === id)!)
    expect(by('the-promise')).toBe('matchday')
    expect(by('the-promise-money')).toBe('big-night-week')
    // the six side missions tied to the match on 22.12.2026, through their own words
    for (const id of ['gang-after-loss', 'f05-after', 'f07-holder', 'bio-kiosk', 'home-two-bars', 'cup-static']) expect(by(id), id).not.toBeNull()
  })
})
