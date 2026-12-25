/**
 * LIFE · the hood — THE CITY: every core club's real city round its ground (`types.ts`), and the pure reading of it: the
 * ground of a year, a landmark's look in a year, where a real place lies from the ground (compass bearing and kilometres),
 * and the way the family's street runs to the ground (`approach`). Pure; no DOM, no engine.
 */
import type {CityLandmark, CityProfile, GroundEra, LandmarkState, LatLon, Years} from './types'
import {HAPOEL_TEL_AVIV} from './hapoel-tel-aviv'
import {OLYMPIACOS} from './olympiacos'
import {PANATHINAIKOS} from './panathinaikos'
import {AEK_ATHENS} from './aek-athens'
import {ZRINJSKI_MOSTAR} from './zrinjski-mostar'
import {CELTIC} from './celtic'
import {ST_PAULI} from './st-pauli'
import {PARTIZAN_BELGRADE} from './partizan-belgrade'
import {HAPOEL_PETAH_TIKVA} from './hapoel-petah-tikva'
import {MACCABI_HAIFA} from './maccabi-haifa'
import {ATALANTA} from './atalanta'
import {RAJA_CASABLANCA} from './raja-casablanca'
import {WYDAD_CASABLANCA} from './wydad-casablanca'
import {AL_AHLY} from './al-ahly'
import {FENERBAHCE} from './fenerbahce'

export * from './types'

export const CITY_PROFILES: Readonly<Record<string, CityProfile>> = Object.fromEntries([
  HAPOEL_TEL_AVIV, OLYMPIACOS, PANATHINAIKOS, AEK_ATHENS, ZRINJSKI_MOSTAR, CELTIC, ST_PAULI, PARTIZAN_BELGRADE,
  HAPOEL_PETAH_TIKVA, MACCABI_HAIFA, ATALANTA, RAJA_CASABLANCA, WYDAD_CASABLANCA, AL_AHLY, FENERBAHCE,
].map(p => [p.club, p]))

/** the club's city, or null for a club with no profile yet (the map and the street then stay as they were) */
export const cityOf = (club: string | null | undefined): CityProfile | null => (club && CITY_PROFILES[club]) || null
/** the open water is a run away from the ground (an act may end in it); a town with no profile has none */
export const seaClose = (club: string | null | undefined): boolean => !!cityOf(club)?.water.some(x => x.kind === 'sea' && x.shore <= 1.5)

/** the year a city is read in when the street has none: today */
export const CITY_TODAY = 2026
export const inYears = (s: Years, y: number): boolean => (s.from === undefined || y >= s.from) && (s.to === undefined || y <= s.to)

/** the ground the club played at in a year (the nearest era when none covers it) */
export function groundAt(p: CityProfile, year: number | null | undefined): GroundEra {
  const y = year ?? CITY_TODAY
  return p.grounds.find(g => inYears(g, y)) ?? (y < (p.grounds[0]!.from ?? -Infinity) ? p.grounds[0]! : p.grounds[p.grounds.length - 1]!)
}
/** how a landmark looks in a year (`ruin`: what was left of it, the Old Bridge's two towers after November 1993) */
export function landmarkState(l: CityLandmark, year: number | null | undefined): LandmarkState {
  const y = year ?? CITY_TODAY
  return l.looks.find(k => inYears(k, y))?.state ?? 'gone'
}

const R_EARTH = 6371
const rad = (d: number) => d * Math.PI / 180, deg = (r: number) => r * 180 / Math.PI
/** from a to b: the initial compass bearing (degrees, 0 north, clockwise) and the distance in km */
export function bearingKm(a: LatLon, b: LatLon): {bearing: number; km: number} {
  const [la1, lo1] = a, [la2, lo2] = b, f1 = rad(la1), f2 = rad(la2), dl = rad(lo2 - lo1)
  const y = Math.sin(dl) * Math.cos(f2), x = Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(dl)
  const h = Math.sin((f2 - f1) / 2) ** 2 + Math.cos(f1) * Math.cos(f2) * Math.sin(dl / 2) ** 2
  return {bearing: (deg(Math.atan2(y, x)) + 360) % 360, km: 2 * R_EARTH * Math.asin(Math.min(1, Math.sqrt(h)))}
}
/** the way the family's street runs: the compass bearing from home to the ground of that year */
export const approach = (p: CityProfile, year: number | null | undefined): number => bearingKm(p.home.at, groundAt(p, year).at).bearing

/**
 * A compass bearing as the street sees it: degrees clockwise from straight up the street toward the ground (−z in the
 * world, up the map). 0 is beyond the ground, 90 to the right (+x), 180 behind home, −90 to the left.
 */
export const relBearing = (bearing: number, appr: number): number => ((bearing - appr + 540) % 360) - 180
/** the unit world direction of a street-relative bearing */
export const relDir = (rel: number): {x: number; z: number} => ({x: Math.sin(rad(rel)), z: -Math.cos(rad(rel))})
/** the city's calls (ship horn, tram, bells, gulls) heard in a year */
export const callsAt = (p: CityProfile, year: number | null | undefined) => p.sound.calls.filter(c => inYears(c, year ?? CITY_TODAY)).map(c => c.kind)
