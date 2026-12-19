import type {Metadata} from 'next'
import {readdir, readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {redirect} from 'next/navigation'
import {LifeEntry} from '@/components/life/entry/LifeEntry'
import {lifeWing} from '@/lib/clubs/life/things'
import {lifeOpen} from '@/lib/clubs/life/entry'
import {LIFE_SOON_PATH} from '@/lib/life/lock/paths'
import {trackBorn} from '@/lib/life/hood/story/tracks'
import {DEFAULT_CLUB} from '@/lib/master/registry'
import type {EntryClub} from '@/lib/life/entry'
import en from '@/messages/life-universal/en.json'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {title: en.metaTitle, robots: {index: false, follow: false}, manifest: '/life/manifest.webmanifest', icons: {apple: '/brand/life/app-180.png'}, appleWebApp: {capable: true, title: 'LIFE', statusBarStyle: 'black-translucent'}}

/** the place a club's city is built over ("Bograshov to Bloomfield…"): the district file's own name, read cheaply from its head */
async function placeOf(id: string): Promise<string> {
  try { const raw = await readFile(join(process.cwd(), 'public', 'life', 'city', `${id}.json`), 'utf8'); const m = new RegExp(`"club"\\s*:\\s*"${id}"\\s*,\\s*"name"\\s*:\\s*"([^"]{1,160})"`).exec(raw); return m?.[1] ?? '' } catch { return '' }
}

/**
 * `/life`: LIFE's entry screen (owner, 19.12.2026): the clubs whose 3D city is built (public/life/city/<club>.json), the
 * language, the name, Settings and Continue. LIFE stays closed (rule life-closed): the middleware shows the public Coming
 * soon, and this page checks again; the owner sees the screen.
 */
export default async function Page() {
  if (!(await lifeOpen())) redirect(LIFE_SOON_PATH)
  const files = await readdir(join(process.cwd(), 'public', 'life', 'city')).catch(() => [] as string[])
  const ids = files.filter(f => /^[a-z0-9-]+\.json$/.test(f)).map(f => f.slice(0, -5)).sort((a, b) => (a === DEFAULT_CLUB ? -1 : b === DEFAULT_CLUB ? 1 : a.localeCompare(b)))
  const clubs: EntryClub[] = await Promise.all(ids.map(async id => { const w = lifeWing(id); return {id, name: w.name, primary: w.primary, on: w.on, crest: w.crest, place: await placeOf(id), born: trackBorn(id) ?? null} }))
  return <LifeEntry clubs={clubs} />
}
