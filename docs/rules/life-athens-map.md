# LIFE · the whole of Athens is one map (owner, 23.12.2026)

The owner: make sure of all the streets, in Tel Aviv and in Athens; expand the Athens map now, because AEK and Olympiacos will need it in the end: the centre with Kypseli and Exarchia, Nea Filadelfeia, and Piraeus. A thorough, up-to-date and correct build.

1. **Every quarter is a real district of its own** (`lib/life/hood/district/quarters.ts`): Exarchia, the centre, Kypseli, Nea Filadelfeia, Piraeus, beside Ampelokipoi. Real streets, footprints and shores, real scale, one shared origin. A device holds one quarter at a time.
2. **Nothing invented.** A quarter gets no stand-in houses: a gap on the map stays a gap. A height that is not mapped is read from its mapped neighbours, then from the quarter's usual storeys, and is marked as an estimate.
3. **The city's own transport joins them.** A line is drawn only from the year it carried passengers there.
4. **Every street is checked.** `scripts/life/city/athens-audit.ts` and `tests/life-athens.test.ts`: every street reached on foot from the station, no house on a carriageway, no house inside another, the walk clear from end to end. Zero faults, not a list of known ones.
5. **Only the map.** This is not a start on the clubs of these quarters: AEK's and Olympiacos' games, words and people stay as they are until the pilots are approved (rule life-two-pilots). Panathinaikos sees the whole of Athens on the city map.
6. **The plan loses nothing.** Home, the ground of the year and the landmarks stay on it with their cards; a ground is drawn only in the years it stood.
7. **Order of work:** `athens-fetch.mjs` (streets), `athens-ml.py` (missing footprints), `athens.ts trim <quarter>`, `athens.ts`, `athens-map.py` (the overview), `athens-audit.ts`.
8. **Every quarter is walked (owner, 30.12.2026: "let us complete Athens, to Piraeus").** From the city map he takes the metro to a quarter and comes up its own stairs: `/clubs/panathinaikos/life/athens?to=<stop>` (`components/clubs/life/quarter/QuarterWalk.tsx`, `lib/life/hood/quarter/`). A page of its own, so a phone never holds two streets; his life is saved before he leaves and stands exactly as it was when he is back. No story, no game and nobody of a club is there.
9. **The stations are the year's.** A mouth opens only where a line stopped that year (`metro.ts`); before Line 3 he leaves Ampelokipoi by bus. Its sign says the station's Greek name and the lines of that year. The stairs' exact corner is ours: the best open pavement by the station's mapped point.
10. **AEK's and Olympiacos' grounds are seen from the street, by the year** (`look/rivalOutside.ts`), on the map's outline and the measured plans; Nea Filadelfeia is a fenced empty plot from 2004 to 2021. Nobody goes in.
11. **The horizon is the quarter's own.** Lycabettus, the Acropolis and Hymettus stand where they really are from there, or are not drawn; the street of Leoforos keeps its own.
12. **Ours, and said so:** where each tree stands inside a mapped park and each bench on a mapped square.
13. **The phone gate walks it** (`athens-piraeus`, `athens-kentro-card-taken`), under the same limits as the street.
