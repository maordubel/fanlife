# LIFE · the GOLD production bible is the specification

The owner's GOLD production bible (FANLIFE_LIFE_GOLD, 11.12.2026) is LIFE's specification. Its mission index (448 source ids: 414 source missions and 34 new modules) is committed as `lib/life/hood/gold/bible-ids.json`, and `tests/life-gold-coverage.test.ts` holds the game to it: every id is played by a mission of the same id, or by a module chapter whose scene is that id.

- The 34 modules (MD01–MD24 matchday, UL01–UL10 ultras) are chapters in `lib/life/hood/story/script/modules.ts`, words in `words-modules.ts`. Elective (two ways always open), cannot be failed, no dated night of their own: the match itself stays the archive's (rule life-the-result-is-lived).
- A witness flag (`script:MDxx:saw`) is written only by a way that was there; leaving early or being told writes `second-hand`.
- Custody is exact: a borrowed shirt goes back unless he asked and was told yes; a scarf goes to the name on it.
- The ultras route harms nobody and rewards nobody for harm: an involved way writes `script:UL:record` and carries no money, keep or reputation; only a man with a record is turned away at the gate (UL06) or meets the old story at the interview (UL10).
- Where the bible and an older LIFE rule disagree, the bible's GOLD rules win, then verified archive facts; proposed numbers in the bible (age 60 endpoint, budgets, prices) stay proposals until the owner confirms.

## Owner decisions (13.12.2026)
- The bible's proposed values are adopted as defaults: the life ends at sixty; a compressed match lasts 4–7 minutes (`MATCH_SECONDS` = 270 s, was 200), a big night (a heist chapter's night) 8–12 (`BIG_MATCH_SECONDS` = 540 s); the 70/15/15 pacing is a target. No new clubs: Dinamo and Union Berlin stay out until he decides.
- The stores inside LIFE (the FAN LIFE store and the club store) are virtual in the game, with a link out to the real shop; no story outcome ever depends on a real purchase, and the game checkpoints before the link leaves. Both are walked into in the street; the FAN LIFE store is open from the first day to the last; any season can be collected (rule life-gold-open-world).
- One branch, thorough local work, one pull request; merge only at milestones. The first merge is the complete vertical slice (P0, the modules, the stores, the first twenty minutes and the matchday, QA'd in a browser).

## Screens built to the contract (20_SCREENS)
- U11 People & work (pause → People & work): People / Work / Promises, read off the life (`lib/life/hood/people.ts`); tabs on a phone, three columns on a desktop.
- U26 Customization: a name (letters, 12) and number (1–99) on an owned FAN LIFE reproduction only; originals are never altered and the club shop does not print (`lib/life/hood/print.ts`, flag `print:<year>`). Preview / Reset / Apply, tap controls only.
- U33 Settings: Controls / Graphics / Audio / Accessibility / Keep screen awake; stacked tabs on a phone, side tabs on a desktop; his HUD rows sit in the section they belong to.
- U38 Career desk: the office meeting room's ledger, contract, chairs, whiteboard, phone and folder (and the business ledger) open it while a founder (G11) or owner (G12) chapter is in hand (`lib/life/hood/desk.ts`). Owner ledger 78 = 60 acquisition + 18 reserve (proposed canon); full / partial / decline recorded once as `desk:<kind>`, nothing invented.
- The shop clerk folds stock on the far side of the entrance table, hands on the stack, never turning to the player (GOLD §21); "Want to see the collar?" only while a shirt is being examined.
