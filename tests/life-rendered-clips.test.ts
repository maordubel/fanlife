import {statSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {CLIPS, clipFlag, clipLine, gateClip, type ClipId} from '@/lib/life/hood/clips'
import {HOOD_WORDS} from '@/lib/life/hood/words'
import el from '@/lib/life/hood/i18n/el.json'
import he from '@/lib/life/hood/i18n/he.json'

/** rule life-rendered-clips */
const ids = Object.keys(CLIPS) as ClipId[], day = {club: 'panathinaikos', age: 24, matchday: true, still: false, flags: {}}
describe('LIFE shows a few rendered clips', () => {
  it('at most four a club, each light enough for a phone', () => {
    const per = new Map<string, number>(); for (const id of ids) per.set(CLIPS[id].club, (per.get(CLIPS[id].club) ?? 0) + 1)
    expect(Math.max(...per.values())).toBeLessThanOrEqual(4)
    for (const id of ids) for (const f of [CLIPS[id].tall, CLIPS[id].wide]) { const kb = statSync(`public${f}`).size / 1024; expect(kb, f).toBeGreaterThan(50); expect(kb / CLIPS[id].seconds, f).toBeLessThan(160) }
  })
  it('once in a life, on a matchday, for a grown man of that club, never with reduced motion', () => {
    expect(gateClip(day)).toBe('drum-ride')
    for (const o of [{club: 'hapoel-tel-aviv'}, {age: 17}, {matchday: false}, {still: true}, {flags: {[clipFlag('drum-ride')]: true}}]) expect(gateClip({...day, ...o})).toBeNull()
  })
  it('every line stands while it is said, in three languages', () => {
    for (const id of ids) for (const l of CLIPS[id].lines) {
      expect(l.to).toBeLessThanOrEqual(CLIPS[id].seconds); expect(clipLine(id, (l.at + l.to) / 2)).toBe(l.key)
      for (const book of [HOOD_WORDS, el, he] as Record<string, string>[]) expect(book[l.key], l.key).toBeTruthy()
    }
  })
})
