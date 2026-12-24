### Where one may ride

**Rule.** The bicycle goes on every street, path and square. It does not go through a door, into a school yard or onto a playing field, through the gate of the ground, or on the sand; and it stays behind while his hands are full or somebody walks with him. There he gets off by himself, the bicycle waits, and he is on it again as he leaves. The ride button always says which of the two it is and why, and the map marks the places while he rides. Holding Run while riding is riding fast.

**Why.** Before, the bicycle came and went without a reason the player could see (24.12.2026: "make it orderly, where one may ride and where not").

**How.** One pure rule, `lib/life/hood/riding.ts`; no scene or screen decides it for itself. Getting on and off is a movement of the body (`stage.ts`, `human.ts → rideBike`), never a cut; with reduced motion it is one.

**Held by:** `tests/life-riding.test.ts`.
