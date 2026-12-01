# Contract · the child (body `boy`; THE WORKER's Pogi at 6–12)

Canon: THE WORKER `public/life/art/pogi*.webp`, `facePogi.webp`, `kid*.webp`; `lib/life/characters.ts → pogi` ("protagonist"); cast book (00-CAST): "the player's point of view; in childhood Dad's shoulders hide half the pitch". Hood data: `lib/life/hood/cast.ts → hero.looks.child` (age 6, slight, 1.30 m, dark straight-curly hair over the forehead, club t-shirt with a small badge, long jeans, white trainers).

| Measure (fraction of standing height H, or of head height h) | Target | Tolerance |
|---|---|---|
| head height h / H (6–8 y) | 0.170 (5.9 heads) | ±0.015 |
| eyeball diameter / h | 0.125 | ±0.020 (a living six-year-old: 0.11; THE WORKER paints the children's eyes a little large; never above 0.145: a doll's eye) |
| eye line, from the skull top | 0.50 h | ±0.04 |
| hair above the skull | 0.06–0.14 h (a thick mop, never a cap) | — |
| shoulders | 0.24 H | ±0.03 |

Palette: skin olive-tan (`#c99470`–`#b07a56`, never orange, never grey); hair near-black brown `#2a1d16`; eyes dark brown, whites off-white (not glowing); t-shirt in the club's first colour with a small light badge; jeans mid-blue denim; trainers white.
Skin shading: lit like skin (soft wrap to the shadow side, slight warm terminator), no self-glow at any hour: luminance on the cheek within ±25% of the plate's at 12:30, and the face's luminance spread (p90−p10) at least 0.12 (not a flat mask).
Hands: relaxed, fingers curled (index tip within 0.6 of a straight finger's reach), never a flat fan; they move a little at rest.
Defining motion: the restless child — weight shifts and a head that turns to look at things (head yaw range ≥ 0.15 rad in 4 s idle), breathing visible in the chest.
Response map: hair rigid on the head; t-shirt hem rigid (budget); scarf tails swing (existing spring).
Budget: the body as shipped (boy.glb ~20k tris); no new draw calls per person; phone frame < 500 calls / 600k tris.

How it is measured (`window.__hoodPortrait`, QA stand): in the bind pose, h = 2 × (skull top of the Head mesh − the eye line), eyeball = the Eyes mesh's height; H = hair top − feet. Living eyeballs are about 0.10–0.11 of a head; the kit's MakeHuman eyeballs measured 0.13–0.15 before this round.
