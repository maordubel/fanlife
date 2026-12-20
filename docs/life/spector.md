# Spector.js on the LIFE QA stand

Spector.js (MIT, [BabylonJS/Spector.js](https://github.com/BabylonJS/Spector.js)) records one WebGL frame: every draw call, the texture and shader each one used, and the GL state around it. It is a debugging tool only. It never ships in the game or the public bundle, and it does not replace measuring on a phone (rule `life-street-weight`, `npm run life:city-bench`).

## How it is wired

- Only on the owner's stand: `/qa/life-world?spector=1`. That route already returns 404 to anyone who is not the owner or a QA host (`qaAllowed() || isOwner()`).
- `app/qa/life-world/SpectorProbe.tsx` loads `spectorjs@0.9.33` from jsDelivr, pinned by its sha384 SRI hash, and only when the flag is on. No npm package is added: the bundle is 1.2 MB and is never needed outside this stand.
- The stand waits until Spector has called `spyCanvases()`, so the WebGL context is spied on from the moment it is created and the capture includes the full texture and program state.
- One button, **Capture one WebGL frame**, opens Spector's result view on the frame. **Save capture** downloads the same capture as JSON so two captures can be compared later.
- `node scripts/life/qa/spector-smoke.mjs` proves the wiring without a Next build. It loads the same URL with the same hash in headless Chromium, draws one three.js frame, captures it, and prints the command count. Set `BENCH_CHROME=/path/to/chrome` if Playwright's own browser is missing.
- `tests/life-dev-tools.test.ts` keeps Spector confined: only the stand imports the probe, and `spectorjs` is never in `package.json`.

## Comparing a camera turn near Bloomfield, before and after a visual pass

The question to answer: why does the camera stall when it turns near the ground, and did the visual pass (for example #863, merge `788de5af`, against its parent `301ed28e`) make that frame heavier or lighter?

1. **Same place, same light, same quality.** Open the stand on each build with the same query, e.g.
   `/qa/life-world?club=hapoel-tel-aviv&start=play&clock=17:30&quality=high&seed=1&spector=1`.
   Run the "before" build from a worktree checked out at the parent commit and the "after" build from the merge, each with `npm run dev`. Never `next build` on the small machine.
2. **Stand him at Bloomfield.** In the browser console (the stand exposes the run as `window.__hood`):
   ```js
   const r = window.__hood, g = r.level.hood.places.find(p => p.id === 'ground')
   r.sim.x = g.x; r.sim.z = g.z + 30; r.sim.heading = Math.PI
   ```
   Wait for the street to finish loading (the scans arrive after the street opens).
3. **Turn the camera and capture mid-turn.** Start the turn (drag, or hold the turn key), then press **Capture one WebGL frame** while the camera is still moving. Capture three times per build and keep the middle one: a single frame can land on a texture upload.
4. **Read the frame in the result view.** For each capture, note:
   - the number of draw calls (`drawElements`, `drawArrays`, `drawElementsInstanced`);
   - `texImage2D`, `texSubImage2D` and `compressedTexImage2D` inside the frame: an upload in the middle of a turn is the usual stall;
   - `useProgram` switches and `linkProgram` or `compileShader` calls, since a shader compiled mid-turn is the other usual stall;
   - the largest textures bound (the Textures tab: size and format).
5. **Compare the saved JSON files.** With `jq`:
   ```sh
   for f in before.json after.json; do
     jq -r '[.commands[].name] | group_by(.) | map("\(.[0]) \(length)") | .[]' "$f" > "$f.txt"
   done
   diff before.json.txt after.json.txt
   ```
   More draws or new uploads after the pass point to the cause. Fix it by the three rules of `life-street-weight` and re-measure with the bench and on the phone, not only here.
6. **Write the result down.** Put the counts before and after into the PR's Technical QA note. A capture is evidence about the frame's contents, not about frame time.

## Limits

- On a machine without a GPU, Spector runs on SwiftShader. Counts and uploads match a real GPU, but timings do not.
- Capturing slows the captured frame itself, so never read frame time from a capture.
