# LIFE · the city bench before the CI shots (18.12.2026)

Owner, 18.12.2026: make the local bench a permanent script for every graphics round.

1. `npm run life:city-bench` (`scripts/life/city/bench.mjs`) draws the real districts with the game's own `dressDistrict` from viewpoints along the walk and at every room's door, and writes JPEGs plus draw calls, triangles and frame-submit cost per view (`report.json`). About a minute for both cities; the full CI shots (`life-city-shots.yml`) take 45.
2. Every change to the city's look (`lib/life/hood/district`, `look/district.ts`, `look/town.ts`, `public/life/city`, `scripts/life/city`) runs it on its branch (`life-city-bench.yml`): shots on branch `life-city-bench/<branch>` and as an artifact. Compare before and after on the same views; put the numbers in the PR.
3. It is the city only: no people, rooms, HUD or story, and SwiftShader. Its numbers compare commits; they are not a phone's frame rate (rule life-master-bible §5). Playability still needs the full stage and a real device.
4. Options: `BENCH_CLUBS`, `BENCH_VIEWS` (`route,over,door-kiosk`), `BENCH_NIGHT=1`, `BENCH_LITE=1`, `BENCH_YEAR`, `BENCH_SIZE=390x844`, `BENCH_OUT`, `BENCH_CHROME`.
