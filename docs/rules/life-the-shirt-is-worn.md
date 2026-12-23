# LIFE: the shirt is worn (owner, 30.11.2026)

The shirt and the scarf are moments, and the shirt is then ON him.

- One module reads a season's kit: `lib/life/hood/kitWear.ts`. It reads the studio-cut SVG (`public/club-kits/<club>/svg`) once, caches per url, and gives the url, the colours, the pattern and the body strip. The bag, the shirt-eye card, the bill frames, the film's fold and the 3D body take the shirt from it. No second copy of kit logic.
- The real club shirt is EXEMPT from the no-yellow rule in LIFE (owner, 30.11.2026): a yellow kit is worn on the body and shown in the wardrobe as it is. The rule still holds for everything that is ours (UI, lights, art we draw); only the real kit colours passing through `kitWear` are exempt. Shirts are shown WITH the maker's logo and the sponsor, as the kit archive's SVG has them: nothing is stripped. A file that cannot be read gives the club skin in a plain shirt.
- Which season: the shirt he was given at seven stays on until a chapter gives him another: the window's new season at nine (`the-window-shirt`) or one bought from the cupboard. Never from the future (`wornYear`).
- No decade look strips a worn shirt: while it is on, the hero wears the plain body with the shirt.
- Reduced motion never skips the two moments: one still card with a "Go on" button.
- The first person of the street to see says one line, once (`wear:shirt`, `wear:scarf`).
- The scarf is a knitted band in the club's two colours: one short end on his right side, the other behind his shoulder. It never covers the crest or the sponsor (23.12.2026).
- A scarf he gives away leaves the Box (`{drop}`); the mate brings it back at 46 (`{keep, ifFlag}`).

## The wardrobe and the lucky shirt (owner, 30.11.2026)

- His shirts are a collection of real seasons (`lib/life/hood/wardrobe.ts`), owned only through the life: the first shirt, the window shirt, a hand-me-down from Dad (a bond of 5 and age 12, once), a season bought at the kiosk, a season a chapter gives (`shirt:<year>`). Never a season from his future. The old `shirt` keep migrates as the first shirt.
- He chooses what he wears at the cupboard (a wrapping grid, 44px targets): `wear:year`. The default is the newest he owns.
- One lucky shirt at a time, his choice only (`lucky:year`). It changes no result: the record of a shirt's nights (`shirtnight:<year>:<mission>`) is written only for a night he has lived (the spoiler gate) and only once; Dad or the mate speak of it when he turns up in it and after a night in it. He may put it in the Box (`retired:<year>`) and wear it again.
- The cupboard says "n of m seasons you have lived". No timers, no streaks, no daily reward, nothing that punishes not playing.

- Pinstripes are their own pattern (thin lines of the second colour, as many as the SVG draws); `stripes` are equal bars.
- Buying: the kiosk counter opens the cupboard with this week's window season (one he has lived and does not own, by the week). He pays the game's price from his own money, never on credit; it joins the wardrobe as bought. The old rail block is gone; one source for every card: `kitCard`.
- What the body wears is a real garment since 23.12.2026, see `kit-worn-book.md` (it replaced the drawing laid on the body's own top, 1.12.2026).
