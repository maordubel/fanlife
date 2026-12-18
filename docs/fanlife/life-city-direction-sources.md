# LIFE city direction | import register

Only Hapoel Tel Aviv and Panathinaikos in the new districts. Existing mission IDs, choices, conditions, effects and scripts remain the source of truth. No imported binaries, external URLs fetched by the game, third-party player images or new runtime packages.

## Reference data imported from the Astra catalog

[Catalog](https://github.com/flowith-ai/awesome-gpt-6.3-astra/blob/main/data/projects.json) · Git blob 3a708f403c37c5ab74df59d3f98960377646e43b · [CC0 1.0](https://github.com/flowith-ai/awesome-gpt-6.3-astra/blob/main/LICENSE) blob 6ca207ef004cb69d03041e7e5c288a2be4968045. The catalog license does not grant rights to the linked media. Only record metadata below was imported. No linked project code or media shipped.

| Catalog ID | Original | LIFE review question |
|---|---|---|
| gilt-tide-open-world-game | [An open-world beach-town game from one prompt and one follow-up](https://x.com/kimmonismus/status/2131522912675156443) | Can the coast guide a player on foot before showing a pin? |
| dotey-480880 | [The Peach Blossom Spring retold as an interactive scene](https://x.com/dotey/status/2131909617349480880) | Do subtitles, control and camera return together at a scene boundary? |
| arthur-penn-618576 | [Code-native 3D opens up a fun question: what route would I take through an imagined city?](https://x.com/arthur__penn/status/2131957595812618576) | Can players read a route while changing direction? |
| abhagsain-581024 | [An open-world racing game with OpenStreetMap and multiplayer](https://x.com/abhagsain/status/2131659049246581024) | Do street topology and the displayed course agree? |

## Runtime reuse

[Three.js r169 MathUtils](https://github.com/mrdoob/three.js/blob/r169/src/math/MathUtils.js) blob e4d4448b8e7ee8a55801302b3743b1657e33e5bf, [MIT](https://github.com/mrdoob/three.js/blob/r169/LICENSE) blob d33709fbf00f10b928bae20baf72a5c6da92d03a. The stage uses the existing package's MathUtils.damp for time-based attention release. No duplicate library. Third-party animation rigs and linked scene assets were excluded because the current character system already binds hands, eye direction, named performers and club wardrobes.

## Playback scope

Set NEXT_PUBLIC_LIFE_DIRECTION=off before building to disable the new host prompts, transport controls, object choices, companion and relationship cues. The city geometry and camera fixes remain. To restore all old behavior revert this PR. No story schema migration is required.

The four opening object interactions use the original choice indices and retain later/skip options and keyboard and touch activation. Six authored approaches reuse the trail companion. Ownership of the carrier ends with the plan. To check regressions compare open-wall/pass and open-wall/shoot against open-wall/watch. Test interruption by the map, a reload, a transport ride and an abandoned job. Compare the canonical effects and speaker IDs. Capture both mobile and desktop runs, including reduced motion. Benchmarking, human playtests and exhaustive ending parity remain separate from the placement tests.
