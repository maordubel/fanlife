/**
 * LIFE · THE TWO ATHENS RIVALS' OWN GROUNDS: which one, in which years, and where its people are (measures and their sources:
 * docs/life/athens-rivals-reference.md). A year a ground did not stand in the way it is modelled has no ground here. Pure.
 */
import type {Stretch} from '../away/slots'
import GOUMAS from '../goumas/plan.json'
import GOUMAS_ROWS from '../goumas/rows.json'
import KARAISKAKIS from '../karaiskakis/plan.json'
import KARAISKAKIS_ROWS from '../karaiskakis/rows.json'
import {measuredRows, type MeasuredOwn, type MeasuredRow, type MeasuredView} from '../measured'

export type RivalId = 'goumas' | 'karaiskakis'
export type RivalSpec = {id: RivalId; club: string; /** first and last year it stood as modelled */ from: number; to: number; /** the first year of numbered seats */ seats: number; own: MeasuredOwn; rows: readonly MeasuredRow[]; /** its crowd's two colours, on an away night */ colours: readonly [string, string]}
export const RIVALS: Readonly<Record<RivalId, RivalSpec>> = {
  // the Skepasti opened on 7 October 1979; the last match was on 3 May 2003; numbered seats from 1998
  goumas: {id: 'goumas', club: 'aek-athens', from: 1979, to: 2003, seats: 1998, own: GOUMAS.own, rows: GOUMAS_ROWS.stretches as unknown as MeasuredRow[], colours: ['#f2b705', '#15130f']},
  // handed over on 30 June 2004. The ground before it, with its track and the sea behind it, is another ground
  karaiskakis: {id: 'karaiskakis', club: 'olympiacos', from: 2004, to: Infinity, seats: 2004, own: KARAISKAKIS.own, rows: KARAISKAKIS_ROWS.stretches as unknown as MeasuredRow[], colours: ['#c8102e', '#ffffff']},
}
/** the modelled ground of a club, whatever the year */
export const rivalGround = (club: string | null | undefined): RivalId | null => Object.values(RIVALS).find(r => r.club === club)?.id ?? null
/** does it stand, as modelled, in that year */
export const rivalStands = (id: RivalId, year: number): boolean => year >= RIVALS[id].from && year <= RIVALS[id].to
export const rivalRows = (id: RivalId, view: MeasuredView, year: number, lite: boolean): Stretch[] =>
  measuredRows(RIVALS[id].own, RIVALS[id].rows, view, {lite, seated: year >= RIVALS[id].seats, visitors: null, seed: year})

/** the days each stood as modelled, and the seasons AEK's was closed for works (its matches were at the Olympic Stadium) */
const DAYS: Readonly<Record<RivalId, {from: string; to: string; shut?: readonly [string, string]}>> = {
  goumas: {from: '1979-10-07', to: '2003-05-03', shut: ['1985-07-01', '1987-06-30']}, karaiskakis: {from: '2004-06-30', to: '9999-12-31'},
}
const AT: readonly [RegExp, RivalId][] = [[/^(aek|aek athens|aek athens fc)$/i, 'goumas'], [/^(olympiacos|olympiakos|olympiacos (cfp|fc|piraeus))$/i, 'karaiskakis']]
/** the real ground of an away night, by the home side's name in the record and its day; null keeps the three away grounds */
export function rivalNight(homeSide: string, on: string | null | undefined): RivalId | null {
  const id = AT.find(([re]) => re.test(homeSide.trim()))?.[1]
  if (!id || !on || !/^\d{4}-\d{2}-\d{2}/.test(on)) return null
  const d = DAYS[id], day = on.slice(0, 10)
  return day < d.from || day > d.to || (d.shut && day >= d.shut[0] && day <= d.shut[1]) ? null : id
}
