# LIFE · Director Mode for the owner, street secrets for players (18.12.2026)

Source: bible §4 (`docs/life/master-bible/…`). Two systems that share presentation only, never privileges.

## Director Mode (owner only, P0 for QA)
1. Lives behind the admin login (`requireAdmin`), checked on the server for every privileged route; an in-world hotspot is never authentication.
2. **Mission jump** is first: search by name, id, character, year, place, route; show requirements; start only from a valid checkpoint or a deterministic replay of the canonical prerequisites. If a path needs a different route, say which and block; never set a mission id or mark the past complete by hand.
3. Rehearsals run on an in-memory or labelled QA save: no cloud save, album reward, economy, achievement or leaderboard write. One click back.
4. Lists come from the canonical script (`LIFE_MISSIONS`, the director), never a second hand-kept list.
5. Later in the same system: Express/Fast/Full and Director's Cut, World Inspector, Time Machine, Path Selector, one-click bug capture (build SHA, club, mission, coordinates, era, frame timing, note; no secrets).

## Street secrets (public; the owner approved the first catalogue on 18.12.2026)
1. Cosmetic, session-only, time-limited and reversible: no money, relationship, mission progress, ending or competitive advantage. Codes are secrets, not security.
2. Placed on real props by stable id, era-correct (rotary phone in the 80s, smartphone later), reachable, no map marker. Mobile gets buttons at the hotspot; desktop may also type in free roam (never inside a text field or menu).
3. Opening Pause, the map, a mission, a talk or any panel stops every effect (the secret is mounted only in free roam and its unmount restores the picture); a **Stop effects** button stays on screen while one plays. Effects reset on mission entry, club change, save load and leaving; never stack; never hide a quest person.
4. Words go through the copy system (no user-facing strings in components); tokens and logical CSS properties; no colour a club bans; no yellow on Hapoel.
5. The catalogue (`SECRET_CATALOGUE` in `lib/life/hood/district/secrets.ts`: code, site, era, effect, duration) is shown to the owner on the admin's LIFE desk (Secrets), never in public help.
6. A public Fast Life mode waits until the owner has tested the admin version.
