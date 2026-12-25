## life-map-draws-what-it-shows · LIFE: on a phone the map writes only the city it shows, and whatever is under a full screen rests (25.12.2026)

Owner, 25.12.2026: "find the causes of the crashes and deal with them". His phone's own reports said it: the page was killed three times within seconds of `screen map`, and once two seconds after the street's programs were compiled in one breath.

- The real city round the district (57,000 houses in Tel Aviv) is sorted into squares when it arrives and a square is written as a drawing when the view first comes to it, as finely as the scale shows (`lib/life/hood/map/wideTiles.ts`). From afar a house is a dot, never its corners. No layer of the whole city, no see-through group and no blur over the map on a phone.
- A full screen drawn over the street puts the street's frame to rest (`stage.rest(on, light)`): under the map only what the frame is drawn into leaves the card and it is back at once; on a phone that fell before, and under a film, the pictures leave too.
- On a phone the opening compiles what is drawn a handful at a time, for the hour it is; the other hour's lamps are compiled while he plays.
- `tests/life-map-light.test.ts` holds the weight of the open map, and that no house of the view is missing.

*Why:* a phone's browser closes the page without an error when picture memory runs out; what is not on the screen must not be paid for.
