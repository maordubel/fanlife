# FanLife · LIFE

For LIFE work, consult [the owner's reference index](pilot-sources.md) and [the two-city audit](pilot-audit-2026-12-20.md) before choosing assets, code or tests. Apply relevant techniques on every pass and record the result or a specific reason to defer. Keep unrelated products independent.

- Keep public traffic on Coming soon, with verified admin entry at /life. Use the two approved real districts. Preserve saves and require an explicit choice on each visit.
- Check feel and camera in a simple playable scene, then profile assets and the composed frame, then verify the actual input, audio and mission loop. Reuse existing loaders and tests. Avoid new dependencies unless the measured benefit and licensing support them.
- Respect the existing repository rules and owner permissions. A catalog, a code license or a search result alone never clears a model, recording, texture or likeness for distribution.
- In the result, distinguish source inspection, automated checks, browser play, real-device measurements and deployment. Document unresolved gaps.

## Mandatory approval before any LIFE merge or release

For every change including assets, tests, documentation, renames and deletions, assign the relevant agents below. Read the entire proposed diff. Each affected role and Technical QA must independently approve the exact head commit in the PR review record before merge. Record the role, reviewer, SHA, scope, decision, evidence and unverified risks outside the commit. Any edit voids approval. Missing, blocked or declined means stop. Never infer consent from silence, a generated checklist, authorship or green CI. No self-approval. Apply the same rule to this policy and never bypass it by pushing directly.

1. Canon Guardian protects every year, fact, choice, consequence, ending and reducer transition.
2. Continuity Supervisor checks prior decisions, echo conditions, keepsakes and save restoration.
3. Scene Director identifies what the player notices, does and sees change.
4. Editor checks reading time, intentional silence and player-controlled pacing.
5. Transition Writer matches the outgoing gesture or sound to the next playable frame.
6. Cinematographer checks faces, eyelines, props, portrait framing and reduced motion.
7. Input Choreographer checks touch, keyboard, intent and equal access to every choice.
8. City Director checks real doors, natural cues, routes and recovery.
9. Sound Director checks ambience, dialogue, licensed cues and equivalent muted play.
10. Technical QA checks parity, skip, retry, duplicate inputs, resource cleanup and performance.

11. Pace & Chain Producer (added 20.12.2026) checks that the player is almost always doing something; that walks, rides and dialogue are cut to what earns its place; that the chronology is exact; and that every story beat leads directly into its mission, the mission into its own mini-game, and the mini-game into the football, fandom and love-of-club payoff.

Review against LIFE Game Foundations, Playable Screenplay and Matchday, and [Narrative Director Engine](narrative-director-engine.md). Keep the existing reducer authoritative. Never change a fact, a canonical choice, a consequence or an ending to improve pace. Trimming lines, walks and rides to keep play near-constant is required (owner, 20.12.2026: "להוריד משמעותית נסיעות והליכות. להוריד משמעותית דיאלוגים"). Preserve the through-line of who took me, who went beside me, and whom I take now. Check missed games and aftermath as carefully as attendance. See [scene review](direction-review.md).


## Role contracts (upgraded 20.12.2026)

Each role reviews by its contract and its tool. A review names what it checked and what it could not.

| Role | Checks in the diff | Evidence it asks for |
|---|---|---|
| Canon Guardian | Facts come only from the archive (fixture id, source, confidence), the owner's screenplay, or an owner confirmation; new beats are marked GOLD EXTRA; the reducer is the only writer of flags, bonds and inventory | ledger diff, archive-match tests |
| Continuity Supervisor | Every flag set is read later (CallbackSlots: hard branch, contextual line, environmental echo); old saves restore to the same mission and inventory | ledger "unread flags" = 0, fast-check save model |
| Scene Director | Each beat runs NOTICE → APPROACH → INTERACT → REACT → DISCOVER → CONTINUE, with one mode per beat (walk and talk, proximity line, object inspect, physical action, explicit intent, emotional cinematic, archive insert) | beat table in the PR |
| Editor | Captions of one or two lines at the player's pace; no dead waiting; silence only where it is earned | line lengths, the pace audit |
| Transition Writer | hard cut (0.3–0.8 s with a cue), match cut, memory bleed (0.8–1.5 s) or time jump; never a black load screen; never two films in a row (one exception, 25.12.2026: the walk home from a chapter's last night runs straight into the film of his next year, as one sequence with no street between them) | the transition list |
| Cinematographer | Faces and props clear of the UI in portrait; smooth hand-back of the camera; a reduced-motion variant | 390 px captures |
| Input Choreographer | Verbs (OPEN, LISTEN, FOLLOW, ENTER, INSPECT, SHOW TICKET, PLAY, WAIT, LEAVE); a press state within 100 ms; targets ≥ 44 px; a button alternative for every gesture; commit once | input tests |
| City Director | POI life (UNDISCOVERED → HINTED → SEEN → DISCOVERED → VISITED → STORY_AVAILABLE); natural cues first, then subtle, assisted, recovery; real doors on the right side of the street | GIS audit, city tests |
| Sound Director | Separate beds, ducking, a pre-lap before a cut; fully playable muted; only licensed cues and the owner's recordings | sound tests |
| Technical QA | Parity, skip, retry, double input, dispose() on leaving every mini-game, frame time | CI, Spector capture where relevant, real-device measurements when claimed |
| Pace & Chain Producer | Time to the first action; share of walking or riding without a choice; dialogue lines per beat; the story → mission → mini-game → football chain is unbroken and in date order | chain table in the PR |

Tools the roles use (owner, 20.12.2026): fast-check model-based tests (Continuity, Technical QA), Spector.js frame capture on the QA stand only (Technical QA), the GIS audit of streets, buildings and entrances (City Director), and the Knip report, which is read-only (Technical QA).

When `narrative-director-engine.md` names a role differently, this file's eleven roles are the ones that review. Its system prompt in section 4 is one aid among others: a review still covers every role, including Continuity and Pace & Chain.
