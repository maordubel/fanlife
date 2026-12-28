# life-what-is-written-happens · What the story says happens on the screen

Owner, 27.12.2026, with a screenshot of Dad standing in the street with an empty hand under the words "Dad pushes the paper over to you": "what I mean by directing the story is exactly this: it has to be an animation of Dad giving the hero the newspaper, not only a caption."

1. **An act is seen, then the words go along with it.** When a line says that somebody gives, takes, hands back or holds out a thing, the thing is in a hand in the picture, the other hand comes for it, both hold it for a breath, and it stays with the one who took it until the talk is over. A line with no act behind it is given one, or it goes.
2. **The caption never does the act's work.** The words are what a person says while it happens, not a description of what should have been seen. No small drawing of the thing stands in the bubble while the real one is in their hands.
3. **The place fits the words.** Nobody says "the kitchen table" in the street.
4. **The picture is on both of them.** While a thing passes, the lens stands beside the two people, both faces and both hands in it, and goes back to whoever speaks once it is taken. With reduced motion there is no travelling hand: the picture is the moment both of them hold it, and then it is his.
5. **An answer that gives something is seen before it takes effect.** The talk stands still for the act, and then the story goes on.
6. **One engine.** What passes on which line is `lib/life/hood/speech/handover.ts` (data and clock, pure); the things and the hands are `lib/life/rush-render/handThing.ts`. A new line that gives something gets a row there, not a gesture of its own.

Held by `tests/life-handover.test.ts`: every line of the street that says a thing changes hands has a row, or a written reason why it is not somebody's hands on the street.
