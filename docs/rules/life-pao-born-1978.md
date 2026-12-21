## life-pao-born-1978 · The Panathinaikos LIFE hero is born in 1978 (21.12.2026)

Owner, 21.12.2026: the Panathinaikos LIFE hero is born in 1978.

- **One source.** `club-packs/panathinaikos/life/timeline.json` (`birthYear: 1978`, status `approved`) is the only place the year is written; the club track (`lib/life/hood/story/tracks/panathinaikos.ts`) reads it from there, so the two cannot drift.
- **What it governs.** His age in every track station and wall (`stationAge`), the nights the Fitter gives the shared chapters (`storyNights`), the local treatment (`local-pao`), the shirts, stickers, players met and great nights chosen by the year (`lifeBorn`), money by era, decade looks and the slate's year.
- **Nothing lived before 1978.** The 1971 Wembley spring is Dad's memory (his circled page in the drawer, a film shown only as labelled context), never a night he lives. Every station's year is 1978 + his age in it (held by `tests/life-pao-born-1978.test.ts`).
- Changing the year again is an owner decision: edit the timeline only, rerun the ledger and the master, and re-time any station that would fall before birth or before age six.
