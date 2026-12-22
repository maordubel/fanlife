import { awayNights } from '@/lib/clubs/life/away-grounds'
import {lifeOpen} from '@/lib/clubs/life/entry'
import {requireAdmin,adminSession} from '@/lib/master/admin'
import {startAt} from '@/lib/life/hood/story/play'
import {nextMissions} from '@/lib/life/hood/story/director'
import type {Metadata} from 'next'
import {headers} from 'next/headers'
import {notFound, redirect} from 'next/navigation'
import {ClubSurface} from '@/components/clubs/ClubSurface'
import {HoodDoor} from '@/components/clubs/life/hood/HoodDoor'
import {rushView} from '@/lib/clubs/life/rush'
import {LIFE_TIMELINE} from '@/lib/clubs/life/packs'
import {storyLegs, storyNights} from '@/lib/life/hood/story/night'
import {trackBorn} from '@/lib/life/hood/story/tracks'
import {trackNights} from '@/lib/clubs/life/tracks'
import {localNights} from '@/lib/clubs/life/local-nights'
import {workerNights} from '@/lib/clubs/life/worker-nights'
import {gateAccess} from '@/lib/clubs/access'
import {shelfFor} from '@/lib/clubs/life/clubRounds'
import {lifeThings} from '@/lib/clubs/life/things'
import {markFor} from '@/lib/brand/logos'
import {clubLife} from '@/lib/clubs/life/pack'
import {isOwner} from '@/lib/features-server'
import {LIFE_SOON_PATH} from '@/lib/life/lock/paths'
import {readDistrict} from '@/lib/life/hood/district/load'
import {uiLocale} from '@/lib/clubs/locale'
import {loadClub, resolveClubId} from '@/lib/clubs/resolver'
import {evaluationMode} from '@/lib/master/mode'
import {isPilot} from '@/lib/life/lock/pilots'
import {readState} from '@/lib/master/store'
import en from '@/messages/life-universal/en.json'

export const dynamic = 'force-dynamic'
// LIFE's own app (17.12.2026): this page links LIFE's manifest, not the club's, so "Install" here installs LIFE
export const metadata: Metadata = {title: en.metaTitle, robots: {index: false, follow: false}, manifest: '/life/manifest.webmanifest', icons: {apple: '/brand/life/app-180.png'}, appleWebApp: {capable: true, title: 'LIFE', statusBarStyle: 'black-translucent'}}

/**
 * LIFE for any club: the open neighbourhood (`components/clubs/life/hood`), one engine for every club, with the story's
 * director, the day that turns and the club's own archive nights. The room engine it replaced was removed on 1.12.2026
 * (owner: "from today only the new 3D version"). Only the private pilot districts may launch.
 */
export default async function Page({params, searchParams}: {params: {slug: string}; searchParams: {lang?: string; clock?: string; quality?: string; launch?: string; take?: string}}) {
  if (!(await lifeOpen())) redirect(LIFE_SOON_PATH)
  const take=searchParams.take
  if (!isPilot(params.slug) || (take === undefined && searchParams.launch !== '1')) redirect('/life')
  if(take!==undefined) requireAdmin('/master/admin/director')
  const preview = evaluationMode()
  // LIFE is closed to the public (owner, 24.11.2026): only the owner's session enters (the middleware already shows everyone else Coming soon)
  const owner = isOwner()
  const id = resolveClubId(headers().get('host'), params.slug, preview)
  if (!id) notFound()
  const [state, club] = await Promise.all([readState(), loadClub(id)])
  const control = state.clubs.find(c => c.id === id)
  if (!club || !control || control.status === 'paused') notFound()
  if (!preview && !owner && control.status !== 'live') notFound()   // the owner plays every club's LIFE, published or not
  const locale = uiLocale(searchParams.lang)
  const pack = clubLife(club.data, {locale})
  if (!pack.readiness.playable) notFound()
  // the nights the Fitter dated for this club's life, over the years its birth year puts them in
  const life = (LIFE_TIMELINE as Record<string, {birthYear?: number; chapterNights?: Record<string, string>} | undefined>)[id]
  // a club's track sets the hero's birth year where the directors' book does (lib/life/hood/story/tracks)
  const birth = trackBorn(id) ?? life?.birthYear
  const born = typeof birth === 'number' ? birth : null
  // the Fitter's nights, and the nights the club's track stations stand on (lib/clubs/life/tracks.ts)
  const lifeNights = storyNights(rushView(club.data), born, undefined, life?.chapterNights)
  // and the nights the club's own screenplay scenes stand on (lib/clubs/life/local-nights.ts)
  const district = await readDistrict(id)
  if (!district || district.club !== id || !district.streets?.length || !district.rooms?.some(r => r.id === 'home' && r.door) || !district.rooms.some(r => r.id === 'ground' && r.door) || !district.route?.length) {
    return <main><h1>City unavailable</h1><p>Your save has not changed.</p><a href="/life">Back to LIFE</a></main>
  }
  if(take!==undefined){
    if(!district || !['hapoel-tel-aviv','panathinaikos'].includes(id) || typeof take!=='string'|| !take || take.length>150) notFound()
    let available=false
    try { available=nextMissions(startAt(id,take)).some(o=>o.mission.id===take && o.approaches.length>0) } catch { available=false }
    if(!available)return <main><h1>Checkpoint unavailable</h1><p>{take} requires a different route or a later decision. No save changed.</p><a href="/master/admin/director">Return to director</a></main>
  }
  // and, on THE WORKER's club, the real nights its adult screenplay's scenes are about (lib/clubs/life/worker-nights.ts)
  const hoodNights = {...lifeNights, ...localNights(rushView(club.data), born, lifeNights), ...trackNights(id), ...workerNights(id)}
  return (
    <ClubSurface theme={club.data.theme} clubId={id} locale="en" tabbar={false}>
      <main id="main">
        <HoodDoor key={take??'normal'} rehearsal={take} owner={!!adminSession()} district={district} mark={markFor(headers().get('host'), 192)} club={{id, things: {...lifeThings(club.data), shelf:shelfFor(club.data,n=>gateAccess(control,n,preview).allowed)}, skin: pack.skin, cast: pack.cast, given: pack.given, nights: hoodNights, away: awayNights(club.data, pack.skin, hoodNights), legs: storyLegs(rushView(club.data), hoodNights), town: club.data.identity.city, born, country: club.data.identity.country}} quality={searchParams.quality === 'high' ? 'high' : searchParams.quality === 'lite' ? 'lite' : undefined} />
      </main>
    </ClubSurface>
  )
}

