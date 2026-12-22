# LIFE: speech is said in the scene, fast, and it moves the story

**Owner, 18.12.2026:** "not a game full of boring speech bubbles". **Owner, 22.12.2026:** "אני ביקשתי מספר פעמים לשפר ולשדרג את נושא בועות הדיבור, לחווית UI יותר כייפית, מהירה, לא כמו לקרוא ספר. שיהיה חד, מעניין, יפה ויזואלית, בזרימה מלאה ושתורם לעלילה ולסיפור."

A conversation is not a panel with a paragraph in it. A new border on the same panel is not an answer to this rule.

1. **In the scene.** A bubble stands by the head that speaks, its tail points at the mouth, and it follows them. It stays inside the safe picture and never covers a face; the hero's hands come last. A voice whose mouth is not in the picture docks to the edge it comes from, with its face and name. No scrim, no film bars, no card at the foot: the street stays visible.
2. **Fast.** No letter-by-letter typing and no "tap to go on". A beat lands in spoken groups, the key word harder. **At most eight words and 46 characters in a bubble, six words in an answer.** It plays on by itself at speaking pace; a tap is the next beat at once; a held finger runs fast. A line that is not rewritten yet is split into beats by the game.
3. **Every voice looks like itself.** Talk, whisper, shout, chant, phone, radio and thought each have a shape. The club's colour is the hero's bubble and his people's edge; everyone else has an ink edge. People cut in, answer over each other and trail off, and it shows. Nobody holds the floor for more than three beats.
4. **He plays it.** Two or three answers by the thumb, in his own words or as a thing he does, at least 48 px, all dressed alike: the design never tells which is right. A real decision waits. Only small banter may let the moment pass, and only when it is listed (`PASSES`).
5. **It moves the story.** Somebody wants something in every line; the scene ends on a hook; what the picture shows is not said. Facts, choices, effects and approved canon stay exactly as they are: the script keeps its nodes, only the way a line is said is new.
6. **Where the thing is.** A line about a thing is said only where the thing is in the picture: his bed in his room, a turnstile at the ground (`lib/life/hood/speech/where.ts`). A place the game cannot show yet is not spoken of.
7. **For everyone.** With reduced motion nothing moves on by itself and nothing animates. A screen reader hears the whole line once. Text size, 4.5:1 contrast, keyboard (Enter for the next beat, 1–3 for an answer, Escape to walk away, which never loses an answer already given). The captions setting is about sounds and the narrator: a bubble is the line itself and is always shown.
8. **Hebrew is written, not translated.** Every beat has its own Hebrew and Greek, as people say it there.

`tests/life-speech.test.ts` holds everything that has been rewritten to these limits, and holds the rest to a list that only shrinks (`scripts/life/speech-backlog.json`; `scripts/life/speech-audit.ts` prints it, `--write` after a rewrite).

This replaces the closing film frame and the card for conversations in [life-true-story-package](life-true-story-package.md); staged films keep their bars. It keeps [life-pace-chain](life-pace-chain.md): a real person's words are kept whole, never reworded.
