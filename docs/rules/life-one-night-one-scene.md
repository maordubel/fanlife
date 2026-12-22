## life-one-night-one-scene · LIFE: one match, one scene in a life; the Fitter skips a night another scene already stands on (22.12.2026)

Decision of 22.12.2026, closing the open question of #893 (the 2004 Greek Cup final was both Panathinaikos's station `pao-first-look` and the shared chapter `the-promise`).

- The nights of one life come from one place, `lib/clubs/life/life-nights.ts → lifeNights`: the club's own track stations and THE WORKER's football scenes are bound first (each is about one night and never moves); the Fitter (`storyNights(…, reserved, ageOf, stations)`) skips their nights and takes the next-best night of each chapter's years, keeping the order he lives them in against the stations too; the treatments skip both. Every page and script that hands nights to the hood reads it.
- One club plays one match a day: the same day is the same match.
- The great nights (`lib/clubs/life/great.ts → greatRows`, the playable "where were you that night") are never a night a scene of the life stands on: the page, the master script and the watch list hand them the life's nights (`lived`), and that year's next-best great night is taken.
- A verified film follows the match, not the scene: when a station holds a night a chapter used to stand on, the card answers the station with the same film. Olympiacos 2-0 Ajax (28.9.1983) is `oly-fold`'s recorded night and Raja 3-1 Atlético Mineiro (18.12.2013) is `raj-two-sides`'s: each station is about that match (its round, its scorers) and cannot move; the chapters that stood on them (`first-noise`, the pack's proposed choice) take another night of those years.
- A station of another club's track is never a scene of this life, even when this club played in it (Olympiacos and Panathinaikos's 2004 final).
- One exception, the owner's own: a night the pack chose for a chapter (`chapterNights`, owner-approved) yields to a station that lives the same night, never to a WORKER scene that only talks of it. Today that is Hapoel Tel Aviv's `sunday-table` and `w-e01` on 2001-10-18 (Chelsea), named in the test.
- `tests/life-one-night-one-scene.test.ts` holds it for every club, on what the page loads (`loadClub`); `tests/life-watch.test.ts` holds the films.

*Why:* a life that meets the same final twice spends its one real night on a repeat; the next-best night of those years is another real night of the club.
