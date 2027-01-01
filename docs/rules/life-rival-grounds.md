# LIFE: the two Athens rivals have their real grounds

Owner, 25.12.2026: "start work on the stadiums of AEK and Olympiacos", then: put them into the script as away grounds, and leave a note for whoever develops the two clubs.

- **Two measured models:** Nikos Goumas (1979 to 2003) and Karaiskakis (from 2004), built by `scripts/life/blender/rivals/` on Leoforos's kit. For a night at one of them this replaces the ground that is nobody's (rule life-three-away-grounds); every other away night keeps the three.
- **The Olympic Stadium is one model and three grounds** (owner, 31.12.2026: "you are responsible for the OAKA model"): the home side's season decides whose it is, in that side's colours, bare until 2002 and under its roof from 2004. Measures, dates and what is still open: `docs/life/oaka-reference.md`.
- **An away night there puts him behind the far goal,** looking at the home side's own end, whichever stand is his at home. The crowd round him and the boards are in the home side's colours. Decided from the record's home side and date, never night by night.
- **What the words put on him, the picture shows.** Panathinaikos's two nights there are crossed with the scarf under a coat, so a dark coat covers whatever he wears until the night is over, and the scarf is neither drawn nor raised (`lib/life/hood/lentCoat.ts`). It is his mate's coat, never one of his clothes; before a mirror it is off. The 2022 night is offered only to a life that lived the 1999 one. Inside a game among the other side he keeps that game's plain shirt.
- **A home night in the seasons home was the Olympic Stadium is played there** (owner, 31.12.2026), for all three clubs: `nightGround` answers `moved`, one card says the ride, he stands in the stand he went in by, and neither a gate number nor a street of his own ground is said that night. What is said of "the ground" in such a year follows `oakaYear`.
- **Only in their years.** `lib/life/hood/rivals/ground.ts` holds the dates. Outside them no model is drawn and no picture claims to be that ground.
- **One reading for every measured ground:** `lib/life/hood/measured.ts` and `look/measuredBowl.ts`. A new ground is a plan, a parts file and a few lines of data, never a second copy of the drawing.
- **Nothing of the clubs is taken:** no crest, no sponsor. Boards carry our own things in the club's ink (rule life-own-products). A gate has a number only where a source gives it.
- **The rest of both clubs still waits** for the final approval (rule life-two-pilots). What is ready and what is missing: `docs/life/aek-olympiacos-ready.md`.

Held by `tests/life-rival-grounds.test.ts` and `tests/life-lent-coat.test.ts`.
