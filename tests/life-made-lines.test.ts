/**
 * LIFE · LINES MADE WHILE HE PLAYS (lib/life/hood/i18n/made.ts): the great nights and the meetings with players are filled
 * from the archive, so they carry no key of their own. On a Hebrew or a Greek screen every one of them is in his language:
 * only the names the archive itself writes in Latin letters may stay. And the night is told as it was: no bus to another
 * country, no "Dad's first" the tenth time, no night older than the one he has just lived, no shoot-out told as a draw.
 */
import {afterAll, describe, expect, it} from 'vitest'
import {loadClub} from '@/lib/clubs/resolver'
import {lifeBorn, lostTie} from '@/lib/clubs/life/great'
import {lifeThings} from '@/lib/clubs/life/things'
import {trackNights} from '@/lib/clubs/life/tracks'
import {decidedOf, endedAs} from '@/lib/life/hood/decided'
import {walkHomeOf} from '@/lib/life/hood/film'
import {loadLang, setScreenLang} from '@/lib/life/hood/lang'
import heMade from '@/lib/life/hood/i18n/made.he.json'
import elMade from '@/lib/life/hood/i18n/made.el.json'
import {holes} from '@/lib/life/hood/i18n/lines'
import {newLife} from '@/lib/life/hood/story/director'
import {FAR_FARE, TRIP_AGE, farAway, greatAt, greatKey, greatRowsOf, memoryDrama, morningDrama, nightDrama, nightId, STORY_AGES, type Built, type GreatRow} from '@/lib/life/hood/story/drama/great'
import {PLAYER_MEETS} from '@/lib/life/hood/story/drama/players'

const TABLES: Record<'he' | 'el', Record<string, string>> = {he: heMade, el: elMade}
const life = (o: Partial<ReturnType<typeof newLife>>) => ({...newLife(), ...o})
const LIVES = (age: number) => [
  life({age, money: 0}), life({age, money: 20, bonds: {mate: 2}, flags: {'gn-day:z0': '1:1'}}), life({age, money: 20, flags: {'love:with': true, 'gn-day:z0': '1:1', 'gn-day:z1': '2:1'}}),
  life({age, money: 20, flags: {'love:kids': 'own', 'story:parent': true}}),
]
const all = (rows: readonly GreatRow[], born: number): Built[] => rows.flatMap(r => LIVES(r.night.year - born).flatMap(s => [
  nightDrama(r, s, 'home'),
  ...(['inside', 'late', 'outside', 'radio', 'home'] as const).flatMap(p => ['ticket-desk', 'kiosk'].flatMap(way => (['dad', 'mate', 'crew', 'alone', 'partner', 'child'] as const).flatMap(who => {
    const k = greatKey(r), was = {...s, flags: {...s.flags, [`pres:${nightId(k)}`]: p, [`gn-in:${k}`]: way, [`gn-with:${k}`]: who}}
    return [morningDrama(r, was, 'kiosk'), morningDrama(r, was, 'corner'), morningDrama(r, was, 'home'), memoryDrama(r, was, 'ground')!]
  }))),
]))
/** what the archive itself writes in Latin letters: the two sides, the men, the row's own title */
const names = (r: GreatRow) => [r.night.title, r.night.match?.home, r.night.match?.away, ...(r.night.match?.detail?.scorers.map(x => x.name) ?? []), ...(r.night.match?.detail?.lineup ?? []), ...r.night.title.split(/[\s–-]+/)].filter((x): x is string => !!x).sort((a, b) => b.length - a.length)

afterAll(() => setScreenLang('en', {}))

describe.each(['he', 'el'] as const)('the made lines in %s', lang => {
  it('hold the same holes as the English', () => {
    for (const [k, v] of Object.entries(TABLES[lang])) expect(holes(v), k).toEqual(holes(k.slice(3)))
    expect(Object.keys(TABLES[lang]).sort()).toEqual(Object.keys(TABLES[lang === 'he' ? 'el' : 'he']).sort())
  })
  it('carry every line of the four meetings with a player', () => {
    for (const t of Object.values(PLAYER_MEETS)) for (const line of [...t.lines.map(l => l[1]), ...t.choices.flatMap(c => [c[1], ...c[2].map(l => l[1]), c[3]])]) expect(TABLES[lang][`mk.${line}`], line).toBeTruthy()
  })
  it('leave no English on a great night, its morning and its memory', async () => {
    const id = lang === 'he' ? 'hapoel-tel-aviv' : 'panathinaikos', c = await loadClub(id), rows = greatRowsOf(lifeThings(c!.data).great)
    setScreenLang(lang, await loadLang(lang))
    const bad = new Set<string>()
    for (const b of all(rows, lifeBorn(id)!)) for (const text of [...Object.values(b.words), ...Object.values(b.storyWords)]) {
      const rest = names(b.row).reduce((t, n) => t.split(n).join(''), text)
      if (/[A-Za-z]{2,}/.test(rest)) bad.add(text)
    }
    setScreenLang('en', {})
    expect([...bad]).toEqual([])
  }, 120000)
})

