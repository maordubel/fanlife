/**
 * LIFE · the entry screen (/life): the choice made there is handed to the club's game once, only to that club, and not
 * after it has gone stale; every word the screen shows exists in English and in both translations.
 */
import {readFileSync} from 'node:fs'
import {beforeEach, describe, expect, it} from 'vitest'
import {peekSave, putEntry, readEntrySettings, sum36, takeEntry, writeEntrySettings} from '@/lib/life/entry'
import {ENTRY_WORDS} from '@/lib/life/entry-words'
import {HOOD_WORDS} from '@/lib/life/hood/words'
import {PILOTS} from '@/lib/life/lock/pilots'
import {checksum} from '@/lib/life/hood/save'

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
  it('every entry and loading word is in English, Hebrew and Greek, and the game reads the same lines', () => {
    const keys = Object.keys(ENTRY_WORDS.en)
    expect(keys.length).toBeGreaterThan(40)
    for (const k of keys) expect(HOOD_WORDS[k], k).toBe(ENTRY_WORDS.en[k])
    for (const l of ['he', 'el'] as const) { const t = JSON.parse(readFileSync(`lib/life/hood/i18n/${l}.json`, 'utf8')) as Record<string, string>; for (const k of keys) { expect(ENTRY_WORDS[l][k], `${l} ${k}`).toBeTruthy(); expect(t[k], `${l} ${k}`).toBe(ENTRY_WORDS[l][k]) } }
  })
  it('reads the saved life and the settings the game keeps, without the game', () => {
    expect(sum36('{"v":1,"name":"Niko"}')).toBe(checksum('{"v":1,"name":"Niko"}'))
    const body = JSON.stringify({v: 1, name: 'Niko', job: 'idle', story: {state: {age: 14}}})
    const ls = new Map<string, string>([['fanlife.life.hood.v1.panathinaikos', JSON.stringify({sum: checksum(body), body})], ['fanlife.life.hood.settings.v1', JSON.stringify({keys: {up: 'w'}, voices: false, sound: true})]])
    const st = {getItem: (k: string) => ls.get(k) ?? null, setItem: (k: string, v: string) => { ls.set(k, v) }}
    expect(peekSave(st, 'panathinaikos')).toEqual({name: 'Niko', age: 14})
    expect(peekSave(st, 'hapoel-tel-aviv')).toBeNull()
    writeEntrySettings(st, {...readEntrySettings(st), lang: 'el', sound: false})
    const o = JSON.parse(ls.get('fanlife.life.hood.settings.v1')!)
    expect(o).toMatchObject({keys: {up: 'w'}, voices: false, sound: false, lang: 'el'})
  })
  it('every released club says whose streets they are, and its picture is the game’s own', () => {
    for (const id of PILOTS) for (const l of ['en', 'he', 'el'] as const) expect(ENTRY_WORDS[l][`hood.entry.at.${id}`], `${id} ${l}`).toBeTruthy()
    for (const f of ['components/life/entry/LifeEntry.tsx', 'components/clubs/life/hood/HoodDoor.tsx', 'components/clubs/life/hood/Walk.tsx']) expect(readFileSync(f, 'utf8'), f).toContain('<Way era=')
  })
  it('the rail moves alone: nothing scrolls the picture', () => { expect(readFileSync('components/life/entry/LifeEntry.tsx', 'utf8')).not.toContain('scrollIntoView(') })
})
