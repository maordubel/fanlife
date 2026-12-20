# LIFE: each stand has its own gate, where it really is

Owner, 19.12.2026: "Each stand gets its own entrance, according to where it really is on the street, not through a tunnel that leads to both." The stands are the most important rooms in the game; they must always be impressive and woven into the story.

- **Two stands, two gates.**
  - The family stand is along the touchline. Its gate is on a long side of the ground, at the halfway line.
  - The ultras stand is behind a goal. Its gate is at an end.
- **Where the gates go.** The positions come from the real ground: its outline (`groundShape`) and the mapped pitch inside it (`groundPitch`), computed in `lib/life/hood/district/standGates.ts`.
  - Of the two long sides and the two ends, the gate goes on the one facing the way he arrives.
  - A sourced fact about a club's real end (for example, which end is the ultras' gate) overrides this.
- **No shared tunnel that offers a choice between the stands.** Walking through a gate puts him in that stand, with its own entry film, sound and crowd.
- **Who goes through which gate.** The story decides, in `gateFor`:
  - With Dad, or as a child, he goes to the family stand.
  - Grown up and with the lads, he goes to the end.
  - The waypoint points to the night's gate. The other gate stays open, so the street can still choose.
- **The route is settled in the street, never in the tunnel** (owner's status, 20.12.2026). `lib/life/hood/standRoute.ts` holds everything that differs between the two routes, so one place decides it:
  - the stand and where it is (`touchline` / `behind-goal`), the gate number from `CLUB_GATES`, the gate beat (`dad-side` / `friends-side`) and its entry film slot (`gate-family` / `gate-ultras`);
  - the camera's lift inside (`STAND_CAMERA`) and the stand's dressing (`standView`);
  - the sound: the long side claps (`crowd-claps`); the end has its voice (the owner's terrace song at Hapoel's ground only, the end's rising crowd elsewhere);
  - what follows: the aftermath line (`hood.route.after.*`) and the callback the next home night (`hood.route.callback.*`).
- **The concourse never chooses the stand.** It keeps meet, look and enter. A test fails if a gate choice comes back to it.
- **Short walk in.** Through either gate on a crowd day, a match cut puts him at the tunnel's mouth, a step from the walkway. The historical result never changes with the route.
- **Where the real gates meet the playable door** (`streetGates`): the data says which real gate the door is (the nearer of the two to it); nothing assumes it is Gate 7. The other gate, whichever stand it opens, is its own way in out in the street (`extra`), when it stands clear of the stand inside: at Bloomfield one gate is the door and the other is a second street trigger, either way round. Where the other gate falls inside the ground (Leoforos today), the door takes the night's stand as the street and the story settled it (Gate 13 for the lads), until the stand inside is turned to the real pitch.
