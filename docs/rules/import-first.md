# Import first: look for a ready-made tool before building (18.12.2026)

Owner, 18.12.2026, in meaning: use every tool that can move us forward and that we may take for our own use, to save work; always think how to upgrade us, make things easier and import ready-made things. Applies to every app in this repository, not only LIFE.

## 1. Before building anything non-trivial
1. Check what we already have: `ecosystem/capabilities.json`, the installed packages (three r169 addons ship in `three/examples/jsm`), `scripts/`, and `docs/fanlife/import-register.md`.
2. Search for a ready-made source: the register's candidates, the bible's catalogs (`docs/life/master-bible/…`, §5, §6, §7, §9), GitHub, the CC0 asset sites.
3. Pick the smallest piece that does the job. Prefer, in order: an addon of a package we already ship → an offline tool whose output we commit → a small MIT module copied with its notice → a new runtime dependency (only with a measured gain and the bundle cost stated).
4. Write one row in the import register (adopted, rejected with reason, or candidate), so nobody checks the same thing twice.

## 2. The licence gate (no exceptions)
- **Art, motion, sound, HDRIs, textures, fonts on screen:** CC0 only, proven on the item's own page. Reject CC-BY, CC-BY-SA, NC, ND, "free for personal use", unknown, AI-ripped game assets, anything with a real brand (a real street sign is redrawn by us, never imported: rule life-real-signs).
  - **Exception (owner, 19.12.2026, rule `life-real-scans-cc-by`):** photogrammetry and laser-scan models of real Tel Aviv-Yafo and Athens places under CC BY 4.0, downloadable from their own page, credited on `/credits` and in the import register. Still never NC, ND, SA, unknown or no licence.
- **Code:** MIT, BSD, Apache-2.0, ISC, Zlib, Unlicense. No GPL/AGPL/LGPL in the shipped bundle (a GPL tool may run offline if its output is ours and clean).
- **Data:** each dataset by its own terms (OSM/Overture ODbL, municipal layers per layer). Free to view is not free to redistribute. Never Google Maps, Street View or 3D Tiles.
- A repository's licence does not cover the assets bundled in it. A pack that only claims CC0 is traced item by item to the original.
- Every file added under `public/` gets its `content/manual/asset-provenance.json` row (CI checks it); copied code keeps its notice; the credits page lists data sources.

## 3. Cost and runtime
- Free tiers only; nothing that bills, needs a subscription or a paid API.
- Offline tools (Blender, OSM2World, OSMnx, Rhubarb, glTF Transform, gltfpack, MediaPipe) run in GitHub Actions or the sandbox; only their output ships. No runtime call to a third-party service in LIFE.
- Phone budgets hold: LIFE people under 7 MB, new room props under 1.5 MB a room, 512 px WebP or KTX2 for small textures.

## 4. Always look for the upgrade
- At the end of every report, one line: the ready-made thing that would save the next round the most work, or the upgrade spotted on the way.
- When a domain becomes routine, propose a skill for it.
