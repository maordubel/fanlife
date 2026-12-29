/**
 * LIFE · THE GREAT NIGHTS (story/drama/great.ts, lib/clubs/life/great.ts): only the archive's own documented rows, never a
 * night after the story year or before he is six (so never before his birth), every drama worded, two ways always open,
 * the names of the morning after only the archive's, and a presence that is never raised.
 */
import {beforeAll, describe, expect, it} from 'vitest'
import {loadClub} from '@/lib/clubs/resolver'
import {rushView} from '@/lib/clubs/life/rush'
import {lifeThings} from '@/lib/clubs/life/things'
import {greatRows, lifeBorn} from '@/lib/clubs/life/great'
import {dramaChoose, dramaKeys, openChoices} from '@/lib/life/hood/story/drama'
import {
  GREAT_FIRST_AGE, GREAT_WATCH, greatRowsOf, greatToWire, GREAT_WAY, PRESENCE_RANK, afterAct, greatAt, greatKey, greatNights, greatWatch, STORY_AGES, heroesOf, memoryDrama, morningDrama, nightDrama, nightId, walkLine,
  type GreatRow, type Built,
} from '@/lib/life/hood/story/drama/great'
import type {Presence} from '@/lib/life/hood/story/drama/types'
import {ACTS} from '@/lib/life/hood/story/script/types'
import {applyEffects, MISSIONS, newLife} from '@/lib/life/hood/story/director'
import type {ArchiveRef} from '@/lib/life/universal/types'

const CLUBS = ['olympiacos', 'celtic', 'aek-athens', 'hapoel-tel-aviv'] as const
type Club = {rows: GreatRow[]; born: number | null; anchors: Map<string, ArchiveRef>; bytes: number}
const data: Record<string, Club> = {}
const life = (o: Partial<ReturnType<typeof newLife>> = {}) => ({...newLife(), ...o})
/** the four lives a night can be lived in: a boy with Dad, a teenager with his mate, a man with his other half, a father */
const LIVES = (age: number) => [
  life({age, money: 0}), life({age, money: 20, bonds: {mate: 2}}),
  life({age, money: 20, flags: {'love:with': true, 'love:status': 'partner'}}),
  life({age, money: 20, flags: {'love:with': true, 'love:kids': 'own', 'story:parent': true}}),
]
const wordsComplete = (b: Built) => { for (const k of dramaKeys(b.drama)) expect(b.words[k], `${b.drama.id} ${k}`).toBeTruthy() }

beforeAll(async () => {
  for (const id of CLUBS) {
    const c = await loadClub(id), t = lifeThings(c!.data), rows = greatRowsOf(t.great)
    // the wire the page sends reads back into exactly the rows the server chose
    expect(rows).toEqual(greatRows(c!.data, lifeBorn(id)))
    expect(greatRowsOf(greatToWire(rows))).toEqual(rows)
    data[id] = {rows, born: lifeBorn(id), anchors: new Map(rushView(c!.data).anchors.map(a => [a.factId, a])), bytes: JSON.stringify(t.great ?? []).length}
  }
  // eslint-disable-next-line no-console
  console.log('great nights per club', Object.fromEntries(CLUBS.map(id => [id, {born: data[id]!.born, nights: data[id]!.rows.length, bytes: data[id]!.bytes}])))
}, 240000)

