import { notFound } from 'next/navigation'
import type { Metadata } from 'next'

import { qaAllowed } from '@/lib/qa'
import { isOwner } from '@/lib/features-server'
import { kitsWorn } from '@/lib/clubs/kits-worn'

import { FittingQa } from './FittingQa'

export const metadata: Metadata = { robots: { index: false, follow: false } }

/** LIFE · the fitting room: the player at any age in any shirt of a club's kit book. `?club=panathinaikos&id=fka-k-348537&age=8&quality=lite`. */
export default function LifeShirtsQaPage({ searchParams }: { searchParams: Record<string, string | undefined> }) {
  if (!qaAllowed() && !isOwner()) notFound()
  const club = searchParams.club ?? 'hapoel-tel-aviv'
  if (!kitsWorn(club)) notFound()
  return <FittingQa club={club} id={searchParams.id ?? null} age={Number(searchParams.age) || 8} lite={searchParams.quality === 'lite'} />
}
