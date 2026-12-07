# The eBay channel (owner, 7.12.2026)

"Open the eBay store, fully automatic: our products, items I hold myself, ready for dropshipping later. My only part is paying for an order and sending it to print." The account is a business account (Dubel Team, Greece). Code: `lib/shop/ebay`, desk: Shop → eBay, route `/api/master/shop/ebay`, hourly from `shop-checkup.yml`.

- **Two doors to eBay, both live.** (1) Printful's own eBay integration (store "FAN LIFE", region Europe, 5-day handling, the FAN LIFE 30-day return policy): products pushed from Printful's dashboard. (2) Our connector: the public shop's Printify products listed through eBay's Inventory API and printed by Printify — the same designs, no second catalogue.
- **Name-free catalogue (22.11.2026).** A product whose title or description names a club is never listed on a marketplace (`nameFree`, clubs enforce their names through VeRO). Titles ≤ 80 characters: design · product · FAN LIFE · search words. No link leaves eBay.
- **Price.** Shipping is free for the buyer and inside the price. The price is the lowest .99 at which the shop keeps `floor`% (default 25) after eBay's share (13%), the pay-per-sale ad share (3%), eBay's €0.35 and the printer's cost and EU parcel at today's ECB rate. No rate → nothing new is listed (no guessed price).
- **Free only.** At most `monthlyCap` (default 50) new listings a month — eBay's free allowance. Promotion is cost-per-sale only (nothing paid unless it sells). "Buy 2, save 10%" is eBay's free volume pricing and saves the buyer a second parcel.
- **Orders.** A printed line becomes a Printify order held for the owner (`autoPrint` off): one email to fanlife@dubelteam.com with the approve-and-pay link. His own item: the email says where to post it; he types carrier and tracking in the desk. Tracking goes back to eBay by itself.
- **GPSR.** Every EU listing carries the business as manufacturer and EU responsible person, from the address saved in the desk — never from code.
- **Dropshipping (later).** Only a wholesale supplier with an agreement (eBay's policy), unbranded goods, EU stock, GPSR data. Never a retailer such as AliExpress shipping to the buyer.
