# After it worked, he is seen having it

**The owner's order (27.12.2026, his words):** "Exactly scenes like the newspaper one are what I want you to insist on: transitions, connections between story and picture. Through the whole script. After a successful act see the hero enjoy the success, for example after stealing the other side's gear, the respect he gets from his friends of the stand once he shows them the spoils. Through the whole game there must be visual links that lift the story, straight from the engine, in animation that is part of the play, on the same screen, without leaving the sequence."

What it means in the code:

- A mission that ends well ends in a picture before it ends in a card: `lib/life/hood/triumph.ts`. The lens leaves the game's own picture (no cut), whoever asked comes to him, his friends come round, what he brought is in his hands, and the mission's last line (`story.m.<id>.done`) is said there. Then the cards.
- What he brought is a real thing in his palms (`handThing.ts → createShown`). A new mission with something to show has a row in `WON`; one that costs him something is in `QUIET`: a hand on the shoulder, nobody cheers.
- What he did not bring is not shown (`way`, `choice` in the row).
- It is not played over a match night: that night has its own films (rule life-football-is-the-spine). A thing taken before the match is shown before it (`before`).
- It is played only where there is room for the lens and the people (`wonRoom`), never through a wall. It can be skipped. With reduced motion it is held pictures.
- The other side's cloth has nobody's colours on it. No real club is mocked in it.

Guard: `tests/life-the-win-is-seen.test.ts`.
