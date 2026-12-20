# LIFE | Playable Screenplay & Matchday Direction
**Developer handoff · Dubel Team / FAN LIFE · 19 December 2026**

## The brief in one sentence

**The score already happened. The player decides where they stood, who stood beside them, what they knew, and what it cost them to be there.** Make the existing screenplay playable, not shorter. A match is a dramatic event that starts before kickoff and ends after the player understands what happened and carries something into the next day.

### Build this first
1. **Hapoel, 24 May 1986: Getting to Bloomfield.** Build one continuous day from the key in the drawer to wherever the player ends up after the match. Prove inside, late, and missed versions. This is the first acceptance slice, not a new game opening.
2. **Hapoel, 12 May 1990: How Many Do We Need?** Prove that a second match can be experienced through timed, imperfect information while the player stands somewhere else. This is where LIFE stops feeling like a generic stadium game.
3. **Prove two different experiences of one fixture:** Dad vs friends in the canonical 1996–97 split, with different approaches, sound, actions and a later callback. Add an Athens day after the shared systems work; choose a verified fixture and approved local story, not a Hapoel scene with different shirts.
4. Only then convert the full canon in chronological batches. No new plot, venue, gate, character, relationship outcome, or match fact to fill a gap. Route unresolved story issues to Maor with the exact source conflict. No release without playable evidence.

## 1. Lock the story; change how it is told

**Source priority:** current approved LIFE story graph and owner decisions → original THE WORKER screenplay and character material → presentation design. Real football and basketball facts come from the verified club archive, not from either script when they conflict. The September scriptbook documents the 1980s–2000 story and outlines later decades; it does not, by itself, establish the full current LIFE story. Do not copy its old implementation counts or treat its outline as a finished screenplay. Keep original character IDs, faces across ages, motivations, intentions behind dialogue, emotional ambiguity, dependencies, consequences and endings. Protect Michelle, Barry and Soko as characters with a function, not decorative cameos; keep memorial-character rules. Preserve the father-through-line across life routes: the child who was carried learns what it means to take Dad to a European away match. Audit that ending against the current graph; flag missing routes rather than inventing eligibility, a fixture or a trip. In particular do not imply a trip to Holland from Hapoel Petah Tikva ticket stubs.

**Separate three layers.**
- **Historical truth:** fixture IDs, competition, date, teams, venue, scoring timeline, result and confidence. Read-only. Do not give the fan an input that changes history. Missing scorer or minute stays unknown. Reenactments and archive are explicitly distinguished.
- **Player experience:** route, companion, admission/lateness, POV, what the player saw, learned or missed, how they responded. A rumor is never promoted to fact by a camera cut. Canon controls which variations are available.
- **Presentation:** staging, camera, sound, prompts, accessibility, approved archive inserts. Changing an angle or skipping a clip must never silently change the story.

**Adapt each canon scene through a ledger.** One row per reachable node and outcome, including quiet scenes and opt-outs. Columns: source revision + node/line IDs; club, date/era, age; emotional question; required story facts/lines; entry predicates; player verb and object/NPC; alternatives/failure recovery; immediate visual/audio reaction; canonical transition/effect; next playable anchor; later callback; assets/provenance; test IDs. Label rows *mapped*, *implemented*, *played*, or *blocked*, separately. Include originals of cut or relocated lines in the ledger. Do not flatten a nuanced choice into a gesture if that gesture has another meaning. Keep short honest words for those moments. Preserve relationships in behaviors: who waits, who walks ahead, who hands over a ticket, who brings it up years later.

## 2. Make missions happen in the world

Every mandatory beat answers **what am I trying to do, what can I do here, and what changed because I did it?** Write an actionable card: **hook → action → visible reaction → new situation**. Existing repo direction uses 5–15-second beats; use that as a writing unit, not a timer or a ban on quiet. Reserve forced stillness for a moment worth holding. Good action here includes tuning, choosing who to follow, trapping a ball, checking a notice, getting a ride, finding a sightline, listening under pressure or deciding not to go. It does not require combat, a timed button prompt per line, or a fetch quest between film clips.

