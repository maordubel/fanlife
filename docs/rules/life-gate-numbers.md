# LIFE: a club's real gate numbers are on screen

Owner, 19.12.2026, about Hapoel Tel Aviv's Gate 7 and Gate 5: "Of course they appear. They are a very important part of the plot; if they are missing, we have a big hole in the story."

- **Where the numbers live.** A club's gate numbers are data, with their source, in `CLUB_GATES` (`lib/life/hood/cinema/gate.ts`), one per stand:
  - the family stand on the long side;
  - the ultras' end behind a goal.

  These are the same two stands as rule life-stand-gates.
- **Hapoel Tel Aviv.** Gate 7 is Dad's (from 1986). Gate 5 is the lads' end. The source is THE WORKER's screenplay (`lib/life/world/scenes.ts`, `lib/life/world/city2027/stadiumSide.ts`), which the owner approves as a source for this.
- **Where they show.** Wherever the gate is part of the moment:
  - the gate beats (kicker, and "Gate N, under the clock");
  - the matchday card ("Inside, through Gate 7");
  - Hapoel's own station words: Two Gates, How Many.
  - Universal story words never carry a number. A club-specific number reaches the screen only through `{gate}` from `CLUB_GATES`.
- **No recorded gates.** A club with no recorded gates keeps the unnumbered words ("The gate", "His stand", "Behind the goal"). A number is never guessed.
- **A home night only.** An away ground's gate is not ours to name. `cardGate` lists the home nights whose card names a gate.

- Panathinaikos (Leoforos): Gate 13 is the ultras end (owner confirmed, 19.12.2026). No family-stand number is recorded, so the family beats stay unnumbered. The numbers on the walls are the ground's own fourteen, from its plan (rule life-leoforos-measured).
