# Bloomfield Stadium and its streets: the reference for LIFE

Bloomfield Stadium in Jaffa, Tel Aviv, and the streets round it, as the real place was and is. This is the reference for the Hapoel Tel Aviv district (`public/life/city/hapoel-tel-aviv.json`). Every fact has a source and a confidence level. Where the game differs from a fact, the last section says so.

Researched 20.12.2026. The OSM figures are measured from the club's extract (`content/life/city/hapoel-tel-aviv.osm.json`, fetched 17.12.2026, © OpenStreetMap contributors, ODbL) and checked against a live Overpass query on 20.12.2026.

**Confidence levels.**
- **High:** two independent sources agree, or the fact is measured from the map.
- **Medium:** one good source, or an inference from good sources.
- **Low:** the owner's art or a single weak source only.

## Which era the game shows

The story runs from 1983 into the 2000s, and most of its nights are 1983–2000. The game is era-aware, and the logic lives in `lib/life/hood/district/groundEra.ts`:

| Years | Bloomfield in the game |
|---|---|
| before 1993 | The old ground: four open stands in one tier, and floodlights on four corner masts. |
| 1993–2015 | The same ground, with a roof over the west stand. |
| 2016–2018 | Shut for the rebuild: the site's hoarding round the ground on its forecourt, the gates' lights off. |
| 2019 | The rebuilt ground: the east stand in two tiers, the floodlights on two steel trusses, no masts, the roof over the west stand only; the frame still bare concrete. |
| from 2020 | The same, in the punched white cladding. |

## The stadium

