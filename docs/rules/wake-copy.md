# A server that wakes reads what the last one worked out (25.12.2026)

Owner, 25.12.2026: shorten the wake. Cloud Run stops the one instance after a quiet spell and its memory goes with it, so the next visitor waited 20-30 s: the front page loaded and judged all 21 clubs (9 s of one CPU here, more on Cloud Run) only to know which gates are open, and asked the fixtures provider for every club again.

- `lib/perf/wake.ts` keeps a small answer in the control room's store (`wake/<name>.json` in `worker_fanlife_files`, one row each, overwritten, a few KB). It is a shortcut only: no store, a refusal or a broken file, and the caller works it out as before.
- `lib/home/club-gates.ts` keeps which gates each club's data can play. Its key is everything the answer depends on: the build, the owner's player overrides, and the etag of the desk pack and of the approvals of every club with no repository pack. A new input to a club's readiness joins that key. Nothing is kept when a club failed to load.
- `lib/fixtures/service.ts` keeps the fixture feed. An old one is answered and refreshed behind; a match that is over is dropped when it is read.
- The first render after a deployment still works everything out, before the new revision takes visitors.
- A page that needs only a few facts about every club never loads the clubs for them. The short front page no longer reads the archives behind the long one's hero.
