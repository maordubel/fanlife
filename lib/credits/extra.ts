import 'server-only'

import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { CORE_CLUB_IDS, loadClub } from '@/lib/clubs/resolver'

/**
 * The shelves of `/credits` that are not read out of `content/manual`'s citation fields
 * (`lib/credits/index.ts` reads those): the album's faces, the shirt photographs and every
 * playable club's own research sources (owner, 30.11.2026 — `docs/rules/145.md`).
 *
 * Nothing here is typed by hand. Each shelf is read from the file the product itself shows
 * the pictures or facts from, so a face, a shirt photograph or a club source is credited
 * here the day it appears anywhere on the site, and leaves when it does. Server-only: it
 * reads the disk.
 */

const ALBUM_STICKERS = 'content/generated/album-stickers.json'
/** the men pressed for LIFE's season pages: only their free photographs carry a credit */
const LIFE_STICKERS = 'content/generated/album-life-faces.json'
const ALBUM_CLUBS = 'content/generated/album-clubs.json'
const MANUAL = 'content/manual'

type Sticker = {
  name?: string
  status?: string
  portrait?: string | null
  source?: { file?: string; page?: string; author?: string; license?: string; licenseUrl?: string; via?: string } | null
}

/** One Creative Commons / free-licence photograph, attributed the way the licence asks: title, author, source, licence (TASL). */
export type CommonsFace = {
  id: string
  person: string
  club: string
  title: string
  author: string
  page: string | null
  license: string
  licenseUrl: string | null
}

/** One trading-card set the collector-card faces were taken from. */
export type CardSet = { title: string; count: number }

export type AlbumFaces = {
  commons: CommonsFace[]
  cards: { count: number; sets: CardSet[] }
  fm: { count: number }
}

export type ShirtPublisher = { title: string; url: string | null; host: string | null; count: number }

export type ClubSource = { id: string; title: string; url: string | null; host: string | null }
export type ClubPublisher = { title: string; rows: ClubSource[] }
export type ClubShelf = { id: string; name: string; count: number; publishers: ClubPublisher[] }

const byCodePoint = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)
const text = (value: unknown): string | null => (typeof value === 'string' && value.trim() !== '' ? value.trim() : null)
const address = (value: unknown): string | null => {
  const url = text(value)
  return url && /^https?:\/\//.test(url) ? url : null
}

export function hostOf(url: string | null): string | null {
  if (!url) return null
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return null
  }
}

const readJson = <T>(root: string, file: string): T => JSON.parse(readFileSync(join(root, file), 'utf8')) as T

/** A Commons file name reads as a title once its namespace and extension go. */
function commonsTitle(file: string): string {
  return decodeURIComponent(file.replace(/^File:/, '')).replace(/_/g, ' ').replace(/\.(jpe?g|png|gif|tiff?|webp|svg)$/i, '')
}

/** The set a card was printed in: `"… / European Football Stars 1998 (Panini)"` → `European Football Stars 1998 (Panini)`. */
function cardSet(file: string): string {
  const parts = file.split(' / ')
  return (parts.length > 1 ? parts.at(-1)! : file).trim()
}

/** Every face on THE ALBUM's stickers, by where it came from. */
export function albumFaces(root: string = process.cwd()): AlbumFaces {
  const read = (file: string) => readJson<{ stickers: Record<string, Sticker> }>(root, file).stickers
  const stickers = { ...read(ALBUM_STICKERS), ...read(LIFE_STICKERS) }
  const clubs = readJson<Record<string, { name?: string }>>(root, ALBUM_CLUBS)
  const commons: CommonsFace[] = []
  const sets = new Map<string, number>()
  let cards = 0
  let fm = 0
  for (const [id, sticker] of Object.entries(stickers)) {
    const source = sticker.source
    if (sticker.status !== 'photo' || !source) continue
    const file = text(source.file) ?? ''
    if (sticker.portrait === 'card') {
      if (/Football Manager/.test(file)) fm += 1
      else {
        cards += 1
        const set = cardSet(file)
        sets.set(set, (sets.get(set) ?? 0) + 1)
      }
      continue
    }
    const author = text(source.author)
    const license = text(source.license)
    if (!author || !license) continue
    const clubId = id.split(':')[0] ?? ''
    commons.push({
      id,
      person: text(sticker.name) ?? id,
      club: clubs[clubId]?.name ?? clubId,
      title: commonsTitle(file || text(source.page)?.split('/').at(-1) || id),
      author,
      page: address(source.page),
      license,
      licenseUrl: address(source.licenseUrl),
    })
  }
  commons.sort((a, b) => byCodePoint(a.person, b.person))
  return {
    commons,
    cards: {
      count: cards,
      sets: [...sets].map(([title, count]) => ({ title, count })).sort((a, b) => b.count - a.count || byCodePoint(a.title, b.title)),
    },
    fm: { count: fm },
  }
}

