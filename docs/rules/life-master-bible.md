# LIFE · the Master Research & Production Bible governs LIFE work (18.12.2026)

Owner, 18.12.2026, in meaning: integrate the consolidated bible, use it, give rules for using it, and know how to use every tool that moves us forward and can be taken for our own use to save work. Always think how to upgrade us, make things easier and import ready-made things.

Source: `docs/life/master-bible/LIFE-MASTER-RESEARCH-PRODUCTION-BIBLE-2026-12-18.md` (consolidates 15 briefs). It is an engineering reference, not a screenplay and not permission to deploy. Current repository truth overrides any status it quotes.

## 1. What wins when things disagree
1. The code on `origin/main` and the live database (CLAUDE.md, step 1).
2. Story lock: the canonical screenplay, chronology, characters, choices, consequences, endings and saves (bible §2.1.2). Presentation may change; semantics may not, without the owner.
3. The bible: §2 (direction/UX master) for presentation, §4 (Director Mode and secrets) for QA tools and public secrets, §1 and §5 (city completion and import) for technical integration.
4. Older LIFE rules, where they do not conflict. A later owner decision recorded as a rule beats the bible.

## 2. Priority order (every round)
- **P0:** one playable runtime, narrative parity, responsiveness (input and frame time), navigation, input, overlay safety, save integrity, Director Mode mission jump.
- **P1:** cast, motion, rooms, city authenticity, cinematic polish, audio.
- **P2:** experimental sources and expansion (other clubs' cities, new tools without a measured gap).
- Story integrity and smooth control > understandable actions > cinematic quality > decorative effects. Never trade the first two for the last two.

## 3. The direction grammar (bible §2)
- **Show → let me do → show the consequence.** The loop is NOTICE → APPROACH → INTERACT → REACT → DISCOVER → CONTINUE.
- Verbs, not menus: `OPEN`, `LISTEN`, `FOLLOW`, `ENTER`, `INSPECT`, `SHOW TICKET`, `PLAY`, `WAIT`, `LEAVE`, only when valid now. One primary action plus at most two contextual ones; Map, Pause and inventory stay put.
- The world stays visible: conversations are staged where they happen. All canonical options stay reachable; a nuanced choice keeps its explicit wording.
- Walking away, losing focus, a slow device or a timer is never consent or refusal unless the canon already says so.
- One overlay owner (`explore`, `conversation`, `inspect`, `archive`, `minigame`, `cinematic`, `pause`, `recovering`); every overlay defines entry, return, back and error. An external page is always announced ("leaves LIFE") and returns safely.
- The direction layer is presentation only: the story reducer is the single authority; a press acknowledges at once, effects apply once at commit (idempotent key).

## 4. The city (bible §5, §6)
- The districts exist (Hapoel Tel Aviv, Panathinaikos). Do not rebuild them or add clubs to the city in a polish pass; fix seams, collision, camera, lighting and readability where play reveals a gap.
- Discovery state (UNDISCOVERED → HINTED → SEEN → DISCOVERED → VISITED) is presentation, never progression. Mandatory goals never need a hidden-pixel hunt: landmark, then optional route, then recovery.
- Modern map data is not proof of the past: era overrides per feature with source, date and confidence. ODbL obligations go beyond a credits line.

## 5. Evidence before "done" (bible §1.6–1.7, §2.14, §2.16)
- Every performance claim names the commit, device/browser, viewport, DPR, quality, route, year and cold/warm cache, with p50/p95 frame time and draw calls before and after. Software GL and emulation are not device proof; say so.
- Proposed targets (not yet measured): desktop ~60 FPS, p95 ≤ 20 ms; mid-range phone ≥ 30 FPS, p95 ≤ 40 ms; input to visible feedback p95 ≤ 100 ms; cold start to first control ≤ 5 s. A miss is reported, never hidden.
- A screenshot alone is not playability. Per city and platform: new game to control, walk/run/turn, Dad and another named person, home and kiosk in and out, a branching dialogue and mission, the ground, a mini-game, save/reload, an era jump.
- Narrative parity: changed edges are tested against the old graph (choices, effects, required lines, end states); coverage gaps are written down, never "all dialogues fixed".

## 6. Delivery
- Few cohesive PRs (owner, 7.12.2026), each with a rollback switch or a clean revert path, the universe check, what was verified and what was not.
- Reports to the owner in Hebrew, short; the evidence lives in the PR and the project status doc.