describe.each(CLUBS)('the great nights of %s', id => {
  it('come only from the archive\'s approved, dated, sourced rows, printed as recorded', () => {
    const {rows, anchors} = data[id]!
    expect(rows.length).toBeGreaterThan(0)
    for (const r of rows) {
      const a = anchors.get(r.night.factId)
      expect(a, r.night.factId).toBeTruthy()
      expect(r.night.title).toBe(a!.title); expect(r.night.on).toBe(a!.on); expect(r.night.hint).toBe(a!.hint)
      expect(r.night.precision).toBe('day'); expect(r.night.sources.length).toBe(1)
      expect(a!.sources).toContainEqual(r.night.sources[0])
      // a great night is a win, as the row (or the club's own match record of that day) says
      if (r.night.match) expect(r.night.match.result, r.night.title).toBe('won')
      // the names of the night are the record's own and complete: every one of the club's goals, or all eleven
      const d = r.night.match?.detail
      if (d?.scorers.length) expect(d.scorers.length).toBe(r.night.match!.us === 'home' ? r.night.match!.homeGoals : r.night.match!.awayGoals)
      if (d && !d.scorers.length) expect(d.lineup.length).toBe(11)
    }
  })
  it('are one a year and small enough to hand to the browser (under 15 KB)', () => {
    const {rows, bytes} = data[id]!
    expect(new Set(rows.map(r => r.night.year)).size).toBe(rows.length)
    expect(bytes).toBeLessThan(15000)
  })
  it('are told in their own year wherever the story stops in it, and none of them is lost to a year it steps over', () => {
    expect([...STORY_AGES]).toEqual([...new Set(MISSIONS.filter(m => m.kind === 'main').map(m => m.age))].sort((a, b) => a - b))
    const {rows, born} = data[id]!, seen = new Set([...STORY_AGES].flatMap(age => greatNights(rows, born, age).map(greatKey)))
    expect(rows.filter(r => r.night.year <= born! + 50 && !seen.has(greatKey(r))).map(greatKey)).toEqual([])
  })
  it('are never after the story year and never before he is six (never before birth)', () => {
    const {rows, born} = data[id]!
    expect(born).not.toBeNull()
    for (const r of rows) expect(r.night.year).toBeGreaterThanOrEqual(born! + GREAT_FIRST_AGE)
    for (let age = 6; age <= 48; age++) for (const r of greatNights(rows, born, age)) {
      expect(r.night.year).toBeLessThanOrEqual(born! + age); expect(r.night.year).toBeGreaterThan(born!)
      expect(r.night.year).toBeGreaterThanOrEqual(born! + age - (STORY_AGES.has(age - 1) ? 0 : 1))
    }
    expect(greatNights(rows, null, 30)).toEqual([])
    // the street offers no build-up for a night still to come
    for (let age = 6; age <= 48; age++) for (const s of LIVES(age)) {
      const g = greatAt({rows, born, place: 'home', state: s})
      if (g) expect(g.row.night.year).toBeLessThanOrEqual(born! + age)
    }
  })
  it('every drama is worded, sourced, its acts exist and two ways are always open', () => {
    const {rows, born} = data[id]!
    for (const r of rows) {
      const age = r.night.year - born!
      for (const s of LIVES(age)) {
        const n = nightDrama(r, s, 'home'); wordsComplete(n)
        expect(n.drama.origin).toContain(`archive:${r.night.factId}`)
        expect(openChoices(n.drama, {...s, money: 0}).length).toBeGreaterThanOrEqual(2)
        for (const c of n.drama.choices) { expect(c.presence).toBeTruthy(); if (c.act) expect(ACTS as readonly string[]).toContain(c.act) }
        const m = morningDrama(r, s, 'kiosk'); wordsComplete(m)
        expect(openChoices(m.drama, {...s, money: 0}).length).toBeGreaterThanOrEqual(2)
        for (const p of ['inside', 'late', 'outside', 'radio'] as const) {
          const mem = memoryDrama(r, {...s, age: age + 12, flags: {...s.flags, [`pres:${nightId(greatKey(r))}`]: p}}, 'ground')!
          wordsComplete(mem)
          for (const c of mem.drama.choices) { expect(c.presence, 'a memory never sets a presence').toBeUndefined(); if (c.act) expect(ACTS as readonly string[]).toContain(c.act) }
        }
      }
    }
  })
  it('the morning after names only the men the archive records for that match, or nobody', () => {
    const {rows, born} = data[id]!
    for (const r of rows) {
      const h = heroesOf(r.night), d = r.night.match?.detail, s = life({age: r.night.year - born!, money: 5})
      const own = new Set([...(d?.scorers.map(x => x.name) ?? []), ...(d?.lineup ?? [])])
      for (const n of h.names) expect(own.has(n), n).toBe(true)
      const text = Object.values(morningDrama(r, s, 'corner').words).join(' ')
      // a tie lost over the two legs is told as one, whoever scored that night
      if (r.out) { expect(text).toContain('Still out'); continue }
      if (!h.names.length) expect(text).toContain('Nobody on this street slept')
      for (const n of h.names) expect(text).toContain(n)
    }
  })
})

