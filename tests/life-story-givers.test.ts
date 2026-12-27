/**
 * LIFE · WHO ASKS (owner, 19.12.2026, ledger question 10; rule life-story-variety).
 *
 * Holds: missions come from the whole cast, not four people. The generated map is what the generator gives today; the
 * top four ask well under 40%; every named giver asks at least one mission, of his own world, at an age he is there;
 * every giver has a want, a tic and a voice in en, he and el; and walking up to the person who asks opens his ask, whose
 * choices start the mission through the same press the street's bodies use.
 * After a change: `node --import tsx scripts/life/story/givers.ts` and commit lib/life/hood/story/givers-map.ts.
 */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {MISSIONS, newLife, nextMissions} from '@/lib/life/hood/story/director'
import '@/lib/life/hood/story/play'
import {GIVERS, STREET_GIVERS, byOf, giverHere, giverKeys, giverById} from '@/lib/life/hood/story/givers'
import {GIVEN_BY} from '@/lib/life/hood/story/givers-map'
import {assign} from '@/scripts/life/story/givers'
import {CAST_BOOK} from '@/lib/life/hood/castBook'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {HOOD_WORDS} from '@/lib/life/hood/words'
import {askFor, askScript} from '@/lib/life/hood/story/drama/ask'
import {wayAct} from '@/lib/life/hood/story/way-acts'

const he = JSON.parse(readFileSync('lib/life/hood/i18n/he.json', 'utf8')) as Record<string, string>
const el = JSON.parse(readFileSync('lib/life/hood/i18n/el.json', 'utf8')) as Record<string, string>
const en = (k: string) => STORY_WORDS[k] ?? HOOD_WORDS[k]
const street = (id: string) => (STREET_GIVERS as readonly string[]).includes(id)

describe('who asks', () => {
  it('the committed map is what the generator gives', () => {
    const {map} = assign()
    const body = Object.fromEntries(Object.entries(map).filter(([id, g]) => MISSIONS.find(m => m.id === id)!.giver !== g))
    expect(GIVEN_BY, 'run node --import tsx scripts/life/story/givers.ts').toEqual(body)
  }, 120_000)

  it('spreads across the cast: top four under 40%, every giver asks at least one', () => {
    const n = new Map<string, number>(), told = new Map<string, number>()
    // (the week's standing work is the street's four by trade, a shift is the kiosk man's to give: it is counted apart, 27.12.2026)
    for (const m of MISSIONS) { n.set(byOf(m), (n.get(byOf(m)) ?? 0) + 1); if (m.kind !== 'standing') told.set(byOf(m), (told.get(byOf(m)) ?? 0) + 1) }
    const top = [...told.values()].sort((a, b) => b - a).slice(0, 4).reduce((a, b) => a + b, 0)
    expect(top / MISSIONS.filter(m => m.kind !== 'standing').length).toBeLessThan(0.4)
    expect(n.size).toBeGreaterThanOrEqual(40)
    for (const g of GIVERS) expect(n.get(g.id) ?? 0, g.id).toBeGreaterThan(0)
    for (const id of n.keys()) expect(giverById(id), id).not.toBeNull()
  })

  it('the owner\u2019s named people ask from their own world', () => {
    const of = (id: string) => MISSIONS.filter(m => byOf(m) === id).length
    for (const id of ['asaf', 'yevgeny', 'efi', 'amit', 'barry', 'organiser']) expect(of(id), id).toBeGreaterThan(0)
    expect(giverById('asaf')!.domain).toContain('ultras')
    expect(giverById('yevgeny')!.domain).toContain('ultras')
    expect(giverById('efi')!.domain).toContain('hall')
    expect(giverById('amit')!.domain).toContain('press')
  })

  it('every cast giver is a walkable person of the cast book, there at the age he asks', () => {
    for (const g of GIVERS.filter(x => !street(x.id))) {
      const c = CAST_BOOK.find(x => x.id === g.id)
      expect(c, g.id).toBeDefined()
      expect(c!.kind, g.id).not.toBe('real')
      expect(c!.club, `${g.id} stands on every club`).toBeUndefined()
    }
    for (const m of MISSIONS) expect(giverHere(byOf(m), m.age), `${m.id} (${m.age}) asked by ${byOf(m)}`).toBe(true)
  })

  it('every giver has a want, a tic and a voice in en, he and el', () => {
    for (const g of GIVERS) for (const [part, k] of Object.entries(giverKeys(g.id))) {
      expect(en(k), `${g.id} ${part} en`).toBeTruthy()
      expect(he[k], `${g.id} ${part} he`).toBeTruthy()
      expect(el[k], `${g.id} ${part} el`).toBeTruthy()
    }
  })

  it('a giver\u2019s acts drive the way he asks for (the way-acts maps)', () => {
    let asked = 0, his = 0
    for (const m of MISSIONS) {
      const g = giverById(byOf(m)); if (!g || street(g.id)) continue
      for (const a of m.approaches) { const w = wayAct(m, a.id); if (!w) continue; asked++; if ((g.acts as readonly string[]).includes(w.act)) his++ }
    }
    expect(asked).toBeGreaterThan(0)
    expect(his, 'a cast giver plays the games of his own hands').toBeGreaterThan(0)
  })

  it('walking up to the one who asks opens his ask, and its choices start the mission', () => {
    let s = newLife()
    let found = false
    for (let age = 6; age <= 60 && !found; age++) {
      s = {...s, age}
      for (const o of nextMissions(s)) {
        const who = byOf(o.mission)
        if (street(who) || o.mission.kind === 'standing' || o.mission.prep) continue
        const d = askFor(who, s)
        if (!d) continue
        const script = askScript(d, s)
        const effects = Object.values(script.nodes).flatMap(n => (n.choices ?? []).map(c => c.effect as unknown)).filter((e): e is string => typeof e === 'string')
        expect(effects.some(e => e.startsWith(`story:accept:${o.mission.id}:`)), d.id).toBe(true)
        found = true; break
      }
    }
    expect(found).toBe(true)
  })
})
