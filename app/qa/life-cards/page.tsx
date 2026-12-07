import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { qaAllowed } from '@/lib/qa'
import { isOwner } from '@/lib/features-server'
import { CardsQa } from './CardsQa'

export const metadata: Metadata = { robots: { index: false, follow: false } }

/**
 * LIFE · the card system's test stand (round 4 UI): one card of the family at a time over a still of the street, so a
 * slow browser can shoot every card (`?card=missed|soft|table|cloud`). `notFound()` on the live site, like every stand
 * under `app/qa/` (rule 19).
 */
export default function LifeCardsQaPage({ searchParams }: { searchParams: Record<string, string | undefined> }) {
  if (!qaAllowed() && !isOwner()) notFound()
  return <CardsQa card={searchParams.card ?? 'missed'} />
}
