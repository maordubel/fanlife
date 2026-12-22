## life-hero-waited-for · the player opens in his own body (22.12.2026)

Owner, 22.12.2026, from real game frames: until the hero's real body arrived the game showed the old code-built figure, a toy with a ball head; an earlier frame showed no hero at all. This replaces the older line "looks are never waited for" (the life-hood-round skill, `human.ts`) for the player and the first to speak to him.

1. The boot card waits for the player's own look and for the family member who speaks first (Dad): up to about 8 s (`HERO_CAP_MS`, `lib/life/rush-render/arrivals.ts`). Everyone else is held for the card's usual 2 s and comes in at the next moment nobody sees.
2. A phone waits for the light look (the shipped one); his high tier goes on at the next cut.
3. Every body file is fetched twice before it counts as failed, and the kit gets two windows of about 8 s each (`preloadHumans`). The code-built figure is drawn only when the files truly failed.
4. Never forever and never the error card: past the cap the street opens, and what is late is named in the boot report.
5. Held by `tests/life-entry-smooth.test.ts` with a slowed download.
