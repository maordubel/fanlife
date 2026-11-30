# LIFE: opening a mission is short, and a wait has a mark

Owner, 30.11.2026: "opening a mission takes time: shorten it and add a loading mark."

- Pure numbers in `lib/life/hood/accept.ts` (`OPEN`); the host reads them. Shorten and de-duplicate; never remove what tells the player something.
- One accept banner (title only: the night's line would tell the result), one save per accept (deferred), the slate fires only on a new part of the day or a new age (`slateMayFire`), not on every accept.
- The loading mark is `components/clubs/life/hood/Spin.tsx` (a ball's panel seam turning; still under reduced motion; label `hood.loading`). It shows where the player waits with nothing to do: the pill after an accept (until the first live tick, never past `OPEN.capMs`), the boot, the front door.
- Measure: `performance.mark('life:accept')` / `('life:control')`, measure `life:open`; in probe mode `window.__hoodShell.opened` is the ms.
- Every film stays skippable from 0 s.

| Delay | Before | After |
|---|---|---|
| typewriter per character | 22 ms | 12 ms |
| slate | 5200 ms, on every accept | 2400 ms, only a new age or part of day |
| voice caption | 4200 / 5200 ms | 2800 ms |
| accept banner | 2600 ms + night line, stacked | 1600 ms, title only |
| print gesture wait | 1500 ms | 600 ms |
| banner staggers (radio, page whole, chant, court) | 1400 / 1500 ms | 600 ms |
| the heard roar | 5200 ms | 2200 ms |
| cinematic line | 3800 ms | 2800 ms |
| saves per accept | 2 (sync) | 1 (deferred) |
