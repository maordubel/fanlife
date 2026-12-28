## LIFE: the balls are three, each in its years, and never the same one everywhere (28.12.2026)

Owner, with two photographs: "I'd be glad if you made balls that look identical to these sources, mixed in, so that they turn up in variety."

1. **Three balls** (`lib/life/rush-render/look/balls.ts`): `classic` (dark fives, pale sixes), `star` (the glossy match ball of the summer of 1994: dark three-armed shapes full of stars, fine white lines, twelve white rounds) and `school` (the rubber ball of the yard: dark triangles tip to tip, a five pressed into each white field, its size in a ring). Every ball that is kicked comes from there: no plain round, no wire over a round.
2. **The year decides what there is**: nobody kicks `star` before 1994. A real match has the match ball of its years; the yard has all of them.
3. **Variety is the rule, not chance**: a place keeps its ball every time he passes, and every new go at a game has another (`ballOf(year, place, key, turn)`).
4. **The print is ours.** The shapes follow the photographs; the maker's name, the ball's name and the tournament's are not drawn (rule 25, `life-closet`). In their places: LIFE and FAN LIFE.
5. **Drawn once, loaded as a picture**: after a change in the drawing run `npx tsx scripts/life/balls/bake.ts`; `tests/life-balls.test.ts` holds the baked picture to the drawing.
