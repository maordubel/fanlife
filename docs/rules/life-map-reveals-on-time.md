# LIFE · the map reveals a place at the right moment (owner, 25.12.2026)

The owner's words: every place that deserves one has an icon, but nothing is shown before the script lets him know of it; and "the question mark should not appear either, so they will not walk to see the place on purpose: the reveal has to come at the right moment".

1. **A place he does not know of is not on the map.** No question mark, no clue, no row in the list, no dot on the small map, no drawing.
2. **What makes a place known** is one function, `knowsPlace` (`lib/life/hood/notebook.ts`): his home and the ground always; another once he has stood in it (`been:`), or once the story told him of it (`told:`).
3. **The story tells by pointing.** The moment an open step, the person with the next mission, or a way the game set stands on a place's ground (`placeAt`), that place is told and stays on his map. A mark in the open street tells of nothing.
4. **A known place stands up in 3D** on its own lot: `lib/life/hood/map/placeArt.ts` (all of them), `hallArt.ts` (Ussishkin, from its real outline), `cityArt.ts → groundArt` (the ground). A new place on the map ships with its drawing; map tokens and the club's accent only.
5. A race to a place is offered once he was told of it and has not yet been.
