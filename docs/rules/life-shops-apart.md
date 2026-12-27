# LIFE · the shops are apart, and what is real is said to be real (22.12.2026)

**Owner, 22.12.2026:** "In the shops please create an impressive, inviting display, like a real shop, with the most realistic buying UI, and a true experience of walking in a shop. Remember to separate the shops and connect correctly to everything relevant to each shop, including a display of real products from our FAN LIFE store."

- **One table says who sells what:** `lib/life/hood/merchants.ts`. Every place where something is sold or swapped has its own goods, source, currency, bag, look, clerk and key prefix. A new place that sells is a new row. `bagTakes` is the only way into a bag, and it asks the key's own merchant. Held by `tests/life-shops-apart.test.ts`.
- **The FAN LIFE store is two merchants under one roof:** its in-game shelves (pocket money, every age) and the real products (real money, a separate bag, paid only on the site). Under eighteen nothing real is on a shelf, and the same slots show the store's in-game goods.
- **Real products are the shop's own public list,** read on the server (`lib/clubs/life/goods.ts` over `publicShop`): the club's own first, then FAN LIFE's line. No product, price, stock or delivery claim is written by the game. A sale price shows only while the shop has one. A supporter's own print is never put on a shelf. A picture that does not come leaves its slot out: no empty frame.
- **Buying for real gives nothing in the story.** The way out opens after a true save, in its own tab, so he is still standing in the same spot of the shop.
- **He shops on his feet.** Nothing opens over the shop. A small tag stands by the thing he faces, one action takes it into his hands, and the mirror, the counter and the door are places he walks to (`shopFloor.ts`, `ShopFloor.tsx`, `rush-render/look/shopScene.ts`). Nothing unpaid leaves the shop with him.
- **The room and its goods meet on slots** (`shopSlots.ts`): the plan names where goods stand, `rush-render/look/shopGoods.ts` draws them in one atlas and one mesh a shop, made only when he is near.
- Pictures cost nothing new: Printify's are read by the browser straight from its server; a product whose picture a browser may not paint is made small once a week by `/api/shop/shelf-pic/<product id>`, which takes an id and never an address.

## Buying is one press (owner, 27.12.2026)

"Improve buying in the shops. It is not comfortable or clear enough." The walk through the shop stays; what changes is how short the way is from wanting to having.

1. **Everything here** (`shopFloor.ts → catalogue`): one page of all the shop sells, with a picture, the price, what he is missing for it, and what is his already. What he can pay for comes first. A tap puts the thing in his hands.
2. **Buy it for {n}** is the first button of what he holds, with what he has and what he keeps. It is paid at once, at the counter, with a receipt. The bag stays for whoever wants several things together.
3. What he bought is put on from the receipt, and what is his already is put on from his hand.
4. The panel reads in the direction of the game's language.
