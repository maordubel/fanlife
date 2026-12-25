# LIFE · the GOLD cast (14.12.2026)

Source: GOLD `02_CHARACTER_BIBLE.md` (57 dossiers), `19_CAST_DIRECTION.md`, and the casting tables of `SOURCE/LIFE_Directors_Book_HE.md`. Code: `lib/life/hood/castBook.ts` (who), `lib/life/hood/castPlace.ts` (where), test `tests/life-gold-cast.test.ts`.

- All 57 identities of the source register are accounted for: 43 in the cast book, 6 already in the street (Pogi is the player; Kobi, Ofir, Rafi, Ilan then Batya), 8 documented real people.
- Every person of the book has: a body in his own place (kitchen, corner, kiosk, school yard, terrace, or a walk-in place of the atlas), the hero's ages he is there (the register's windows, Pogi born 1978), what his hands are doing a second before you arrive (a pose per person: fold, count, tune, write, read, drum, peel, phone, camera), what he wants, what warms him and what pushes him away, and one meeting with three choices.
- He looks at what his hands are on first and at you second (Keren finishes her own line first). The meeting is played once; every later visit is a gesture that remembers what you chose (bible: "a first line reacts to a prop or known event; repeated visits use gestures").
- Relationship is two numbers, never one: fondness (`aff:<id>`) and trust (`trust:<id>`). People & work lists everyone met with both.
- Names: THE WORKER's on Hapoel Tel Aviv; the directors' book's local name on each of its clubs; elsewhere the role's word. Lines never name another cast member, so a local name never clashes.
- Documented real people (Michel, Omer Hermesh, Shachor, Shalom Tikva, Shavit Elimelech, Shaul Eisenberg, Eli Tabib, Ofer Yannay) get no body, no meeting and no invented line: public record only. Superseded 17.12.2026 (rule life-restoration-cast): the owner cancelled the exclusion of real people; on THE WORKER's club they stand in the street and speak THE WORKER's lines (Shachor, Omer Hermesh, Michel as the organiser), and the one meeting is now followed by the person's dramas.
- Ilan's and Batya's own beats are home scenes (`ilan-broadcast` before 2000, `batya-pot` around 2019).
- The FAN LIFE clerk explains the two editions ("That one is a physical product") only where the real shop is open (18+); under 18 it is "This one lives in your game".

**The players** (owner, 25.12.2026: "שחקני כדורגל צריכים להיות מחוטבים יותר, שחקני כדורסל צריכים להיות גבוהים יותר, וחלקם שחורי עור"). Seven invented
people of the cast book play or played: `pl-` for football, `bb-` for basketball, with a local name at every club. Their bodies are trained
(`fitCast.ts`, `cast:<id>`): chest and thighs up, waist down. Basketball stands above the street (1.86 to 2.13 m, the head not growing with the height),
and two of its players are Black men who came from America, each with a life of his own beyond the court. None of them is, or hints at, a real player.
Look at them: `node scripts/life/pose/bench.mjs <out> own --set players --view full`.
