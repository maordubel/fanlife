/**
 * LIFE · the hood — the cards on the table of the swap (`acts3d/swap.ts`): real men of THE ALBUM. The host sets them before
 * the act opens (what he is missing this year, what he holds twice) and moves the real ones after it; the renderer prints
 * their faces (`look/stickerFace.ts`). Empty: the backs of the cards. No image of a man the album does not hold.
 */
import type {CardThing, StickerWing} from './things'

export const swapDeck: {theirs: readonly CardThing[]; mine: readonly CardThing[]; wing: StickerWing | null; v: number} = {theirs: [], mine: [], wing: null, v: 0}
export function setSwapDeck(o: {theirs: readonly CardThing[]; mine: readonly CardThing[]; wing: StickerWing | null | undefined}): void { swapDeck.theirs = o.theirs; swapDeck.mine = o.mine; swapDeck.wing = o.wing ?? null; swapDeck.v++ }
/** what a table really moves: as many of the men he was missing as he won, for as many doubles as he gave */
export function swapSettle(o: {won: number; gave: number; have: readonly string[]; theirs: readonly CardThing[]; doubles: number}): {cards: string[]; got: string[]; doubles: number} {
  const got = o.theirs.map(c => c.id).filter(id => !o.have.includes(id)).slice(0, Math.max(0, Math.floor(o.won)))
  return {cards: [...o.have, ...got], got, doubles: Math.max(0, o.doubles - Math.max(0, Math.floor(o.gave)))}
}
