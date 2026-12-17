# Translation guide: THE WORKER LIFE dialogue, Hebrew → English

You are translating the owner's own game script (a football supporter's life, Hapoel Tel Aviv, 1983–2026, "based on a true story") so it can be played in English. Quality bar: a film script (Trainspotting, City of God, Forrest Gump, The Last Dance). Natural spoken English, short lines, the original's humour, dryness and warmth kept. Never flatter, never add, never cut.

Input: `he_NN.json`, an object of key → Hebrew string. Output: `en_NN.json`, the SAME keys, each → English string. Every key must be present, none added. Valid JSON (UTF-8, double quotes escaped). Write the file with the Write tool in one go; if it is long, write it, then verify with `python3 -c "import json;a=json.load(open('he_NN.json'));b=json.load(open('en_NN.json'));print(set(a)-set(b), set(b)-set(a))"` that both sets are empty.

Key shapes, so you know what a string is:
- `<conv>|name` the speaker's display name. `<conv>|bN|lM` a spoken or narrated line. `<conv>|bN|c:<id>` a choice the player taps (short, imperative or a quoted line, as in the Hebrew). `…|note` why a choice is unavailable. `…|eK.text` a consequence line shown after a choice (a "toast"). `…|eK.why` a money reason (short noun phrase). `…|eK.noteHe` / `subjectHe` a note kept in the player's record.

Rules:
1. Names transliterated consistently: פוגי Pogi, קובי Kobi, רחל Rachel, אופיר Ofir, עמית Amit, אפי Efi, קרן Keren, בארי Barry, מישל Michel, סוקו Soko, שחור Shachor, לירון Liron, לימור Limor, עליזה Aliza, מלמד Melamed, אסף Asaf, יבגני Yevgeny, פרדי Freddy, דודו Dudu, יוסף Yosef, ירון Yaron, אולי Uli, בתיה Batya, אילן Ilan, רפי Rafi, מתוקי Metuki, רומא Roma, לינה Lina, ניקו Nico, תמר Tamar, אלכס Alex, מיכל Michal, אדם Adam, שני Shani, ענבל Inbal, ארז Erez, נועם Noam, מאיה Maya, יונתן Yonatan, מלאני Melanie, דור Dor, נטע Neta, גור Gur, עומר Omer, חרמש Hermesh, שלומי Shlomi, אזולאי Azoulay, סיני Sinai, גרשון Gershon, אלימלך Elimelech. Places: אוסישקין Ussishkin, בלומפילד Bloomfield, שער 7 Gate 7, שער 5 Gate 5, יפו Jaffa, הקיוסק the kiosk, האולם the hall, טדי Teddy, קריית אליעזר Kiryat Eliezer. Real players and clubs keep their real names.
2. Money: keep the amount and say "shekels" (שקל/ש״ח); agorot amounts are written as shekels.
3. Stage directions in parentheses stay in parentheses. Quoted words inside a line keep “curly quotes”.
4. Hebrew slang → the nearest natural English slang of a working-class football town, not American teen slang. Swearing only where the Hebrew swears, same strength.
5. `PARTNER`, `TARGET`, `{chapter}` and any `{…}` placeholder stay exactly as written.
6. A choice stays the length of the Hebrew. A narrated line stays in the second person or the third, as the Hebrew does.
7. Nothing in English that is not in the Hebrew: no explanations, no notes, no translator comments.
