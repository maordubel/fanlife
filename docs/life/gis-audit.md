# LIFE city audit · Tel Aviv and Athens (2026-12-20)

The street, building and entrance layers of both pilot cities, opened together as the game holds them (after `cityLevel`: centred on the ground’s door, pavements fitted, footprints cleared from doors and shelters), checked against the game’s own walkable mask (`openGround`, half a metre a cell).

- Script: `scripts/life/city/gis-audit.py` (layers from `scripts/life/city/gis-layers.ts`). GDAL 3.12.4 through pyogrio, shapely 2.2.0. QGIS is not installed on the build machine: the GeoPackage and project open in QGIS 3.x unchanged.
- Open in QGIS: `docs/life/gis/life-city-audit.qgz` (committed). It reads `docs/life/gis/life-city-audit.gpkg` beside it (1076 KB, WGS84, over OpenStreetMap tiles), which is not committed (a binary that changes on every run, gitignored): run the script once and it appears there. Tel Aviv is drawn at 0.55 scale in the game, so its layers are stretched back to real positions: streets land on the basemap, and buildings sit a little small round their real middles.
- Every finding carries its game coordinates (`game_x`, `game_z`, the level frame) to find it in `/qa/life-world` (`window.__hood.sim`).
- The confirmed findings are held in `tests/life-city-district.test.ts` (the GIS audit ratchet): nothing new may appear, and an entry is struck off when its fix lands.
- The geometry is not changed here. The city is being fixed on `claude/life-owner-reports-dec19`; the fixes it needs are listed at the end.

## Tel Aviv (hapoel-tel-aviv)

708 streets, 1970 buildings, 23 rooms, 39 interaction points, 7 bus stops; the walkable network that holds the start covers 489,497.75 m².

| kind | count | high |
|---|---|---|
| Doors that open onto a road | 12 | 4 |
| Doors that face away from their street | 2 | 0 |
| Streets walled off from the network (a passage shut at both ends) | 2 | 2 |
| Stops whose shelter and marker are on the other side from the real pole | 2 | 2 |
| Shelters on the left of the bus’s way | 5 | 0 |
| Shelters standing in the carriageway | 1 | 1 |
| Shelters he cannot stand at | 2 | 2 |

### Doors that open onto a road

- **high** · (-15.4, -1266.3) · interaction point of 'club-store' 2.1 m into the carriageway of Elifelet
- **high** · (-15.4, -1264.3) · room 'club-store' door 3.4 m into the carriageway of Elifelet (12 m road, 3 m pavement)
- **high** · (225.6, -401.3) · room 'corner' door 5.8 m into the carriageway of Herbert Samuel (12 m road, 3 m pavement)
- **high** · (226.9, -401.3) · interaction point of 'corner' 4.9 m into the carriageway of Herbert Samuel
- **medium** · (207.2, -1697) · interaction point of 'fanlife-store' 0.7 m into the carriageway of Noam
- **medium** · (207.2, -1695) · room 'fanlife-store' door 0.5 m into the carriageway of Noam (7 m road, 2 m pavement)
- **low** · (260.1, -1747.3) · interaction point of 'training' 0.1 m into the carriageway of Baalei HaTosafot
- **low** · (184.5, -831.6) · room 'bus' door 0.1 m into the carriageway of Yehezkel Kaufman (12 m road, 3 m pavement)
- **low** · (19.9, -719.1) · interaction point of 'workshop' 0.0 m into the carriageway of Yaavets
- **low** · (197.2, -280.1) · interaction point of 'flat_average' 0.2 m into the carriageway of HaYarden
- **low** · (33.8, 2.2) · interaction point of 'home' 0.0 m into the carriageway of its street (name withheld: home)
- **low** · (19.3, 79.2) · room 'school' door 0.1 m into the carriageway of Mendele Book Seller (7 m road, 2 m pavement)

### Doors that face away from their street

- **low** · (-21.7, -1506.2) · room 'ticket' faces away from pedestrian
- **low** · (184.5, -831.6) · room 'bus' faces away from Yehezkel Kaufman

### Streets walled off from the network (a passage shut at both ends)

