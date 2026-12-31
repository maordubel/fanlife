# The Olympic Stadium of Athens (OAKA): what the model is built from

One model, two times: the bare bowl of 1982 under four lamp masts, and the same bowl under its roof from 2004. Three clubs took it in turn, so in the game it is three grounds by whose home it was (`lib/life/hood/rivals/ground.ts`, ids `oaka-panathinaikos`, `oaka-olympiacos`, `oaka-aek`). Built by `scripts/life/blender/rivals/` (`measure.py` writes the plan, `oaka.py` draws). No ready model was free to take (docs/fanlife/import-register.md).

| Fact | Value | Grade |
|---|---|---|
| Track: inner and outer edge, where the grass lies in it | 39 m and 47.2 m from the long axis | measured on OpenStreetMap |
| The roof's inner and outer edges | the map's points, 5 m north of the grass's middle | measured on OpenStreetMap |
| The arches | 304 m between feet, 72 m high, tube 3.20 m | sourced: Pollalis, Harvard, 2006 |
| Torsion tubes | 3.60 m across | sourced, same |
| Where the arches stand | 72 m either side of the long axis | measured on the picture from the air in that paper, about 4 m |
| Heights of the roof's edges, the upper tier's rim (17 m over the plaza) | 39 to 42 m inner, 23 to 39 m outer, over the grass | measured on the paper's cross-sections, about 2 m |
| Two tiers, the shaded walkway between them, the upper one open at two corners across from each other | | seen in that paper's pictures of 1982 and 2004 |
| The plaza, 7.6 m over the grass | | measured on the cross-section, about 2 m |
| Seats of 2004: sand with blue-grey blocks | | seen; which block is which is the game's choice |
| Bare concrete before 2004 | | seen in the picture from the air; when seats came in is not known |
| The four masts: that they lean outward, at the corners | | seen; their height (58 m) is a guess |
| The screens in the two open corners, the mountains' heights | | a guess |
| Which end each club's people took | the north end for all three | not known: the game's choice |

## Whose home, when

| Club | Seasons | Source |
|---|---|---|
| Panathinaikos | 1984 to 1988, 1989 to 2000, 2005 to 2007, 2008 to 2013, 2018 to 2020 | [Olympic Stadium](https://en.wikipedia.org/wiki/Olympic_Stadium_(Athens)) for 1984 to 2000; the breaks between are from [one weak source](https://kids.kiddle.co/Panathinaikos_F.C.) and wait for a better one |
| Olympiacos | 1984 to 1989, 1997 to 2002 | [Olympic Stadium](https://en.wikipedia.org/wiki/Olympic_Stadium_(Athens)) |
| AEK | 1985 to 1987, 2004 to 2022 | docs/life/athens-rivals-reference.md; the same article |

A single night moved there (a European one, a derby) is not covered: only whole seasons are.

## What is not connected yet

- **Panathinaikos's own home nights there.** The model, his own end and the dates are ready (`viewThere`), but the words of those nights speak of Leoforos. Whoever writes them decides night by night.
- **The outside** (`oaka/outside-terrace`, `oaka/outside-seats`) waits for a street of its own: Marousi is not a quarter he walks.

Left out: the Olympic rings, sponsors, the clubs' crests.
