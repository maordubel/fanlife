# LIFE: the answer is done, in the same picture

Owner, 27.12.2026: "There is no direct link between pressing a choice and an act that happens in the game."

A turn is seen before it is asked (`life-the-turn-is-seen`). Until 28.12.2026 the picture was let go the moment the answers came:
the boy with the note was gone, he stood alone in the street over two buttons, and what he pressed changed only the words.

1. **The last picture of a turn stays while he is asked** (`film.ts → turnHeld`). Everybody stands where the scene left him.
2. **What he presses is what happens next, there** (`lib/life/hood/answers.ts`). One shot, 1.6 to 2.9 seconds, by the lens that
   was already there, out of the very picture he was asked in: he takes the note, he gives the little one his hand, he tells her.
   No caption: he has just read the words.
3. **Every answer has its act.** A turn with a picture has one for each of its answers, or a game that is itself the going
   (`call.ts → TURN_ACTS`). A new turn film comes with its answers in the same change.
4. **Two answers are two different acts**, told apart with the sound off.
5. **He goes on from where it left him** (`filmEnds`), and with reduced motion the answer is taken as before, with no picture.

Held by `tests/life-answer-done.test.ts`.
