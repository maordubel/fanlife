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
