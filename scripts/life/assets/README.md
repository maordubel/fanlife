# LIFE graphics checks
Run from the root. Keep output outside public. Only use trusted local inputs.

1. After next build run `node scripts/life/assets/rooms.mjs`. QA_OUT selects the output. Inspect every image for a furnished interior. Threshold fallback, drift, UI overlays and root height alone cannot certify an interior or the position of a skinned foot. Check intentional seated, airborne and riding poses separately. This samples one age at noon.
2. Run `npm run life:city-bench` then `node scripts/life/assets/review.mjs /tmp/life-city-bench`. Set BENCH_BASELINE to the previous report.json to compare matching views. Review review.html and the club board/index.html animatics. Hardware timings need a device.
3. Run `blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P scripts/life/assets/asset.py -- public/life/assets/cast/look-friend.glb friend.json --character`. Add --loop ACTION for a cycle and --strict to enforce advisory checks. In an isolated Python environment install requirements-geometry.txt and run geometry.py with GLB paths for a second topology check. Keep npm run life:glb-check as the delivery gate.

## 18 December handoff
G1/G2 partial. Inspect both viewports and all ages before closing. G3 open, 12 known files. Do not mask missing UVs with dummy coordinates. G4 furniture and G5 street art open. G6 partial diagnostics only, review hall in Tel Aviv and home and school in Athens first. G7 LUTs open. G8 partial rig diagnostics only, inspect friend Head, Hair and Lashes. G9 riding open. G10 hall last.
