## life-3d-standard · the least a LIFE model, room or street may be (22.12.2026)

Owner, 22.12.2026: the graphics are nowhere near the level in polish, realism, detail, objects, cars, clothes and characters; set a minimum standard for graphics and 3D. [life-visual-target](life-visual-target.md) says what the picture should look like; this file says what is refused.

**Refused on sight**
1. A plain box standing for a thing: a car, a shelf of goods, a wall, a door. Goods on a shelf have a shape and a printed face.
2. A surface with one flat colour. Every surface the hero can come within five metres of has a colour map, a relief map and a roughness map, in that order of loss (roughness goes first on the phone).
3. A hard, perfect edge. Edges nearer than five metres are rounded in the model or in the relief map, and catch the light.
4. A thing that floats or sinks. Everything standing has a dark contact line where it meets the ground, and stands on its real height.
5. A wall that is only a wall. Seen from the pavement a facade has depth: window reveals of at least 15 cm, sills, shutters with slats, a balcony that sticks out, a door that is set in, pipes and cables that hang, a plinth.
6. A street that ends. Past the playable block there is a second row, roofs with tanks and aerials, trees, and haze; never a bare edge or an empty sky line.
7. Two of the same side by side. A repeated thing differs in turn, size, colour or wear; no two of the same car, person or front in one view.
8. Blur in place of detail: a texture under 256 pixels per metre within five metres of the camera, stretched or smeared.
9. Lettering that is not a word, another company's badge, a watermark.

**The numbers** (measured by `scripts/life/studio/check-models.mjs`, held by `tests/life-3d-standard.test.ts`)

| Class | Triangles, full detail | Largest colour map | Relief map | Weight |
|---|---|---|---|---|
| Vehicle | 6,000–30,000 | 1024 or more | yes | 1.6 MB |
| Furniture, street furniture, shop, building part | 800–20,000 | 1024 or more | yes | 1.4 MB |
| Small thing (held, on a shelf or a table) | 200–6,000 | 512 or more | yes | 0.5 MB |
| Person | 18,000–45,000 | 1024 or more | yes | 1.7 MB |

A model with more than 4,000 triangles comes with a lighter one for a distance (`-lod1`, a quarter or less). The whole view stays inside the phone budget of [life-visual-target](life-visual-target.md): 500 draws, 600,000 triangles. It is met by instancing, levels of detail and shared maps, never by taking the relief off.

**A room and the phone** (held by `tests/life-room-props.test.ts`, which builds the rooms and counts): one room fetches at most 4 MB and draws at most 90,000 triangles; everything within 48 metres of one door at most 6.5 MB and 170 MB of pictures on the graphics card. Relief and roughness are at most 512. A place's furniture is fetched when he comes near it, and what the code drew leaves only when the real piece is on the screen.

**What was here before.** 119 models were under these numbers on the day they were set: the import had shrunk their colour maps to 256 and dropped their relief maps. They are named in `scripts/life/studio/below-standard.json`. The list only gets shorter; a new model under the standard fails the test.

**How a thing is made**
- Take a good source before modelling (Poly Haven, ambientCG, Objaverse; CC0, or CC BY with its author on the credits page), then make it ours in Blender: the right size, Israeli or Greek and of its year, worn, without badges. `docs/life/STUDIO.md` is the manual; Blender runs on GitHub's machines.
- Share-alike, non-commercial and no-derivatives licences are not used. The maker, licence and address go into `content/manual/asset-provenance.json` in the same change.
- The reference is THE WORKER's own art (`public/life/art` there): its rooms, its Allenby, its gate 7 and its cast say what each place and person is.

**Proof.** A picture taken in the game, phone and desktop, beside the reference of the same thing. Someone other than its maker names every line above that it breaks; one line broken is a no.
