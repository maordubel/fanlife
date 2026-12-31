/**
 * LIFE · THE TWO ATHENS RIVALS' OWN GROUNDS, AND THE OLYMPIC STADIUM THE THREE CLUBS TOOK IN TURN: which one, in which years, and where its people are (measures and their sources:
 * docs/life/athens-rivals-reference.md and docs/life/oaka-reference.md). A year a ground did not stand in the way it is modelled has no ground here. Pure.
 */
import type {Stretch} from '../away/slots'
import GOUMAS from '../goumas/plan.json'
import GOUMAS_ROWS from '../goumas/rows.json'
import KARAISKAKIS from '../karaiskakis/plan.json'
import KARAISKAKIS_ROWS from '../karaiskakis/rows.json'
import OAKA from '../oaka/plan.json'
import OAKA_ROWS from '../oaka/rows.json'
import {measuredRows, type MeasuredOwn, type MeasuredRow, type MeasuredView} from '../measured'

/** the models; the Olympic Stadium's one model is three grounds, by whose home it was that night */
export type GroundModel = 'goumas' | 'karaiskakis' | 'oaka'
export type OakaId = 'oaka-panathinaikos' | 'oaka-olympiacos' | 'oaka-aek'
export type RivalId = 'goumas' | 'karaiskakis' | OakaId
export const modelOf = (id: RivalId): GroundModel => id.startsWith('oaka') ? 'oaka' : id as GroundModel
export type RivalSpec = {id: RivalId; club: string; /** first and last year it stood as modelled */ from: number; to: number; /** the first year of numbered seats */ seats: number; /** how many metres of a row one piece of the far crowd is, where the ground is a big one */ piece?: number; own: MeasuredOwn; rows: readonly MeasuredRow[]; /** its crowd's two colours, on an away night */ colours: readonly [string, string]}
// opened in 1982 as a bare bowl under four masts, shut for the works in 2002, and since 2004 under its roof
const oaka = (id: OakaId, club: string, colours: readonly [string, string]): RivalSpec => ({id, club, from: 1982, to: Infinity, seats: 2004, piece: 7.2, own: OAKA.own, rows: OAKA_ROWS.stretches as unknown as MeasuredRow[], colours})
export const RIVALS: Readonly<Record<RivalId, RivalSpec>> = {
  // the Skepasti opened on 7 October 1979; the last match was on 3 May 2003; numbered seats from 1998
  goumas: {id: 'goumas', club: 'aek-athens', from: 1979, to: 2003, seats: 1998, own: GOUMAS.own, rows: GOUMAS_ROWS.stretches as unknown as MeasuredRow[], colours: ['#f2b705', '#15130f']},
  // handed over on 30 June 2004. The ground before it, with its track and the sea behind it, is another ground
  karaiskakis: {id: 'karaiskakis', club: 'olympiacos', from: 2004, to: Infinity, seats: 2004, own: KARAISKAKIS.own, rows: KARAISKAKIS_ROWS.stretches as unknown as MeasuredRow[], colours: ['#c8102e', '#ffffff']},
  'oaka-panathinaikos': oaka('oaka-panathinaikos', 'panathinaikos', ['#0b7a3b', '#ffffff']),
  'oaka-olympiacos': oaka('oaka-olympiacos', 'olympiacos', ['#c8102e', '#ffffff']),
  'oaka-aek': oaka('oaka-aek', 'aek-athens', ['#f2b705', '#15130f']),
}
/** the modelled ground of a club's own, whatever the year; the Olympic Stadium was nobody's own */
export const rivalGround = (club: string | null | undefined): RivalId | null => Object.values(RIVALS).find(r => r.club === club && modelOf(r.id) !== 'oaka')?.id ?? null
/** does it stand, as modelled, in that year */
export const rivalStands = (id: RivalId, year: number): boolean => year >= RIVALS[id].from && year <= RIVALS[id].to && !(modelOf(id) === 'oaka' && year === 2003)
export const rivalRows = (id: RivalId, view: MeasuredView, year: number, lite: boolean): Stretch[] =>
  measuredRows(RIVALS[id].own, RIVALS[id].rows, view, {lite, seated: year >= RIVALS[id].seats, visitors: null, seed: year, width: RIVALS[id].piece}).filter(s => !(modelOf(id) === 'oaka' && overHead(s)))
/** the first rows of the Olympic Stadium's upper tier, over his own end: its ceiling is left out where he stands (it hung across the far side), so their feet would hang in the air before him */
const overHead = (s: Stretch): boolean => Math.abs(s.x) < OAKA.own.half + 6 && s.y > 3 && s.z > -3 && s.z < 5.5

/** the days each stood as modelled and was that club's home. AEK's was closed for works for two seasons. The seasons at the
 *  Olympic Stadium are taken whole, first of July to end of June: a night moved there for once, a derby or a European one, is not in them */
const DAYS: Readonly<Record<RivalId, readonly (readonly [string, string])[]>> = {
  goumas: [['1979-10-07', '1985-06-30'], ['1987-07-01', '2003-05-03']], karaiskakis: [['2004-06-30', '9999-12-31']],
  'oaka-panathinaikos': [['1984-07-01', '1988-06-30'], ['1989-07-01', '2000-06-30'], ['2005-07-01', '2007-06-30'], ['2008-07-01', '2013-06-30'], ['2018-07-01', '2020-06-30']],
  'oaka-olympiacos': [['1984-07-01', '1989-06-30'], ['1997-07-01', '2002-06-30']], 'oaka-aek': [['1985-07-01', '1987-06-30'], ['2004-07-01', '2022-06-30']],
}
/** the seasons a club's own home was the Olympic Stadium, by the year each began: what is said of "the ground" in that year */
export const oakaYear = (club: string | null | undefined, year: number | null | undefined): boolean => typeof year === 'number' && Object.values(RIVALS).some(r => r.club === club && modelOf(r.id) === 'oaka' && DAYS[r.id].some(([from, to]) => year >= +from.slice(0, 4) && year < +to.slice(0, 4)))
const AT: readonly [RegExp, readonly RivalId[]][] = [[/^(aek|aek athens|aek athens fc)$/i, ['goumas', 'oaka-aek']], [/^(olympiacos|olympiakos|olympiacos (cfp|fc|piraeus))$/i, ['karaiskakis', 'oaka-olympiacos']], [/^(panathinaikos|panathinaikos (ac|fc|ao|athens))$/i, ['oaka-panathinaikos']]]
/** the real ground of a night, by the home side's name in the record and its day; null keeps the three away grounds (or, at home, the club's own) */
export function rivalNight(homeSide: string, on: string | null | undefined): RivalId | null {
  const ids = AT.find(([re]) => re.test(homeSide.trim()))?.[1]
  if (!ids || !on || !/^\d{4}-\d{2}-\d{2}/.test(on)) return null
  const day = on.slice(0, 10)
  return ids.find(id => DAYS[id].some(([from, to]) => day >= from && day <= to)) ?? null
}
/** a home night his club played at the Olympic Stadium, or null: at its own ground */
export const movedHome = (homeSide: string | null | undefined, on: string | null | undefined): OakaId | null => { const id = homeSide ? rivalNight(homeSide, on) : null; return id && modelOf(id) === 'oaka' ? id as OakaId : null }
