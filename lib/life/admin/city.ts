import 'server-only'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {QUARTERS} from '@/lib/life/hood/district/quarters'

/**
 * The city method (rule life-city-method): Tel Aviv (Hapoel) and Athens (Panathinaikos) are the pilots; once both are
 * final, every club's map is made the same way. What the admin's LIFE desk shows about each district file.
 */
export const CITY_PILOTS = ['hapoel-tel-aviv', 'panathinaikos'] as const

/** Athens' quarters (rule life-athens-map), as the desk's own rows after the two pilots' districts */
export const ATHENS_FILES = QUARTERS.map(q => `athens/${q.id}`)

export type CityFacts = {club: string; name: string; fetched: string | null; licence: string | null; streets: number; buildings: number
  estimated: number; signals: number; rooms: number; stops: number; trees: number}

export async function cityFacts(club: string): Promise<CityFacts | null> {
  if (!/^(athens\/)?[a-z0-9-]+$/.test(club)) return null
  try {
    const d = JSON.parse(await readFile(join(process.cwd(), 'public', 'life', 'city', `${club}.json`), 'utf8')) as {name?: string; fetched?: string; licence?: string; streets?: unknown[]; buildings?: {hm?: string}[]; signals?: unknown[]; rooms?: unknown[]; bus?: {stops?: unknown[]} | null; trees?: unknown[]}
    const b = d.buildings ?? []
    return {club, name: d.name ?? club, fetched: d.fetched ?? null, licence: d.licence ?? null, streets: d.streets?.length ?? 0, buildings: b.length,
      estimated: b.filter(x => !x.hm || /fallback|quarter|guess|default/i.test(x.hm)).length, signals: d.signals?.length ?? 0, rooms: d.rooms?.length ?? 0,
      stops: d.bus?.stops?.length ?? 0, trees: d.trees?.length ?? 0}
  } catch { return null }
}
