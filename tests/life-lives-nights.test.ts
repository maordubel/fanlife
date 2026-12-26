/**
 * The scene-games of the twelve lives (`acts/scenes/variants.ts`) were drawn and stood in no one's life (26.12.2026). Held here:
 * every one of them is opened by a way, on a word that says what it does or where he gets to; the nine evenings written for
 * them are asked by somebody of that world; and what the first of them leaves (an old note) is what the fifth begins with.
 */
import {describe, expect, it} from 'vitest'
import '@/lib/life/hood/acts/acts'
import {variants} from '@/lib/life/hood/acts/registry'
import {actFits, placeOfAct, placeSet} from '@/lib/life/hood/acts/stage'
import {MISSIONS, missionById, newLife} from '@/lib/life/hood/story/director'
import {GIVEN_BY} from '@/lib/life/hood/story/givers-map'
import {giverHere, giverById} from '@/lib/life/hood/story/givers'
import {LIVES_NIGHTS} from '@/lib/life/hood/story/lives-nights'
import {remembered} from '@/lib/life/hood/story/remember'
import {actAfterSay, actVariant} from '@/lib/life/hood/story/script'
import {storyOrder} from '@/lib/life/hood/story/story-order'
import {IN_FULL_AT, wayAct, wayActVariant} from '@/lib/life/hood/story/way-acts'
import {STORY_WORDS} from '@/lib/life/hood/story/words'

/** every scene a way opens: `act/version` → the ways that open it */
const opened = () => {
  const out = new Map<string, string[]>(), add = (k: string, w: string) => out.set(k, [...(out.get(k) ?? []), w])
  for (const m of MISSIONS) for (const a of m.approaches) {
    const w = wayAct(m, a.id); if (w) { const v = wayActVariant(m, a.id, w.act) ?? actVariant(m.id, w.act); if (v) add(`${w.act}/${v}`, `${m.id}/${a.id}`) }
    for (const s of [...a.steps, m.converge]) if (s.do === 'talk') { const act = actAfterSay(s.say); const v = act && actVariant(m.id, act); if (v) add(`${act}/${v}`, `${m.id}/${a.id}`) }
  }
  return out
}

describe('the scenes of the twelve lives have a place in the story', () => {
  it('every scene that is drawn is opened by a way', () => {
    const o = opened(); expect(variants().map(v => `${v.id}/${v.v}`).filter(k => !o.has(k))).toEqual([])
  })
  it.each(LIVES_NIGHTS.map(m => [m.id, m] as const))('%s: its first way is its scene, where that scene can be', (id, m) => {
    const way = m.approaches[0]!, o = IN_FULL_AT[`${id}/${way.id}`]!, w = wayAct(m, way.id)!
    expect(w.act).toBe(o.act); expect(wayActVariant(m, way.id, w.act)).toBe(o.v)
    const st = way.steps[w.at]!; expect(st.do === 'talk' && st.say).toBe(o.say); expect(STORY_WORDS[o.say as never]).toBeTruthy()
    // (the phone box is drawn in its own scene, and stands on the corner)
    expect(id === 'one-phone-box' ? m.place === 'corner' : actFits(w.act, placeSet(placeOfAct(m, way.id, w.at)))).toBe(true)
    // and there is always another evening, with another game
    expect(m.approaches.length).toBeGreaterThan(1); expect(wayAct(m, m.approaches[1]!.id)?.act).toBeTruthy()
  })
  it.each(LIVES_NIGHTS.map(m => [m.id, m] as const))('%s is asked by somebody who is in his life at that age', (id, m) => {
    const by = GIVEN_BY[id] ?? m.giver
    expect(giverById(by), `${id} ${by}`).toBeTruthy(); expect(giverHere(by, m.age), `${id} ${by}`).toBe(true)
  })
  it('the tin, the tickets, the drum: one cup day in its order; and the envelope after the old place', () => {
    for (const club of ['hapoel-tel-aviv', 'panathinaikos']) {
      const o = storyOrder(club).map(m => m.id), at = (id: string) => o.indexOf(id)
      expect(at('a-third-short')).toBeGreaterThan(-1); expect(at('a-third-short')).toBeLessThan(at('good-tickets')); expect(at('good-tickets')).toBeLessThan(at('two-minutes'))
      expect(at('the-new-gate')).toBeLessThan(at('under-the-board')); expect(at('their-first')).toBeLessThan(at('this-ones-on-me')); expect(at('our-own-wall')).toBeLessThan(at('seventeen-keys'))
    }
  })
  it('the old note he kept at fourteen is what his friend begins with at twenty-nine, and only if he kept it', () => {
    expect(missionById('a-third-short')!.aftermath).toContainEqual({flag: 'story:old-note'})
    const key = 'story.m.under-the-board.offer', s = {...newLife(), age: 29}
    expect(remembered(s, key)).toBe(key); expect(remembered({...s, flags: {...s.flags, 'story:old-note': true}}, key)).toBe('story.mem.under-the-board.offer.note')
  })
  it('the envelope and the club’s bad day end in one short line each', () => {
    for (const id of ['under-the-board', 'forty-seconds']) expect(STORY_WORDS[`story.s.${id}.end` as never]!.length).toBeLessThan(60)
  })
})