- **Lead with evidence in the street.** Dad looks toward the gate before a prompt appears; a bus is audible before the marker; scarf colors and a crowd flow lead to a visible turn. Use a single readable objective once needed, e.g. “Find Dad at Gate 7,” then a hint on request or after clear difficulty. Map, arrow and walkable route must agree. Continue an open conversation while walking where canon allows. No objective that points through scenery or hides the target under UI.
- **Let the player act before explaining.** Pull the drawer, hear keys, show the next exit; do not make a character explain that a key is in the drawer and then show a second modal. One immediate press response, one meaningful world response, one committed effect. No fake success while persistence is pending.
- **Make travel playable or cut it.** Build a meaningful segment around a fork, street game, ticket conversation, timing window or anticipation. Keep an unbroken walkable home-to-terrace route, even where an earned short transition is available. If a stretch adds nothing on repeat runs, shorten it with a consistent match cut or allow optional travel, never teleport past an unresolved choice. A slower breath with Dad can earn its length; empty traversal cannot.
- **Give friction a story role.** A lost bus creates a different vantage or conversation. A poor shot in the alley changes the next exchange or allows a quick retry; it cannot corrupt the real fixture or block the whole life. No cooldown loops, compulsory collectibles, grind or reward for repeating chores. Make a second run interesting by what the player did not see, not because they have to earn another currency.

## 3. Direct every fixture as its own short film the player inhabits

Give **every attended, heard or narrated fixture** a Matchday Card, even when it only takes three beats. Do not make every fixture equally long.

| Phase | Player-facing job | Direction and handoff |
|---|---|---|
| 1. The day takes shape | Discover what is at stake; prepare, promise, choose a companion or plan | Open on one specific object or ritual: shirt on the chair, paper with the table, radio already on. Show the real opportunity window before it matters. |
| 2. The journey | Take a plausible route, solve one meaningful obstacle, or commit to a competing obligation | Use period-correct transport, people and landmarks. Early and late routes hear different buildup. Travel opportunities are visible before closing; do not punish pause/loading. |
| 3. The threshold | Show a ticket, find someone, choose a standing place, tune in, or ask for news | Paper tear and turnstile, radio hiss and carrier, or crowd heard from outside. Give control back at a clear position, with the objective and camera agreeing. |
| 4. The match | Experience selected passages through that vantage, with reactions and meaningful fan actions | Ordinary attended fixtures: test roughly 4–7 minutes of compressed match, not a quota for every fixture. Build from anticipation → one turn → release or silence. Mark skipped minutes; no fabricated plays presented as archive. Big nights can earn more time. |
| 5. The walk out or switch-off | Find Dad, wait with a friend, hear the other score, go back to work, take the fact home | Whistle is not completion. Close when the player gets the verified information or reaches an authored “still don't know” route. Show the emotional response before an optional single aftermath card. |
| 6. The next day | Notice who remembers and what changed | Reuse a shirt, stub, newspaper, absence or gesture in later scenes. Do not turn loss, lateness and absence into a generic “failed” screen. |

**Route contracts.** Support canon's eligible versions: **inside**, **late**, **radio**, **TV**, **at work**, **told by a friend**. Do not enable all six on every fixture: e.g. no TV on 12 May 1990 per the scriptbook. Inside: moving to see, reacting, joining a chant where appropriate. Late: opening sound from outside, not a restart at minute zero, and learn what you missed from someone. Radio: a quick accessible tune and distinct reception; let silence matter without making dexterity the gate. TV: era-correct device and an approved live feed, reenactment or permitted clip, not omniscient info. Work: keep the existing obligation while deciding when to listen or ask. Friend: hear their account, including uncertainty; verify through an eligible later source if the script requires it. Each valid route needs a **different action, different sensory staging, and a distinct aftermath or memory source**. No duplicate scene with a different label.

**Matchday Card minimum:** archive fixture IDs and where/when the player is; the human question; time windows; route permissions; map anchors; one signature visual and audio cue; timed truth events; when each reachable channel releases what; pre-match, kickoff/first signal, turn, aftermath and later callback; clip and music provenance; missing-data fallback; save checkpoints and QA matrix. Historical Gate 7 / Gate 5 staging, standing concrete vs seats, Ussishkin and Leoforos are era-specific. Verify the fixture, stands, crowd access, colors, entry and signage before depicting them. Never assume a later stadium photo describes an earlier decade.

## 4. Direct three playable proofs

### A. 24 May 1986 | Getting to Bloomfield
**Question:** Can Pogi find Dad after setting out on his own?

