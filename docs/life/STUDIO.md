# LIFE · the studio

Blender runs on GitHub's machines: free on a public repository, eight jobs side by side, nothing waits for one small computer.

1. On your branch write `scripts/life/studio/jobs.json`: `{"jobs": [{"name": "sedan", "run": "…", "sparse": ["scripts/life/studio", "public/life/props"]}]}`. `run` is a bash script from the repository root. `sparse` names the folders of the repository it needs (only `scripts/life/studio` is there by default).
2. Push. The workflow **LIFE studio** runs every job. A job reads sources from `$SRC` and writes to `$OUT`; `blender` 4.2 LTS, Python with Pillow and numpy, and Node are there.
3. Everything in `$OUT` lands on the branch `life-studio/<your branch>`, one folder for each job, with `log.txt`. Fetch it: `git fetch origin life-studio/<branch>` and `git show FETCH_HEAD:<job>/<file>`.
4. Before merging put `jobs.json` back to `{"jobs": []}` or leave the last useful line-up.

| Tool | What it does |
|---|---|
| `fetch.py` | Brings `objaverse:<uid>`, `polyhaven:<asset>@2k`, `ambientcg:<asset>` with author and licence into `$SRC/credits.json`; stops on a licence that may not ship |
| `lineup.py` | All fetched models in one light, one picture, with triangles, maps and size |
| `check-models.mjs` | The minimum standard ([life-3d-standard](../rules/life-3d-standard.md)) on every model in the game |

Renders use Cycles on the processor: 2000 pixels and 48 samples take a few minutes. Bake large surfaces the same way.

**Precheck.** `bash scripts/qa/precheck.sh` runs the tests that your commit touches on GitHub and says PASS or FAILED, before the push anyone sees.