describe('a great night is told as it was', () => {
  it('in another country there is no ticket desk, no bus and no wall; a grown man may go, and pays', async () => {
    for (const id of ['hapoel-tel-aviv', 'panathinaikos']) {
      const c = await loadClub(id), born = lifeBorn(id)!, far = greatRowsOf(lifeThings(c!.data).great).filter(farAway)
      expect(far.length, id).toBeGreaterThan(0)
      for (const r of far) for (const s of LIVES(r.night.year - born)) {
        const d = nightDrama(r, s, 'home').drama, ids = d.choices.map(x => x.id)
        expect(ids).toEqual(s.age >= TRIP_AGE ? ['radio', 'kiosk', 'trip'] : ['radio', 'kiosk'])
        const trip = d.choices.find(x => x.id === 'trip')
        if (trip) { expect(trip.needs).toEqual({money: FAR_FARE}); expect(trip.fx).toContainEqual({money: -FAR_FARE}); expect(trip.short!.presence).toBe('radio') }
      }
    }
  }, 120000)
  it('nobody announces a night of goals before it is played', async () => {
    const c = await loadClub('hapoel-tel-aviv'), born = lifeBorn('hapoel-tel-aviv')!, rows = greatRowsOf(lifeThings(c!.data).great).filter(r => r.kind === 'rout')
    expect(rows.length).toBeGreaterThan(0)
    for (const r of rows) for (const s of LIVES(r.night.year - born)) { const d = nightDrama(r, s, 'home').drama; expect([d.title, ...d.lines.map(l => l.text)].join(' ')).not.toMatch(/goals/)
      // nor on the banner of the way he picks: it is read before the match opens
      for (const c of d.choices) expect([c.label, c.note, ...c.lines.map(l => l.text), c.short?.label, c.short?.note].join(' '), c.id).not.toMatch(/goals/) }
  }, 60000)
  it('Dad does not say "I’ve waited years" twice, and the nights come in the order they were played', async () => {
    const id = 'panathinaikos', c = await loadClub(id), born = lifeBorn(id)!, rows = greatRowsOf(lifeThings(c!.data).great)
    const r = rows.find(x => !farAway(x) && x.night.year - born <= 12)!, said = (n: number) => nightDrama(r, life({age: r.night.year - born, flags: Object.fromEntries(Array.from({length: n}, (_, i) => [`gn-day:z${i}`, '1:1']))}), 'home').drama.lines[1]!.text
    expect(new Set([0, 1, 2, 3, 4, 5, 6].map(said)).size).toBe(7)
    for (let age = 8; age < 40; age++) {
      const mine = rows.filter(x => x.night.year === born + age || (!STORY_AGES.has(age - 1) /* (a year the story steps over is told a year later) */ && x.night.year === born + age - 1)); if (mine.length < 2) continue
      const first = greatAt({rows, born, place: 'home', state: life({age})})!; expect(first.row.night.on).toBe(mine[0]!.night.on)
      const late = greatAt({rows, born, place: 'ground', state: life({age, week: 40, day: 2, flags: {[`dr:${nightId(greatKey(mine[1]!))}`]: 'in', [`dr:${nightId(greatKey(mine[1]!))}-am`]: 'x', [`gn-day:${greatKey(mine[1]!)}`]: '1:1'}})})
      expect(late?.kind === 'night' ? late.row.night.on! > mine[1]!.night.on! : true).toBe(true)
    }
  }, 60000)
  it('a tie is lost the night it is lost: a first leg won knows nothing of next week', () => {
    const leg = (on: string, us: 'home' | 'away', ours: number, theirs: number) => { const h = us === 'home'; return {on, precision: 'day' as const, title: '', match: {home: h ? 'Us' : 'Them', away: h ? 'Them' : 'Us', homeGoals: h ? ours : theirs, awayGoals: h ? theirs : ours, us, result: ours > theirs ? 'won' as const : 'lost' as const}} as unknown as GreatRow['night'] }
    const won = leg('2010-08-19', 'home', 2, 0), after = leg('2010-08-26', 'away', 0, 4), before = leg('2010-08-12', 'away', 0, 4)
    expect(lostTie(won.match!, won.on!, ['Us'], [{ref: won}, {ref: after}])).toBe('later'); expect(lostTie(won.match!, won.on!, ['Us'], [{ref: before}, {ref: won}])).toBe('then')
    expect(lostTie(won.match!, won.on!, ['Us'], [{ref: won}])).toBeNull()
  })
  it('years later he names only those who were beside him: who stays in with the radio stayed in alone', async () => {
    const id = 'panathinaikos', c = await loadClub(id), born = lifeBorn(id)!, rows = greatRowsOf(lifeThings(c!.data).great)
    const told = (r: GreatRow, who: string, p: string, age: number, way = '') => { const k = greatKey(r); return memoryDrama(r, life({age: age + 12, flags: {[`pres:${nightId(k)}`]: p, [`gn-with:${k}`]: who, [`gn-age:${k}`]: age, ...(way ? {[`gn-in:${k}`]: way} : {})}}), 'ground')!.drama.choices.find(x => x.id === 'who')!.lines[0]!.text }
    for (const r of rows) for (const who of ['crew', 'mate', 'alone']) { expect(told(r, who, 'radio', 25)).toBe('Nobody. You, and the radio.'); expect(told(r, who, 'radio', 25, 'kiosk')).toMatch(/kiosk/); expect(told(r, who, 'outside', 25)).toMatch(/strangers/) }
    const far = rows.find(farAway)!, near = rows.find(r => !farAway(r))!
    expect(told(far, 'mate', 'radio', 15)).toMatch(/mate/); expect(told(near, 'mate', 'radio', 15)).toMatch(/radio/); expect(told(near, 'dad', 'radio', 9)).toMatch(/father/); expect(told(near, 'partner', 'radio', 28)).toMatch(/next room/); expect(told(near, 'crew', 'inside', 25)).toMatch(/crew/)
    // they ran for the bus together: missed or not, they were together
    expect(told(near, 'mate', 'radio', 25, 'bus')).toMatch(/mate/); expect(told(near, 'partner', 'radio', 28, 'bus')).toMatch(/other half, hoarse/); expect(told(near, 'crew', 'outside', 25, 'ticket-desk')).toMatch(/crew/)
    // … and a man alone who missed it was alone, at a shop's window
    expect(told(near, 'alone', 'radio', 40, 'bus')).toMatch(/radio/)
    { const k = greatKey(near), v = memoryDrama(near, life({age: 52, flags: {[`pres:${nightId(k)}`]: 'radio', [`gn-in:${k}`]: 'bus'}}), 'ground')!; expect(v.drama.choices.find(x => x.id === 'true')!.lines[0]!.text).toMatch(/shop radio/) }
    // nobody to name is said, never played as a game of names
    const who = (p: string, way = '') => { const k = greatKey(near); return memoryDrama(near, life({age: 37, flags: {[`pres:${nightId(k)}`]: p, [`gn-with:${k}`]: 'crew', [`gn-age:${k}`]: 25, ...(way ? {[`gn-in:${k}`]: way} : {})}}), 'ground')!.drama.choices.find(x => x.id === 'who')! }
    for (const p of ['radio', 'home', 'outside']) { expect(who(p).act, p).toBeUndefined(); expect(who(p).note, p).not.toMatch(/named/) }
    for (const x of [who('inside'), who('late', 'bus'), who('radio', 'kiosk')]) expect(x.act).toBe('who-was-there')
    // and the crew owes him nothing for a night it went without him
    const s = life({age: Math.max(20, far.night.year - born), money: 20, bonds: {mate: 2}}), radio = nightDrama(far, s, 'home').drama.choices.find(x => x.id === 'radio')!
    if (s.age <= 35) expect(radio.fx!.some(e => 'bond' in e)).toBe(false)
  }, 60000)
  it('somebody else’s shoot-out is not ours', () => {
    const level = (note: string) => ({match: {result: 'drew' as const, note}})
    expect(decidedOf(level('won 4-2 on penalties'))).toBe('won'); expect(decidedOf(level('After extra time, lost on penalties'))).toBe('lost'); expect(decidedOf(level('Sarajevo won 4-1 on penalties'))).toBeNull()
    expect(decidedOf(level('Greek Cup Final, won 4-2 on penalties'))).toBe('won'); expect(decidedOf({match: {...level('Zrinjski won 4-1 on penalties').match, us: 'home', home: 'Zrinjski Mostar', away: 'Sarajevo'}})).toBe('won')
  })
  it('a level final won on penalties is won, for the whistle, the walk home and the street', () => {
    const n = trackNights('hapoel-tel-aviv')
    for (const id of ['hta-sixteen-years', 'hta-four-days', 'hta-the-double']) {
      expect(n[id]!.match!.result, id).toBe('drew'); expect(decidedOf(n[id]), id).toBe('won'); expect(endedAs(n[id]), id).toBe('won')
      expect(walkHomeOf({lived: true, ours: 1, theirs: 1, decided: decidedOf(n[id])})).toBe('walk-home-won')
    }
    expect(decidedOf({match: {result: 'drew', note: null}, hint: 'Greek Cup final, won 4-2 on penalties after extra time'})).toBe('won')
    expect(decidedOf({match: {result: 'drew', note: null}, hint: 'League'})).toBeNull()
  })
})
