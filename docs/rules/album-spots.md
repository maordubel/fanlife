# THE ALBUM on every page that names a man (24.12.2026)

**Owner:** smart, beautiful and correct connections at every size they are needed, for all our features.

1. **One component, three sizes** (`components/album/AlbumSpot.tsx`): the *shelf* on a club's home, the *row* under a season's shirts, the *mini* beside one man. It measures the room it stands in (container queries), so a page chooses a size and never styles it. No page draws a sticker of its own.
2. **Who stands there is decided on the server** (`lib/album/spot.ts`), from the edition's own rows and only from a wing that is open: five men of the day by the date in Athens, his own picture before a painted one; the men whose edition kit is the shirt on show; the man of an archive record. A page where nobody belongs shows nothing.
3. **What is still to be won is not given away.** The shelf shows its five men a day; anywhere else a man is his empty frame (his number and his shirt) until the supporter holds him. What he holds is asked once a page (`lib/album/held.ts`), and only of a signed-in supporter.
4. **A link lands on the man.** `/album?club=<id>` opens that wing, `/album?sticker=<club>:<slot>` turns to his page and lights his frame.
