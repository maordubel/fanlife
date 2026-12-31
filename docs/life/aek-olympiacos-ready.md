# AEK and Olympiacos: what is ready for whoever builds their LIFE

Written on the owner's word, 25.12.2026: "write a note for whoever develops AEK and Olympiacos that everything is ready for them". It is ready to start from, not finished; the last list says what is missing.

## Ready

| What | AEK (`aek-athens`) | Olympiacos (`olympiacos`) |
|---|---|---|
| The ground, inside, in 3D | Nikos Goumas, 1979 to 2003: open concrete to 1997, seats from 1998 | Karaiskakis, 2004 to today |
| Files | `public/life/goumas/` | `public/life/karaiskakis/` |
| Measures, rows, boards | `lib/life/hood/goumas/*.json` | `lib/life/hood/karaiskakis/*.json` |
| His own end | the lower deck of the Skepasti, south | Gate 7, north, with the black 7 in the seats |
| His family's seats | the east stand, looking at the small yellow roof | the west stand, under the boxes |
| Our own advertising, in the club's ink | on the parapet and at the grass | at the grass, on the wall, on the two screens |

- **It switches itself on.** `lib/life/hood/rivals/ground.ts` ties each ground to its club. The day a pilot stage opens with `pilotClub` set to one of these ids, `look/terraceSeason.ts` draws his ground in the years it stood as modelled, with its crowd, in both seats of the scene (`ultras`, `family`). Nothing else has to be called.
- **What is known of each ground**, with its sources and its gaps: `docs/life/athens-rivals-reference.md`. Rebuild and pictures: `scripts/life/blender/rivals/README.md`. The rule: `docs/rules/life-rival-grounds.md`.
- **As an away ground they are in the game now.** On a night the record puts at one of the two, in the years it stood as modelled, the visiting club's supporter stands behind the goal at the far end and looks at Gate 7 or at the Skepasti (`rivalNight()` in the same file, `look/groundTonight.ts`). Panathinaikos has one playable night at each: 26.9.1999 at Nikos Goumas (`pao-other-side`) and 11.5.2022 at Karaiskakis (`pao-same-coat`). In both he and his mate go in with the scarf under a coat, so nothing is claimed about where visitors stood.

## The street (31.12.2026)

| What | AEK | Olympiacos |
|---|---|---|
| Quarter of the one map | Nea Filadelfeia | Piraeus, Neo Faliro |
| Home | Lykourgou street | Neo Faliro, west of the ground |
| Walk to the ground, on real streets | about 700 m | about 900 m |
| The way in, his family's gate | the east side | the west side |
| The ultras' gate on the street | 21, south | 7, north |
| Station | Perissos, Line 1 | Faliro, Line 1 |

Twenty-four places of his life stand at real doors, all reached on foot. Files and how they join: `docs/rules/life-athens-three-clubs.md`. See them on the test stand: `/qa/life-world?club=aek-athens&start=play` and `club=olympiacos`.

The opening film stands them before their own ground. The wardrobe's pictures in the club's colours (`scripts/life/closet-shots.mjs tiles`) are not made for them yet, and there is no far city beyond the quarter (`wide.ts`).

The horizon is each club's own: AEK sees the Acropolis, Lycabettus, Parnitha and, from 2004, the two arches of OAKA; Olympiacos sees the ferries and the cranes of the port, the Acropolis and Kastella, the hill that is a neighbourhood.

Piraeus on foot has its boats (`lib/life/hood/district/moor.ts`, `look/boats.ts`): ferries of our own line in the port, wooden and sailing boats in Pasalimani and Mikrolimano. A berth is only where the map has free water and a street beside it. Both streets are in the phone gate (`aek-street`, `olympiacos-street`), held to the limits of the open clubs.

## Missing

1. **The road to an away night.** He still goes in by his own ground's gate and comes up in theirs. The cut on the way (rule life-three-away-grounds) is not built. Where visitors stood at Nikos Goumas is not known: the north curve is the game's choice. At Karaiskakis the south end is an inference.
2. **AEK between 2004 and 2021.** The ground in Nea Filadelfeia is a fenced empty plot in those years, as it was. The matches were at the Olympic Stadium, and the ride there from Perissos is not built.
3. **Other years.** AEK before October 1979 (the south end was empty), at the Olympic Stadium, and at Agia Sophia since 2022. Olympiacos at the old Karaiskakis, open and with a track, to 2003. In those years nothing of these models is drawn and the scene keeps the general stand.
4. **Everything that is not the ground:** scenes, lines, people and pictures of the two clubs wait for the owner's final approval (rule life-two-pilots).

## Say it right

- The name "Nikos Goumas" dates from 7 September 1991. Before it, people say Nea Filadelfeia. Skepasti ("covered") is the lower deck; the upper one is its roof.
- Gate 7, 8 February 1981, twenty-one dead. It belongs to the old ground. It is never scenery.
- No club crest and no gate number that a source does not give.
