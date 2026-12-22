# LIFE city audit · Tel Aviv and Athens (2026-12-22)

The street, building and entrance layers of both pilot cities, opened together as the game holds them (after `cityLevel`: centred on the ground’s door, pavements fitted, footprints cleared from doors and shelters), checked against the game’s own walkable mask (`openGround`, half a metre a cell).

- Script: `scripts/life/city/gis-audit.py` (layers from `scripts/life/city/gis-layers.ts`). GDAL 3.12.4 through pyogrio, shapely 2.2.0. QGIS is not installed on the build machine: the GeoPackage and project open in QGIS 3.x unchanged.
- Open in QGIS: `../../../tmp/claude-0/s/074211426440/scratchpad/ath/gis/life-city-audit.qgz` (committed). It reads `../../../tmp/claude-0/s/074211426440/scratchpad/ath/gis/life-city-audit.gpkg` beside it (1060 KB, WGS84, over OpenStreetMap tiles), which is not committed (a binary that changes on every run, gitignored): run the script once and it appears there. Tel Aviv is drawn at 0.55 scale in the game, so its layers are stretched back to real positions: streets land on the basemap, and buildings sit a little small round their real middles.
- Every finding carries its game coordinates (`game_x`, `game_z`, the level frame) to find it in `/qa/life-world` (`window.__hood.sim`).
- The confirmed findings are held in `tests/life-city-district.test.ts` (the GIS audit ratchet): nothing new may appear, and an entry is struck off when its fix lands.
- The geometry is not changed here. The city is being fixed on `claude/life-owner-reports-dec19`; the fixes it needs are listed at the end.

## Tel Aviv (hapoel-tel-aviv)

710 streets, 1949 buildings, 23 rooms, 39 interaction points, 7 bus stops; the walkable network that holds the start covers 814,874.5 m².

| kind | count | high |
|---|---|---|
| Shelters on the left of the bus’s way | 3 | 0 |

### Shelters on the left of the bus’s way

- **low** · (100.8, -1481.0) · stop 'Salame LRT Station': the shelter stands on the left of the bus's way (right-hand traffic boards on the right); `beside()` in district/bus.ts puts every shelter on the left of home→ground
- **low** · (163.2, -534.6) · stop 'HaYarkon/Ezra HaSofer': the shelter stands on the left of the bus's way (right-hand traffic boards on the right); `beside()` in district/bus.ts puts every shelter on the left of home→ground
- **low** · (168.8, -208.2) · stop 'HaYarkon/Trumpeldor': the shelter stands on the left of the bus's way (right-hand traffic boards on the right); `beside()` in district/bus.ts puts every shelter on the left of home→ground

### Bus stops

| # | stop | OSM | real pole | shelter | walkable | on the road |
|---|---|---|---|---|---|---|
| 0 | (no name: line end) | — | on the road line (0.0 m) | left | yes | no |
| 1 | HaYarkon/Trumpeldor | 12172561713 | left (1.8 m) | left | yes | no |
| 2 | HaYarkon/Ezra HaSofer | 1803023305 | left (3.8 m) | left | yes | no |
| 3 | Charles Clore Garden/Prof Koifman | 1803004459 | right (10.5 m) | right | yes | no |
| 4 | Prof Koifman/Shenkar | 1803068450 | right (11.0 m) | right | yes | no |
| 5 | Salame LRT Station | 2079005068 | left (2.4 m) | left | yes | no |
| 6 | (no name: line end) | — | on the road line (0.1 m) | left | yes | no |

## Athens (panathinaikos)

200 streets, 763 buildings, 23 rooms, 39 interaction points, 2 bus stops; the walkable network that holds the start covers 332,851.5 m².

| kind | count | high |
|---|---|---|
| Doors that face away from their street | 1 | 0 |
| Shelters on the left of the bus’s way | 1 | 0 |
| Real poles far from the drawn line | 1 | 0 |

### Doors that face away from their street

- **low** · (0, -510.5) · room 'ground' faces away from Π. Κυριάκου

### Shelters on the left of the bus’s way

- **low** · (-76.8, -78.2) · stop 'ΥΓΕΙΟΝΟΜΙΚΟ': the shelter stands on the left of the bus's way (right-hand traffic boards on the right); `beside()` in district/bus.ts puts every shelter on the left of home→ground

### Real poles far from the drawn line

- **medium** · (-53.7, -58.5) · stop 'ΥΓΕΙΟΝΟΜΙΚΟ': the real pole is 13 m from the bus line (a parallel street?), the shelter is drawn on the line

### Bus stops

| # | stop | OSM | real pole | shelter | walkable | on the road |
|---|---|---|---|---|---|---|
| 0 | ΥΓΕΙΟΝΟΜΙΚΟ | 3196584894 | left (12.9 m) | left | yes | no |
| 1 | (no name: line end) | — | on the road line (0.0 m) | right | yes | no |

## Fixes the city branch needs

- **Real poles far from the drawn line.** Use a pole within a few metres of the line, or move the line onto the pole’s street.

## How this was checked

- A door is “on the road” when the game’s own `onRoad(district, x, z, 0)` says so: inside a carriageway, kerb to kerb. The GIS layer `*_carriageway` draws the same strips.
- A passage is “blocked” when, at a station along a street, no point across its whole width (both pavements and the carriageway) is walkable in the game’s mask for at least 2 m. A cut within 3 m of a street’s end is listed as low: it is usually the district’s edge.
- A shelter’s side is the sign of the cross product of the line’s direction and the offset, in the game frame (x east, z south, turned by a proper rotation, so left and right are the real ones). A pole closer than 1.5 m to the line is listed as “on the road line” and not compared.
- What is not checked: solids drawn only at render time (`addSolids`: lamps, benches, parked cars), and the wide city past the district, which is scenery and cannot be walked.
