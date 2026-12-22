## life-hero-waited-for · the player opens in his own body (22.12.2026)

Owner, 22.12.2026, from real game frames: until the hero's real body arrived the game showed the old code-built figure, a toy with a ball head; an earlier frame showed no hero at all. This replaces the older line "looks are never waited for" (the life-hood-round skill, `human.ts`) for the player and the first to speak to him.

1. The stage is built at the story's own age (a new life is 6, a saved teenager his age), so the body and the look waited for are the ones he plays in.
2. Before the stage: the player's body and his father's. A first window of 8 s; whatever has not come is fetched afresh (a stalled download as well as a failed one) for 4 s more; only then the code-built figures (`bootBodies`, `kit.ts`). The manifest and the clips are fetched again after a failure too.
3. Then the boot card waits for the player's look and Dad's (the first voice) up to 8 s (`HERO_CAP_MS`, `arrivals.ts`). They are asked for before anyone else's; the others start when those two are in or the cap is past, and change at a moment nobody sees.
4. Worst case on a slow line: about 20 s of boot card (12 s for the bodies, 8 s for the looks), with the bar moving; never forever, never the error card. What is late is named in the boot report.
5. Held by `tests/life-entry-smooth.test.ts` (a slowed download, a stalled one, a failed one).
