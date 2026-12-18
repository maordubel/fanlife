# LIFE · growing up: the licence, the car, his own flat, and the district surveyed like a map

Owner, 16.12.2026: "at 18 he can take a driving licence and drive in the city", "between 21 and 25 he leaves home: three flats, cheap, average and luxury, and he can move between them along the route", "take the map builder's method (beamng-map-builder) and make the city a full world".

## The licence and the car (`lib/life/hood/story/grownup.ts`)
- Dad teaches in Dad's car: the Sunday car park, the street, the lights. The neighbour drills the theory. Then the test.
- The habit he learned decides the test: a careful driver passes, a bold one fails the first time. The retest is always open, so nobody is locked out of driving.
- With the licence Dad lends his car (`car = dad`). From 22 he can buy his own with money he earned (`car = own`).
- The `drive-` chapters are never closed by a stage: a man can learn at 26.

## The flat
- The three flats are real places in the street (`places/flats.json`, venues `flat_cheap`, `flat_average`, `flat_luxury`):
  - the room by the ground, on the match corridor;
  - the flat by the square (living room and bedroom), on the first street;
  - the flat across town (living room, kitchen and bedroom).
- He views each by walking in: every move mission's step goes there. Nobody lives in them but him.
- Every prop has its use.
- A room with another room behind it keeps the middle of its back wall clear: that is the doorway through.
- Between 21 and 25 he leaves home (`move-out`). The three flats:
  - **The room by the ground (cheap):** always open; the mates drop in.
  - **The flat by the square (average):** needs the deposit plus the first week's rent; Sunday lunch at his parents' is still on.
  - **The flat across town (luxury):** the same condition at a higher price; quiet, rep up, the corner sees less of him.
- Rent leaves his money every week (`weekRent`). A week he cannot pay puts him behind, and `move-down` is offered. Saving opens `move-up-square` and `move-up-across`.
- At 25 a life still at home moves out before the next chapter: the move is offered as the main chapter (`mustMove`).
- A chapter placed at `home` after the move is played at his parents' flat (he visits).

## Driving foundation (`lib/life/hood/drive`)
These are pure modules. They are not yet wired into the street, which is the next step.
- **Roads and lanes:** read from the level itself. The main street and the side streets are the roads. Glasgow keeps left; every other club keeps right.
- **Junctions:** each has four stop lines, each on its own lane and before the junction. The main street is phase 1 and the side street phase 2. The lights cycle 1 s red-and-amber, 12 s green, 3 s amber, 2 s all-red, and never show green both ways at once.
- **The car:** a bicycle model on one stick. The decade gives the car.
- **The examiner:** starts at 1000. Red light, close pass, wrong side, speeding and kerb each cost; damage ends the drive. Any serious fault, or a score under 700, fails the test.

## The week's money (`grownup.ts → weekLedger`; owner: "economy, work, wages, like real life")
- **A boy:** his money is his own doing: the papers, the crates, the kiosk shift and the chapters.
- **From 19:** a wage every week (4; from 31, 5). A career entered adds 1, trusted 2, held 3.
- **Out every week:** his place on the terrace (1), and once he has left home the bills (1) and the rent. His own car costs 1; Dad's car is free.
- **The extra shift** (the standing work) is now 2/1, because the wage is the job.
- **Balance:**
  - At home he saves 3 a week.
  - The room by the ground leaves 1.
  - The flat by the square breaks even.
  - The flat across town is kept only by a man with a trade of his own.
- **Payday:** a new week shows a banner with the wage, the rent, the car and what is left, or "Behind on the rent".

## The world survey (`scripts/life/audit/world-survey.ts`, `tests/life-world-survey.test.ts`)
- The map builder's method: every cell is unreviewed until it is checked.
- The district is walked from his front door on a 0.5 m grid with a 0.35 m body. The walk runs over the union of the floor (shrinking each rectangle alone would put false walls at every seam).
- Every place, door, room, venue prop, person, cast member, pickup, pavement sticker and mission step (the whole story level) must be reachable, and no gap on the way may be narrower than a body.
- The story audit (`scripts/life/audit/story-audit.ts`) walks seeded lives for every club through the director. It reports missions never reached, flags read but never written, and chronology (a club night is lived at the age the calendar gives).
