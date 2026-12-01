'use client'
/**
 * LIFE · the hood — a sticker he found, printed as THE ALBUM prints it (owner, 1.12.2026: "the cards collected must be
 * identical to the cards in our sticker album system"). One face for the reveal, the bag and the album on the glass:
 * `StickerFace` itself, in the club's wing. A club with no album wing has no face to print and shows nothing.
 */
import {StickerFace, livery} from '@/components/album/Sticker'
import type {CardThing, StickerWing} from '@/lib/life/hood/things'

export const faceOf = (c: CardThing) => ({slot: 0, name: c.name, image: c.src, code: c.code, era: c.era ?? '', kit: c.kit})

export function LifeSticker({card, wing, big = false}: {card: CardThing; wing: StickerWing | null | undefined; big?: boolean}) {
  if (!wing) return null
  return <span className="alb-stk-host" style={livery(wing)} data-life="sticker-face" data-id={card.id}><StickerFace s={faceOf(card)} w={wing} big={big} /></span>
}