| Beat | Action and direction | Branch and acceptance |
|---|---|---|
| Key in the drawer | Start in the existing home beat. Close sound of the drawer and keys; frame the exit so the next thing to do is obvious. Keep the canon exchange with Dad and his departure. | If the player walks away, the key remains findable; opening/closing Help never consumes the opportunity window. |
| After the people, east | Hand camera back to player on a valid sidewalk. Follow recognizable people and period street sound, with one optional directional hint rather than a glowing trail. | A wrong turn has a legible recovery. The walk from home toward Gate 7 works uninterrupted, including corners, gate approaches, stairs and camera clearance. |
| At the gate | Crowd comes through before the pitch is visible. Use the canonical entry conditions. Briefly frame the threshold; return control facing the correct playable area. | On-time, late, and outside routes diverge before the fixture reveal. Late player hears what they missed; outside player gets the authored street aftermath, not green “mission passed.” |
| Match and aftermath | Reveal from the child's height. Preserve hearing/crowd perspective; use a fixture-verified archive insert only if rights allow. After the big beat, finding Dad or ending elsewhere lands the day's question. | Same historical result across runs. Record who was there, what was witnessed, and the authored ending only once. The missed run has a complete scene. |

### B. 12 May 1990 | How Many Do We Need?
**Question:** Can I understand what has to happen if I can only be in one place?
- Kitchen before leaving: turn the paper or point to the existing calculation; let the player see the local objective. Never gate this on mental arithmetic or knowledge of football rules.
- Gate 7 uses the authorized routes: with Dad, by ticket, or wait until halftime where eligible. The second fixture runs on the same narrative timeline, not a second playable world. Select a verified release order for Dad's radio, another radio and a spectator's retelling. Display “Heard from…” as needed. Do not show the other score early on the HUD or in subtitles.
- Script a practical player verb for each source: tune, approach/ask, tell Dad once information is known. Have a visible answer or reaction in the next beat. Distinguish **happened**, **reported**, **known to player**. A conflicting rumor can be heard without clearing the objective.
- Close after comprehension, not after the local whistle. Assert that pausing, loading, saving mid-listen and reopening cannot leak truth, double-fire a broadcast, or lose a valid way to resolve the scene. Reuse this contract for **2 May 1998, The Shoelaces**, with a newly authored emotional response and existing delayed callback, not the same lines or suspense pasted forward.

### C. 1996–97 | Dad vs friends is two places, not two buttons
At the canonical stadium fork, the Dad route is guided by his pace and a familiar Gate 7 sightline; the friends route is guided by a different gathering and chant at Gate 5. Give each a contrasting approach, a place-specific action and a callback the other route cannot trigger. These are staging proposals; keep canon's prerequisites and exact relationship effects. Where an authored route permits missing a promise, play the reunion rather than silently deducting points. The Dad route is not “good” and the friends route is not “bad.” Each changes what the player remembers. Check that the Double calls that history back, including previous switches, not just the current gate.

## 5. Cut like a film, return control like a game

| Reference | Rule to implement in LIFE |
|---|---|
| *Trainspotting* | Cut on physical action or sound, not on completion text: drawer click → latch → turnstile. Use Maor's music where the edit needs momentum; let the crowd or silence take over at the turn. No soundtrack imitation or lifted assets. |
| *City of God* | Revisit an object or place from a new point of view. A gate previously framed over Dad's shoulder can later be shot from the friend's side. Use an occasional dated chapter card; replays cannot rewrite event order. |
| *Forrest Gump* | Put one person's gesture beside verified history. Fit the archive into the moment, label date/source, then return to the same emotional question. If imagery is unavailable, use in-engine staging instead of pretending reconstruction is footage. |
| *The Last Dance* | A short retrospective voice or approved testimony can deepen an already-played decision. Put it after the action, not before kickoff; show whose memory it is. No retrospective insert that reveals information the player has not earned. |
| *Requiem for a Dream* | Borrow the idea of a recurring sensory motif, not the film's style wholesale. Repeat a familiar gate sound years later, but change the company, timing or silence around it. |

**Delivery modes:** (1) playable with cinematic camera/sound, still responsive; (2) short skippable authored interruption only for a reveal, transition or critical performance; (3) optional **Director’s Cut** replay of already-seen sequences, with expanded approved footage or alternate edit, no spoilers, writes or repeat reward. Keep distinct from owner-only **Director Mode** mission jump/rehearsal. Default play never makes someone watch two films in a row or replay the opening on Continue. Each authored shot specifies subject, camera start/end, audio in/out, trigger, max hold, skip/reduced-motion variant, safe handback pose, and required fact delivery. Skip/reduced motion lands on equivalent state and gives an accessible concise cue where needed. Repeat runs can skip seeing the edit without skipping making the choice.

**Sound is narrative.** Separate ambience, crowd, PA/radio, voice and score. Pre-lap the next sound before a real cut, duck music for a voice, write purposeful silence after a missed chance. Use approved original Hapoel recordings where they belong, not for Panathinaikos; use club-local equivalents where cleared. Preserve Rafi's Greek music on each entrance to his kiosk per approved direction; do not drown the scene. Caption pivotal audio with source and uncertainty, e.g. “[Radio, breaking up]” with accessible alternatives to tuning or beat timing. Audio off cannot make a route unsolvable.

