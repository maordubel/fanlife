import 'server-only'
import {AWAY_FILES} from '../away-files'
import type {ClubAwayData} from '@/lib/away-days/club'
import {awayDaysMaster} from '@/lib/away-days/data'
import {hash, type RoadBook} from '@/lib/life/hood/clubRounds'

/**
 * The café's board of the roads (LIFE, wave 6): the nights the club really played abroad, from the same records Away Days
 * stands on: UEFA's own list for most clubs, the reviewed away-days master for the one it was built for. Only grounds on
 * the board's map, no score, one row a ground (its first night), and at most as many as a life can play through.
 */
const ON_MAP = (lat: number, lng: number) => lat > 33 && lat < 66 && lng > -11 && lng < 44
const MASTER_CLUB = 'hapoel-tel-aviv', MOST = 60
export function roadBook(id: string): RoadBook | null {
  const seen = new Set<string>(), list: RoadBook['list'] = []
  const add = (ground: string, r: RoadBook['list'][number]) => { if (!seen.has(ground) && ON_MAP(r.lat, r.lng)) { seen.add(ground); list.push(r) } }
  let from: RoadBook['from'] | null = null
  if (id === MASTER_CLUB) {
    const by = new Map(awayDaysMaster.venues.map(v => [v.id, v])), o = by.get(awayDaysMaster.origin.venueId); if (!o) return null; from = {lat: o.latitude, lng: o.longitude}
    for (const v of [...awayDaysMaster.visits].sort((a, b) => a.playedOn.localeCompare(b.playedOn))) { const g = by.get(v.venueId); if (g?.cityLatin && v.opponentLatin) add(g.id, {id: v.id, y: +v.playedOn.slice(0, 4), vs: v.opponentLatin, city: g.cityLatin, lat: +g.latitude.toFixed(2), lng: +g.longitude.toFixed(2), h: [v.opponentHe, g.cityHe]}) }
  } else {
    const d = (AWAY_FILES as unknown as Record<string, ClubAwayData>)[id]; if (!d) return null
    const by = new Map(d.stadiums.map(s => [s.id, s])), o = by.get(d.origin); if (!o) return null; from = {lat: o.lat, lng: o.lng}
    for (const v of [...d.visits].sort((a, b) => a.playedOn.localeCompare(b.playedOn))) { const g = v.physicallyAbroad ? by.get(v.venueId) : null; if (g?.city) add(g.city, {id: v.id, y: +v.playedOn.slice(0, 4), vs: v.opponent, city: g.city, lat: +g.lat.toFixed(2), lng: +g.lng.toFixed(2)}) }
  }
  if (list.length < 5) return null
  return {from, list: list.length <= MOST ? list : [...list].sort((a, b) => hash(id + a.id) - hash(id + b.id)).slice(0, MOST).sort((a, b) => a.y - b.y)}
}
