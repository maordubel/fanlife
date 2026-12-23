import { notFound } from 'next/navigation'
import type { Metadata } from 'next'

import { qaAllowed } from '@/lib/qa'
import { isOwner } from '@/lib/features-server'
import { loadClub } from '@/lib/clubs/resolver'
import { clubSkin } from '@/lib/clubs/life/skins'
import { kitsWorn } from '@/lib/clubs/kits-worn'

import { Shell } from '@/components/master/Shell'

import { FittingQa } from './FittingQa'

export const metadata: Metadata = { robots: { index: false, follow: false } }

/** LIFE · the fitting room: the player at any age in any shirt of a club's kit book. `?club=panathinaikos&id=fka-k-348537&age=8&quality=lite&scarf=1&turn=3.1`. */
export default async function LifeShirtsQaPage({ searchParams }: { searchParams: Record<string, string | undefined> }) {
  if (!qaAllowed() && !isOwner()) notFound()
  const club = searchParams.club ?? 'hapoel-tel-aviv'
  if (!kitsWorn(club)) notFound()
  const club1 = searchParams.scarf ? await loadClub(club) : null, skin = club1 ? clubSkin(club1.data).skin : null, scarf = skin ? { p: skin.p, s: skin.s } : null
  return <Shell locale="en"><FittingQa club={club} id={searchParams.id ?? null} age={Number(searchParams.age) || 8} lite={searchParams.quality === 'lite'} scarf={scarf} turn={Number(searchParams.turn) || 0.15} /></Shell>
}
