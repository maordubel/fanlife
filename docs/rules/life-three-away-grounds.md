# LIFE: three away grounds, for every club

Owner, 22.12.2026: build three grounds that serve all the clubs, one in the style of a quarter's ground, one in the style of the big national bowl, one in the style of an away match in Europe. All of them are away grounds or neutral ones, as at a cup final. The stand is the visiting supporters' stand. Give each its own experience and put them into the script and the plot with thought.

(State on 23.12.2026: the choice of ground and the plan are in the code; the three grounds and their build scripts come in a later change.)

## Which ground

- `lib/life/hood/away/ground.ts` decides, from the archive's own record of the night (sides, competition, stage, venue). Never by hand, night by night.
  - `quarter`: an away match at home in the league or a cup.
  - `bowl`: a domestic final, any neutral ground in the club's own country, and an away match whose record names a big open ground.
  - `europe`: an away match in a continental competition, and any night the record puts outside the club's country.
- A night at AEK's Nikos Goumas or at Karaiskakis, in the years they stood as modelled, belongs in the real one (owner, 25.12.2026; rule life-rival-grounds).
- A home night keeps the club's own ground. So does a record that does not say; it is listed as unknown, never guessed.
- A night lived by a radio, a screen or a telephone has no ground. Basketball stays in the hall.
- The three grounds are nobody's. They stand for a kind of place. No real ground is copied, no name, sponsor or mark appears, and no lettering is invented for them. What a scene says of the venue stays what the record says.

## Playing it

- He meets the others at the club's ground. A cut (no ride) puts him on the road to the other one; he walks it to the visitors' gate, and a second cut puts him at the mouth of the visitors' end.
  - `quarter`: a narrow street between the houses, one small gate, houses over the pitch, wire close by.
  - `bowl`: a wide road with both crowds and a barrier between them, concrete ribs, then half the bowl in our colours and half in theirs across a track.
  - `europe`: an escorted walk between barriers down a foreign avenue, stairs, a caged block of seats high in a corner and everything else theirs.
- The visitors' end is laid on the club's own terrace plan (`places/stand.ts`), so the walkway, the rows, the barrier and the hold of a match scene work the same (rule life-matchday-day A, B and C).
- After the whistle the visitors are kept in for a short while at `quarter` and `europe`, not at `bowl`. It is a wait with a line, never a scene of force. Before the whistle he may leave whenever he likes. Leaving puts him back where he met the others.
- No gate number and no name of one of our stands on an away night (rule life-gate-numbers).

## Building them

- Modelled and lit in Blender by `scripts/life/blender/grounds/` (README there). `lib/life/hood/away/plan.json` holds the measures the build and the game both read.
- Colours are the night's: ours on our end, the home club's on the rest, both through the club's colour policy. Nothing of a club is baked in.
- `lib/life/hood/away/slots.ts` says where people stand and sit; whoever draws people reads it. It never draws them.
- Only tonight's ground is fetched, on the day of the match. If it does not arrive, the night plays in the old stand and nothing stops.
- The whole frame, people included, stays under the phone's budget (rule life-day-and-weight): `BENCH_AWAY=only BENCH_LITE=1 BENCH_FRAME=1 BENCH_BUDGET=1`.
