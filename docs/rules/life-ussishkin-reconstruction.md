## life-ussishkin-reconstruction · LIFE's hall is Ussishkin as it operated in 2003-2005, one building under every skin (21.12.2026)

Owner, 16-17.12.2026: the designer handoff "LIFE — Ussishkin Arena, historical reconstruction" (16.12.2026) is the
binding spec for the hall, to be rebuilt "exactly" in Blender from the supplied videos; his own memory of the hall
(the corridor under E2, the kiosk and the toilets, the square clock, his seat in B) is a source.

1. **Evidence first.** Every component carries VERIFIED (seen), INFERRED (several views or a fit) or UNKNOWN
   (provisional), with its reference timestamp: `docs/life/ussishkin/evidence.md`, `dimensions.md`, `unknowns.md`.
   No exact dimension, capacity, hidden room or rear facade is invented; the fourth video (D) was inspected on 23.12.2026.
2. **The demolition is never in the hall.** Fence, rubble, exposed terraces, roofless frames (A 00:19-00:26, 00:35)
   stay out of the operating model.
3. **One building, many skins.** The building (walls, roof, red steel shape, terraces, screen, baskets' frames) is one
   GLB, `public/life/ussishkin/`, identical for every club; seats' colours, floor art, boards, flags, pennants, the
   steel's paint and the crowd are the skin (`hallBowl.ts`). Collision and the walkable plan come from the same
   numbers (`lib/life/hood/places/hall.ts`). The live game loads the building where the hall is Ussishkin
   (Hapoel, rule life-places-are-the-workers); the file itself is club-agnostic.
4. **No real sponsor marks.** The building's boards are blank neutral panels and carry FAN LIFE's own posters (point 14); club identity is a separate skin layer. No yellow on
   Hapoel's surfaces: every baked texel is checked.
5. **The supporter's seat is B 00:00.** A real S1 row, the eye 1.15-1.25 m above its tread, the lens fitted to the
   frame (`docs/life/ussishkin/camera.md`); a portrait screen opens the lens, it never moves the seat. No broadcast cut
   during supporter play.
6. **Never worse than before.** The building is never waited for; if it fails, the hall drawn in code stays.
   Videos and frames are reference only and never enter the repository.

**Second round, 23.12.2026** (owner: "השלמת ההעתק המושלם של אוסישקין ... שחזור מדוייק"):

7. **Solve the cameras together, then measure.** Twelve frames of A and D were solved as one set
   (`scripts/life/blender/ussishkin/cameras.json`); a point seen from two places is triangulated. Judging a frame at a
   time had given a rectangular hall with its ridge the wrong way. The hall has two oblique corners, four frames along
   its length, a ridge across the court, and a street door in the deep bank's half of the front.
8. **A small error on a few points is not a true camera.** The seat fit closed to 0.28 % on the court alone and still put the
   columns 8 % of the width off. Fit against the building too, and look at the pair before believing the number.
9. **One seat list** (`hallSeats.ts`) feeds the game and the pairs. The blue lettering on S1 and the words on its boards are
   Hapoel's; every other club gets the plain checkerboard and its own letters.
10. **Look at the game's picture, not only Blender's.** `game_shots.mjs` draws the shipped files from the reference cameras.
    It found the billboard missing from the street since the first round: a mesh named like its parent hid the parent.
11. **A new bake has a new address.** The files keep their names and are cached for a day, so the first deploy of this round served
    the old building under the new maps. The game asks for them with the manifest's hash (`HALL_BUILD`, written by `pack.mjs`).
12. **Walk the way in as he walks it** (owner, 23.12.2026: "חווית כניסה נכונה, מדוייקת ללא קירות מיותרים"). Street, door, corridor,
    way in, court: one straight line, `HALL.doorV`, with its mouth between the red column and S1's end, as A 03:55 shows it.
    It had come out half behind S1's red parapet, which no plan or fixed camera had shown. Under E2 the lens drops to his
    shoulder (`inHallWay`), he stands on the hall's floor and not in it, and nobody's legs hang through the ceiling.

**Third round, 25.12.2026** (owner, over a picture of the pale bank: "אין שם גדרות בתוך היציע, אתה פירשת לא נכון, יש מחסום פרספקס
שמגן על השחקנים שיושבים על הספסל"):

13. **Nothing stands among S2's seats.** The bank is fourteen even rows. The rails that seemed to cross it are one perspex screen
    in front of it, leaning out over the players' bench, seen from low on the court. Two things in one line of sight are two depths
    until a second camera says otherwise: solving A 03:28, 03:31 and 03:35 together closed every row under a pixel, with no aisle.
14. **A poster hangs only where an advertisement really hung** (owner: "לשלב בריבועים שהיה במציאות פרסומות"). The places are data with the
    frame each was seen in (`hallAds.ts`); the art is FAN LIFE's own (`ads.mjs`, one sheet, one draw) in the manner of an old hall's
    painted boards, never a web banner. Every club but Hapoel prints it in its one ink, so no rival's colour hangs in its hall. A
    sheet that does not arrive leaves the boards pale.
15. **Between the footage and an official court the footage wins.** The scorers' desk, the short bench on its printed base and the
    boards stand where A 03:31 has them; the consoles, the shot clock's box, the arrow, the paddles, the ball rack and the two teams'
    benches are INFERRED.