| Fact | Value | Source | Confidence |
|---|---|---|---|
| Name, place | אצטדיון בלומפילד, 5 HaTkuma St, between HaTkuma, Sheerit Israel and HaThiya streets, west of Gan Groningen | [en.wikipedia](https://en.wikipedia.org/wiki/Bloomfield_Stadium); OSM way [1019033128](https://www.openstreetmap.org/way/1019033128) (`addr:street=התקומה`) | high |
| Coordinates | 32.05173 N, 34.76144 E | en.wikipedia infobox; OSM centroid 32.05188 N, 34.76164 E | high |
| Footprint | the mapped stadium area is about 198 m east–west by 188 m north–south, with 27 nodes | OSM way 1019033128, measured | high |
| Pitch and orientation | the touchlines run NNE–SSW, at a bearing of 15.8°; the mapped field is about 112 × 72 m including its run-off | OSM way [852310281](https://www.openstreetmap.org/way/852310281) (`leisure=pitch`), measured | high |
| Opened | first match 13 Oct 1962 (Hapoel v Shimshon, 1–1); official opening 13 Dec 1962 | en.wikipedia; [he.wikipedia](https://he.wikipedia.org/wiki/אצטדיון_בלומפילד) | high |
| Capacity by era | about 22,000 (1962); about 18,000 (before 1999); 15,700 (2000–2002, seats in every stand); 14,413 (2012); 29,400 (2019) | he.wikipedia | high |
| Roof, 1993 | in 1993 the grass was replaced and a roof was put over stands 1, 2 and 13: "הותקן גג מעל יציעים 1, 2 ו-13" | he.wikipedia | high |
| Fences, 2000–2002 | the fences round the pitch were removed | he.wikipedia | high |
| Seats, 2008–2010 | folding plastic seats in gates 2, 4–5 and 7 (2008) and in gates 10–11 (2010); lighting and railings added | he.wikipedia | high |
| Entrances, 2012 | the entrances at gates 7 and 8 were widened | he.wikipedia | high |
| The rebuild | shut in 2016; reopened 25 Aug 2019 | he.wikipedia; en.wikipedia (renovated 2016–2019); [stadiumguide.com](https://www.stadiumguide.com/?p=22631) (the clubs played in Netanya meanwhile) | high |
| Roof after the rebuild | "it was decided not to roof most of the stadium, to save costs": VIP/1 is covered, and stands 2 and 13 are partly covered (the west) | he.wikipedia | high |
| Tiers after the rebuild | the east stand (gates 7, 7/8, 8) has two levels; the west, north and south stands have one | he.wikipedia gate table (blocks 2xx/3xx/4xx at gate 7 only): high; [stadiumdb.com](https://stadiumdb.com/stadiums/isr/bloomfield_stadium) (the two-tier east stand): medium | high (east two levels), medium (the others one) |
| Cladding | the cladding of the faces was finished in 2020 | he.wikipedia | high |
| Floodlights after the rebuild | carried on two massive steel trusses over the long sides; no corner masts | [stadiumdb.com](https://stadiumdb.com/stadiums/isr/bloomfield_stadium) ("two massive trusses"; 403 to direct fetch, read through a search summary). The owner's art `bloomNewSea` draws them as arches; "arch" is the art's word only. | medium |
| Floodlights before the rebuild | masts at the corners; four in the game | THE WORKER art catalogue: `panoBloomWalk3` "red barriers, floodlight mast" (`docs/life/WORKER-ART-CATALOG.md`). No dated photo or text source was found, because Wikimedia rate-limited the photo reads on 20.12.2026. | low |
| Seat and wall colours | not recorded by any source read. The owner's art `bloom80Goal` (1980s) shows red-painted terraces and railings, and `bloomOldGates` shows grey concrete with red-brown steel doors and a blue-and-white kerb. No yellow is used on Hapoel's surfaces (rule yellow-hapoel-only). | owner's art | low |

## The old ground, measured from two photographs

Two aerial photographs of the ground before the rebuild (one from the east, one from the south) were solved as cameras against the pitch's known lines (`scripts/life/blender/bloomfield/fit_photos.py`; the error is 1.2 pixels in each). What is marked *measured* was read through those cameras. The photographs themselves are not in the repository. Nine street and terrace pictures were used for structure, material and colour only: they look restored or redrawn, so nothing in them counts as proof of a date.

| Fact | Value | How | Confidence |
|---|---|---|---|
| The stands | one continuous bowl; the east stand the deepest (about 18.5 m from the cross aisle to the rim), the west about 15.5 m, the south about 10 m and the north about 12 m | measured | high |
| Seats | at half a metre a seat the measured rows hold about 13,400–13,650, against 14,413 in 2012 | measured, checked against the capacity | high |
| Piers | massive, haunched, 6.6–7.0 m apart along the east side | measured (spacing); the profile and the lean from four street pictures that agree | high (spacing), medium (profile) |
| The lean | the foot stands out on the pavement, the shaft leans back in toward the pitch, the arm at the top reaches out | four street pictures | medium |
| Masts | four, behind the corners, upright; they look tilted in the photographs because of the lens. About 39 m to the top | measured | high (places), medium (height) |
| Mast type | square tapering shaft with a wide lamp platform in both aerials; a round pole with a compact rack in the street pictures | the two sets of pictures differ, so the round pole is used before the seats and the platform after. The 1989 report shows the slim round pole with a narrow upright rack | high (the pole in 1989), low (the change and its year) |
| Scoreboard | behind the halfway line of the east stand in every year before the rebuild | owner; both aerials | high |
| Pitch fence | mesh round the grass until the works of 2000–2002 | he.wikipedia (its removal) | high |
| Terraces | bare cream concrete with red edges before the seats | street and terrace pictures; the capacity table; the 1989 report | high |
| Seats' colours | grey-blue all round, the east's front rows too (the navy band read off the faded aerial is shadow); royal blue rows low on the west, purple above them in the middle | a ten-second walk round the grass, about 2010; the aerials | high |
| Boards | eight on the east rim right of the scoreboard and one left of it, thirteen along the north rim, a twelve-panel fascia along the south rim, two loose ones at the south-west wall; about 5.8 m wide each | the walk, by bearing from the players' way out | high (places); south words inferred |
| Boards before the seats | places from the old terrace picture | painted, not a photograph | low |
| Behind the rim | the police building and its red mast north-east; a pale block, an ochre one and a round dark tower south-west | the walk (bearings); distances estimated | high (bearing), low (distance) |
| Gate doors | orange in 1989 (gate 1), red from 1993 | the 1989 report shows gate 1's door; the undated street pictures show red. The year of the change is **a guess**, put at the west stand's works | high (1989), low (the change) |
| Queue rails | white tube in 1989, red from 2000 | the 1989 report; the change is **a guess** | high (1989), low (the change) |

What stands in a story year is in `lib/life/hood/bloomfield/era.ts`. The folding seats of 2008 and 2010 are recorded there, but the model shows one kind of seat from 2000 on.

## The 1989 report: the ground and its street on film

A four-minute television report from the opening of the 1989–90 season, in the owner's Drive (`09_LIFE_Reference_by_Era/01_Video_Bloomfield_Jaffa_Tel-Aviv/1989_Bloomfield_street_gates_stands`; index row `1HzI_j3PkKwIQ7Mnnmukc-SiTWOsYWFXy`). It is the only film of the outside found so far. Looked at frame by frame on 28.12.2026. Reference only: no frame of it is used in the game.

| Time | What is seen | In the game |
|---|---|---|
| 0:00–0:05 | a raised walkway under the stand between the leaning piers and a grey wall; trees and a dark wall across the way | piers yes; the wall and trees across the way **missing** |
| 0:05 | a maroon wall with a season-ticket poster | **missing** |
| 0:08–0:17 | the stepped underside of the curved stand; the pier bends at the top and carries an arm | yes |
| 0:18–0:27 | the long outer wall: upright concrete ribs, an overhanging edge, ticket windows, deep rows of white tube rails, a slim round mast, a seller's cart | rails and mast yes; ribs and the row of ticket windows **to check** |
| 0:28–0:48 | the ticket booth from inside: cream walls, metal shutters | not a room in the game |
| 0:58–1:18 | gate 1: orange door, grey lintel "GATE 1 / שער 1", white barred gate; the piers are painted grey-green to above a man's head and bare above | door and rails yes; the paint is plain grey, not green |
| 2:10–2:15 | open terraces, cream with red edges, a white fence | yes |
| 2:20–2:25 | single plastic seats, pale grey, in one part of the ground | **missing**: the model has seats only from 2000 |

A 24-second clip of a 1990s goal (index row `1fbJ2q_YlzVChTlGsMuTnDclHB7NjunIL`, year not written in it) shows full terraces, the white fence, painted boards and the awning over the players' way out.

## The gates

There are no `entrance` or `gate` nodes with a `ref` round the stadium in OSM (live Overpass query, 20.12.2026). The gate numbers come from the stands' own numbering:

| Gate | Entrances | Blocks | Seats (2019) | Where | Source | Confidence |
|---|---|---|---|---|---|---|
| 13 | 21–23 | 201–203, 300–303 | 3,149 | West (partly roofed silver stand) | he.wikipedia; [maccabi-tlv.co.il](https://www.maccabi-tlv.co.il/en/the-club/bloomfield-stadium/stadium-information-2/) ("Silver Section West … Gates 2/13") | high |
| VIP / 1 | 24–27 | 204–206 … | 1,316 | West, centre (roofed, press) | he.wikipedia; maccabi-tlv.co.il ("Gold Section: central location on the western side … via Gate 1") | high |
| 2 | 28–30 | 207–209, 307–310 | 3,130 | West | he.wikipedia; maccabi-tlv.co.il | high |
| 4/5 | 41–48 | 214–217, 311–318 | 4,842 | **North end**, behind the goal. At Hapoel games this is the Ultras Hapoel stand; at Maccabi games, the away end. | he.wikipedia (the ultras stand); north because maccabi-tlv.co.il puts "Sections 10 and 11 on the southern side", west and east are sourced, so the other end is the north | medium (side), high (use) |
| 7 | 71–74 | 221–224, 319–324, 419–424 | 5,338 | **East** touchline, two levels after 2019; a family area in blocks 419–422 | he.wikipedia; maccabi-tlv.co.il ("East Sections: located at Gates 7/8", "family area for parents and children in blocks 419-422") | high |
| 7/8, 8 | 75–80 | 225–231 … | 1,130 + 5,342 | East | he.wikipedia; maccabi-tlv.co.il | high |
| 10/11 | 101–108 | 233–236, 332–339 | 4,861 | **South end**: Maccabi Fanatics at Maccabi games, the away end at Hapoel games | maccabi-tlv.co.il ("Sections 10 and 11 on the southern side"); he.wikipedia | high |

**The game's two gates.** The game's gate numbers come only from `CLUB_GATES` (THE WORKER screenplay, owner-approved). Gate 7 is Dad's, the family stand on the long side; Gate 5 is the lads', behind a goal. The sources agree with the screenplay: Gate 7 is the east touchline and Gate 5 is the north end. They are recorded as compass sides in `GROUND_SIDES` (`lib/life/hood/district/standGates.ts`), so no owner decision is needed on the numbers.

**Not found in any source:** ticket booth positions, the number of turnstiles per gate, and the line of the outer fence. The game keeps them as kit (`look/groundDay.ts`: the ticket hut at the family gate; `look/district.ts`: four turnstiles and railings at each gate). The owner's art `bloomOldGates` (turnstile cages, barred gates, a canopy) is the model for that kit.

## The streets and places round the ground

| Place | Where, relative to the ground | Source | Confidence |
|---|---|---|---|
| HaTkuma St (התקומה) | West. The stadium's address street. VIP parking on its stadium side. | OSM ways 742719139, 925622556; he.wikipedia | high |
| Sheerit Israel St (שארית ישראל) | North, running east–west past the north end (Gates 4/5) | OSM way 184820055 | high |
| HaThiya St (התחיה; "HaTehiya") | South-west to south-east, partly one-way, joining HaTkuma at the south-west corner | OSM ways 244256771, 685043143, 685043144 | high |
| Amets St (אמץ), Hazak St (חזק) | North-east, toward Kibbutz Galuyot Rd | OSM ways 31925094, 98867817 | high |
| Etzion Gever (עציון גבר) | North, slightly west of the ground's centre (about 45 m west, 95 m north in the game frame) | OSM way 184820082, measured | high |
| The forecourt round the stadium | a pedestrian way runs round the whole outline, with the gates on it | OSM way 1019035652 (`highway=pedestrian`) | high |
| Derekh Ben Zvi (דרך בן צבי) | South, beyond HaThiya; bus stop "Bloomfield Stadium/Ben Zvi Road" on both sides of the road | OSM nodes [1803009272](https://www.openstreetmap.org/node/1803009272) and [5487893032](https://www.openstreetmap.org/node/5487893032) | high |
| Derekh Kibbutz Galuyot | North-east; bus stop "Bloomfield Stadium/Kibbutz Galuyot Road" | OSM node [12172591306](https://www.openstreetmap.org/node/12172591306) | high |
| Shlavim St (שלבים) | many bus lines by the stadium | he.wikipedia | high |
| Sderot Yerushalayim | the Red Line light rail, from 2023 (the game draws its rails from 2023) | he.wikipedia; `look/district.ts` | high |
| Gan Groningen (גן כרונינגן) | East of the stadium | OSM way 28988613; en.wikipedia | high |
| Parking | "Bloomfield parking", about 250 spaces, east of Gan Groningen; "Amets parking", about 40, north; VIP parking on HaTkuma (west). The 2019 rebuild added no parking. | he.wikipedia; OSM ways 98867826, 98867823 and 1019957218 | high |
| Neighbouring buildings | the Tel Aviv District Police HQ, 7 floors and 25.8 m, north-east (OSM way 265984618); the Jaffa City Hall building (1935, 3 floors), west on Sderot Yerushalayim (OSM 211633921); the music centre by Gan Groningen (OSM 238249617); low industrial blocks on Sheerit Israel and Etzion Gever. The district takes footprints and heights from the city's survey (`content/life/city/hapoel-tel-aviv.tlv.json`, `src: gis`) and the year a building went up (`y`), so a later tower is not drawn in an earlier year. | OSM; Tel Aviv-Yafo GIS layer (`scripts/life/city/tlv-gis.mjs`) | high |
| Kiosks and shops | "פיצוציית בלומפילד" (a convenience kiosk), bakeries and cafés west of HaTkuma (toward Sderot Yerushalayim), and the Sabena garage on Ben Zvi. These are present-day map data, with no era recorded. | OSM nodes 14378683270, 14378682496, 3153293049 | medium (present day only) |
| Trees | the city's canopy survey, 2024; Gan Groningen's trees east of the ground | `hapoel-tel-aviv.json → trees` (Tel Aviv-Yafo canopy 2024) | high (present day) |

## The streets as they stood before the rebuild

The streets within 330 real metres of the ground are drawn one to one from two sources, and nothing in them is made up: the city's own register (footprints, floors, year) and the municipality's air photograph of 1997 (`gisn.tel-aviv.gov.il`, layer `IView2Ortho1997WM`, read for reference only; the picture is never in the repository). What stood in 1997 and is in no register was traced by eye from the photograph into `content/life/city/bloomfield-streets.json` (26 buildings, 132 crowns, the garden's paths) and checked against the photographs of 2002, 2005, 2008 and 2017 for the year it was gone.

| Place | In 1997 | Confidence |
|---|---|---|
| HaThiya | one long three-storey works (register 13138, 1962) along the south side; an open lot west of it | high (photograph and register) |
| HaThiya 14 | Har-Tov, precision machining (founded 1974, about 400 m², some ten workers, five-axis milling), in the inner court of that long works, entered by car from HaTehiya under the front range: the municipal address point (layer 527) is 34.762934, 32.05012, inside building 13138. Three storeys of block walls on royal blue columns, 14 on the third; a court with galleries, blue railings and numbered blue doors; Har-Tov at its end, a black door of two leaves with barred windows to both sides. Its board: white with blue letters and an amber band until 2010, white between red edges since. Sources: five photographs and the years of the boards from the owner (29.12.2026), the works' own site ([dubelteam.wixsite.com/har-tov-eng](https://dubelteam.wixsite.com/har-tov-eng)) and its photograph of the entrance | high for the address and the entrance; high for the court and the door; medium for where along the wall the gate opens; the year it came here: not found |
| South of HaThiya | a quarter of garages and workshops, not homes: the register's 29 buildings of up to three storeys there are drawn as works | the owner, 29.12.2026 |
| HaTkuma | long sheds, two under red tiles, low workshops at the corner; gone by 2017 | high for the plan, medium for the heights |
| Sheerit Israel | garages, workshops and yards on the north side; the police headquarters only from the 2000s | high for the plan, low for the year of each shed's end |
| Gan Groningen | dense old trees, trodden paths, a round place in the east; the building in the register at its middle is dated 1995 | high |
| What each workshop sells, the colour of its shutters | not read from any source: the game gives them iron shutters and no name | not found |

## Where the game differs from the reference, and what this round changed

| Difference | Before | After | Status |
|---|---|---|---|
| Gate positions | The gates' axis was read from the stadium's own near-square outline, because the real pitch, squeezed with the district, fell under a fixed 2,500 m² test. The family gate sat at the north end and the ultras gate on the west side (the VIP side). | The pitch is read against the outline it stands in, so the touchlines run the real way (NNE–SSW). Gate 7 is on the east touchline and Gate 5 at the north end (`GROUND_SIDES`). | fixed, `tests/life-bloomfield-true.test.ts` |
| Roof by era | A blue roof edge ran right round the ground in every year before 2019. | No roof before 1993; from 1993, the west stand only. | fixed |
| Floodlights by era | Four masts at the bounding box's corners in every year, including after the rebuild. | Before the rebuild, four masts at the corners of the pitch's own frame. From 2019, no masts: two steel trusses over the long sides carry the lights (drawn as a shallow arch, after the owner's art). | fixed (low/medium confidence, see above) |
| Gate kit | One gate kit, at the (misplaced) ultras gate. | A gate kit at each real gate: piers, lintel, canopy, turnstiles, railings, and the gate's number from `CLUB_GATES` on the pier. At the playable door the kit frames the door and leaves out the turnstiles, because the door has its own. | fixed |
| The playable door | The ground's door is the OSM door on Sheerit Israel, at the north end. | The door stays where the real Gate 5 is (coordinator's call on owner decision 1). Gate 7 on the east is a working street entrance: on a crowd day its threshold plays the family gate's beat and cuts him to the tunnel's mouth (`doorGates`, `gateLanding`, HoodHost). | fixed |
| The stand inside | The stand plan lays its pitch along the game's x, a touchline view from the north side. | The plan is unchanged: his rows, his floor, the films, the match and saved games are all laid along the game's own axes. The street and the inside are never seen together, so the bowl is turned to each stand instead: from Gate 7 the west roof is straight across and the north end on his right, from Gate 5 the east stand is on his left (`lib/life/hood/bloomfield/slots.ts`). Only the compass bearing of the walk through the tunnel is still not the real one. | shown (`READY.stand` in `lib/life/hood/ready.ts`); empty without a match (docs/rules/life-ground-empty.md); the plan's turn stays owner decision 2 |
| Scale | The district is drawn at 0.55 of real scale (`DISTRICT_SQUEEZE`), so the ground's compound is about 104 × 98 m, against a real 198 × 188 m. | Unchanged. | owner decision 3 |
| The streets round it | The stand's plan (full size, for the inside) lay over the streets as one box of 132 × 142 m: Sheerit Israel and HaThiya stopped at it and nobody could walk round. The map's "stadium" area is the whole compound, pavement included, and was drawn as the building. | The building stands inside its compound (84 × 80 m in the game's scale), the three streets run whole past it, and the paved way of OSM 1019035652 runs round it with the gates on it (`lib/life/hood/district/groundPlot.ts`). | fixed, `tests/life-round-the-ground.test.ts` |
| Bus terminus | The line ends at a designed stop with no name, by the ground. The real stadium stops (Ben Zvi Rd, Kibbutz Galuyot Rd) are not on the game's line. | Unchanged. Stop sides on the line are handled by the open city PR (`placeShelters`). | noted |
| Cladding year | The white skin was drawn from 2019. | The bare concrete frame in 2019, the white skin from 2020 (`groundEra.skin`). | fixed |
| Two tiers, the closed years | The east stand was one tier after the rebuild, and 2016–2018 looked like any other year. | The east stand's second tier from 2019; hoarding round the ground 2016–2018. | fixed |
