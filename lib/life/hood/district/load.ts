import 'server-only'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import type {District} from './build'

/** The club's real district (public/life/city/<club>.json, written by scripts/life/city/district.ts), or null if it has none yet. */
export async function readDistrict(club: string): Promise<District | null> {
  if (!/^[a-z0-9-]+$/.test(club)) return null
  try { return JSON.parse(await readFile(join(process.cwd(), 'public', 'life', 'city', `${club}.json`), 'utf8')) as District } catch { return null }
}
