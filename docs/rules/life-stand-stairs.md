# LIFE: he climbs to the stand

Owner, 25.12.2026: a precise, visual, emotional way in to every ground: "a certain experience of climbing the stairs to the stand, of the stand being revealed, of passing through the gate".

The order never changes: **the gate, a low dark concourse, the turnstile, the stairs up, the landing, the mouth.** Eleven metres, and he walks them himself.

- **The numbers live in one place**, `lib/life/hood/places/wayIn.ts` (`WAY`, `LIFT`). The plan (`places/stand.ts → floor`), the picture (`rush-render/look/wayIn.ts`) and the Blender script (`rooms/wayin.py`) are built to them; a test compares them.
- **The walkway stands 2.4 m over the street.** Everything inside (rail, rows, pitch, the measured grounds, the crowd) hangs from `plan.floor`. Never write a height inside the ground as if the walkway were at 0.
- **Three ways in, by how the ground was built** (`wayStyle`): `old` (Bloomfield before the rebuild, Goumas), `leo` (Leoforos), `new` (rebuilt Bloomfield, Karaiskakis, a ground of this century). On a night away it is the host's way, in the host's colours, with none of our name or pictures on it.
- **The cut from the gate lands him before the turnstile**, not at the mouth (this replaces "short walk in" of life-stand-gates). The bar turns as his hip pushes it and clacks as it gives; its rails lead him to the middle and never stop him.
- **The stand is not seen until the mouth.** From the turnstile he sees steps and light. Going up: the lens climbs behind him under the soffit, his eyes open to the dark (`EYES`), and the crowd comes down the stairs (`wayOpen`). In the mouth the ground is white for a moment, then clear, and the crowd is whole. Reduced motion keeps the walk and drops the change of light.
- **No panel over the climb.** The concourse's choices are offered before the turnstile only.
- **People on the way only when the ground is full** (life-ground-empty): the man at the turnstile, whoever leans on the stairs, none of them in his lane.
- **Ussishkin is a hall with its own measured way in**; its walls are not touched. Only the eyes' light is shared.
- **No source gives the real stairs** of any of these grounds. The count, the turnstile's place and the lift are the game's own; `docs/life/stand-stairs.md` says so. A photograph from the owner overrides them.

Held by `tests/life-stand-stairs.test.ts`.
