/**
 * Every club gets THE WORKER's conversations that are not Hapoel's alone, with its own names, and meets its own players
 * (owner, 17.12.2026). Rule: docs/rules/life-restoration-cast.md.
 */
import {describe, expect, it} from 'vitest'
import {DATA} from '@/lib/life/hood/story/drama/worker-talks.gen'
import {CLUB_COLOUR, fillPorted, setWorker, workerFor} from '@/lib/life/hood/story/drama/worker'
import {playerMeet} from '@/lib/life/hood/story/drama/players'
import type {CardThing} from '@/lib/life/hood/things'

const HTA_ONLY = /Hapoel|Bloomfield|Ussishkin|Basa|Jaffa|Tel Aviv|Maccabi|shekel|Hebrew|IDF|Yad Eliyahu|Menora/i
const names: Record<string, string> = {hero: 'Ally', dad: 'Jim', mum: 'Mary', mate: 'Davie', kiosk: 'Rab', neighbour: 'Senga', amit: 'Iain', efi: 'Kenny', keren: 'Claire'}

describe('THE WORKER on every club', () => {
  const ported = DATA.ported ?? {}
  it('a large share of the graph is portable, and every ported line fills without a hole or a Hapoel word', () => {
    const port = Object.values(DATA.talks).filter(t => t.port).length
    expect(port).toBeGreaterThan(600)
    for (const [k, t] of Object.entries(ported)) {
      const out = fillPorted(t, w => names[w] ?? '', 'celtic')
      expect(out, k).not.toMatch(/\{\w+\}/)
      expect(out, k).not.toMatch(HTA_ONLY)
    }
  })
  it('the words of a portable talk carry nothing of Hapoel once filled', () => {
    for (const [conv, t] of Object.entries(DATA.talks)) {
      if (!t.port) continue
      for (const k of Object.keys(DATA.words).filter(w => w.startsWith(`wk.${conv}.`))) {
        const v = ported[k] ? fillPorted(ported[k]!, w => names[w] ?? '', 'aek-athens') : DATA.words[k]!
        expect(v, k).not.toMatch(HTA_ONLY)
      }
    }
  })
  it('every club has its colour word', () => { for (const c of ['celtic', 'aek-athens', 'panathinaikos', 'olympiacos', 'st-pauli', 'atalanta', 'fenerbahce']) expect(CLUB_COLOUR[c]).toBeTruthy() })
  it('a Celtic walk opens THE WORKER’s people, and never a Hapoel-only talk', () => {
    setWorker(DATA)
    let opened = 0
    for (const giver of ['dad', 'mate', 'amit', 'efi', 'at:corner', 'at:home', 'at:kiosk']) for (const age of [8, 12, 16, 20, 30]) {
      const w = workerFor({who: giver, club: 'celtic', state: {age, flags: {}, money: 500, keeps: [], bonds: {}, done: [], week: 1, day: 1} as never})
      if (!w) continue
      opened++
      expect(DATA.talks[w.conv]!.port).toBe(true)
    }
    expect(opened).toBeGreaterThan(5)
  })
})

describe('chance meetings with the club’s own players', () => {
  const cards: CardThing[] = [
    {id: 'c1', code: 'A1', name: 'Kenny Player', from: 1970, to: 1977, src: '/s/c1.webp', kit: '', era: '70s'} as CardThing,
    {id: 'c2', code: 'A2', name: 'Henrik Player', from: 1997, to: 2004, src: '/s/c2.webp', kit: '', era: '00s'} as CardThing,
  ]
  const base = (age: number, day: number) => ({age, week: 1, day, flags: {} as Record<string, unknown>})
  it('meets only men who wore the shirt that year, and leaves something real', () => {
    let found = 0
    for (let day = 1; day <= 30; day++) for (const place of ['ground', 'kiosk', 'corner'] as const) {
      const m = playerMeet({club: 'celtic', cards, born: 1990, place, state: base(10, day), have: ['c2']})
      if (!m) continue
      found++
      expect(m.drama.title).toBe('Henrik Player')
      expect(m.drama.choices.length).toBeGreaterThanOrEqual(2)
      for (const v of Object.values(m.words)) expect(v).not.toMatch(/\{player\}/)
    }
    expect(found).toBeGreaterThan(0)
  })
  it('an old player appears to a grown man, and nobody before the club’s records', () => {
    const seen = new Set<string>()
    for (let day = 1; day <= 60; day++) { const m = playerMeet({club: 'celtic', cards, born: 1955, place: 'ground', state: base(40, day), have: []}); if (m) seen.add(m.drama.title) }
    expect(seen.has('Kenny Player')).toBe(true)
    expect(playerMeet({club: 'celtic', cards, born: null, place: 'ground', state: base(10, 3), have: []})).toBeNull()
  })
  it('one meeting a day', () => {
    for (let day = 1; day <= 30; day++) {
      const m = playerMeet({club: 'celtic', cards, born: 1990, place: 'ground', state: base(10, day), have: []})
      if (!m) continue
      const flags: Record<string, unknown> = {}
      for (const f of m.drama.openFx) if ('flag' in f) flags[f.flag as string] = (f as {v?: unknown}).v ?? true
      expect(playerMeet({club: 'celtic', cards, born: 1990, place: 'kiosk', state: {...base(10, day), flags}, have: []})).toBeNull()
      return
    }
  })
})
