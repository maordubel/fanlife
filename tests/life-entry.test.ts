/**
 * LIFE · the entry screen (/life): the choice made there is handed to the club's game once, only to that club, and not
 * after it has gone stale; every word the screen shows exists in English and in both translations.
 */
import {readFileSync} from 'node:fs'
import {beforeEach, describe, expect, it} from 'vitest'
import {putEntry, takeEntry} from '@/lib/life/entry'
import {HOOD_WORDS} from '@/lib/life/hood/words'

const mem = new Map<string, string>()
beforeEach(() => { mem.clear(); (globalThis as {window?: unknown}).window = {sessionStorage: {getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, v) }, removeItem: (k: string) => { mem.delete(k) }}} })

describe('LIFE entry handoff', () => {
  it('is taken once, by the club it names', () => {
    putEntry({club: 'panathinaikos', go: 'new', name: 'Niko'})
    expect(takeEntry('hapoel-tel-aviv')).toBeNull()
    putEntry({club: 'panathinaikos', go: 'new', name: 'Niko'})
    expect(takeEntry('panathinaikos')).toMatchObject({club: 'panathinaikos', go: 'new', name: 'Niko'})
    expect(takeEntry('panathinaikos')).toBeNull()
  })
  it('goes stale after two minutes', () => {
    putEntry({club: 'hapoel-tel-aviv', go: 'continue'})
    expect(takeEntry('hapoel-tel-aviv', Date.now() + 121_000)).toBeNull()
  })
  it('every entry and loading word is in English, Hebrew and Greek', () => {
    const keys = Object.keys(HOOD_WORDS).filter(k => k.startsWith('hood.entry.') || k.startsWith('hood.lore.'))
    expect(keys.length).toBeGreaterThan(40)
    for (const l of ['he', 'el']) { const t = JSON.parse(readFileSync(`lib/life/hood/i18n/${l}.json`, 'utf8')) as Record<string, string>; for (const k of keys) expect(t[k], `${l} ${k}`).toBeTruthy() }
  })
})
