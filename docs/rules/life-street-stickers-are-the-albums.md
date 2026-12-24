# LIFE · the street's stickers are THE ALBUM's stickers (1.12.2026)

The owner: "The cards collected must be identical to the cards in our sticker album system."

1. **One face.** A sticker in LIFE is printed by THE ALBUM's own `StickerFace` (`components/album/Sticker.tsx`, its CSS in `components/album/sticker.css`, shared): the reveal on pickup, the bag and the album on the glass all render `LifeSticker` → `StickerFace` in the club's wing (`HoodThings.wing`, the same `WingInfo` THE ALBUM prints).
2. **The same id, address and code.** An album man in LIFE has THE ALBUM's id (`<club>:<slot>`), its face at THE ALBUM's address (`file?v=pressMark`) and its code (`stickerCode`), read in `lib/clubs/life/things.ts`. A man of a season's squad outside the wing wears his own pressed sticker (`squadFaces`: the owner's cards first, then the men pressed for LIFE). **No face, no sticker** (owner, 24.12.2026): the empty drawn head is gone, a man nobody has pressed is not dealt, and a name in a line-up that no record answers is not a man.
3. **Face up on the pavement.** The envelope in the street is a 5:7 card wearing the face painted to a canvas with the same layout (`look/stickerFace.ts`): the nearest one he has not picked up is the man he will find next (`album.ts → streetFaces`, the pickup's own rule, doubles included), re-dealt as he walks, so the one he steps on is the one he gets.
4. **Two collections, never merged.** LIFE's stickers stay in LIFE's own album (the life's save); they do not feed THE ALBUM's copies or the database, and THE ALBUM's copies do not fill LIFE's pages. Joining them is a currency and collection decision the owner has not made.
5. Locked by `tests/life-hood-street-sticker.test.ts`.
