# LIFE · a Greek name stands in the case its sentence asks for (28.12.2026)

Seen on the Panathinaikos street: «κοίτα τον Κώστας Αντωνίου». The Greek tables hold a hole, the names arrive in the nominative, and nobody turned them.

- **One place.** `lib/life/hood/i18n/fill.ts → fillLine` fills every word table of the game (`hoodWord`, `storyWord`, `arcWord`, `made`, `boardWord`, `watchWord`, the live match). It reads the word before the hole: τον / στον turn a name to the accusative, του / στου to the genitive, της to a woman's genitive, also in «τον γείτονα ({neighbour})». A new word table fills its lines with `fillLine`, never with its own `replace`.
- **Names travel in the nominative.** Nobody passes a turned name in `vars`, and nobody writes a second hole for a case.
- After με, σε, από, για, χωρίς, προς with no article, people and one-word clubs take the accusative («με Παναθηναϊκό»). A club of two words stays («Ρεάλ Μαδρίτης»: the town is already in the genitive).
- Surnames that are genitives already (Αντωνίου), women's names after τον / του, and names in Latin letters stay as they are. So does a foreign name that only ends like a Greek one (Κάρλος, Ματίας, Λούκας): it is on the `FOREIGN` list, and `tests/life-greek-names.test.ts` fails on a new man of the archive until somebody decides.
- A club never follows τον: ΑΕΚ is she, Παναθηναϊκός he. Write «με την ομάδα: {club}».
- `{neighbour}` and `{kiosk}` are a man in one year or club and a woman in another: write the line with his article («Ζήτα από τον {neighbour}»), and `fillLine` makes it hers when the name is hers (την, στην, της, Η). Never «Ζήτα από: {neighbour}», never «Ο/Η» (30.12.2026).
- A new line writes the article («Ρώτα τον {mate}»), because a bare verb gives the case no sign.
- **Spoken to, he is called** (the owner, 28.12.2026). `{name}` and `{nick}` take the vocative where the line speaks to them: «{name}! …», «{name}. …» inside speech marks, «Καλησπέρα, {name}». -ος goes to -ο (Πέτρο) and to -ε when the stress is further back (Άγγελε); Στέλιο, Μένιο, Κωνσταντίνε are listed. «{name}, ηλικία 9» is a label and stays. Another hole that is spoken to goes on `CALLED`.
