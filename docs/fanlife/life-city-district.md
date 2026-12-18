# LIFE · the city district (17.12.2026)

Owner: "not one long street with side streets, but a city, a neighbourhood, a real map that recalls the city we play in;
every room in its right place; fill the world and the feeling of life; as faithful to the source as we can".
Prototypes: Hapoel Tel Aviv (Shapira → Bloomfield) and Panathinaikos (Ampelokipoi → Leoforos). Graphics stay as they are
(owner, 17.12.2026: "I did not ask to change the maps' graphics"): the look, materials, light and people are the
engine's own; only the layout becomes the real one.

## Data (done)
- `scripts/life/city/osm-fetch.mjs` → `content/life/city/<club>.osm.json` (OpenStreetMap via Overpass, mirror
  maps.mail.ru; run with `NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=~/.ccr/ca-bundle.crt`). © OpenStreetMap contributors,
  ODbL: the credit line is owed on the credits page when the district ships.
- `lib/life/hood/district/build.ts` (pure) → `scripts/life/city/district.ts` → `public/life/city/<club>.json`:
  real streets (class, width, pavement, name), building footprints (levels → height), green, traffic lights and the
  rooms. Frame: home at the origin, the walk to the ground toward −z, real scale.
- Rooms: the real place of its kind nearest where the story wants it (`basis: 'osm'`, OSM id kept); a stand-in takes the
  nearest real non-civic building outside any green (`basis: 'design'`). Door = pavement edge of the nearest street.

## Engine rounds (to do)
1. **Walkable city.** `Level.paths` (street capsules) beside `areas` in `inArea` (lib/life/rush/level.ts);
   `hoodLevel` district mode: start at home's door, goal at the ground; cars on real roads (polyline movers), walkers
   on pavements, crossings at the real signals. Stage district branch: road + pavement + kerb ribbons on the polylines
   with the existing asphalt/slab materials, junction pads, real footprints extruded with the existing facade texture,
   plaster palette, plinth and windows on street-facing walls; green and pitches with the existing ground materials;
   lamps along pavements. Behind `?city=1` until the owner approves, then the default for the two clubs.
2. **Fronts on real walls.** `town.ts` fronts take a per-front transform so balconies, awnings, shops and bills sit on
   the street-facing edges of real buildings; dusk/flow/bill dressers read the same fronts.
3. **Rooms in their buildings.** home, school, shops and venues placed at their real doors, turned to the street.
4. **Life.** Time-of-day and matchday flows over the network (school run, market, crowd to the ground), the cast at
   their real places, the minimap and map screen from the district, the bus between stops as fast travel.
5. **Every club.** The same fetch and build per club; performance budget per `life-street-weight`.
