## life-one-engine-only · LIFE is the open neighbourhood, and nothing else (1.12.2026)

Owner decision, 1.12.2026: "Remove everything that belongs to the old version of the game. From today we use only the new, current 3D version. Delete every file that is not relevant to our further work and belongs to the old LIFE, to free space and make the site faster."

1. **One engine.** LIFE is the hood (`components/clubs/life/hood`, `lib/life/hood`, `lib/life/rush-render`, the RUSH simulation it runs on). The room engine (THE WORKER LIFE's stage at `/life`, the club rooms behind `?engine=classic`, the voxel town and lab, the city proof, the old QA pages and the voxel display admin) was removed with its tests, scripts and assets.
2. **Addresses stay doors.** `/life` sends the main host to the house club's LIFE (a club's own host already went to its own); `/clubs/<id>/life` is the hood. Both stay behind the LIFE lock (rule life-closed).
3. **What stayed, and why.** A file under `lib/life`, `components/life` or `public/life` stays only when the hood or another live feature reads it (the memory passport, the lived pool for Royal Rumble and Blind Cow, the kit wardrobe, the continue cards, Flow art, THE WORKER art, sounds, motion). Rewiring those features to the hood's own save is a separate step.
4. **Never back by sync.** `scripts/master/upstream.mjs` skips THE WORKER's changes to old-LIFE files this repository no longer has; shared files still sync.
5. **Do not rebuild it.** A need the old engine met is met in the hood's own picture (rule life-one-engine-hood); old files are in git history if a piece is worth reading.
