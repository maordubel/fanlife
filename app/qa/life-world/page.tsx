import {hasStreet} from '@/lib/life/hood/pilots'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'

import { ClubSurface } from '@/components/clubs/ClubSurface'
import { clubLife } from '@/lib/clubs/life/pack'
import { rushView } from '@/lib/clubs/life/rush'
import { LIFE_TIMELINE } from '@/lib/clubs/life/packs'
import { storyLegs } from '@/lib/life/hood/story/night'
import { trackBorn } from '@/lib/life/hood/story/tracks'
import { lifeNights } from '@/lib/clubs/life/life-nights'
import { loadClub } from '@/lib/clubs/resolver'
import { qaAllowed } from '@/lib/qa'
import { lifeThings } from '@/lib/clubs/life/things'
import { lifeGoods } from '@/lib/clubs/life/goods'
import { shelfFor } from '@/lib/clubs/life/clubRounds'
import { FANLIFE_LOGO } from '@/lib/brand/logos'
import { isOwner } from '@/lib/features-server'

import { readDistrict } from '@/lib/life/hood/district/load'
import { WorldQa } from './WorldQa'
import { PaperQa } from './PaperQa'
import { SpectorProbe } from './SpectorProbe'

export const metadata: Metadata = { robots: { index: false, follow: false } }

/** `?clock=13:30` holds the street at that minute of the day (the light does not move): the day's hours, one at a time */
const clockOf = (v: string | undefined): number | undefined => { const m = /^(\d{1,2})[:.](\d{2})$/.exec(v ?? ''); return m && +m[1]! < 24 && +m[2]! < 60 ? +m[1]! * 60 + +m[2]! : undefined }

/**
 * LIFE · the hood test stand — the open neighbourhood, pilot districts, no save.
 * `?spector=1` loads Spector.js (debug only, from a pinned CDN file with SRI) and adds a button that captures one WebGL frame (docs/life/spector.md).
 * `?club=panathinaikos&clock=13:30&time=day|night&quality=lite|high&seed=1&start=play|title&people=classic&chapter=the-way-in` (the stand opens on the game's title; `start=play` goes straight to free roam). `notFound()` on the live site, like every stand under `app/qa/` (rule 19).
 */
export default async function LifeWorldQaPage({ searchParams }: { searchParams: Record<string, string | undefined> }) {
  // on the live site only the owner's session reaches this stand (the middleware has already turned everyone else to Coming soon)
  if (!qaAllowed() && !isOwner()) notFound()
  const club = await loadClub(searchParams.club ?? 'hapoel-tel-aviv')
  if (!club || !hasStreet(club.data.identity.id)) notFound()
  // the paper films alone, held at a second (scripts/life/paper/sheet.cjs): `?paper=press&t=3.2`; without `t` the film runs
  if (searchParams.paper) return <PaperQa film={searchParams.paper} t={searchParams.t} club={club.data.identity.id} still={searchParams.still === '1'} lang={searchParams.lang ?? 'en'} hold={searchParams.has ?? 'child scarf'} />
  const district = await readDistrict(club.data.identity.id)
  if (!district || district.club !== club.data.identity.id) notFound()
  const pack = clubLife(club.data)
  // the nights the Fitter dated for this club's childhood, over the years its proposed birth year puts them in
  const life = (LIFE_TIMELINE as Record<string, { birthYear?: number; chapterNights?: Record<string, string> } | undefined>)[club.data.identity.id]
  const birth = trackBorn(club.data.identity.id) ?? life?.birthYear
  const nights = lifeNights(rushView(club.data), club.data.identity.id, typeof birth === 'number' ? birth : null, life?.chapterNights, false).all, legs = storyLegs(rushView(club.data), nights)
  // the great nights skip every night a scene stands on, THE WORKER's included, as the page does (rule life-one-night-one-scene)
  const lived = lifeNights(rushView(club.data), club.data.identity.id, typeof birth === 'number' ? birth : null, life?.chapterNights).lived
  const stand = (
    <WorldQa district={district} mark={FANLIFE_LOGO[192]} club={{ id: club.data.identity.id, things: { ...lifeThings(club.data, Number(searchParams.born) > 1900 ? Number(searchParams.born) : typeof birth === 'number' ? birth : null, undefined, lived), goods: await lifeGoods(club.data.identity.id), shelf: shelfFor(club.data, () => true) }, skin: pack.skin, cast: pack.cast, given: pack.given, nights, legs, town: club.data.identity.city, born: Number(searchParams.born) > 1900 ? Number(searchParams.born) : typeof birth === 'number' ? birth : null, country: club.data.identity.country }} chapterAt={searchParams.chapter} seed={Number(searchParams.seed ?? 1) || 1} time={searchParams.time === 'night' ? 'night' : searchParams.time === 'day' ? 'day' : 'dusk'} clockAt={clockOf(searchParams.clock)} quality={searchParams.quality === 'high' ? 'high' : searchParams.quality === 'lite' ? 'lite' : undefined} start={searchParams.start === 'play' ? 'play' : 'title'} people={searchParams.people === 'classic' ? 'classic' : 'human'} />
  )
  return (
    <ClubSurface theme={club.data.theme} clubId={club.data.identity.id} locale="en" tabbar={false}>
      {searchParams.spector === '1' ? <SpectorProbe>{stand}</SpectorProbe> : stand}
    </ClubSurface>
  )
}
