# LIFE: every thing the story names is drawn

Owner, 24.12.2026: go over the story word by word, confirm that a picture carries each thing into the experience (the match ticket, the stub of the ticket, everything we have in the story), and complete what is missing, with THE WORKER as the inspiration.

- **A thing with a name has a drawing.** `lib/life/hood/thingWords.ts` says which words name a thing, `lib/life/hood/keepArt.ts` what each one looks like, and `components/clubs/life/hood/KeepObject.tsx` draws it: one component for the bag, the Box, a bubble, an answer, a card, a banner and the gate. No second drawing of the same thing, and no generic icon in its place.
- **It lives as it lives in the story.** A ticket is whole when bought, torn at the gate and a stub after, made the way that year made it. What somebody gave him reaches the Box with the line it came with.
- **Nothing on it is invented.** No price, seat, gate, date or result is printed unless the archive row says it. No club's name, crest or colour that is not his own, and no yellow on Hapoel Tel Aviv's things.
- **What is not a thing gets an empty frame** (a promise, a tune), never a stand-in object.
- **Beside the words, never instead of them**, and not twice in a row: a thing held out a moment ago is not held out again.
- **The list of what is still missing only shrinks.** `node --import tsx scripts/life/story/props.ts` reads every line and writes `docs/life/props.md`; `tests/life-props.test.ts` fails when a new line names a thing that nothing carries.
