# LIFE · the entry screen is the game's own picture

Owner, 27.12.2026: improve the main screen, the one before the game opens, with the choice of the club.

- `/life` opens on the way to the light (`components/life/entry/Way.tsx`): the street, the floodlights and the cloth in the chosen club's colour. The door of the game and its loading stand on the same picture, so nothing jumps between them. No second background, no card over a card.
- One question at a time: whose street, then what his father calls him, on the ticket. Language and settings are always one touch away.
- A saved life says his name, his age and his year, and the picture has grown with him (child, grown, father).
- The entry stays light: it never imports the game's words, sheet or street.
- A new club needs its own line, `hood.entry.at.<club>`, in English, Hebrew and Greek (held by `tests/life-entry.test.ts`).
