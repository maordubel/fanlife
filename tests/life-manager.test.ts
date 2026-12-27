/** LIFE · Legends Manager at the café's counter (rule life-manager-at-the-cafe): the site's own game, one line of it kept in his life. */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {isOpen, tableOf} from '@/lib/life/hood/cafe'
import {MANAGER_FLAG, managerLine, managerOf, managerSay} from '@/lib/life/hood/managerTable'
import {rounds} from '@/lib/life/hood/clubRounds'
import {hoodWord} from '@/lib/life/hood/words'
import {seatCareer, seatLine} from '@/lib/legends/seat'
import type {HoodThings} from '@/lib/life/hood/things'
import type {Eligibility} from '@/lib/legends/catalog'
import {readiness} from '@/lib/legends/readiness'
import ready from '@/lib/legends/ready.json'
import seat from '@/messages/legends/seat.json'

const row = (mine: boolean) => ({club: mine ? 'me' : 'x', name: '', p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, gd: 0, pts: 0, form: [], mine})
const things = (manager: boolean) => ({crest: null, kits: [], cards: [], shelf: {men: [], polls: [], legends: false, manager, rumble: false, shirts: false, lineups: [], clips: [], club: 'x', version: '1'}}) as unknown as HoodThings

describe('the line the café keeps', () => {
  it('is written by the game and read back whole', () => {
    const line = managerLine(seatLine({season: 2, played: 5, rounds: 14, phase: 'season', table: [row(false), row(false), row(true), row(false)], history: [{champion: true}, {champion: false}]} as never))
    expect(line).toBe('2|5|14|3|4|1'); expect(managerOf({[MANAGER_FLAG]: line})).toEqual({season: 2, round: 5, rounds: 14, place: 3, of: 4, titles: 1})
  })
  it('says no place before a ball is kicked', () => { expect(seatLine({season: 1, played: 0, rounds: 14, phase: 'draft', table: [row(true)], history: []} as never).place).toBe(0) })
  it('keeps nothing that is not six small whole numbers', () => {
    for (const d of [null, 'x', {}, {season: 0, round: 0, rounds: 0, place: 0, of: 0, titles: 0}, {season: 1, round: 1, rounds: 14, place: 9, of: 8, titles: 0}, {season: 1.5, round: 1, rounds: 14, place: 1, of: 8, titles: 0}, {season: '1', round: 1, rounds: 14, place: 1, of: 8, titles: 0}]) expect(managerLine(d)).toBeNull()
    expect(managerOf({[MANAGER_FLAG]: 'junk'})).toBeNull()
  })
  it('the friend has a line for every standing', () => {
    const r = (place: number, titles = 0) => ({season: 1, round: 3, rounds: 14, place, of: 8, titles})
    const said = [managerSay(null), managerSay(r(0)), managerSay(r(0, 1)), managerSay(r(1)), managerSay(r(3)), managerSay(r(8))]
    expect(new Set(said).size).toBe(6); for (const k of said) expect(hoodWord(k)).not.toBe(k)
  })
})
describe('a club proven once is not drafted again on every cold server', () => {
  it('the baked list only skips the drafts: whatever else is wrong still closes the club', () => {
    const e = {cards: [], excluded: {}} as unknown as Eligibility
    expect(readiness('x', 'X', e, 24, true).verdict).toBe('NOT_READY'); expect(Object.values(ready).every(d => /^[0-9a-f]{16}$/.test(d))).toBe(true)
  })
})
describe('the door', () => {
  it('is the counter from twelve, only while the game is open', () => {
    for (const [open, age, want] of [[true, 12, true], [true, 11, false], [false, 30, false]] as const) expect(isOpen(tableOf(things(open), 'x', 2000, 's', age), 'manager', false), `${open} ${age}`).toBe(want)
    expect(rounds(things(true), 'x', 2000, 'first-touch', null, 's', 30).some(r => r.kind === 'manager')).toBe(false)
  })
  it('opens his own club’s running career, the last one he sat in', () => {
    const c = (id: string, club: string, status: string, enteredAt?: string) => ({id, club, status, createdAt: '2026-01-01', ...(enteredAt ? {enteredAt} : {})})
    expect(seatCareer([c('a', 'x', 'active'), c('b', 'x', 'active', '2026-02-01'), c('c', 'x', 'archived', '2026-03-01'), c('d', 'y', 'active', '2026-04-01')], 'x')?.id).toBe('b')
    expect(seatCareer([c('d', 'y', 'active')], 'x')).toBeNull()
  })
  it('every word of the chair is in the three languages, and the frame hears only its own page', () => {
    for (const l of ['he', 'el'] as const) expect(Object.keys(seat[l])).toEqual(Object.keys(seat.en))
    const src = readFileSync('components/clubs/life/hood/ClubBreak.tsx', 'utf8'), at = src.slice(src.indexOf('function Manager('))
    expect(at).toMatch(/e\.origin!==location\.origin\|\|!frame\.current\|\|e\.source!==frame\.current\.contentWindow/); expect(at).toMatch(/e\.data\.ticket!==ticket/)
  })
})
