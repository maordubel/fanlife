# LIFE: Hapoel Tel Aviv's four archive nights are owner-approved (21.12.2026)

The owner approved, on 21.12.2026, the four nights in `club-packs/hapoel-tel-aviv/life/anchors.json`. The file was in `review` and is now `approved` (`approvedBy: owner`, `approvedOn: 2026-12-21`). No fact in them changed. Each is a row of the club's approved archive with confidence 2 and its own sources:

| Day | Archive row | Sources |
|---|---|---|
| 1986-05-24 | "minute 86": the title decider against Maccabi Haifa, 1-0 | ynet |
| 1990-05-12 | Hapoel Tel Aviv 6-0 Maccabi Ramat Amidar (Liga Artzit) | Walla Sport |
| 2001-10-18 | Hapoel Tel Aviv 2-0 Chelsea (UEFA Cup) | UEFA match centre, Vikipoel |
| 2002-03-14 | "The night Hapoel beat Milan", 1-0 (UEFA Cup) | UEFA report, Vikipoel |

**What it unlocks.** The pack may name these nights in `life/timeline.json` → `chapterNights`. A chapter then plays its real night, with the date and the score, only through the Fitter's archive night (`storyNights`, `lib/life/hood/story/night.ts`). That happens when the Fitter is READY for the chapter's template and the night falls within `CHOSEN_YEARS` of the chapter's age, for a supporter born in 1978. The story's words never carry the number.

- Wired on 21.12.2026:
  - `the-way-in` (age 8) on 1986-05-24;
  - `sunday-table` (age 23) on 2001-10-18. Its words say "that night", and the mate's call is a place behind the goal tonight, not an away coach.
  - `the-coach` stays on 2001-11-01, an approved archive row it already stood on.
- 1990-05-12 is not a chapter night: the club track's station `hta-how-many` already plays it, with him in the stand (`lib/clubs/life/tracks.ts`). No chapter takes a night a track station plays; two scenes do not share one night.
- 2002-03-14 is approved and now settled at confidence 3 by rule `archive-owner-witness`: played in Nicosia, 1-0, scored by Sergei Kleshchenko (`content/manual/moments.json`, `venueHe`, `scorersHe`, `approval`). It is still not wired, as of 21.12.2026. `sunday-table` is a home matchday: Dad wants three seats together and the run goes through the town to its own ground. A night abroad would print a ground and a town that were not that night's. The chapter whose story is a night abroad, `away-abroad` (`europe-night`, "a foreign city"), is lived at 21. That is three years from 2002, outside `CHOSEN_YEARS`. Milan waits for a chapter of those years whose story is the trip abroad; no chapter's age or story is bent to fit it.
- `tests/life-hta-anchors.test.ts` holds this: each wired night is one of the approved rows, and the Fitter is READY for it.
