# LIFE · the texts on the screen in the player's mother tongue

**Owner, 19.12.2026.** "A pleasant, easy experience in the player's mother tongue, so he understands the script and the story. The experience itself stays international and English. Only the texts on the screen in his mother tongue." And: "Street language, simple language, football language, football and supporter terms. Use our writing skill."

- The game, its films, its sound and its voices stay English. What the player READS (actions, objectives, talk, cards, captions in films, menus) comes from `lib/life/hood/i18n/<lang>.json` through `lib/life/hood/lang.ts`.
- Hebrew and Greek first. The club sets the default (Hapoel Tel Aviv, Hapoel Petah Tikva and Maccabi Haifa read Hebrew; AEK and Olympiacos read Greek). Anyone can change it in Settings → Accessibility.
- A table falls back to English key by key, so a half-translated table never breaks a screen. A translation keeps every `{placeholder}` of the English line (held by test).
- Voice: the way fans talk at the ground and in the bar. Simple, direct, real terrace and football terms, one strong image per line, no calques, no gratuitous curses (teenagers play this). Hebrew punctuation per the house writing profile (maqaf ־, en dash – with spaces).
- Hebrew lines run right to left one line at a time (`unicode-bidi: plaintext`). The HUD's layout does not flip: the stick stays under the left thumb.
- New English lines are translated in the same round or the next. `node --import tsx scripts/life/i18n/dump-en.ts` lists every line.

**23.12.2026, the owner: the translation has to work in full.** Everything read on a Hebrew screen is Hebrew: also what comes
as data. THE WORKER's conversations at another club (`i18n/worker.port.he.json`, made by `scripts/life/lang/port-he.ts`), the
archive's questions, dates, scorelines, fixtures and club names (`i18n/archive.ts` + `archive.he.json`), bus stops and the
mini-games. A brand keeps its own letters. A form or a name the table does not know stays as the archive has it, and
`tests/life-archive-hebrew.test.ts` fails until it is added. A line in another script keeps its own reading order (`lineDir`).
