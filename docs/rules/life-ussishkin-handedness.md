## life-ussishkin-handedness · LIFE: in Ussishkin, the pale bank is on the left from the entrance (22.12.2026)

Owner, 22.12.2026, answering "standing at the entrance facing the hall, is the pale bank (S2) on the left and the deep red/blue bank (S1) on the right?": "לדעתי אם הבנתי נכון אותך, שמאל" (left).

- From the street door in the gable, under the billboard, facing into the hall toward E1: S2, the pale bank with the dark block, is on the LEFT; S1, the deep red/blue bank, is on the RIGHT. The kiosk is on the left (since 25.12.2026 in the lobby under the stand, `HALL_LOBBY`), the toilets on the right (two doors in the corridor's inner wall).
- Checked on 22.12.2026, nothing mirrored: the bowl frame (u along the court E2 to E1, v from S2 to S1) reaches the world by a quarter turn (`hall.ts → toWorld`, `hallBowl.ts → group.rotation.y = plan.bowl.turn`, determinant +1); Blender builds the GLB in the same frame (`common.py → P`, glTF's Y-up); the shipped `arena.glb` has its deep bank at +v.
- Since 23.12.2026 the door is off the front's middle, in the deep bank's half (D 0:19, A 00:14-00:17); the hands are unchanged.
- `tests/life-ussishkin-orientation.test.ts` pins it in the world he walks, in the renderer's transform and in the shipped building's vertices. A rebuild that mirrors the hall fails there.
- The working labels S1/S2 in `docs/life/ussishkin/` stand; the "Owner to confirm" there is settled.

*Why:* the hall is rebuilt from the owner's memory and the videos (rule life-ussishkin-reconstruction); which hand each bank is on is what a supporter walking in remembers first.
