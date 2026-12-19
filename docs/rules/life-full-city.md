# LIFE · the whole real city, even where it is not played (19.12.2026)

Owner, 19.12.2026: "Fill the overhead map and make a FULL city on it, even where it can't be played, so it never looks like a broken, missing city. Fill every gap in Tel Aviv, and do the same for Athens."

1. The map and the street's surroundings show the whole real city round the playable district: buildings, roads, parks, beaches and water to the edge of the map, and stood up in 3D out to about 600 m past the district's last street. Only the district is played; the rest is there to be seen.
2. Sources are real and licensed: Overture Maps (OpenStreetMap with Microsoft and Google footprints, ODbL / CDLA), the city's own GIS where it has one (Tel Aviv-Yafo), OSM. No invented filler blocks or procedural "city" where a real map exists; a gap in the sources stays a gap and is filled from a better source, never drawn up.
3. The full city lives in its own file per club (`public/life/city/<club>.wide.json`, `scripts/life/city/wide.py`), in the district's own frame and squeeze, with nothing on top of the district. It is fetched after the map or the street opens and is never waited for. Budgets: under 1.5 MB a club, at most 150k triangles high and 60k lite in 3D, one path per layer on the map.
4. The full city is drawn quieter than the playable district (map tokens `--life-map-far-*`), so the playable part still reads first. Never yellow on Hapoel's city.
5. Every new club city (rule life-city-method) ships with its full city in the same round, sources logged in `docs/fanlife/import-register.md` and credited on `/credits` and the map.