- **high** · (452.4, -1609.8) · 294 m² of street ground walled off from the network; streets in it: pedestrian (OSM 835222220)
- **high** · (-24.2, -712.9) · 647 m² of street ground walled off from the network; streets in it: HaTavor (OSM 149905942)

### Stops whose shelter and marker are on the other side from the real pole

- **high** · (189.6, -1042.6) · stop 'Prof Koifman/Shenkar' (OSM 1803068450): shelter and marker on the left of the line, the real pole 11.0 m to its right
- **high** · (184.5, -831.6) · stop 'Charles Clore Garden/Prof Koifman' (OSM 1803004459): shelter and marker on the left of the line, the real pole 10.5 m to its right

### Shelters on the left of the bus’s way

- **low** · (100.8, -1481.5) · stop 'Salame LRT Station': the shelter stands on the left of the bus's way (right-hand traffic boards on the right); `beside()` in district/bus.ts puts every shelter on the left of home→ground
- **low** · (189.6, -1042.6) · stop 'Prof Koifman/Shenkar': the shelter stands on the left of the bus's way (right-hand traffic boards on the right); `beside()` in district/bus.ts puts every shelter on the left of home→ground
- **low** · (184.5, -831.6) · stop 'Charles Clore Garden/Prof Koifman': the shelter stands on the left of the bus's way (right-hand traffic boards on the right); `beside()` in district/bus.ts puts every shelter on the left of home→ground
- **low** · (164.2, -534.6) · stop 'HaYarkon/Ezra HaSofer': the shelter stands on the left of the bus's way (right-hand traffic boards on the right); `beside()` in district/bus.ts puts every shelter on the left of home→ground
- **low** · (169.3, -208.2) · stop 'HaYarkon/Trumpeldor': the shelter stands on the left of the bus's way (right-hand traffic boards on the right); `beside()` in district/bus.ts puts every shelter on the left of home→ground

### Shelters standing in the carriageway

- **high** · (184.5, -831.6) · stop 'Charles Clore Garden/Prof Koifman': shelter 0.1 m inside the carriageway of Yehezkel Kaufman (12 m road; the shelter offset is 6.5 m from the line)

### Shelters he cannot stand at

- **high** · (2.6, -1561) · stop '(no name: line end)': he cannot stand at the shelter (inside a footprint, a trunk or off the walkable ground)
- **high** · (63.4, 23.0) · stop '(no name: line end)': he cannot stand at the shelter (inside a footprint, a trunk or off the walkable ground)

### Bus stops

| # | stop | OSM | real pole | shelter | walkable | on the road |
|---|---|---|---|---|---|---|
| 0 | (no name: line end) | — | on the road line (0.0 m) | left | **no** | no |
| 1 | HaYarkon/Trumpeldor | 12172561713 | left (1.8 m) | left | yes | no |
| 2 | HaYarkon/Ezra HaSofer | 1803023305 | left (3.8 m) | left | yes | no |
| 3 | Charles Clore Garden/Prof Koifman | 1803004459 | right (10.5 m) | left | yes | **yes** |
| 4 | Prof Koifman/Shenkar | 1803068450 | right (11.0 m) | left | yes | no |
| 5 | Salame LRT Station | 2079005068 | left (2.4 m) | left | yes | no |
| 6 | (no name: line end) | — | on the road line (0.1 m) | left | **no** | no |

## Athens (panathinaikos)

198 streets, 771 buildings, 23 rooms, 39 interaction points, 2 bus stops; the walkable network that holds the start covers 165,502.25 m².

| kind | count | high |
|---|---|---|
| Doors that open onto a road | 3 | 2 |
| Doors that face away from their street | 2 | 0 |
| Passages blocked across their whole width | 1 | 0 |
| Shelters on the left of the bus’s way | 1 | 0 |
| Shelters standing in the carriageway | 1 | 1 |
| Shelters he cannot stand at | 1 | 1 |
| Real poles far from the drawn line | 1 | 0 |

### Doors that open onto a road

