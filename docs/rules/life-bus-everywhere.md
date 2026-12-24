### The bus covers the whole map

**Rule.** From any street of a club's city the nearest stop is a short walk (about 150 metres at the most), and a ride runs between any two stops over the city's own roads. The stops are the real ones wherever the city's map has one near enough, by their real names; only a gap gets a stop of its own, named after its street. The chooser puts the stop nearest his errand first, then those beside places he knows.

**Why.** One line from home to the ground left most of the map on foot (24.12.2026: "the whole map covered, and not much walking from anywhere").

**How.** `lib/life/hood/district/busNet.ts` sets the stops when a district is built; `district/bus.ts` finds the way. A new district gets both by being built; no stop is placed by hand.

**Held by:** `tests/life-bus-everywhere.test.ts`.
