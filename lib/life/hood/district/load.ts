import 'server-only'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import type {District} from './build'
import {isSheet, layClub} from './clubQuarter'

/** The club's real district (public/life/city/<club>.json, written by scripts/life/city/district.ts), or null if it has none yet. */
export async function readDistrict(club: string): Promise<District | null> {
  if (!/^[a-z0-9-]+$/.test(club)) return null
  try {
    const d = JSON.parse(await readFile(join(process.cwd(), 'public', 'life', 'city', `${club}.json`), 'utf8')) as unknown
    // (a club of the one map of Athens keeps only its own sheet: its streets are the quarter's)
    if (isSheet(d)) { const q = await readQuarter(d.quarter); return q && layClub(d, q) }
    return d as District
  } catch { return null }
}
/** one of Athens' quarters (public/life/city/athens/<quarter>.json, written by scripts/life/city/athens.ts) */
export async function readQuarter(id: import('./quarters').QuarterId): Promise<import('../quarter/level').QuarterDistrict | null> {
  try { return JSON.parse(await readFile(join(process.cwd(), 'public', 'life', 'city', 'athens', `${id}.json`), 'utf8')) } catch { return null }
}