- **high** · (-67.2, -571.3) · interaction point of 'school' 3.0 m into the carriageway of Αναστάσιου Τσόχα
- **high** · (-52.0, -64.6) · room 'bus' door 2.6 m into the carriageway of Αλεξάνδρας (16 m road, 3.5 m pavement)
- **low** · (-9.6, -54.5) · interaction point of 'workshop' 0.1 m into the carriageway of Εσλίν

### Doors that face away from their street

- **low** · (0, -510.5) · room 'ground' faces away from Π. Κυριάκου
- **low** · (-52.0, -64.6) · room 'bus' faces away from Αλεξάνδρας

### Passages blocked across their whole width

- **low** · (-87.0, -490.5) · Αγίων Πάντων (residential) shut across its whole width for 2 m by no building: a solid (trunk, the stadium wall) or a green edge

### Shelters on the left of the bus’s way

- **low** · (-52.0, -64.6) · stop 'ΥΓΕΙΟΝΟΜΙΚΟ': the shelter stands on the left of the bus's way (right-hand traffic boards on the right); `beside()` in district/bus.ts puts every shelter on the left of home→ground

### Shelters standing in the carriageway

- **high** · (-52.0, -64.6) · stop 'ΥΓΕΙΟΝΟΜΙΚΟ': shelter 2.6 m inside the carriageway of Αλεξάνδρας (16 m road; the shelter offset is 6.5 m from the line)

### Shelters he cannot stand at

- **high** · (-24.5, -519.0) · stop '(no name: line end)': he cannot stand at the shelter (inside a footprint, a trunk or off the walkable ground)

### Real poles far from the drawn line

- **medium** · (-53.7, -58.5) · stop 'ΥΓΕΙΟΝΟΜΙΚΟ': the real pole is 13 m from the bus line (a parallel street?), the shelter is drawn on the line

### Bus stops

| # | stop | OSM | real pole | shelter | walkable | on the road |
|---|---|---|---|---|---|---|
| 0 | ΥΓΕΙΟΝΟΜΙΚΟ | 3196584894 | left (12.9 m) | left | yes | **yes** |
| 1 | (no name: line end) | — | on the road line (0.0 m) | left | **no** | no |

## Fixes the city branch needs

- **Doors that open onto a road.** Move the door to the pavement edge (`build.ts` puts the door on the nearest street’s pavement edge; after `fitWalks` narrows the pavement, re-place it at `road/2 + walk` from the centreline), and keep the interaction point on the same side.
- **Streets walled off from the network (a passage shut at both ends).** The street piece is drawn but its ends meet no other street and footprints seal them: join it to the streets it meets in OSM (the joining piece was clipped from the district), or drop the piece and the footprints sealing it.
- **Stops whose shelter and marker are on the other side from the real pole.** Put the shelter on the real pole’s side: offset with the sign of the pole’s side, not always `beside(+6.5)`.
- **Shelters standing in the carriageway.** Offset the shelter by the street’s own `road/2 + walk/2` instead of the fixed 6.5 m (a primary road is 16 m wide, so 6.5 m from its centre is still on the asphalt).
- **Shelters he cannot stand at.** The line ends are synthetic stops with no pole: place them on the pavement (`nearestOpen`) or drop them; `prepareFronts` already clears footprints there.
- **Real poles far from the drawn line.** Use a pole within a few metres of the line, or move the line onto the pole’s street.

## How this was checked

- A door is “on the road” when the game’s own `onRoad(district, x, z, 0)` says so: inside a carriageway, kerb to kerb. The GIS layer `*_carriageway` draws the same strips.
- A passage is “blocked” when, at a station along a street, no point across its whole width (both pavements and the carriageway) is walkable in the game’s mask for at least 2 m. A cut within 3 m of a street’s end is listed as low: it is usually the district’s edge.
- A shelter’s side is the sign of the cross product of the line’s direction and the offset, in the game frame (x east, z south, turned by a proper rotation, so left and right are the real ones). A pole closer than 1.5 m to the line is listed as “on the road line” and not compared.
- What is not checked: solids drawn only at render time (`addSolids`: lamps, benches, parked cars), and the wide city past the district, which is scenery and cannot be walked.
