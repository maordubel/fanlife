# The first time a thing is his, he is seen getting it, and shown where it lives

**The owner's order (27.12.2026, his words):** "Important scenes for smart transition films from our engine. Getting the first shirt: really see the boy get the shirt, be moved, put it on, touch it on his body, and make emotion and an aura. After it, a kind of film that shows the shirt cupboard: how to get there, how to change clothes. Finding the first Super Goal packet: really see the boy see the packet in the street, take it, tear the wrapper, pull the card out. After it, a real explainer of our sticker album, where you see how the first sticker is stuck in, with a mark of how to get to the album. More of the kind you see fit: make them."

What it means in the code:

- `lib/life/hood/firsts.ts` holds the films of a first time: `got-shirt`, `got-scarf`, `got-packet`, and `got-dear` for a thing he keeps for good (the first ticket's stub, the key, the box, the drawer's photo). They are played live from the engine exactly like a success (rule life-the-win-is-seen): the lens leaves the game's own picture and never cuts, he is as he is that day, in what he wears.
- The thing is the real one: the season's own shirt as the club's archive draws it, and the sticker that he found. It goes from hand to hand and is never on him before it is put on him (`shirtOn`, `scarf`).
- The aura (`glow`) is white with a breath of the club's colour, never yellow. It is there only while the thing is on his body or in front of his face.
- A packet carries the game's own name for it (`hood.packet`) and the club's colours; no crest and no price.
- Then it is shown once in its own place: `lib/life/hood/guide-first.ts` and `FirstGuide.tsx` press the game's real buttons (album: chip, stick, page; shirt: bag, cupboard, another top, the shirt again). A tap goes on, it can be left, and it is never over a mission, a talk or a film. Once in a life.
- A thing that comes a second time is not filmed again. Where there is no room for the lens it is simply his.
- With reduced motion: held pictures, and the ring with no moving hand.

A new "first" of the owner's (a drum, a flag, a first away ticket) is a row in `triumph.ts → WON` with `got`, not a new mechanism.

Guard: `tests/life-first-times.test.ts`.