/** The shirt photographs on the clubs' kit archives: the archive publisher and the retailers, by how many photographs each gave. */
export function shirtPublishers(root: string = process.cwd()): ShirtPublisher[] {
  const acc = new Map<string, { url: string | null; count: number }>()
  const add = (title: string, url: string | null, count = 1) => {
    const row = acc.get(title) ?? { url, count: 0 }
    row.count += count
    if (!row.url && url) row.url = url
    acc.set(title, row)
  }
  const names = readdirSync(join(root, MANUAL)).filter((name) => /^kit-(cfs|shop)-.+\.json$/.test(name))
  for (const name of names) {
    const json = readJson<{ source?: { publisher?: string; url?: string }; kits?: { credit?: { publisher?: string; url?: string } }[] }>(root, `${MANUAL}/${name}`)
    const fallback = text(json.source?.publisher)
    for (const kit of json.kits ?? []) {
      const publisher = text(kit.credit?.publisher) ?? fallback
      if (publisher) add(publisher, address(kit.credit?.url) ?? address(json.source?.url))
    }
  }
  return [...acc]
    .map(([title, row]) => ({ title, url: row.url, host: hostOf(row.url), count: row.count }))
    .sort((a, b) => b.count - a.count || byCodePoint(a.title, b.title))
}

/** Every playable club's research sources, grouped by publisher, exactly as the club pack records them. */
export async function clubShelves(): Promise<ClubShelf[]> {
  const clubs = (await Promise.all(CORE_CLUB_IDS.map((id) => loadClub(id))))
    .filter((club) => !!club)
    .map((club) => club!.data)
    .sort((a, b) => a.identity.name.localeCompare(b.identity.name))
  return clubs.map(shelfOf)
}

/** One club's drawer, or null when it is not a playable club. */
export async function clubShelf(id: string): Promise<ClubShelf | null> {
  const club = (CORE_CLUB_IDS as readonly string[]).includes(id) ? await loadClub(id) : null
  return club && shelfOf(club.data)
}

function shelfOf(club: NonNullable<Awaited<ReturnType<typeof loadClub>>>['data']): ClubShelf {
  const byPublisher = new Map<string, ClubSource[]>()
  for (const source of club.sources) {
    const url = address(source.url)
    const rows = byPublisher.get(source.publisher) ?? []
    rows.push({ id: source.id, title: source.title, url, host: hostOf(url) })
    byPublisher.set(source.publisher, rows)
  }
  const publishers = [...byPublisher]
    .map(([title, rows]) => ({ title, rows }))
    .sort((a, b) => b.rows.length - a.rows.length || a.title.localeCompare(b.title))
  return { id: club.identity.id, name: club.identity.name, count: club.sources.length, publishers }
}

/** One map source of LIFE's real districts (rule life-city-method): read from each `public/life/city/<club>.json`. */
export type MapSource = { title: string; url: string | null; licence: string; districts: string[]; fetched: string | null }

const MAP_URL: Record<string, string> = { OpenStreetMap: 'https://www.openstreetmap.org/copyright', 'Overture Maps': 'https://docs.overturemaps.org/attribution/' }

/** The map data under LIFE's city districts, as each district file records its licence (ODbL: © OpenStreetMap contributors). */
export function mapSources(root: string = process.cwd()): MapSource[] {
  const dir = join(root, 'public', 'life', 'city')
  let names: string[] = []
  try { names = readdirSync(dir).filter((n) => n.endsWith('.json')) } catch { return [] }
  const acc = new Map<string, MapSource>()
  for (const name of names) {
    const d = readJson<{ name?: string; licence?: string; fetched?: string; source?: string }>(root, `public/life/city/${name}`)
    const licence = text(d.licence)
    if (!licence) continue
    // the full city round a district (`<club>.wide.json`, rule life-full-city) is Overture's: OSM with ML footprints
    const title = /overture/i.test(text(d.source) ?? '') ? 'Overture Maps' : /openstreetmap/i.test(licence) ? 'OpenStreetMap' : licence
    const row = acc.get(title) ?? { title, url: MAP_URL[title] ?? null, licence, districts: [], fetched: null }
    row.districts.push(text(d.name) ?? name.replace(/\.json$/, ''))
    if (d.fetched && (!row.fetched || d.fetched > row.fetched)) row.fetched = d.fetched
    acc.set(title, row)
  }
  return [...acc.values()].sort((a, b) => byCodePoint(a.title, b.title))
}
