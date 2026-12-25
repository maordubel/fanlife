# LIFE: Bloomfield before the rebuild

Before the rebuild of 2016–2019 Bloomfield stands on **leaning monolithic concrete piers**, and never on the renovated ground's upright columns.

- **Piers.** One massive pier a bay, its foot out on the pavement and its shaft leaning back in toward the pitch, a rounded haunch at the top and an arm that carries the terrace out over the street. Grey paint to about 2.45 m. No thin upright column stands on any side, inside or outside.
- **The scoreboard** stands behind the halfway line of the east stand in every year before the rebuild, never behind a goal. After the rebuild there is one behind each goal.
- The rebuilt ground (2019 on) keeps its own shell: `look/district.ts`, `groundEra.ts`. The old model is never used for it, and nothing of the rebuilt ground is used in the old one.
- What stands in which year is written once, in `lib/life/hood/bloomfield/era.ts`; the dates, their sources and how sure each is are in `docs/life/bloomfield-reference.md`. A year that is a guess says so there.
- **Matchday** things (barrows of seeds, the drinks tub, the turnstiles and the ticket hut, painted sheets, flags on the rim, radios and paper on the steps) are a file of their own, shown on the day only: the building never changes for them. What is sourced and what is judgement is written at the top of `scripts/life/blender/bloomfield/life.py`. Flags and sheets never hang on the visitors' end, and nothing but shells and paper lies on the stairs.
- **Names.** three.js takes the dot out of a node's name on loading. A zone is read with `nodeName` (`look/bloomfieldAsset.ts`), never from `mesh.name`: without it every year and both ends of the ground are drawn at once.
- **The lawn** before the rebuild is plain and worn, bare at the goalmouths and along the touchlines; the striped lawn belongs to the rebuilt ground.
- **The inside and the street share one map.** The inside is drawn only for a lens within the width of his own terrace or at the gate.
- **Boards.** No real company's name or mark, and no yellow. Every board that carried an advert carries one of ours: LIFE's invented products and
  the house's own titles (rule life-own-products). A board that was grey or blank in the photograph was a board not yet sold (owner, 25.12.2026:
  "למלא את כל מקומות הפרסום, לא להשאיר אפור"), so none is left empty. Where each one hung is in `lib/life/hood/bloomfield/boards.json`, written by
  `scripts/life/blender/bloomfield/boards.py`, with the frame it was seen in.
- **The seats' years** follow the walk round the grass filmed about 2010: grey-blue seats all round, royal blue and purple in the middle of the west,
  the scoreboard over the players' way out with its awning, the police building north-east and the two hotels south-west beyond the rim.

Held by `tests/life-bloomfield-old.test.ts`.
