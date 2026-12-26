/**
 * LIFE · the café as one room (mini-games wave 6): every thing in it is a game he knows, nothing in it is later than the
 * year he has reached, and the three games that are played only there are fair, quick and true.
 */
import {existsSync, readFileSync, statSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {buzzHit, buzzPick, buzzStart, buzzStep, buzzWon, CAFE_THINGS, cuttingsOf, eraOf, FACES, hisHand, isOpen, kmOff, lineStart, peg, pinPoints, placeOf, roadsOf, roadWon, SEAT_AT, SPOTS, STOPS, stopOf, tableOf, tallyAfter, tallyOf, typeS} from '@/lib/life/hood/cafe'
import {hoodWord} from '@/lib/life/hood/words'
import {venuePlan} from '@/lib/life/hood/places/venue'
import {loadClub} from '@/lib/clubs/resolver'
import {lifeThings} from '@/lib/clubs/life/things'
import {shelfFor} from '@/lib/clubs/life/clubRounds'
import type {HoodThings} from '@/lib/life/hood/things'

const HOME: Record<string, HoodThings> = {}
const things = async (id: string): Promise<HoodThings> => (HOME[id] ??= await loadClub(id).then(c => ({...lifeThings(c!.data, 1970, 2026), shelf: shelfFor(c!.data, () => true)})))

describe('the room', () => {
  it('has a picture for each time, light enough for a phone, and the club’s own things as a mask', () => {
    for (const e of ['then', 'now']) { expect(statSync(`public/life/cafe/${e}.webp`).size).toBeLessThan(420_000); expect(existsSync(`public/life/cafe/${e}-club.webp`)).toBe(true); expect(statSync(`public/life/cafe/${e}-club.webp`).size).toBeLessThan(120_000) }
    expect(eraOf(1994)).toBe('then'); expect(eraOf(2012)).toBe('now')
  })
  it('every thing has a place in the picture, a stop to be seen from, a hand’s size on a phone and a name', () => {
    for (const k of CAFE_THINGS) {
      const [x, y, w, h] = SPOTS[k], at = STOPS[stopOf(k)]!.at; expect(stopOf(k), k).toBeGreaterThanOrEqual(0)
      // the picture is 2:1 and as high as the screen: on a phone 844 high a per cent is 16.9 px wide and 8.4 high
      expect(w * 16.88, k).toBeGreaterThanOrEqual(48); expect(h * 8.44, k).toBeGreaterThanOrEqual(48); expect(x + w).toBeLessThanOrEqual(100); expect(y + h).toBeLessThanOrEqual(100)
      expect(Math.abs(x + w / 2 - at), `${k} is before him`).toBeLessThan(11.6); expect(hoodWord(`hood.cafe.thing.${k}`)).not.toBe(`hood.cafe.thing.${k}`)
    }
    for (const f of [FACES.tv.now, FACES.tv.then, FACES.slate]) expect(f[0] + f[2]).toBeLessThan(76)
  })
  it('every seat and thing of the street’s café opens it', () => { for (const s of venuePlan('cafe', 0, 0, 1).spots.filter(q => q.shape !== 'door')) expect(SEAT_AT[s.id], s.id).toBeTruthy() })
})

describe.each(['hapoel-tel-aviv', 'panathinaikos'])('%s: what is on tonight', id => {
  it('nothing in the room is later than his year, and a grown man finds all of it', async () => {
    const t = await things(id)
    for (const year of [1986, 1996, 2006, 2016, 2024]) for (const seed of ['a', 'b', 'c']) {
      const q = tableOf(t, id, year, seed, year - 1970)
      for (const r of q.roads) expect(r.y).toBeLessThan(year); for (const c of q.cuttings) expect(c.year).toBeLessThan(year)
      if (q.goal?.kind === 'goal') expect(+q.goal.clip.day.slice(0, 4)).toBeLessThan(year); if (q.xi?.kind === 'xi') expect(+q.xi.sheet.day.slice(0, 4)).toBeLessThan(year)
      if (year >= 2016) for (const k of CAFE_THINGS) expect(isOpen(q, k, true), `${year} ${k}`).toBe(true)
    }
  }, 60000)
  it('the pins are five grounds, no two the same, on the board; the cuttings are seasons apart, shirts and nights', async () => {
    const t = await things(id), book = t.shelf!.roads!; expect(book.list.length).toBeGreaterThanOrEqual(20); expect(JSON.stringify(book).length).toBeLessThan(9000)
    for (const seed of ['a', 'b', 'c', 'd']) {
      const r = roadsOf(book, 2024, seed); expect(r).toHaveLength(5); expect(new Set(r.map(q => q.city)).size).toBe(5)
      const c = cuttingsOf(t, 2024, seed), y = c.map(q => q.year).sort((a, b) => a - b); expect(c).toHaveLength(6); y.slice(1).forEach((v, i) => expect(v - y[i]!).toBeGreaterThanOrEqual(2)); expect(c.some(q => q.shirt)).toBe(true); expect(c.some(q => q.vs)).toBe(true)
    }
  }, 60000)
})

describe('the buzzer', () => {
  const qs = Array.from({length: 7}, (_, i) => ({id: 'q' + i, prompt: 'Which man scored the first goal of the night, number ' + i + '?', options: ['a', 'b', 'c', 'd'], right: i % 4, explain: 'e'}))
  const play = (seed: number, when: number, know: number) => { const s = buzzStart(qs, seed); let n = 0; while (s.phase !== 'end' && n++ < 60000) { if (s.phase === 'ask' && s.t > typeS(s.qs[s.i]!) * when) buzzHit(s); if (s.phase === 'pick' && s.t > 0.9) buzzPick(s, (s.i * 7 + seed) % 10 < know ? s.qs[s.i]!.right : (s.qs[s.i]!.right + 1) % 4); buzzStep(s, 1 / 30) } return s }
  it('somebody who knows and is quick wins, somebody who never lifts a hand loses, and a night is short', () => {
    for (let seed = 1; seed <= 12; seed++) { const s = play(seed, 0.6, 10); expect(buzzWon(s)).toBe(true); expect(s.fast).toBe(7); expect(s.me).toBe(14) }
    let lost = 0; for (let seed = 1; seed <= 12; seed++) { const s = buzzStart(qs, seed); let t = 0; while (s.phase !== 'end' && t < 400) { buzzStep(s, 1 / 30); t += 1 / 30 } expect(s.me).toBe(0); expect(t).toBeLessThan(150); if (!buzzWon(s)) lost++ } expect(lost).toBe(12)
  })
  it('the friend is quick on some and never on all; a wrong hand gives the point away; his miss is a free answer', () => {
    const s = buzzStart(qs, 3); buzzStep(s, 1); expect(buzzHit(s)).toBe('hit'); expect(s.early).toBe(true); expect(buzzPick(s, (qs[0]!.right + 1) % 4)).toBe('wrong'); expect([s.me, s.him]).toEqual([0, 1])
    let before = 0, after = 0; for (let i = 0; i < 60; i++) { const q = buzzStart(qs, i); hisHand(q) < typeS(qs[0]!) ? before++ : after++ } expect(before).toBeGreaterThan(2); expect(after).toBeGreaterThan(before * 2)
    let free = 0; for (let seed = 0; seed < 30; seed++) { const q = buzzStart(qs, seed); while (q.phase === 'ask' || q.phase === 'his') buzzStep(q, 1 / 30); if (q.phase === 'pick') { free++; expect(q.free).toBe(true); buzzPick(q, (qs[0]!.right + 1) % 4); expect(q.him).toBe(0) } } expect(free).toBeGreaterThan(5); expect(free).toBeLessThan(22)
  })
})

describe('the cuttings and the board of the roads', () => {
  const c = [1990, 2001, 1975, 2010].map(year => ({id: 'c' + year, year, vs: 'x'}))
  it('a cutting in its gap is his; a wrong one goes to its own place, so the string is always true', () => {
    let s = lineStart(c); s = peg(s, placeOf(s, s.left[0]!)); expect(s.right).toBe(1); s = peg(s, 2); expect(s.last).toEqual({id: 'c1975', ok: false}); expect(s.hung.map(q => q.year)).toEqual([1975, 1990, 2001]); s = peg(s, 3); expect(s.right).toBe(2); expect(s.left).toHaveLength(0); expect(peg(s, 0)).toBe(s)
  })
  it('a pin is worth how near it is', () => {
    const milan = {id: 'm', y: 1970, vs: 'x', city: 'Milan', lat: 45.48, lng: 9.12}
    expect(pinPoints(kmOff(milan, {lat: 45.4, lng: 9.3}))).toBe(3); expect(pinPoints(kmOff(milan, {lat: 48.1, lng: 11.6}))).toBe(2); expect(pinPoints(kmOff(milan, {lat: 40.4, lng: -3.7}))).toBe(0); expect(roadWon(10)).toBe(true); expect(roadWon(9)).toBe(false)
  })
  it('the room keeps the evenings', () => { expect(tallyAfter('', true)).toBe('1-0'); expect(tallyAfter('1-0', false)).toBe('1-1'); expect(tallyOf('junk')).toEqual({w: 0, l: 0}) })
  it('a night is said in his language: no English title stands on a team sheet', () => {
    const src = readFileSync('components/clubs/life/hood/ClubBreak.tsx', 'utf8')
    expect(src).toMatch(/nightShown\(r\.sheet\.name\)/); expect(src).toMatch(/<small>\{clubShown\(name\)\}<\/small>/)
  })
  it('the men on a Hebrew table are written in Hebrew: the archive has their names', async () => {
    const he = JSON.parse(readFileSync('lib/life/hood/i18n/archive.he.json', 'utf8')) as Record<string, string>, men = (await things('hapoel-tel-aviv')).shelf!.men
    const latin = [...new Set(men.map(m => m.name))].filter(n => !he[`arc.${n}`]); expect(men.length).toBeGreaterThan(300); expect(latin.length, latin.join(', ')).toBeLessThanOrEqual(15)
  }, 120_000)
})
