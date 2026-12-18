# LIFE · the playtest gate

Owner, 18.12.2026: "a very thorough fix so that everything is accurate and working before any progress".

- `npm run life:playtest` (workflow `LIFE playtest`) plays the real city game in Chromium for Tel Aviv and Athens and
  checks: no walking into a building or a tree, the void brings him back, a sticker is collected, a car stops for him, a
  3D mini-game is framed where he stands, the job line never overlaps its way, a conversation is laid out whole, no page
  errors. Shots and `report.json` land on branch `life-playtest/<branch>`.
- A LIFE change is not reported as working until this run is green on its branch. A failed check is a bug to fix, not a
  threshold to loosen. A new bug the owner reports becomes a new check here in the same pull request.
- Collision truth lives in `lib/life/rush/sim.ts → openGround` (footprints, trunks, the void; gardens, playgrounds and
  beaches are walkable). Acts in a real district are anchored by `anchorInCity`, never by the old straight street.
