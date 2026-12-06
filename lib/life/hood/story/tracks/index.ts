/**
 * LIFE · the hood — every club's track (the directors' book, 1.12.2026): the stations as missions, their challenges, and
 * the birth year each track sets. Rule: docs/rules/life-missed-it-and-retry.md (the fail kinds), life-story-watch (the loop).
 */
import type {Mission} from '../types'
import type {Challenge} from '../challenge/table'
import {trackChallenges, trackFlag, trackMissions, stationId} from './build'
import type {Track} from './types'
import {OLYMPIACOS} from './olympiacos'
import {PETAH_TIKVA} from './hapoel-petah-tikva'
import {AEK} from './aek-athens'
import {PANATHINAIKOS} from './panathinaikos'
import {ATALANTA} from './atalanta'
import {CELTIC} from './celtic'
import {ST_PAULI} from './st-pauli'
import {PARTIZAN} from './partizan-belgrade'
import {FENERBAHCE} from './fenerbahce'
import {RAJA} from './raja-casablanca'
import {ZRINJSKI} from './zrinjski-mostar'
import {HAPOEL_TA} from './hapoel-tel-aviv'
import {wallChallenges, wallId, wallMission} from './wall'

export {trackFlag, stationId, stationAge} from './build'
export {WALLS, WALL_PLACE, wallId, wallDue, sprayedFlag, decalFlag} from './wall'
export * from './types'

export const TRACKS: readonly Track[] = [PETAH_TIKVA, AEK, PANATHINAIKOS, OLYMPIACOS, ATALANTA, CELTIC, ST_PAULI, PARTIZAN, FENERBAHCE, RAJA, ZRINJSKI, HAPOEL_TA]
export const trackOf = (club: string | null | undefined): Track | null => TRACKS.find(t => t.club === club) ?? null
/** every station of every track, as missions of the life (side missions, each open only on its own club's track) */
export const TRACK_MISSIONS: readonly Mission[] = TRACKS.flatMap(t => [...trackMissions(t), ...(wallMission(t) ? [wallMission(t)!] : [])])
export const TRACK_CHALLENGES: Readonly<Record<string, Challenge>> = Object.assign({}, ...TRACKS.map(trackChallenges), ...TRACKS.map(wallChallenges))
const OWNER = new Map(TRACKS.flatMap(t => [...t.stations.map(s => [stationId(t, s), t] as const), [wallId(t.key), t] as const]))
/** the track a mission is a station of (null: the written life) */
export const trackOfMission = (id: string): Track | null => OWNER.get(id) ?? null
/** the birth year a club's track sets (null: the club's own timeline stands) */
export const trackBorn = (club: string | null | undefined): number | null => trackOf(club)?.born ?? null
/** a new life on a club with a track: the track is open from the first day */
export const withTrack = <S extends {flags: Record<string, string | number | boolean>}>(state: S, club: string | null | undefined): S => trackOf(club) ? {...state, flags: {...state.flags, [trackFlag(club!)]: true}} : state
