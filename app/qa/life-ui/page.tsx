import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { ClubSurface } from '@/components/clubs/ClubSurface'
import { clubLife } from '@/lib/clubs/life/pack'
import { rushView } from '@/lib/clubs/life/rush'
import { lifeThings } from '@/lib/clubs/life/things'
import { trackNights } from '@/lib/clubs/life/tracks'
import { loadClub } from '@/lib/clubs/resolver'
import { FANLIFE_LOGO } from '@/lib/brand/logos'
import { isOwner } from '@/lib/features-server'
import { qaAllowed } from '@/lib/qa'
import { isPilot } from '@/lib/life/lock/pilots'
import { readDistrict } from '@/lib/life/hood/district/load'
import { storyNights } from '@/lib/life/hood/story/night'
import { trackBorn } from '@/lib/life/hood/story/tracks'
import { UiQa } from './UiQa'

export const metadata: Metadata = { robots: { index: false, follow: false } }

/**
 * LIFE · the screens' test stand: every screen of the game that is not the street, one at a time, over a still of the
 * street, with a real life's things (the club's own shirts, stickers and nights). No WebGL, so a slow browser can shoot
 * all of them: `?club=hapoel-tel-aviv&screen=pause&lang=he&touch=1`. `notFound()` on the live site, like every stand
 * under `app/qa/` (rule 19).
 */
export default async function LifeUiQaPage({ searchParams }: { searchParams: Record<string, string | undefined> }) {
  if (!qaAllowed() && !isOwner()) notFound()
  const club = await loadClub(searchParams.club ?? 'hapoel-tel-aviv')
  if (!club || !isPilot(club.data.identity.id)) notFound()
  const id = club.data.identity.id, pack = clubLife(club.data), born = trackBorn(id) ?? 1978
  const nights = { ...storyNights(rushView(club.data), born), ...trackNights(id) }
  const district = searchParams.screen === 'map' ? await readDistrict(id) : null
  return (
    <ClubSurface theme={club.data.theme} clubId={id} locale="en" tabbar={false}>
      <UiQa mark={FANLIFE_LOGO[192]} district={district} screen={searchParams.screen ?? 'title'} lang={searchParams.lang} touch={searchParams.touch === '1'} reduced={searchParams.reduced === '1'} text={searchParams.text}
        club={{ id, things: lifeThings(club.data, born), skin: pack.skin, cast: pack.cast, given: pack.given, nights, legs: {}, town: club.data.identity.city, born, country: club.data.identity.country }} />
    </ClubSurface>
  )
}
