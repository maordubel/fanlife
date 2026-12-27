# LIFE · the album is a challenge (27.12.2026)

The owner: finding stickers is too easy; buying an envelope has to be an experience; filling the album has to be a real challenge; "a player who appears in several years needs a different sticker for each decade".

1. **A sticker for every decade** (`lib/life/hood/printings.ts`). A man who played over two decades of a life is two stickers, each on the pages of its own decade. The first keeps the man's old id, so no saved life loses anything; a later one is `<id>@<decade>`. The print (`scripts/album/decades.ts` then `decades.py`, into `public/album/decades/`) keeps his own pressed face untouched and changes the club's shirt, the ground and the numerals. No face is made older, younger or invented.
2. **One loose sticker a week** in the street, not six after every mission. The first of a life lies on the way to the kiosk; the rest lie past a place, off his road, and the album says near what. He may already have the man.
3. **Envelopes at the kiosk** (`packets.ts`, `PacketCounter.tsx`): three stickers for pocket money, three envelopes a week; from thirteen also a sealed one of a season he lived and has not filled. He pulls the strip, turns them one by one, the best last. It is dealt and saved when he pays. The deal is the life's own (`album:seed`), so a reload never changes it.
4. **Some men are scarce**, about one in six, the same men in every life; the album marks their frame.
5. **Swaps are his choice.** Doubles buy a man he names out of six who change every week: at the school wall as a child, at the kiosk from fifteen. A scarce man costs double.
6. **No real money, ever**, and no hurry clock: what he misses this week he can find in another.
7. The measure (simulated over whole lives): a keen collector fills 50 to 60 per cent of his life's album by its end, a light one about 40, and the first whole page comes at seven to eleven. Change a price or a count and run it again.
8. This replaces points 6 and 7 of `life-album-by-seasons` on doubles and packets, and the dealing in point 3 of `life-street-stickers-are-the-albums`.
