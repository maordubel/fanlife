# LIFE · one work plan from every report (19.12.2026)

Sources read in full: Playable Screenplay & Matchday spec, Game Foundations (HE), Master Research Bible, Production Audit 18.12,
Direction/UX Master, master-todo 18.12, handoff 18.12, Expansion Research, three.js life guides (×3), realism v2,
rendering polish guide, controls/camera guide. Story law: the score already happened; the player decides where they stood,
who stood beside them, what they knew, and what it cost (spec §0). Status marks are from code reads, not playtests.

## Order of work (waves)

**Wave 1: it must hold in the hand (now)**
1. iPhone High: fresh canvas per rebuild (done, #843), SMAA on the real city (done, #843). Next: KTX2 textures for cast and
   city (the real memory fix), mirror target 128×256 on phones, a phone-High budget so the governor never has to drop to Lite.
2. Real-phone measurement route (home, door, kiosk, shop, talk, map, drive, stand, dusk, crowd): p95 ≤ 33 ms, input ≤ 100 ms,
   no stall ≥ 250 ms. Desktop 2 s stall; 3D freeze after slow frames while the UI clock runs.
3. A1 action press does nothing · A2 no departure to a mission · A3/A4 all 10 rooms in both cities, no empty rooms (build
   failures are swallowed: count and report them) · A5 room standers' feet on the floor · A6 off-ground standers at the gate.
4. Controls: one input owner (explore / talk / inspect / minigame / cut / pause), pointercancel and blur resets,
   camera restore after a conversation. Free look (done), sitters on chairs and resting hands (done).

**Wave 2: the matchday pilots (the proof of LIFE)**
5. Pilot A · 24 May 1986 Getting to Bloomfield: key in the drawer → follow the people east → Gate 7 threshold (SHOW TICKET,
   paper tear) → match from a child's height → find Dad. Inside / late / outside each with its own action, sound, aftermath.
6. Pilot B · 12 May 1990 How Many Do We Need?: knowledge events (happened / reported / known), Dad's radio, another radio,
   a spectator; "Heard from…"; no TV; nothing leaks through pause or save. Radio AUTO TUNE fallback. Reused for 2 May 1998.
7. Pilot C · 1996–97 Gate 7 with Dad vs Gate 5 with the friends: two places, two sounds, a callback only one route can
   trigger; the Double recalls the history.
8. Matchday Card as data over the one story writer; one commit per outcome; uninterrupted capture per pilot.

**Wave 3: the story told by doing**
9. Canon ledger: one row per reachable node per club (source line ids, emotional question, verb, reaction, next anchor,
   callback, status mapped / implemented / played / blocked); conflicts marked for the owner, never invented.
10. Conversion: show → act → consequence; hook in 5 s; pop-ups only where the action happened; one want, tic, voice per
    character (Barry, Michelle, Soko keep their function).

**Wave 4: what a fan keeps**
11. Fan treasures: shirts worn exactly (accuracy pass, fit on the rig), sticker album, shop walk shelf → till with the real
    shop door (18+, leaves LIFE and returns safely), swap rails with real fans' closets, an item changes hands once.
12. FAN LIFE mini-games only where the story calls: street football with Ofir (2A), Build the Goal as an optional memory,
    radio tuning, bus time and money, shirt memory, All-Time XI late in life. Never control of the score.

**Wave 5: the world and the picture**
13. City: rooms rotate as one unit around their door; seam pass; POI states hinted → seen → visited with SHOW ROUTE and
    HELP ME FIND IT; two period landmarks per city; Athens café/bus anchors.
14. Urban life by era: buses with CC0 doors and air brakes, balconies (laundry, shutters, AC), sidewalk decals, period
    vehicles, shop windows with depth (fake-interior shader), home devices by year, generic period shoes.
15. Picture: anisotropy sweep, bloom on emissive only, three-mesh-bvh for camera and ground rays, era LUT grade (owner eye),
    vegetation wind. Bodies: foot IK on kerbs and stairs, grip points (cup, door, paper, scarf), lip timing (Rhubarb).
16. Sound: one voice pipeline, mix buses with ducking, room tone and footsteps per floor (Freesound CC0), the four soundtracks.

## Owner decisions (one line each)
1. New missions and mini-games vs the locked screenplay: may new beats be added if marked GOLD EXTRA for your review?
2. iPhone: is an automatic drop from High to Lite acceptable when the phone runs out of memory, or must High always hold?
3. Live fan-to-fan shirt swaps inside the world: in scope now, or keep the link to the site's closet?
4. Hapoel Petah Tikva abroad trip: approve an alternative (no Feyenoord trip without a documented journey).
5. Fewer than 13 distinct endings, if the count confirms it: a writing decision.
6. cup83-archive.mp4: may it be published?
7. Tel Aviv / Athens GIS licences before derived data ships.
8. Declare Tel Aviv and Athens final (gates the next city).
