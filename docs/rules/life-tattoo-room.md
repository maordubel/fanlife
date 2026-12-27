# LIFE · the tattoo room (owner, 27.12.2026)

"A tattoo artist's room that opens after sixteen: tattoos for our character, for money of the game, by the club's crest and by things tied to our story."

- **One room on the real street** (`tattoo`, the last of the venues, so nobody else's place moves; its lot is in the city file with `basis: 'design'`). Under sixteen the door is shut and its name is not on it: `homesShown.ts → SHUTTABLE`, the same mechanism as the homes.
- **The drawings are ours** (`rush-render/look/inkArt.ts`), one painter for the wall, the tile and the skin. The crest is the club's own file. A drawing without its fact (founding year, birth year, the gate's number) is not on the wall; a drawing of a thing he lived (`keeps`) is only for the one who holds it.
- **Ink is on the skin** (`rush-render/look/ink.ts`): a patch of the body's own triangles, wrapped round the limb and bent by the same bones. Whatever clothes cover, they cover. No edit of the figure, no texture of the figure.
- **Seen before paid.** A tap lays a stencil on him; one button starts the needle. It stays for good and can only be covered by another. The street stands still while he is under the lamp.
- **Game money only**, and it changes nothing in the game: no result, no price, no talk. State is one flag for each part, `ink:<part>` (`lib/life/hood/ink.ts`).
- Held by `tests/life-ink.test.ts`.
