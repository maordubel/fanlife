# LIFE: real scans of Tel Aviv and Athens may be CC-BY, with credit (19.12.2026)

Owner, 19.12.2026 (Hebrew, verbatim): "אני מאשר, תייבא ותשלב" — import and integrate the real scans of Tel Aviv and Athens streets and buildings, with credit.

## What is allowed
- **Photogrammetry and laser scans of real places in Tel Aviv-Yafo and Athens** (buildings, facades, street corners, kiosks, benches, shopfronts, monuments, street furniture) under **CC BY 4.0** (Sketchfab "CC Attribution"), downloadable from the model's own page.
- Each one is credited on `/credits` (the "Street scans" shelf, read from `public/life/scans/manifest.json`), in `docs/fanlife/import-register.md` and in `content/manual/asset-provenance.json`: model name, author, the model's URL, the licence.
- The licence and the author are read from the model's own API page (`GET /v3/models/{uid}`) by `scripts/life/scans/place.ts`, which refuses a row that is not "CC Attribution" and downloadable.

## What stays out
- NC, ND, SA, "free for personal use", unknown or no licence, and anything not downloadable from its own page (a viewer's stream is not a download).
- Hand-made models of real buildings (not scans), and scans of other cities.
- The general licence gate of `import-first` is unchanged for everything else (CC0 only for art).

## The one named exception
- **Old Jaffa, "Jaffa3" by scanthecity (Scan The City), arrival.space/old_jaffa**: the owner stated on 19.12.2026 that the creator publicly permitted people to take it and took the responsibility himself ("יש אישור, תבצע. אחריות שלי"). It is credited as "used with the creator's public permission as stated by the owner", never as CC-BY, at provenance confidence 1 until the owner adds the link to the permission post.

## How it is built and placed
- Offline only (`scripts/life/scans/bake.mjs` → `build.mjs` → `place.ts`; the Jaffa splat through `splat-mesh.py`); the downloaded files stay outside the repository and nothing in them is executed. The game ships the finished GLBs; no runtime call to Sketchfab or arrival.space.
- Phone budget: a placed building or facade at most 30k triangles and a 1024 WebP texture, a prop at most 4k and 512; per city at most about 150k triangles and 3 MB added; fetched after the street opens, never waited for.
- At the real place (the district's frame, `districtFrame` + `centred`), or, where the author gives no address or the place lies outside the district, as a stand-in on a matching street, said so in the manifest's `place`. A scan that replaces a block hides it in the drawn district only (the sim keeps its walls); a facade skin keeps its block.
