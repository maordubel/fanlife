/**
 * LIFE · THE THREE AWAY GROUNDS, the club side: the record of each night (its venue, where one is written; its sport) put
 * beside the night, and the pure rule (`lib/life/hood/away/ground.ts`) read over them. Nothing is decided here.
 */
import type {ClubData} from '@/lib/clubs/contract'
import type {ArchiveRef} from '@/lib/life/universal/types'
import {groundPick, type AwayGround, type GroundClub, type GroundNight, type GroundPick} from '@/lib/life/hood/away/ground'
import {rushView} from './rush'
import {TRACK_FACTS, TRACK_RECORDS} from './tracks'
import {WORKER_NIGHTS} from './worker-nights'
import {bannedColour} from '@/lib/life/rush-render/colour'
import type {VoxelSkin} from '@/lib/life/universal/skin'
import {rivalColours} from './rival-colours'

/** the names the club's own ground goes by in the records, beside the one its pack records today */
const OWN_GROUNDS: Readonly<Record<string, readonly string[]>> = {
  'hapoel-tel-aviv': ['Bloomfield'], 'aek-athens': ['Nea Filadelfeia', 'Nikos Goumas'], 'panathinaikos': ['Leoforos', 'Apostolos Nikolaidis'],
  'olympiacos': ['Karaiskakis'], 'celtic': ['Celtic Park'], 'st-pauli': ['Millerntor'], 'partizan-belgrade': ['Partizan Stadium', 'Jugoslavenska Narodna Armija', 'JNA'],
  'fenerbahce': ['Saracoğlu', 'Fenerbahçe Şükrü'], 'zrinjski-mostar': ['Bijelim Brijegom'], 'hapoel-petah-tikva': ['HaMoshava'],
}

type View = ReturnType<typeof rushView>
export function groundClub(data: ClubData, view: View = rushView(data)): GroundClub {
  const id = data.identity.id
  return {id, grounds: [...(view.ground ? [view.ground] : []), ...(OWN_GROUNDS[id] ?? [])], city: data.identity.city ?? null, country: data.identity.country ?? null, names: [view.name, ...view.ownNames]}
}

/** a night with what its record says of the venue: the station's own facts, the worker's row, else the club's one match of that day */
export function groundNight(data: ClubData, mission: string, night: ArchiveRef): GroundNight {
  const w = WORKER_NIGHTS[mission], t = TRACK_RECORDS[mission]?.night, base: GroundNight = {title: night.title, hint: night.hint, on: night.on, match: night.match}
  if (w && night.factId.startsWith('worker:')) return {...base, venue: w.venue?.en ?? null, sport: w.sport}
  const said = (t as {venue?: string} | undefined)?.venue ?? TRACK_FACTS[mission]?.venue
  type Row = {on?: string; venue?: string | null; neutral?: boolean; sport?: string; round?: string | null}
  const rows = (data.matches ?? []).filter(f => f.status === 'approved' && f.confidence >= 2).map(f => f.value as unknown as Row).filter(v => v.on === night.on && (!v.sport || v.sport === 'football'))
  const venues = [...new Set(rows.map(r => r.venue).filter((x): x is string => typeof x === 'string' && !!x.trim()))]
  // a row that names only the competition ("UEFA Europa League 2023/24") may have its goals' record say which match of it this was
  const goals = (data.goals ?? []).filter(f => f.status === 'approved' && f.confidence >= 2).map(f => f.value as unknown as {on?: string; competition?: string}).filter(v => v.on === night.on)
  const stage = [...new Set([...rows.map(r => r.round), ...goals.map(g => g.competition)].filter((x): x is string => typeof x === 'string'))].join(' · ') || null
  return {...base, venue: said ?? (venues.length === 1 ? venues[0]! : null), neutral: rows.some(r => r.neutral === true), stage}
}

/** the ground of every one of a club's nights, and why (the placement table of the rule) */
export function groundPicks(data: ClubData, nights: Readonly<Record<string, ArchiveRef>>): Record<string, GroundPick> {
  const club = groundClub(data)
  return Object.fromEntries(Object.entries(nights).map(([id, n]) => [id, groundPick(club, groundNight(data, id, n), id)]))
}

export type AwayNight = {ground: AwayGround; /** the home crowd's two colours, through the club's colour policy */ rival: {p: string; s: string}}
/** what the game needs: only the nights that are played away from home */
export function awayNights(data: ClubData, skin: VoxelSkin, nights: Readonly<Record<string, ArchiveRef>>): Record<string, AwayNight> {
  const out: Record<string, AwayNight> = {}
  for (const [id, p] of Object.entries(groundPicks(data, nights))) {
    if (!p.ground || p.ground === 'home') continue
    const m = nights[id]!.match
    out[id] = {ground: p.ground, rival: rivalColours(m ? (m.us === 'home' ? m.away : m.home) : null, h => bannedColour(h, skin), skin)}
  }
  return out
}
