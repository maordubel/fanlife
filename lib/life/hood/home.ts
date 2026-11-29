/**
 * The way into the flat. The home has always been in the game as a place of its own (`lib/life/rush/flat.ts`: kitchen,
 * living room, hall, his bedroom, with six small missions written for it) and the open neighbourhood never opened its
 * door. This file decides what is waiting inside today, from the life itself, and builds the mission RUSH already plays.
 * Pure: no React, no three. The host shows it (`RushHost`) and pays what it earns.
 *
 * What is inside is read from what he lived, never picked from a list:
 *  - the morning after a night the archive dates: the paper is on the table and that night's report is cut out of it
 *    (`clipping-hunt`, standing on that very night);
 *  - a matchday: the ticket is somewhere in the flat (`ticket-hunt`), or, older, the bag for the road (`pack-bag`);
 *  - any other day of a childhood: the tin with the coins (`tin-hunt`).
 * Once a day. A grown man's flat is quiet until its own scenes are written.
 */
import {templateById} from '@/lib/life/rush/templates'
import {fitTemplate} from '@/lib/life/rush/fit'
import {readArchive} from '@/lib/life/rush/archive'
import type {ArchiveRef} from '@/lib/life/universal/types'
import {missionSpecFor, type RushDoor} from '@/lib/life/rush/call'
import type {MissionOutcome, MissionSpec} from '@/lib/life/rush/spec'

export type HomeTemplate = 'clipping-hunt' | 'ticket-hunt' | 'pack-bag' | 'tin-hunt'
export type HomeCall = {template: HomeTemplate; /** the chapter whose night is on the table (the morning after), or null */ of: string | null; night: ArchiveRef | null}
/** the flags the home writes into the story's state: the day he last went in, and the nights he cut out */
export const HOME_DAY = 'home:day', clipFlag = (mission: string) => `home:clip:${mission}`
export const homeKey = (week: number, day: number) => `w${week}d${day}`
/** pocket money a home mission pays when it goes well, and when it only just does */
export const HOME_PAY: Readonly<Record<HomeTemplate, readonly [number, number]>> = {'tin-hunt': [3, 1], 'clipping-hunt': [2, 1], 'ticket-hunt': [2, 1], 'pack-bag': [2, 1]}

const AGES: Readonly<Record<HomeTemplate, readonly [number, number]>> = {'clipping-hunt': [8, 14], 'ticket-hunt': [5, 14], 'pack-bag': [12, 20], 'tin-hunt': [6, 14]}
const fits = (t: HomeTemplate, age: number) => age >= AGES[t][0] && age <= AGES[t][1]

export function homeCall(o: {age: number; week: number; day: number; matchday: boolean; /** chapters lived, oldest first */ done: readonly string[]; nights: Readonly<Record<string, ArchiveRef>>; flags: Readonly<Record<string, unknown>>}): HomeCall | null {
  if (o.flags[HOME_DAY] === homeKey(o.week, o.day)) return null
  // the morning after: the newest lived night he has not cut out yet
  if (fits('clipping-hunt', o.age)) for (let i = o.done.length - 1; i >= 0; i--) { const id = o.done[i]!, n = o.nights[id]; if (n && n.precision === 'day' && !o.flags[clipFlag(id)]) return {template: 'clipping-hunt', of: id, night: n} }
  if (o.matchday) { const t: HomeTemplate | null = fits('ticket-hunt', o.age) ? 'ticket-hunt' : fits('pack-bag', o.age) ? 'pack-bag' : null; return t ? {template: t, of: null, night: null} : null }
  return fits('tin-hunt', o.age) ? {template: 'tin-hunt', of: null, night: null} : null
}

/** the mission RUSH plays for a call: the club's own skin and gate, the flat as it is built, the night as the archive records it */
export function homeSpec(club: {id: string; name: string; city: string; gate: string}, call: HomeCall, o: {age: number; key: string}): MissionSpec | null {
  const t = templateById(call.template)
  if (!t) return null
  const view = {clubId: club.id, name: club.name, city: club.city, ownNames: [club.name], rival: null, ground: null}
  const door: RushDoor = {fits: [fitTemplate(readArchive({...view, anchors: call.night ? [call.night] : []}), t)], view, gateLabel: club.gate}
  return missionSpecFor(door, {template: call.template, mandatory: false}, {id: call.of ?? 'home', age: o.age, ...(call.night ? {anchor: call.night} : {})}, {time: 'day', locale: 'en', playId: `home:${o.key}`})
}

/** what a visit leaves in the story's state */
export function homePaid(call: HomeCall, outcome: MissionOutcome, o: {week: number; day: number}): {money: number; flags: Record<string, string | boolean>} {
  const [good, ok] = HOME_PAY[call.template]
  return {money: outcome === 'good' ? good : outcome === 'ok' ? ok : 0, flags: {[HOME_DAY]: homeKey(o.week, o.day), ...(call.of && outcome !== 'slip' ? {[clipFlag(call.of)]: true} : {})}}
}
