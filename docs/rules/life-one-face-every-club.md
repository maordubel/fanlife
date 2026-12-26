# LIFE · one face at every club (owner, 25.12.2026)

"The characters' look stays the same for all the clubs, with no change, except the clothes, by the club's colours, and the names, which change with the club's language. Put it as a law."

1. **The person never changes.** Face, hair, build, age by age: the hero, Mum, Dad, Ofir, Amit, Efi, Keren, Rafi, Ilan, Batya, Barry and Yonatan are the same people at every club. `lookFor` and `storyLook` never ask which club it is. The archetypes (`look-father*`, `look-hero-*`) stand in only for a role none of them holds.
2. **The club gives the colours.** The cast was drawn in red. What is red on a person is the club's colour, as light or as deep as it was (`rush-render/colour.ts → clubCloth`); blue denim, cream and grey stay; a colour the club never shows goes grey. Near and far bodies, the yarn on a wrist and the films all take it from the same place (`createTroupe({cloth})`). His own face and hair come with him the same way, on every street and in every film (`createTroupe({ownFaces: true})`): a person never changes his face between a scene and its film, at any age. What is on his face is his in any clothes: her hoops, his glasses at eighty (`accessories(…, dressed)`).
3. **The language gives the names** (`castName`), as before.
4. The same holds for a person's picture in the speech bubble. Every balloon carries it, at the age he is in that talk: large when he is out of the frame, a round one on the balloon's edge when he stands in it (`Bubble.tsx` `face`, `mug`).

This amends points 2 and 3 of `life-cast-is-the-workers`: the look is no longer Hapoel's alone. A Hapoel place, Gate 7 and a real person of Tel Aviv still never move to another club.

Held by `tests/life-hood-looks.test.ts`, `tests/life-cast-identity.test.ts`, `tests/life-hood-cast.test.ts`.