## 6. Engineering contract: reuse the runtime, make it testable

- Confirm current story reducer, archive resolver, map adapter, save format and input router at the baseline SHA. Reuse them. Implement Matchday Cards and scene direction as data layered over **one** canonical writer. Suggested fields below are conceptual, not claims about existing APIs:
~~~text
Matchday: canonNodeId, archiveFixtureIds, locale, anchorsByPhase,
          phaseGraph, allowedRoutes, opportunityWindows, knowledgeEvents,
          cueRefs, fallbackByChannel, checkpointIds, callbackRefs
Beat: beatId, prerequisites, sourceLineIds, playableVerb, feedback,
      viewOfKnownFacts, cut, nextBeat, canonTransitionRef
Run state: schemaVersion, runId, phase, beat, route, timeCursor,
           learnedFacts, decisionCommitIds, resumeAnchor
~~~
- **One commit per outcome.** Use a stable save/run, node and decision identity; retries, double taps, restoring checkpoints and skipping cinematic cues cannot repeat effects. Separate rehearsal/replay state from progression on both client and authoritative save boundary. Migration preserves all existing saves on active branches; map invalid/orphaned anchors to a safe equivalent and keep a rollback flag with a tested path. Never reset Maor's save or mix test reports with live player progress.
- **One mode owns input.** Free roam / interaction / cut / pause or map must switch explicitly; no double bindings, invisible blockers or moving through a modal. Hand back focus and camera to one safe pose. No held input leaking into a new scene. Local press/focus feedback by the next rendered frame; character/audio reaction within the next second under normal load. Touch controls remain large and reachable; two genuinely distinct actions are side by side when it fits, with fallback for a short screen. No required drag, color-only cue, or controller-only/keyboard-only branch. English player-facing UI.
- **Spend performance on feeling.** Stream nearby areas first, preload threshold audio and the next shot at the approach, keep archived video off the critical path and fade to an available equivalent if missing. Never stall controls while loading polish; cap high-cost crowd, shadows and effects before reducing responsiveness. Test actual touch/frametimes on short iPhone Safari and midrange Android Chrome, plus keyboard and mouse on desktop. Initial budget for the named baseline device: stable 30 FPS target (p95 frame ≤33.3 ms during controllable segments), no ≥250 ms main-thread stall during action; measure and report failures, do not claim these targets are current performance. Log locally or in the existing QA tooling: time to control, first meaningful action, prompt retries, dead travel, frame time, missed controls, save restoration and branch taken.

## 7. Full-story conversion ledger: where to start each adaptation

These are **direction assignments** from the original scriptbook, not new dialogue or a current runtime inventory. Reconcile every row against the current graph and enumerate all newer LIFE chapters and club scripts in the same format.

| Canon chapter | Play this first; keep this consequence |
|---|---|
| First memory / intro | Child's point of view on Dad's shoulders; transfer to gameplay cleanly. The motif comes back when roles reverse. Verify exact intro mapping against current graph. |
| 2A Alley | Rachel's bread request is a choice against the start of Ofir's street game; let the player learn the rules by playing. |
| 3A Second Red Home | Follow Efi's invitation to Ussishkin. Keep prior eligibility and the difference between seeing parquet and staying on the step. |
| 4A The Shirt | Let the player see their own savings and pick a way to fund the shirt; don't make three repeated errands mandatory. |
| 5A In Your Shirt | Dress and meet Dad at Gate 7, with separate late arrival; the shirt stays meaningful in later years. |
| 6A An Ordinary Disappointment | Loss of signal at the canon minute; choose whether to seek Liron or stay in the rain-and-radio silence. |
| 7A The Week Before | Eavesdrop/read the neighborhood's anxiety; ask Dad or don't; carry the promise where made. |
| 8A Getting to Bloomfield | Home → gate → the actual event → aftermath as in Slice A. |
| 1B How Many Do We Need? | Parallel fixture information as in Slice B. |
| 2B There Is Another Home | Stage the classroom note, permission at home and the Ussishkin door. Hearing the derby through the wall is its own ending. |
| 3B The Cup Is Red | Money, the 18:30 bus and Efi vs Ofir vs TV with Dad. Meet by Ussishkin if eligible; the basketball final itself is at Yad Eliyahu. Give the second-half arrival its own entry. |
| 4B The House Breaks | Give each game of the series a different viewpoint or emotional turn; the deciding game's journey has stakes rather than a travel montage over all routes. |
| 5B Number Seven on the Wall | Rafi's radio and the room's poster are two time-separated beats; keep, fold, or remove only as canon allows. |
| 6B No Single Place to Stand | Dad/friends gate history, then the ride and its tradeoff. Use Slice C. |
| 7B The Hall Can Go Down Too | Ussishkin or Bloomfield: make both destinations readable before committing; no magic way to occupy both. Return to the hall later on the authored beat. |
| 8B The Shoelaces | Track two locations and staggered information; finish when the night is understood. Preserve the authored range of responses and the long callback. |
| 9B It Doesn't End When You Go Up | Let work, the hall and the kiosk naturally lead to the possible three-heading sheet. Don't award supporter ownership just for touching it. |
| 10B Sixteen Years | The journey/ride choice and the final bring back Dad's earlier gesture; arriving at penalties and listening elsewhere get distinct closure. |
| 11B-a Four Days | Show why the existing result is enough; how and with whom you arrive matters more than controlling the score. |
| 11B-b The Double | Preserve two-of-seven opportunity logic and decades of relationship effects; make who is beside you on the way out legible without a stat dump. |
| 2000s to final life chapter, all clubs | Map the approved later graph, including ownership/Ussishkin, new generations and conditional endings. Each adaptation uses local fixture IDs, character roles, era geography and real supporters' rituals. Missing canon → marked decision for owner, not invented history. |

