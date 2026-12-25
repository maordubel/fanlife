# LIFE · the wardrobe

One index of clothes for everybody in LIFE but the player (his shirts are the kit book, `docs/rules/kit-worn-book.md`). Owner's brief, 23.12.2026: sets of their own for our people, period clothes for the street, football sets for the supporters, used by the system by itself and matched correctly.

| What | Where |
|---|---|
| The words: cuts, pieces and the years each may be worn, bodies | `lib/life/wardrobe/types.ts` |
| Every set, one line each | `lib/life/wardrobe/sets.ts` |
| Who puts on what (pure, seeded) | `lib/life/wardrobe/pick.ts`: `ownOutfit`, `strangerOutfit`, `findSets` |
| Real shirts, memory of the street, changing out of sight | `lib/life/rush-render/streetOutfits.ts` |
| The cut drawn in the cloth (one program for every top) | `lib/life/rush-render/human/coat.ts` |
| Hats, scarves, bags, aprons, skirts, bare legs, cut to each body | `lib/life/rush-render/human/outfit.ts`, `dressOutfit.ts` |

**The groups.** `named`: our own people, by their age and by match or day. `terrace`: the active end (drummer, capo, banner crew, veteran leader). `matchday`: supporters on their way. `street`: everybody else, by decade.

**How a match is made.** Body (seven of them) → year of the street → match today or not → supporter or passer-by → a weighted draw by who he is, without the last sets the street has shown. A supporter's real shirt comes from the kit book of that year, never invented; four painted shirts a street on a desk, two on a phone.

**To add a set** write one line in `sets.ts`. `tests/life-wardrobe.test.ts` holds it to the years, the club's banned colours and enough choice for every body in every decade.

**To look at it**: `node scripts/life/wardrobe-shots.mjs <out> [--group street] [--ids a,b] [--club panathinaikos] [--year 1975] [--lite] [--looks]` renders every set front and back on the game's own bodies.

**Costs.** What a person wears over his clothes is one mesh, one material for all of them. Past the phone's light-body line he keeps his colours and what he carries.

**Kept as drawn.** Kobi while the boy is a child and Rachel keep the clothes THE WORKER drew. The heavy woman's body gets no match shirt: the jersey is not cut for it.

**The people a scene brings** (the gateman, the men with the torches, the kickabout, a film's child) are `named` sets too, by their job there: `steward`, `guard:0`…, `man:0`…, `kid`, `x-man`. The stage makes them with `sceneFig`. A staged film (`rush-render/cine`) dresses everybody but the player from the same index, for the film's own year; their hands stay empty for its props.

**Where two garments meet** the one beneath gives way (`coat.ts`, `BEHIND`): trousers under a hem and a blouse under a skirt are drawn a little behind where they stand, so no stride tears the edge.

**The player’s own clothes** (rule `life-closet`, 25.12.2026) are the same tailor: `lib/life/hood/closet.ts` is the list (slot, first year, how it comes to him, cut), `closetWear` turns what is on into an outfit whose `parts` say which half it covers, `human/shoes.ts` draws the shoes, `hood/Dressing.tsx` is the changing room (cupboard and store rail), and `scripts/life/closet-shots.mjs tiles` takes each tile off the dressed body.
