# Knip report: unused files, dependencies and exports (20.12.2026)

[Knip](https://knip.dev) 6.57 (ISC, devDependency). This is a report only: nothing was deleted, and `--fix` is never run here. Some scripts in this repository are started from workflows, from `node --import tsx …` lines in docs, or through `createRequire`, which is outside the normal import graph. Every entry below must be confirmed before anything is removed.

- Config: `knip.json`. Entries are `scripts/**`, `tests/**/*.test.ts`, `middleware.ts`, `ecosystem/**` and `deploy/**`. The Next.js, Vitest, Playwright and GitHub Actions plugins add the App Router files, the test config and every script that a workflow under `.github/workflows/` runs.
- Run: `npm run knip:report` (Markdown on stdout, exit code 0). For JSON: `npx knip --no-exit-code --reporter json`. It takes about 11 s on the small machine.

## Totals

| kind | count | reading |
|---|---|---|
| unused files | 33 | 28 look truly unused; 3 are false positives (`.d.mts` declarations) |
| unused dependencies | 3 | 2 truly unused, 1 used through `createRequire` |
| unlisted dependencies | 6 (4 packages) | 1 real (`esbuild`), others type-only or optional |
| unlisted binaries | 10 | all system tools (ffmpeg, ffprobe, psql, supabase): false positives |
| unused exports | 2004 | mostly the old LIFE runtime and content tables; read per folder, never in bulk |
| unused exported types | 778 | as above |
| duplicate exports | 4 | a named plus a default export of the same thing |

## Unused files

**Probably truly unused.** Nothing imports them. Each was checked by searching for its name across `app`, `components`, `lib`, `scripts`, `tests`, `.github` and `docs`.

- `components/mechanics/craft/**` (19 files: `CreativeWorkbench`, `CraftCanvas`, `CraftToolbar`, `CraftOutputView`, `render/*`, `tools/*`). The craft workbench is named only in `docs/fanlife/m1-import-audit.json`, from the M1 import, and nothing mounts it. Check with the owner whether it is a parked feature before removing it.
- `lib/mechanics/registry.ts`: the registry for the same craft mechanics, also unreferenced.
- `components/fanlife/market/PhotoGallery.tsx`: a second copy. The live one is `components/market/PhotoGallery.tsx`, used by `ListingView`.
- `components/fanlife/market/WorldHaveSheet.tsx`, `components/master/desk/AudienceDesk.tsx`, `components/weekly/GoalFx.tsx`: no reference anywhere.
- `components/home/OpenOnHash.tsx`: replaced by `OpenOnHash` in `components/clubs/kits/KitArchiveHelpers.tsx`, which the kit archive imports.
- `components/kit/KitPlate.tsx`: replaced by `components/clubs/games/KitPlate.tsx`, which is the one imported.
- `components/ui/PastedSheet.tsx` and `components/ui/SourceNote.tsx`: no component imports them. However, `tests/brand.test.ts` reads `PastedSheet.tsx` as text, and `lib/credits/groups.ts` documents `SourceNote` as a consumer. Update those first.
- `lib/life/hood/acts/scenes/hand.ts` (the intro's ghost hand) and `lib/life/rush-render/minimap.ts` (the RUSH 2 corner map): left behind by the hood rounds, with no importer.

**False positives.**

- `deploy/space/proxy.d.mts`, `deploy/static/server.d.mts` and `ecosystem/crests/index.d.mts` are type declarations for the `.mjs` files next to them. TypeScript reads them, but nothing imports them by path. `ecosystem/` is byte-identical across five repositories and is never edited here.

## Dependencies

- `phaser` (^3.90) is **truly unused**. The Phaser runtime of the old LIFE is gone, and only comments mention it (`lib/life/runtime/art.ts`, `bus.ts`, `types.ts`). It is the heaviest candidate to remove: its own row in the import register should then move to rejected or retired.
- `@tanstack/react-query` is **truly unused**: there is no `QueryClient` anywhere.
- `qrcode` is a **false positive**. `scripts/marketing/kit/live.mjs` loads it with `createRequire`, which Knip does not follow. Note that `marketing-telegram.yml` also installs its own copy under `scripts/marketing/kit/node_modules`, so the root entry may be redundant. Confirm in a workflow run before removing it.
- Unlisted `esbuild` in `scripts/life/city/bench.mjs` is **real**. It arrives only as a dependency of `vite` and `tsx`, while the import register says it is "already in devDependencies". Add it explicitly so the city bench does not depend on a transitive version.
- Unlisted `canvas` in `scripts/brand/qa-sweep.mjs` is optional by design: the script fails loudly without it. Its workflow installs it.
- Unlisted `geojson` and `topojson-specification` (`lib/shop/personal/map.ts`, `components/away-days/AwayDaysMap.tsx`) are type-only imports. `@types/topojson-client` brings them in transitively. Adding `@types/geojson` would make the dependency explicit; it is harmless either way.
- Unlisted binaries `ffmpeg`, `ffprobe`, `psql` and `supabase` are system tools in workflows and local scripts. These are false positives.

## Unused exports (2004) and types (778)

These need a per-file reading, never a bulk removal. Many are table rows and helpers kept for a script, a doc, or a future round. Where they cluster:

| folder | exports | types |
|---|---|---|
| `lib/life/hood` | 356 | 185 |
| `lib/life/content` | 311 | 15 |
| `lib/clubs` | 145 | 88 |
| `lib/game` | 95 | 31 |
| `lib/life/world` | 64 | 23 |
| `lib/life/universal` | 51 | 35 |
| `lib/life/routes.ts` | 50 | 7 |
| `lib/stories` | 44 | 22 |

The top files are `lib/life/content/era.ts` (67), `lib/life/routes.ts` (50), `lib/life/runtime/art.ts` (37), `lib/life/activities.ts` (24) and `lib/life/stickers.ts` (22). These belong to the Phaser-era LIFE (`lib/life/runtime`, `lib/life/content`, `lib/life/routes.ts`), which the hood replaced. They are the first place to look for a dead subsystem, together with `phaser` above. Remove such a subsystem in one reviewed PR under the LIFE approval rule, not export by export.

## Duplicate exports (harmless)

`AwayDaysMap` and `WatchCard` are exported both as named and default exports. `QUEUE_LENGTH`/`WALL_MIN_CANDIDATES` in `lib/clubs/wall-engine.ts` and `buttonPlain`/`buttonQuiet` in `components/fanlife/market/HubParts.tsx` are aliases of one value.

## Next step

Confirm each "truly unused" item with a search for dynamic paths (`import(\``, `readFileSync`, workflow `run:` lines), then remove it in small PRs. Add `knip --include files,dependencies` to CI as a warning only once that list is clean.
