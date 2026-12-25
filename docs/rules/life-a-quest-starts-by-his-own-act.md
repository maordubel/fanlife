# LIFE · a quest starts by his own act (29.11.2026)

The owner's improvement report (§2, §3): the street must not hand the player his next chapter. After the first one, nothing is accepted for him and nobody is tracked for him.

1. **The first chapter is the only one that finds him.** In a new life Dad is on the glass. From the second chapter on, the glass says only how many people he has heard about (`hood.free.heard`).
2. **Heard about, not accepted** (`lib/life/hood/notebook.ts`). When a chapter's cards close, the next giver's talk does not open by itself: a small banner says somebody has something for him, and it waits in the notebook.
3. **The notebook** (`NotebookScreen.tsx`, screen `notebook`, opened from the objective panel): *Promised* (the chapter he is in, its step), *Heard about* (who, and where they stand), *My places* (only the places he has walked into, flag `been:<place>`).
4. **Tracking is his choice.** "Look for" puts that person on the glass and on the way marks (`tracksGiver`); "Mark the way" does the same for a place. Finishing a chapter clears it.
5. A chapter still begins only from its giver, by a choice in the talk, and can be left (rule `life-story-watch`).
6. Still to make: a promise with an hour (somebody waits at the kiosk at six, and remembers if he did not come), the notebook written in his hand.

Amended 25.12.2026 by rule `life-one-yes`: the giver walks over to him; the yes is still his.
