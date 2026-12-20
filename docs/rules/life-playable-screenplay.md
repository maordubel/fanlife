# LIFE: the screenplay is played, and every matchday has a card (19.12.2026)

Owner, 19.12.2026, two direction documents: `docs/life/direction/LIFE_PLAYABLE_SCREENPLAY_AND_MATCHDAY_SPEC.md` (English, binding for implementation) and `docs/life/direction/LIFE_GAME_FOUNDATIONS_HE.md` (Hebrew foundations). In his words: "The score already happened. The player decides where they stood, who stood beside them, what they knew, and what it cost them to be there." He also asked for "as many scores, real archive facts and links to real past matches as possible", and for Gate 7 and Gate 5 to be on the screen, because they are core to the plot.

What binds:

1. **Three layers, never mixed.**
   - **History** is read-only: the fixture, the date, the venue, the score, the scorers and minutes where documented, and the source. It comes from the club's archive (`content/generated/match-master.json` for Hapoel Tel Aviv), never from a script. A missing scorer or minute stays unknown.
   - **Experience** is the player's: the route, the company, on time or late, what he saw, heard or was told. A rumour is never promoted to a fact.
   - **Presentation** is camera, sound and prompts. Skipping it never changes the story.
2. **A beat is hook → action → visible reaction → new situation.** He acts before anything is explained. A line never says what the screen already shows.
3. **Every fixture he attends, hears or is told about has a Matchday Card** (data over the one story writer, never a new engine): the archive fixture ids, the human question, the routes the canon allows, the gate, one signature cue, what each channel releases and when, the aftermath and the later callback. Hapoel Tel Aviv's cards are `lib/clubs/life/hta-canon.ts`; the hood's card is `lib/life/hood/story/matchday-card.ts`.
4. **Route contracts.** The six ways are inside, late, radio, TV, at work and told by a friend. Only the ways the canon allows are offered (for example no TV on 12 May 1990). Each allowed way has its own verb, its own sensory staging and its own aftermath. Two ways that play the same are one way.
5. **A missed or late night is a scene, not a fail screen.** Late opens on the sound from outside and someone tells him what he missed. Outside ends in the street.
6. **One commit per outcome.** A retry, a double tap, a reload or a skipped film never applies an effect twice.
7. **Gate 7 and Gate 5 are named on the screen** wherever the canon places them: Gate 7 is Dad's stand on the long side, Gate 5 is the friends' end behind the goal (rule `life-stand-gates`). At a final away from home they are the two crowds that arrive separately.
8. **As many real facts as the archive holds.** Each card names the real opponent, score, venue and scorers where documented. They reach the player only through what the story lets him know: the spoiler gate (`spoiler.ts`) for a night, the aftermath for the rest.
9. **Every route's consequence comes back.** A later scene, person or object remembers the way he lived it. The Double recalls his gate history.
10. **Canon is not invented to fill a gap.** No new plot, venue, gate, character or match fact. An unresolved story question goes to the owner with the exact source conflict.
