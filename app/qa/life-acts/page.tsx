import { notFound } from 'next/navigation'
import type { Metadata } from 'next'

import { ClubSurface } from '@/components/clubs/ClubSurface'
import { clubLife } from '@/lib/clubs/life/pack'
import { loadClub } from '@/lib/clubs/resolver'
import { qaAllowed } from '@/lib/qa'
import { isOwner } from '@/lib/features-server'

import { ActsQa } from './ActsQa'

export const metadata: Metadata = { robots: { index: false, follow: false } }

/**
 * LIFE · the acts stand (round 4): one act in its shell, alone, with no street under it (the 3D street costs a minute
 * to open in a software browser). `?club=celtic&act=radio-dial&v=coins&seed=7&level=0&reduced=1`; `&place=kiosk&year=1987`
 * plays it on the set of that place in that year (acts/stage.ts), `&lang=he` in another language than the club's. `notFound()` on the
 * live site, like every stand; the owner's session reaches it.
 */
export default async function LifeActsQaPage({ searchParams }: { searchParams: Record<string, string | undefined> }) {
  if (!qaAllowed() && !isOwner()) notFound()
  const club = await loadClub(searchParams.club ?? 'hapoel-tel-aviv')
  if (!club) notFound()
  const pack = clubLife(club.data)
  return (
    <ClubSurface theme={club.data.theme} clubId={club.data.identity.id} locale="en" tabbar={false}>
      <ActsQa club={{ id: club.data.identity.id, skin: pack.skin }} act={searchParams.act ?? 'radio-dial'} v={searchParams.v} seed={Number(searchParams.seed ?? 7)} level={Number(searchParams.level ?? 0)} reduced={searchParams.reduced === '1'} place={searchParams.place ?? null} year={searchParams.year ? Number(searchParams.year) : null} lang={searchParams.lang} />
    </ClubSurface>
  )
}
