# LIFE · Athens: three clubs on one map (owner, 31.12.2026)

The owner: "In the end these three clubs use the same map structure, each by the places that suit it and by its club's colours. Work smart, efficiently and economically." And: "start preparing AEK and Olympiacos technically, places on the maps, smart connections, and do not merge yet."

1. **A street is kept once.** The streets, houses, greens, squares and the sea of a quarter are in `public/life/city/athens/<quarter>.json`. A club never carries a copy of them.
2. **A club is a thin sheet over its quarter**: `public/life/city/<club>.json`, about 15 KB, written by `scripts/life/city/athens-clubs.ts`. Only his own is in it: the home, the walk to the ground, the rooms at real doors, the bus, and the short crossings his walk needs. `lib/life/hood/district/clubQuarter.ts` lays the two together on the server, in true metres. AEK lives in Nea Filadelfeia (Lykourgou street), Olympiacos in Neo Faliro. Panathinaikos keeps the district it had.
3. **Ask by the quarter, not by the club.** What a quarter draws (its ground by the year, its trees, its squares) asks `quarterOf(d)`; what is Athens asks `athensCity(club)`; what needs a street of his own asks `hasStreet(club)`. A new `club === 'panathinaikos'` is only for what is Leoforos's alone.
4. **Colours come from the club's cloth** (`clothOf`, `look/groundDay.ts`), gate numbers from `CLUB_GATES` with a source, boards from `venueSigns.ts` in Greek. No colour or number is written into the drawing.
5. **The way in is the family's gate**, the long side that faces his home at both grounds. The ultras' end has a gate of its own on the street: Gate 21 at Nea Filadelfeia, Gate 7 at Karaiskakis.
6. **The childhood is near** (rule life-near-home): kiosk, mate, court and school within the same limits as the two pilots.
7. **He goes down to the trains at his own station** (`ownStop`, `quarter/metro.ts`): Perissos for AEK, Faliro for Olympiacos.
8. **Built is not opened.** `LIFE_NEXT` in `lib/life/hood/pilots.ts` puts the two on the owner's test stand only. A player reaches them when the owner says so and their story is written (rule life-two-pilots).

Held by `tests/life-athens-clubs.test.ts` and `tests/life-near-home.test.ts`.
