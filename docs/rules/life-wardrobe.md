# LIFE: everybody is dressed from one wardrobe (owner, 23.12.2026)

The owner: "I want you to make sets of unique clothes for our characters, sets of period clothes for people in the street, and sets connected to football for the random supporters too, that the system can use easily, cleverly and with the right match."

1. **One index.** Clothes for anybody but the player are a line in `lib/life/wardrobe/sets.ts`; no feature dresses a person with its own colours. Guide: `docs/life/wardrobe.md`.
2. **A named person's sets are his alone**, by his age and by match or day. A stranger never wears them.
3. **Nothing outside its years**, and nothing the club bans: no yellow on Hapoel Tel Aviv, no rival colour on anybody's club. A colour that would be refused is changed in the index, not greyed in the street.
4. **A real shirt or none.** A supporter's match shirt is a record of the kit book for that year.
5. **The street is not in uniform.** The draw remembers what it has just shown, and a person keeps his clothes for the visit; he changes only when nobody is looking, except our own people when the story moves their age.
6. **Looked at from the front and the back** on the body that will wear it, on both tiers, before it ships (`scripts/life/wardrobe-shots.mjs`).
