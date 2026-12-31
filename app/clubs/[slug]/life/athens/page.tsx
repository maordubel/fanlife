import type {Metadata} from 'next'
import {headers} from 'next/headers'
import {notFound, redirect} from 'next/navigation'
import {ClubSurface} from '@/components/clubs/ClubSurface'
import {QuarterWalk} from '@/components/clubs/life/quarter/QuarterWalk'
import {lifeOpen} from '@/lib/clubs/life/entry'
import {LIFE_TIMELINE} from '@/lib/clubs/life/packs'
import {clubLife} from '@/lib/clubs/life/pack'
import {loadClub, resolveClubId} from '@/lib/clubs/resolver'
import {isOwner} from '@/lib/features-server'
import {readQuarter} from '@/lib/life/hood/district/load'
import {ownStop, stopById} from '@/lib/life/hood/quarter/metro'
import {athensCity} from '@/lib/life/hood/district/pilot'
import {isPilot} from '@/lib/life/hood/pilots'
import {trackBorn} from '@/lib/life/hood/story/tracks'
import {LIFE_SOON_PATH} from '@/lib/life/lock/paths'
import {adminSession} from '@/lib/master/admin'
import {evaluationMode} from '@/lib/master/mode'
import {readState} from '@/lib/master/store'
import {qaAllowed} from '@/lib/qa'
import en from '@/messages/life-universal/en.json'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {title: en.metaTitle, robots: {index: false, follow: false}, manifest: '/life/manifest.webmanifest', icons: {apple: '/brand/life/app-180.png'}, appleWebApp: {capable: true, title: 'LIFE', statusBarStyle: 'black-translucent'}}

/**
 * Athens, a quarter on foot (rule life-athens-map), reached by the metro from his own street's map. A page of its own, behind
 * the same doors as the game: only a pilot of the city walks it (Panathinaikos until the others open).
 * `?to=<stop>&from=<stop>`; on a build that allows test stands, also `&year=1995&quality=lite|high`.
 */
export default async function Page({params, searchParams}: {params: {slug: string}; searchParams: Record<string, string | undefined>}) {
  if (!(await lifeOpen())) redirect(LIFE_SOON_PATH)
  const stop = stopById(searchParams.to), home = `/clubs/${encodeURIComponent(params.slug)}/life?launch=1`
  if (!isPilot(params.slug) || !athensCity(params.slug)) redirect('/life')
  if (!stop || stop.quarter === 'ampelokipoi' || stop.quarter === stopById(ownStop(params.slug))?.quarter) redirect(home)
  const preview = evaluationMode(), owner = isOwner(), id = resolveClubId(headers().get('host'), params.slug, preview)
  if (!id) notFound()
  const [state, club, district] = await Promise.all([readState(), loadClub(id), readQuarter(stop.quarter)]), control = state.clubs.find(c => c.id === id)
  if (!club || !control || control.status === 'paused' || (!preview && !owner && control.status !== 'live')) notFound()
  if (!district) redirect(home)
  const pack = clubLife(club.data), life = (LIFE_TIMELINE as Record<string, {birthYear?: number} | undefined>)[id], birth = trackBorn(id) ?? life?.birthYear
  const stand = qaAllowed() || owner, asked = Number(searchParams.year)
  return (
    <ClubSurface theme={club.data.theme} clubId={id} locale="en" tabbar={false}>
      <main id="main">
        <QuarterWalk quarter={stop.quarter} district={district} to={stop.id} from={stopById(searchParams.from)?.id ?? null} owner={!!adminSession()} build={process.env.APP_SHA?.slice(0, 12) ?? null} probe={qaAllowed()}
          year={stand && asked >= 1957 && asked <= 2030 ? asked : undefined} quality={searchParams.quality === 'high' ? 'high' : searchParams.quality === 'lite' ? 'lite' : undefined}
          club={{id, skin: pack.skin, cast: pack.cast, given: pack.given, nights: {}, town: club.data.identity.city, born: typeof birth === 'number' ? birth : null, country: club.data.identity.country}} />
      </main>
    </ClubSurface>
  )
}
