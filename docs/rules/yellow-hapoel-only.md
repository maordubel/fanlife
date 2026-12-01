# The no-yellow rule is Hapoel Tel Aviv's only (1.12.2026)

**Decision (owner, 1.12.2026 11:27, verbatim):** **"חוק הבלי צהוב חל אך ורק על הפועל תל אביב"** — the no-yellow rule applies only to Hapoel Tel Aviv.

**Why:** rule 8 was written in THE WORKER, where every surface is Hapoel's and yellow is the other club's colour (Maccabi Tel Aviv's). FAN LIFE inherited it as an absolute and enforced it on every club: the LIFE street, the album, Legends, Away Days, the press, the browser sweep and the tests. For AEK Athens, Fenerbahçe or anyone whose own colour is yellow, that ban had nothing to protect.

**What changed:**
- One function decides who the rule is for: `lib/brand/yellowBan.ts → yellowBanned(clubId | {clubId, host, surface})`. It is true only for `hapoel-tel-aviv`, its pages (a host that resolves to it), LIFE for that club, THE WORKER's own host (`theworker.dubelteam.com`) and THE WORKER's art, brand and shell (`worker-art`, `worker-brand`, `worker-shell`). It is false for every other club and for FAN LIFE's hub surfaces with no club (the magazine, the home page, the shop, the legends hub). `lib/isYellow.ts` still answers only "is this colour yellow?".
- Every runtime check that banned yellow for everyone now asks `yellowBanned` with the club it draws for: the LIFE shell accent (`lib/life/hood/shell.ts`), the stall balloons, the bazaar lanterns, the dusk scarves and the street bunting (`lib/life/rush-render/`), the Flow street pictures (`flowStreet.ts`, `flowFits`), the Away Days photo pipeline (a job is Hapoel's unless it names another `club`), and the browser sweep (`qa:sweep`: the club-less home page reports yellow without failing, unless the sweep runs on THE WORKER's host).
- Restored at runtime, no recolour of anything else: a non-Hapoel club's own yellow is no longer dropped from its LIFE accent, balloons, scarves and bunting (e.g. AEK's yellow shows as itself).
- Tests that asserted no yellow for all clubs assert it for Hapoel; `tests/yellow-ban.test.ts` proves the function true for Hapoel and THE WORKER and false for AEK, Olympiacos and a club-less hub page.

**What stays:**
- Everything Hapoel: its club pages, LIFE for Hapoel, THE WORKER's host, art (`public/life/worker`, the worker-art import and its zero-yellow test), brand (the badge) and the two-plate shell (`app/globals.css`, `tests/brand.test.ts`). The owner-approved exemptions in `lib/brand/yellowExemptions.ts` remain Hapoel's and are still granted one asset at a time.
- Shared pieces Hapoel's street also uses (one sky, the decade bill tables, Hapoel's town row) stay free of yellow, because Hapoel prints them.
- Rival-colour rules, unchanged: a club's own policy (`lib/clubs/theme.ts → forbiddenColor`, a skin's `policy` and `rivals`, the magazine's `[data-rival-no~='yellow']` re-point) is asked beside `yellowBanned`, never replaced by it. A club whose rival wears yellow still never gets yellow on what its fans choose; Hapoel's legacy yellow rule stays in its own pack.
- Nothing existing was recoloured. Yellow is now allowed on non-Hapoel surfaces; it is a design choice there, not a default.
