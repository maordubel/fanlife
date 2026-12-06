# THE WORKER's places in LIFE's 3D hood — audit and mapping (1.12.2026)

Question (owner, 1.12.2026 15:45): were THE WORKER's place references taken into account in the design of the 3D world?
Before this round: no. They reached the hood only as 2D card plates (`lib/life/hood/workerArt.ts`); the 3D kiosk was a
box, the flat had boards and no decade, the ground's front was a plain wall, there was no hall and no era bus.

Code: map `lib/life/hood/places/worker.ts`, years `lib/life/hood/era.ts`, hall plan `lib/life/hood/places/hall.ts`,
renderer `lib/life/rush-render/look/places.ts` (+ `look/home.ts`, `look/school.ts`, `look/dusk.ts`, `era.ts`).
Rule: `docs/rules/life-places-are-the-workers.md`. Contact sheets: `/tmp/qa/shots/places/sheets/`.

## The places, what THE WORKER draws, where they go

| WORKER plates (era) | Class | What it looks like | Hood place | Built as |
|---|---|---|---|---|
| `kiosk` (80s/90s), `kiosk00`, `kiosk10`, `kiosk20`; `kioskNight`, `street` (the booth from outside) | universal (inside); tlv (street views) | A plastered booth against a worn wall; a hatch over a laminate counter with a lit glass case under it; floor-to-ceiling shelves of bottles, cigarettes and packets; a blue-grey oil-paint dado; a fluorescent tube; scale, phone; a chest freezer by the door (rounded pale 80s, white box later), a glass drinks fridge from the 2000s; red-and-white striped awning outside, crates, a newspaper rack | the kiosk on the first crossing | `dressKiosk`: shell, counter, case, shelves (glass bottles before 1992, plastic after), dado, tube, freezer/fridge by year, crates (wood/plastic), chairs (wood/monobloc), news rack until 2015, sign (neon/lightbox/LED by year), graffiti by year, awning in the club's colour and cream. Athens keeps its periptero. |
| `street` (80s), `street90` (90s, bunting), `streetEast`, `street10` (AC units, poles), `streetFore` | tlv | Three- and four-storey worn plaster blocks, concrete balconies with rails, trisim, ground-floor shops with awnings, wooden poles and sagging wires, a low wall | the main street | already dressed by `dusk.ts`/`town.ts`/`flank.ts`/Flow facades; this round adds the years: AC rate by year, dishes after 1996, aerials until 2012, payphone/phone box, boxy cars before 1995, bins, shelters, bicycles before e-scooters |
| `alley` | tlv | A narrow sandy lane between old plastered houses, balconies, a tree, dappled light | a side street's far end | **not built this round** (see below) |
| `bedroom` (80s, check spread), `bedroom90` (red spread, more posters), `bedroom00` (CRT computer, wardrobe, blinds) | universal (club-red blocker: the club's own colour stands in) | Peeling plaster, a shelf of things over the bed, pictures pinned round it, a dresser, a standing fan, terrazzo floor | his room | `look/home.ts`: terrazzo, shelf and things, posters (3/6/4 by decade), check or plain spread, fan until 2010, computer from 2000 |
| `kitchen` | universal | Blue-grey dado, white upper wall, patterned cement tiles, a rounded old fridge, a small table with a cloth | the kitchen | cement-tile floor, dado, fridge (rounded before 2000, box after) |
| `living` | universal | A TV on a cabinet, an armchair and a sofa, a coffee table, a fan, a pennant, terrazzo | the living room | TV by decade (cabinet / CRT / big CRT / flat), terrazzo, fan |
| `schoolyard`, `schoolyard20` | universal | White modernist two-storey school, ribbon windows, a stair tower with a slot of glass, ficus trees with whitewashed trunks, a dark green gate, asphalt | the school | white plaster, light flat roof, stair tower, green gate leaves, whitewashed trunk |
| `classroom`, `classroom98` | universal | Green board, wall clock, cork board, wooden desks on metal frames, tall windows | the classroom | already matched (board, clock, notice board, desks) |
| `busStation`, `busStation20` | tlv | A flat concrete canopy on red-banded pillars, a bench, tubes under it, a bus at the kerb | a stop on the main street | Tel Aviv: `dressPlaces` canopy; every club: the bus of its years (80s high-floor box, flat front, round lamps, roof vents; 90s squarer; 2000s low-floor rounded; 2010s LED band and roof pod) |
| `approach` | tlv | The last stretch before the ground: low blocks, lattice floodlight pylons over the roofs, bunting | the end of the main street | two lattice masts beside the ground (every club, it is a ground's language); bunting already in `dusk.ts` |
| `bloomOldGates`, `bloomOldStand`, `bloomOldEnd`, `bloom80Goal`, `bloom90Side`, `bloom90Corner` (old Bloomfield, to 2018) | tlv | A concrete wall with pilasters, blue-painted turnstile gates, the main stand's flat roof cantilevered over the wall | the ground's street front, Tel Aviv before 2019 | `bloomfield-old`: pilasters, turnstile bays (blue unless banned), ticket windows, the stand's back and its roof over the wall |
| `bloomNewDay`, `bloomNewNight`, `bloomNewPlaza`, `bloomNewSea` (from 2019) | tlv | A white perforated wrap round the bowl, a white roof truss | the ground's front, Tel Aviv from 2019 | `bloomfield-new`: white perforated screen (alpha-tested), uprights, the truss |
| `ussExt`, `ussExtDusk`, `ussHall`, `ussHallNight`, `ussMain`, `ussHigh`, `ussLow`, `ussEnd`, `ussCrowd`, `ussCream` | hapoel-only | Outside: a long worn concrete hall, green gabled roof with a clerestory, steel doors, faded paint, trees. Inside: parquet court, red seats on three sides, red steel trusses, a band of red/white/blue panels | Hapoel only: a lot on the third side street, walkable through its doors (place `hall`) | `places/hall.ts` + `dressPlaces`: walls, gables, two-pitch roof with clerestory glass, doors, patches, trees; inside parquet with court lines, raked seats, panels, trusses in the club's colour, hoops; the inside drawn only near the doors; its own lens |
| `corridor`, `communityRoom`, `storeroom`, `workshopFix`, `deskNewsroom`, `ticketOffice`, `undercroft`, `ramatGan*`, `teddy2010`, `promenade*`, `pitchPark00`, `pitchSmall` | various | other rooms and away grounds | no hood place yet | not built; candidates for missions that open them |

Every other club: the kiosk, the flat by decade, the school, the bus by year, the ground's front with the lattice masts
and a band of its own colour, in its own town's floors and colours. No Bloomfield, no Ussishkin, no Tel Aviv canopy.

## The years

`lib/life/hood/era.ts → STREET_THINGS` (id, first year, last year) and `streetKit(year)`. Measured grade of the plates
(mean luminance, R−B warmth, luminance std, saturation): street .388/.011/.181/.164, street90 .390/.005/.174/.155,
street10 .430/−.043/.182/.132, kiosk .396/.037/.224/.176, kiosk10 .444/.011/.233/.136, bedroom .384/.054/.168/.161,
bedroom00 .316/.091/.181/.301. The 80s and 90s plates are low in saturation and a touch warm; the 2010s brighter, cooler
and flatter: `eraGrade`.

## Not done in this round

- The alley as a walkable place (needs a lot cut into a row of the main street or a side street).
- The other WORKER rooms (community room, newsroom, ticket office, undercroft) as places.
- The stand inside the ground in Bloomfield's colours (the inside is `look/stand.ts`, unchanged).