describe('a presence is never upgraded', () => {
  const ranks = (p: unknown) => PRESENCE_RANK[p as Presence]
  it('the act can only lower what the choice was', () => {
    for (const was of Object.keys(PRESENCE_RANK) as Presence[]) for (const ch of ['in', 'bus', 'radio', 'outside', 'in!short', 'bus!short']) for (const tier of ['clean', 'scrappy', 'missed', undefined]) for (const act of ['ticket-desk', 'drum-tempo', null])
      expect(ranks(afterAct(ch, tier, was, act))).toBeLessThanOrEqual(ranks(was))
    expect(afterAct('in', 'missed', 'inside', 'ticket-desk')).toBe('outside')
    expect(afterAct('bus', 'missed', 'late')).toBe('radio')
    expect(afterAct('in', 'missed', 'inside', 'drum-tempo')).toBe('inside')
  })
  it('a whole night lived: the choice, the act, the watch beat, the morning after, and years later the truth', async () => {
    const {rows, born} = data['olympiacos']!
    const r = rows[Math.floor(rows.length / 2)]!, age = r.night.year - born!
    let st = life({age, money: 0, week: 3, day: 2})
    const g = greatAt({rows, born, place: 'home', state: st})!
    expect(g.kind).toBe('night')
    st = applyEffects(st, g.drama.openFx).state
    // no money: the ticket is offered as its short, the radio at home
    const o = dramaChoose(g.drama, 'in', true, st)!
    st = applyEffects(st, o.fx).state
    const k = greatKey(g.row)
    expect(st.flags[`pres:${nightId(k)}`]).toBe('radio')
    expect(st.flags[GREAT_WATCH]).toBe(k)
    // one a day, and nothing new while the watch beat is waiting
    expect(greatAt({rows, born, place: 'kiosk', state: st})).toBeNull()
    const w = greatWatch(rows, st.flags)!
    expect(w.night?.factId).toBe(g.row.night.factId)
    st = applyEffects(st, w.fx).state
    expect(st.flags[`pres:${nightId(k)}`]).toBe('radio')
    // the morning after, on another day
    st = {...st, day: 3}
    const am = greatAt({rows, born, place: 'kiosk', state: st})!
    expect(am.kind).toBe('morning')
    st = applyEffects(st, dramaChoose(am.drama, 'tell', false, st)!.fx).state
    // years later he tells it as it was: the radio, never the stand
    st = {...st, age: age + 10, week: 600, day: 1}
    const mem = greatAt({rows, born, place: 'ground', state: st})!
    expect(mem.kind).toBe('memory')
    const said = mem.words[`dr.${mem.drama.id}.c.true.l0`]!
    expect(said).toContain('radio'); expect(said).not.toContain('I was inside')
  })
  it('a ticket desk missed is a night outside, kept as it was', () => {
    const {rows, born} = data['celtic']!
    const r = rows[0]!, st0 = life({age: r.night.year - born!, money: 0})
    const n = nightDrama(r, st0, 'home'), k = greatKey(r)
    expect(n.drama.choices.find(c => c.id === 'in')!.act).toBe('ticket-desk')
    let st = applyEffects(st0, dramaChoose(n.drama, 'in', false, st0)!.fx).state
    expect(st.flags[`pres:${nightId(k)}`]).toBe('inside')
    st = {...st, flags: {...st.flags, [`dr:${nightId(k)}:act`]: 'missed'}}
    st = applyEffects(st, greatWatch(rows, st.flags)!.fx).state
    expect(st.flags[`pres:${nightId(k)}`]).toBe('outside')
  })
})

describe('the way there is the hood\'s own walk', () => {
  it('home → the street → the transport → the gate → the stand, in place ids; a street is named only when the district gives it', () => {
    expect(GREAT_WAY.bus).toEqual(['home', 'corner', 'station', 'ground'])
    for (const w of Object.values(GREAT_WAY)) expect(w[0]).toBe('home')
    expect(walkLine(GREAT_WAY.bus)).not.toMatch(/ on [A-Z]/)
    expect(walkLine(GREAT_WAY.bus, 'Test Street')).toContain('Your door on Test Street')
  })
})
