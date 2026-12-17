# LIFE · real furniture, import first (17.12.2026)

**Owner, 17.12.2026:** "use the sources I provided to save work and pull in elements directly, as top priority." The research round chose CC0 pieces item by item; this is how they live in the game.

- The rooms' furniture comes from Poly Haven's CC0 models where a fitting piece exists (`public/life/props/`, 43 pieces). Each one is rebuilt by `scripts/life/props/build.mjs` (triangle budget, 256/512 textures, meshopt, de-yellow) and recorded in `public/life/props/manifest.json`: its page, authors, licence and the SHA-256 of what was downloaded. No piece is reached at run time from outside the repository.
- **A room never waits for a piece.** It draws its own furniture in code as before; `placeProp` stands the real piece in the same footprint and height when it arrives and only then takes the drawn one away. A piece that fails to load leaves the drawn one.
- A piece keeps its proportions to within 18% on any axis (`fitScale`), so a chair is never stretched into a bench.
- Cloth and paint follow the room, not the file: the sofa and Dad's chair take the decade's velour, the kitchen table the kitchen's laminate, the office sofa a shade of the club's colour.
- Budget, held by `tests/life-room-props.test.ts`: no piece over 200 KB or 3,200 triangles, the library under 2.3 MB, loaded only by the rooms that use it.
- Rule 8 holds inside the files: no yellow in a texture or a colour factor; the crate and the box were recoloured whole.
