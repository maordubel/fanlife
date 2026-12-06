# LIFE · one lens at home (1.12.2026)

The owner: "Movement inside the home is very, very strange and hard. Make one fixed kind of camera. The camera may change only in a mission, according to the mission." The cause, measured: each room had its own corner lens (`roomLens`), which cut when he crossed a doorway or the far corner changed, and because the stick reads against the picture (rule life-stick-follows-the-picture) every cut turned the controls.

1. **Indoors there is one lens per place** (`places/lens.ts → followLens`): the flat (`homeLens`, from over the street side, a little toward the kitchen) and the school (`schoolLens`, from the yard's side). A fixed offset from the point it looks at, a high three-quarter view (40–70° down), the same angle in every room.
2. **It follows him and never cuts.** It stands inside the place's footprint; when it is held at a wall, the point it looks at moves with it, so the angle does not change. The threshold from the street is not a cut either (6.12.2026, owner: "one consistent camera in every space, no jumpy changes"): a change of lens family — the street's chase, the one lens indoors, a mission's corner — is a 0.7 s eased move from where the lens was, lifted a little over the wall it crosses (`stage.ts`, `lensFam`; 0.35 s with reduced motion).
3. **The ceiling is off and the walls nearest the lens are cut down** to `CUT_WALL` (0.95 m) while it films; what hangs on them is put away and comes back when he leaves. At school the corridor's wall to the classroom is cut only while he is in the classroom.
4. **The stick is always the same way up the screen indoors**, because the lens's yaw never changes.
5. **Only a mission changes it**, by data: `Mission.lens: 'corner'` gives the room's own corner lens (`roomLens`, `schoolCornerLens`) while that mission runs (a plan is set), and the one lens comes back when it ends. Films and talks keep their own frames.
6. Locked by `tests/life-hood-one-lens.test.ts`.
