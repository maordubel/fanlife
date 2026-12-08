/**
 * LIFE · the city — STORY ↔ CITY: where the screenplay or a club's own scene names a place of the city, the mission
 * points at it (the map marks it and draws the line to it; the street's horizon lights it). Data only: the components read
 * `cityBeat`, never a club or a mission by name. The story is written club-agnostic, so the list is short and honest:
 *
 *  · `zri-through-the-window` (Zrinjski's track): "There. By the bakery. Then the bridge." → Stari Most;
 *  · `away-abroad` and the R-ABROAD route ("Across the water") → the city's water: its ferries, its port, its sea;
 *  · every step that goes to the ground → the ground of that year, reached the way the street really runs (`approach`).
 */
import {cityOf} from './index'
import type {Glyph} from './types'

export type CityBeat = {/** a mission id, or one ending in `*` for every mission whose id starts so */ mission: string; club?: string
  to: {landmark: string} | {role: 'water' | 'ground'}; line: string}

export const CITY_BEATS: readonly CityBeat[] = [
  {mission: 'zri-through-the-window', club: 'zrinjski-mostar', to: {landmark: 'stari-most'}, line: 'city.beat.stari-most'},
  {mission: 'away-abroad*', to: {role: 'water'}, line: 'city.beat.water'},
  {mission: 'r-abroad-*', to: {role: 'water'}, line: 'city.beat.water'},
]

const WATER: readonly Glyph[] = ['ferry', 'cranes', 'hammerhead', 'suspension', 'lighthouse', 'archBridge']

export type BeatTarget = {landmark: string | null; ground: boolean; line: string}
/** the city place a mission points at, for this club (null: none) */
export function cityBeat(club: string | null | undefined, mission: string | null | undefined, place?: string | null): BeatTarget | null {
  const p = cityOf(club); if (!p || !mission) return null
  const b = CITY_BEATS.find(q => (!q.club || q.club === p.club) && (q.mission.endsWith('*') ? mission.startsWith(q.mission.slice(0, -1)) : q.mission === mission))
  if (b && 'landmark' in b.to) return p.landmarks.some(l => l.id === (b.to as {landmark: string}).landmark) ? {landmark: b.to.landmark, ground: false, line: b.line} : null
  if (b && 'role' in b.to && b.to.role === 'water') { const l = p.landmarks.find(q => WATER.includes(q.glyph)); return l ? {landmark: l.id, ground: false, line: b.line} : null }
  if (place === 'ground') return {landmark: null, ground: true, line: 'city.beat.ground'}
  return null
}
