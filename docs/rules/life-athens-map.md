# LIFE · the whole of Athens is one map (owner, 23.12.2026)

The owner: make sure of all the streets, in Tel Aviv and in Athens; expand the Athens map now, because AEK and Olympiacos will need it in the end: the centre with Kypseli and Exarchia, Nea Filadelfeia, and Piraeus. A thorough, up-to-date and correct build.

1. **Every quarter is a real district of its own** (`lib/life/hood/district/quarters.ts`): Exarchia, the centre, Kypseli, Nea Filadelfeia, Piraeus, beside Ampelokipoi. Real streets, footprints and shores, real scale, one shared origin. A device holds one quarter at a time.
2. **Nothing invented.** A quarter gets no stand-in houses: a gap on the map stays a gap. A height that is not mapped is read from its mapped neighbours, then from the quarter's usual storeys, and is marked as an estimate.
3. **The city's own transport joins them.** A line is drawn only from the year it carried passengers there.
4. **Every street is checked.** `scripts/life/city/athens-audit.ts` and `tests/life-athens.test.ts`: every street reached on foot from the station, no house on a carriageway, no house inside another, the walk clear from end to end. Zero faults, not a list of known ones.
5. **Only the map.** This is not a start on the clubs of these quarters: AEK's and Olympiacos' games, words and people stay as they are until the pilots are approved (rule life-two-pilots). Panathinaikos sees the whole of Athens on the city map.
6. **The plan loses nothing.** Home, the ground of the year and the landmarks stay on it with their cards; a ground is drawn only in the years it stood.
7. **Order of work:** `athens-fetch.mjs` (streets), `athens-ml.py` (missing footprints), `athens.ts trim <quarter>`, `athens.ts`, `athens-map.py` (the overview), `athens-audit.ts`.
