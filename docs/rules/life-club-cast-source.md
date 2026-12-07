# LIFE: where a club's local names come from

Owner, 7.12.2026. When the master catalog of paths and the directors' book (1.12.2026) give different local names for the same people of a club, **the directors' book wins**. The book's names are the ones in `lib/life/hood/cast-words.ts` (`hood.cast.club.<club>.<worker id>`); the catalog's cast lines are read as an older draft.

The case that decided it: Partizan Belgrade. The catalog lists Dragan (Dad), Vesna (Mum), Milan, Nikola, Jelena; the book casts Goran (Dad), Jelena (Mum), Marko, Dragan (the kiosk) and Mile. The game uses the book's.

How to apply it: a mission's words never print a local name; they use the cast tokens (`{mate}`, `{kiosk}`, `{neighbour}` …), so a name is changed in one place, `cast-words.ts`, and only from the book. A conflict found later is listed for the owner, not resolved by picking the catalog.
