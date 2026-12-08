# The eBay channel (owner, 7.12.2026)

"Open the eBay store, fully automatic: our products, items I hold myself, ready for dropshipping later. My only part is paying for an order and sending it to print." The account is a business account (Dubel Team, Greece). Code: `lib/shop/ebay`, desk: Shop → eBay, route `/api/master/shop/ebay`, hourly from `shop-checkup.yml`.

- **Two doors to eBay, both live.** (1) Printful's own eBay integration (store "FAN LIFE", region Europe, 5-day handling, the FAN LIFE 30-day return policy): products pushed from Printful's dashboard. (2) Our connector: the public shop's Printify products listed through eBay's Inventory API and printed by Printify — the same designs, no second catalogue.
- **Name-free catalogue (22.11.2026).** A product whose title or description names a club is never listed on a marketplace (`nameFree`, clubs enforce their names through VeRO). Titles ≤ 80 characters: design · product · FAN LIFE · search words. No link leaves eBay.
- **Price.** Shipping is free for the buyer and inside the price. The price is the lowest .99 at which the shop keeps `floor`% (default 25) after eBay's share (13%), the pay-per-sale ad share (3%), eBay's €0.35 and the printer's cost and EU parcel at today's ECB rate. No rate → nothing new is listed (no guessed price).
- **Free only.** At most `monthlyCap` (default 50) new listings a month — eBay's free allowance. Promotion is cost-per-sale only (nothing paid unless it sells). "Buy 2, save 10%" is eBay's free volume pricing and saves the buyer a second parcel.
- **Orders.** A printed line becomes a Printify order held for the owner (`autoPrint` off): one email to fanlife@dubelteam.com with the approve-and-pay link. His own item: the email says where to post it; he types carrier and tracking in the desk. Tracking goes back to eBay by itself.
- **GPSR.** Every EU listing carries the business as manufacturer and EU responsible person, from the address saved in the desk — never from code.
- **Dropshipping (later).** Only a wholesale supplier with an agreement (eBay's policy), unbranded goods, EU stock, GPSR data. Never a retailer such as AliExpress shipping to the buyer.

## The Printful line (owner, 7.12.2026: "Printful makes an excellent impression; I love FULL PRINT; connect it on the site and on eBay")

- Printful's API store **"FAN LIFE Site"** holds the full-print range (`lib/shop/printful`, desk Shop → Printful). A set is made from one library picture: football jersey, tee, hoodie, sweatshirt, shorts, tote, backpack, gym bag, pillow, bandana, kids tee — whatever the catalogue has by title.
- Print files are drawn on request by `/api/shop/pf-art` (library pictures only): front and back carry the whole picture, each sleeve its third, small areas the middle; labels are never filled.
- Price = (cost + parcel to Germany) × (1 + mark-up 45%) + Stripe's fee, at .99; shipping is free in Europe. The shop's sales cover these products too, never below cost.
- Sold on our own site: the product page shows the sizes and opens our **Stripe** checkout (address and phone collected by Stripe). The paid webhook makes a **draft** Printful order and emails the owner to confirm and pay — unless he switches on automatic printing.
- **The owner's own designs (7.12.2026):** a product he publishes to "FAN LIFE Site" from Printful's designer is brought in hourly (his sizes and mock-ups, our price). "More from this design" puts the same design file on the rest of the set; `/api/shop/pf-art` reads only Printful's file hosts besides the library.
- On eBay the same products list through our connector (SKU `F-<sync variant>`), and their orders become Printful orders the same way. Printful's own eBay integration (store "FAN LIFE") stays connected for products pushed from Printful's dashboard.

## The Shop HQ (8.12.2026)
The owner asked for one board that runs the whole shop. The shop desk opens on **Today** (money, what needs him with its button, the three channels), then Orders (every channel, spreadsheet download), Reports (six months, clubs, best sellers), the **Design studio** (ideas ranked by what each club lacks, each with its Google Flow prompt; upload or paste a picture → a full-print set; each design with its missing products; failed products with Try again), and the existing Printify maker, Products, Full print, eBay, Sales, Health and Settings. Profit is shown only where the cost is in our records (the full-print line); nothing is guessed. Printful's 429s are waited out in the client and failed products are tried again hourly.
