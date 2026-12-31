# Every site is on Vercel's free plan, and no project may pass its share (31.12.2026)

Owner, 31.12.2026: "so we go back to it, but with clear rules for all the projects not to pass the quota!" and "we work for free, that is the point."

Google blocked the billing account while it handled the refund, and every site on Cloud Run answered 503. All of them went back to Vercel's Hobby plan the same day. Hobby never bills. It does something else: when **one** monthly allowance of the team runs out, **every** project of the team is paused, as on 10 and 12.11.2026.

**The month, for all projects together:** Active CPU 4 hours (about 480 seconds a day), 1,000,000 function calls, 1,000,000 CDN requests, 100 GB to visitors, 10 GB from functions, 5,000 made pictures, 100 deployments a day, one build at a time with 8 GB of memory.

**Who gets it, in this order** (owner, 31.12.2026): 1. FAN LIFE with LIFE · 2. OFFSIDES, DUBID and dubelteam.com · 3. THE WORKER and Take Me Out · last, FUCK YOU and Retzach. When the month is in danger, the last ones are paused first.

| Share of the CPU a day | Seconds |
|---|---|
| FAN LIFE with LIFE | 280 |
| OFFSIDES, DUBID, dubelteam.com | 90 |
| THE WORKER, Take Me Out | 40 |
| FUCK YOU, Retzach and the rest | 20 |
| Kept free | 50 |

**The rules, for every project:**

1. **Only `main` is deployed.** No previews (`git.deploymentEnabled` names `main` alone), and nothing is built when nothing the site runs changed.
2. **A public page is kept by the CDN.** A page that is the same for every visitor carries `Vercel-CDN-Cache-Control` or is static. A page that renders on every visit needs a reason.
3. **No clock faster than an hour calls a site**, unless the answer costs under 50 ms. Heavy work runs in GitHub Actions.
4. **One read, not a hundred.** Listing a hundred files with a hundred requests took 94% of the month in October 2026 (`readPrefix`).
5. **Pictures are served as they are** (webp, `images.unoptimized`), never through Vercel's picture maker.
6. **Scanners and robots without visitors are stopped before the site** (Cloudflare's firewall in front of FAN LIFE; `robots.txt` everywhere).
7. **No paid switch**: no Pro trial, no Observability Plus, no add-on. A limit is answered with less work, never with a card.

**In FAN LIFE:** `next.config.mjs → PAGE_KEPT / RECORD_KEPT` keep a page an hour and the record's pages a day, then answer the old copy at once while one render refreshes it. A save in the desk drops them all (`lib/master/durable.ts → agePages`). LIFE, the desk, the APIs and the visitor's own pages are never kept. The site goes up once in six hours at most (`scripts/vercel/should-build.mjs`), because a deployment stores about 1 GB and empties the kept pages; `[deploy]` in the commit's message sends it at once. The build runs without webpack's memory cache and without the type check (CI is that gate): 6 GB instead of 11.

Measured on 31.12.2026: a warm page takes 40 to 180 ms of CPU, the first page of a club on a new instance 1 to 4 seconds, and the hub had about 9,000 requests a day.

**The check:** four times a day a scheduled Claude task reads the CPU of the last half hour by project (all Hobby shows) and warns at 70% of a share; Vercel itself writes to the owner when a monthly allowance nears its end. Cloud Run's workflows stay, by hand only (rule cloud-free-tier).
