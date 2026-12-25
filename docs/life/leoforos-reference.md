# Leoforos (Apostolos Nikolaidis Stadium): what the model stands on

Panathinaikos's ground on Alexandras Avenue, measured for LIFE. Three grades: **sourced** (a text or a named plan), **measured** (read off pictures through a solved camera, the pictures stay out of the repository), **guess** (marked as one here and in the code).

## Its years

| When | What | Grade |
|---|---|---|
| 1950–51 | the west curve, "the Lycabettus curve", with Gate 13 | sourced (el.wikipedia, Στάδιο Απόστολος Νικολαΐδης) |
| 1959 | the indoor hall under the east curve, gates 6–7 | sourced (same) |
| 18.10.1967 | record crowd, 29,665 v Bayern | sourced (same) |
| 1981 | named Apostolos Nikolaidis | sourced (same) |
| 1984–2000 | the club plays at the Olympic Stadium, but for a short return in 1989 | sourced (same) |
| 2000–01 | renovated, plastic seats at every gate, about 16,000 | sourced (same) |
| 2007–08, 2013–18, from 2020 | home again | sourced (same) |
| January 2022 | the officials' stand roof falls under the snow of storm Elpida; not drawn | sourced (press) |

- The two long hung roofs stand in every picture since 2008. The year they were built was not found: the game puts them with the renovation, 2001 (**guess**, `LEOFOROS_SEATS`).
- Patchwork greens on the curves, then white with a dark green heart: the change is put in 2019 (**guess**, `LEOFOROS_WHITE`).

## The gates

Fourteen, from the ground's own plan (Wikimedia Commons, `Leoforos_Stadium_map`), **sourced**: 1 north-west corner; 2, 3, 4 on the avenue from west to east; 5 north-east corner; 6 and 7 the east curve; 8 south-east corner; 9, 10, 11 by Tsocha street from east to west; 12 south-west corner; 13 the south half of the west curve, 14 its north half.

- The lads go in by the real Gate 13. His own first door is Gate 6, where the walk from Ampelokipi arrives; in the game it is wider than the real one.
- His family sits by Tsocha street and goes in by Gate 10: **the game's choice**, no source. The script names no family gate (rule life-gate-numbers).
- The visitors' corner, north-east: **guess**.

## Measures

- `lib/life/hood/leoforos/plan.json` holds them. The bowl was measured from an aerial picture whose camera was solved on the pitch lines (105.3 × 68 m), and checked against three pictures at eye level (`scripts/life/blender/leoforos/views.json`, `fit_photos.py`).
- **Independent check.** The outer wall, laid on the mapped pitch alone, runs between Alexandras, Tsocha, Kyriakou and Panathinaikou streets of OpenStreetMap and touches none of them (`tests/life-leoforos-outside.test.ts`).
- The avenue's face follows a street photograph of Gate 3 from 2008: cloth between round green pylons at about 3.3 to 7.7 m, the ground's name on a white strip under it, beige wall, dark green sheet doors, low blue rails.
- Gate 13's doors carry our own drawing of a gold number in a wreath. No club crest is used.

## What is not known

The street sides of Tsocha and of the two curves before 2000; how many rows stood under the seats; the boards before 1990. Those parts repeat what is known of the rest.
