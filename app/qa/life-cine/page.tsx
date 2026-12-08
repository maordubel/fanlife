import { notFound } from 'next/navigation'
import type { Metadata } from 'next'

import { clubLife } from '@/lib/clubs/life/pack'
import { rushView } from '@/lib/clubs/life/rush'
import { LIFE_TIMELINE } from '@/lib/clubs/life/packs'
import { storyNights } from '@/lib/life/hood/story/night'
import { trackBorn } from '@/lib/life/hood/story/tracks'
import { trackNights } from '@/lib/clubs/life/tracks'
import { localNights } from '@/lib/clubs/life/local-nights'
import { loadClub } from '@/lib/clubs/resolver'
import { qaAllowed } from '@/lib/qa'
import { lifeThings } from '@/lib/clubs/life/things'
import { isOwner } from '@/lib/features-server'
import { clubWorld } from '@/lib/clubs/world'
import { CINE_IDS } from '@/lib/life/hood/cine/films'
import type { CineId } from '@/lib/life/hood/cine/types'

import { CineQa } from './CineQa'

export const metadata: Metadata = { robots: { index: false, follow: false } }

/**
 * LIFE · the cine test stand — one staged film, any club, its clock held by the probe (`window.__cine.seek(t)`).
 * `?club=olympiacos&film=first-match&quality=lite|high&night=archive|none&reduced=1`. `night=none` plays the film as it
 * is told without a READY archive night (a goal with no score and no date). `notFound()` on the live site (rule 19).
 */
export default async function LifeCineQaPage({ searchParams }: { searchParams: Record<string, string | undefined> }) {
  if (!qaAllowed() && !isOwner()) notFound()
  const club = await loadClub(searchParams.club ?? 'hapoel-tel-aviv')
  if (!club) notFound()
  const id = club.data.identity.id, pack = clubLife(club.data)
  const life = (LIFE_TIMELINE as Record<string, { birthYear?: number; chapterNights?: Record<string, string> } | undefined>)[id]
  const birth = trackBorn(id) ?? life?.birthYear
  const born = typeof birth === 'number' ? birth : null
  const lifeNights = storyNights(rushView(club.data), born, undefined, life?.chapterNights)
  const nights = { ...lifeNights, ...localNights(rushView(club.data), born, lifeNights), ...trackNights(id) }
  const film = (CINE_IDS as readonly string[]).includes(searchParams.film ?? '') ? searchParams.film as CineId : 'first-match'
  const world = clubWorld(id)
  return (
    <CineQa film={film} club={id} skin={pack.skin} things={lifeThings(club.data)} nights={searchParams.night === 'none' ? {} : nights} born={born}
      signs={{ ground: world?.ground?.name ?? pack.skin.stadium ?? null, end: world?.terrace?.tab ?? null }} lite={searchParams.quality !== 'high'} reduced={searchParams.reduced === '1'} />
  )
}
