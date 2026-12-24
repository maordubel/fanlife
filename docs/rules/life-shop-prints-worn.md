# LIFE · the shop's own designs, worn (24.12.2026)

**Owner, 24.12.2026:** "Create for us shirts, hats and products that can be worn and bought in the FAN LIFE store in LIFE, from the designs in our site's shop, FULL PRINT first." On the approved sample (Leoforos 78): "Go, several models, not only FULL but other designs too, and let the characters in the game wear such shirts as well."

- **One list:** `lib/life/store/prints.ts`. A line is a design: its club or `fanlife`, its garments (tee, sweatshirt, bucket hat), where a chest print lies. Its pictures are cut by `scripts/life/prints/bake.py` from the files the printer gets, never drawn again or traced from a photograph.
- **In the store** a club's own designs come first and FAN LIFE's line after; another club's never. They cost pocket money and are clothes of the game. The site's real products stay another merchant with another bag (rule life-shops-apart).
- **What stands in the shop is what it sells** (owner, 24.12.2026: "it is also important that the shop's display shows the right products"). The rails, piles, shelves and the window's two forms are the goods of the slots drawn again (`SET_STOCK` in `places/shopSet.ts`, `look/shopGoods.ts`); the baked set's nameless shirts and stacks are taken out of it (`BAKED_STOCK`). A new shelf in the set needs both lines.
- **On him:** the top takes the season's shirt's place and choosing a season's shirt takes it off; the hat goes over either. The cupboard and the store's mirror put them on (`hood/shopWear.ts`: two flags of the save).
- **On the street:** from 1990, some supporters and a few passers-by, chosen by their own number so the same man wears the same thing; on a match day the club's shirt comes first. Of our own people only those named in `PRINT_PEOPLE`, on an ordinary day. A phone draws one such tee at a time and a desktop three; sweatshirts and hats share the design's picture.
- **Never under eighteen:** the designs with police, drink or a weapon in them (`adult`). **Never in Hapoel Tel Aviv's street:** the ones with gold (`yellow`, rule yellow-hapoel-only).
- **A rival's red on the store's shelves** turns to the club's own colour (`look/shopSet.ts`, `look/shop.ts`).
- Held by `tests/life-shop-prints.test.ts`.