## 8. Proof before expansion or release

**Deliverable order:** (1) canonical map + marked conflicts, (2) Hapoel pilot, (3) parallel-feed and route proofs, (4) Athens verification, (5) conversion batches + final reachability and route matrix. Reuse current city, mission, audio, minigame and admin components. No new service, engine, dependency, major map import or wholesale cutscene pipeline until the existing setup demonstrably cannot produce the pilot. Only use FanLife mini-games when the story calls for that action: street football as play with Ofir; Build the Goal as an optional earned memory/recreation, never control of the published score.

**Developer evidence packet for each batch:**
- Diff the original and adapted reachability/conditions, effect counts, fixture scores and endings; cover all changed nodes by automated parity and effect tests, plus real playthroughs of the representative routes. Enumerate missing/blocked nodes explicitly. A simulated journey is never evidence of a human playthrough.
- Cold start, route fork, late/missed route, map and Help during a beat, skip, reduced motion, subtitles/mute, background/foreground, dropped connection, Continue after reload, replay without a write, no duplicated rewards or relationship changes. Record expected vs actual and test on old and fresh saves.
- One **uninterrupted in-engine capture per main pilot**, with game audio and no edit hiding the walk or a lost-control moment, plus short Dad/friend and remote/late comparison clips. Note build SHA, club, route, fixture, device, timing and outstanding issues. On owner-allowed builds use existing LIFE Desk → Mission jump or throwaway save; use Report to pin a bad frame. Separate browser, physical-phone and live-build evidence. Keep reports private.
- Give three first-time players the phone without verbal onboarding. At least two should discover the early route, perform the first world action, and explain what they chose and what happened; repair failed prompts and repeat. Ask “What did you feel when you found out?” and “What would you do differently?” A remembered person, gesture or sound tells more than a KPI about watching all the clips.
- **Stop condition:** still mostly walking from marker to marker and reading? Fix the beats before adding content. Match still works with a different club badge and identical audio/actions? Fix localization. A missed fixture has nothing to play? Fix aftermath. CI green but no physical phone proof? Mark unverified, not done.

### Inputs reviewed
- [THEWORKERSCRIPTBOOK.pdf](https://chatgpt.com/library?file_id=libfile_97ae639b0dbc81919ba3a9e6fb6115f5&account_id=personal), especially original chapter summaries, two parallel-match days, cast and later-decade outline.
- [LIFE_GAME_DIRECTION_UX_MASTER.md](https://chatgpt.com/library?file_id=libfile_e2014b66d0fc8191adf482f04e2cbd1e&account_id=personal) and [LIFE_MASTER_RESEARCH_PRODUCTION_BIBLE.md](https://chatgpt.com/library?file_id=libfile_562c9db280fc819198d4858813da9a7b&account_id=personal), for implementation constraints and release gates.
- Existing repo rules: [writing for the engine](https://github.com/maordubel/fanlife/blob/main/docs/rules/life-beat-writing.md) and [LIFE Desk and Report](https://github.com/maordubel/fanlife/blob/main/docs/rules/life-admin-desk.md). These are rules and design sources, not proof of device playability.
