# LIFE: Hapoel Tel Aviv's four archive nights are owner-approved (21.12.2026)

The owner approved, on 21.12.2026, the four nights in `club-packs/hapoel-tel-aviv/life/anchors.json`. The file was in `review` and is now `approved` (`approvedBy: owner`, `approvedOn: 2026-12-21`). No fact in them changed. Each is a row of the club's approved archive with confidence 2 and its own sources:

| Day | Archive row | Sources |
|---|---|---|
| 1986-05-24 | "minute 86": the title decider against Maccabi Haifa, 1-0 | ynet |
| 1990-05-12 | Hapoel Tel Aviv 6-0 Maccabi Ramat Amidar (Liga Artzit) | Walla Sport |
| 2001-10-18 | Hapoel Tel Aviv 2-0 Chelsea (UEFA Cup) | UEFA match centre, Vikipoel |
| 2002-03-14 | "The night Hapoel beat Milan", 1-0 (UEFA Cup) | UEFA report, Vikipoel |

**What it unlocks.** The pack may name these nights in `life/timeline.json` → `chapterNights`. A chapter then plays its real night, with the date and the score, only through the Fitter's archive night (`storyNights`, `lib/life/hood/story/night.ts`). That happens when the Fitter is READY for the chapter's template and the night falls within `CHOSEN_YEARS` of the chapter's age, for a supporter born in 1978. The story's words never carry the number.

- Wired on 21.12.2026: `the-way-in` (age 8) on 1986-05-24, `no-ticket` (age 12) on 1990-05-12 and `sunday-table` (age 23) on 2001-10-18. `the-coach` stays on 2001-11-01, an approved archive row it already stood on.
- 2002-03-14 is approved but is not wired. No chapter of those years can stand on it without changing the story. The night is only a candidate; nothing is invented to fit it.
- `tests/life-hta-anchors.test.ts` holds this: each wired night is one of the approved rows, and the Fitter is READY for it.
