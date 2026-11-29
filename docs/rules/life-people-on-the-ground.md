# LIFE · people stand on the ground they are on

Owner, 29.11.2026: "it looks as if the characters have no feet, and it looks odd."

They had feet. Every body was placed at height 0, the road's height, and a pavement is a 16 cm slab: on a pavement the shoes were inside the stone, so a trouser leg ended at the paving. Measured on a two-shot at the kiosk, not guessed.

1. **A person's height is read off the ground under him** (`groundAt` and `standOn` in `lib/life/rush-render/stage.ts`): a ray down onto the road, slab and crossing meshes, kept until he has moved, eased over a kerb so nobody pops. It covers the boy, everybody with a name, the escort, a film's cast, the pedestrians (their instanced bodies too) and the matchday crowd (`look/crowd.ts`, `groundAt` in its context).
2. **Never place a person with a literal 0 for height in the open neighbourhood.** Keep the figure's own `position.y` when moving it; `standOn` owns that number. A new kind of ground (steps, a ramp, a stand) is one more mesh carrying a ground material: nothing else to change.
3. **Polished paving is not a mirror for the sun.** Athens marble at roughness 0.32 threw the low afternoon sun straight back into the lens: a blank white glare by a doorway. Paving roughness stays at 0.6 or above; the wet sheen is the overlay's job.
4. **A lamp at head height is a practical, not a floodlight.** The door and kiosk lamps are 7 to 7.5, and the day turns them down with the street's own lamps (`fixed` in `look/daylight.ts`).
