/**
 * LIFE · every big night ends where its card says, and plays its live match there (rules life-matchday-day C,
 * life-football-first). The end is decided by the way AND the version together (heist.ts → livedVersion): a way whose
 * own card already names the place (no ticket: over the fence or with Dad through the front is inside; the kiosk's crate
 * is the radio) keeps it; every other way is lived in the version he prepared for. One table: every heist night × way ×
 * version × club: the place the walk ends, the card the night lands, and a live match.
 */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {missionById, newLife, resolve} from '@/lib/life/hood/story/director'
import {HEISTS, NIGHT_PLACE, livedVersion, prepId, tableFlag, versionOf, versionsFor, wasOf, wordFlag, type HeistVersion} from '@/lib/life/hood/story/heist'
import {holdsAtBarrier, livedPlace, toHoodJob} from '@/lib/life/hood/story/job'
import {nightAtEnd} from '@/lib/life/hood/story/matchday-scenes'
import {dayLines} from '@/lib/life/hood/story/matchday-day'
import {withTrack} from '@/lib/life/hood/story/tracks'
import {STORY_WORDS as WORDS} from '@/lib/life/hood/story/words'
import {hoodLevel} from '@/lib/life/hood/level'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'
import type {StoryState} from '@/lib/life/hood/story/types'

const level = hoodLevel({id: 'x', skin: {strings: {}}, cast: {}, born: 1978} as never, 7)
const CLUBS = (JSON.parse(readFileSync('docs/life/ledger/ledger.json', 'utf8')) as {clubs: {club: string}[]}).clubs.map(c => c.club)
const HE = he as Record<string, string>, EL = el as Record<string, string>

/** the week as he prepared it, for each version (heist.ts → versionOf) */
function prepared(s: StoryState, night: string, v: HeistVersion): StoryState {
  const f: Record<string, unknown> = {...s.flags, [wordFlag(night)]: true, [tableFlag(night)]: true}
  if (v !== 'gate') f[`story:done:${prepId(night, 'money')}`] = true
  if (v === 'witness') f[`story:how:${prepId(night, 'money')}`] = 'shift'
  if (v !== 'radio') f[`story:done:${prepId(night, 'people')}`] = true
  return {...s, flags: f as StoryState['flags']}
}

/** what each lived version promises on the card, and where that is */
const CARD: Readonly<Record<HeistVersion, RegExp>> = {inside: /Inside/, gate: /Outside the gate/, radio: /radio/, witness: /Behind the counter.*radio/}

describe('every big night ends where its card says, with its live match', () => {
  it('the clubs are every LIFE club', () => { expect(CLUBS.length).toBeGreaterThanOrEqual(12) })

  it('the ways whose own card names the place keep it; every other way is the version he prepared for', () => {
    const nt = missionById('no-ticket')!
    for (const v of ['inside', 'gate', 'radio', 'witness'] as const) {
      expect(livedVersion(nt, 'fence', v)).toBe('inside'); expect(livedVersion(nt, 'ask-dad', v)).toBe('inside'); expect(livedVersion(nt, 'radio', v)).toBe('radio')
    }
    expect(WORDS[dayLines('no-ticket', 'ask-dad')[0]!]).toMatch(/Through the front/); expect(WORDS[dayLines('no-ticket', 'radio')[0]!]).toMatch(/crate/)
    for (const t of [WORDS, HE, EL]) for (const v of ['inside', 'gate', 'radio', 'witness']) expect(t[`story.heist.was.${v}`], `${v}`).toBeTruthy()
  })

  for (const club of CLUBS) {
    it(`${club}: every heist night × way × version: place, card and a live match agree`, () => {
      const life = withTrack(newLife(), club)
      for (const h of HEISTS) {
        const m = missionById(h.night)
        if (!m) continue
        for (const v of versionsFor(h.night)) for (const a of m.approaches) {
          const tag = `${club} ${h.night}/${a.id} ${v}`
          const s = prepared(life, h.night, v)
          expect(versionOf(s, h.night), tag).toBe(v)
          const lived = livedVersion(m, a.id, v)!
          // the card: the version the director lands is the night as lived
          const r = resolve({...s, open: {id: h.night, approach: a.id}}).state
          expect(wasOf(r.flags, h.night), tag).toBe(lived)
          expect(WORDS[`story.heist.was.${lived}`], tag).toMatch(CARD[lived])
          if (!holdsAtBarrier(m)) continue
          // the place: the walk ends where the card says, and through the turnstile only inside
          const keys = toHoodJob(level, m, a.id, v).steps.map(st => st.key), place = livedPlace(m, a.id, v)
          expect(place, tag).toBe(NIGHT_PLACE[lived])
          expect(keys.includes('story.o.reach.barrier'), `${tag} through the turnstile`).toBe(lived === 'inside')
          if (lived === 'gate') expect(keys.at(-1), tag).toBe('story.o.reach.ground')
          if ((lived === 'witness' || lived === 'radio') && !a.stays) expect(keys.at(-1), tag).toBe('story.o.reach.kiosk')
          // the live match is played where he is: held at the barrier inside, heard to the whistle everywhere else
          const end = nightAtEnd(level, m, a.id, v)
          expect(end, `${tag} a live match`).not.toBeNull()
          expect(end, tag).toBe(lived === 'inside' ? 'barrier' : 'radio')
          // the bot lives it with the same function and the same version (feel/playthrough.ts)
          expect(nightAtEnd(level, m, a.id, versionOf(s, h.night)), tag).toBe(end)
        }
      }
    }, 120_000)
  }
})
