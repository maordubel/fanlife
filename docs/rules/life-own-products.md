## life-own-products · LIFE has its own brands: a series of invented products that run through the world (25.12.2026)

Owner, 25.12.2026: "בוא ניקח השראה מטרנטינו! בוא נבנה סדרה של מוצרים שלנו שיהיו חלק מחווית המשחק, תיצור להם פרסומות, תיצור להם תלת מימד."

1. **One list:** `lib/life/products.ts`. MAVRO (cigarettes; "black" in Greek), Leah (soft drink) and SUNNY (beer) are the owner's; GATE 5
   (sunflower seeds), KOL (throat sweets), LUCKY (the one shirt) and SIX O'CLOCK (coaches) were added to them. The script, the posters
   and the models read names and slogans from it.
2. **They are invented and stay invented.** Never sold, never linked, never near a real brand's name, mark or silhouette.
3. **The boy never smokes and never drinks.** The game is played from fifteen. A product marked `adults` is in a grown-up's hand or on a
   shelf; it is never a prize, a boost, a choice offered to him or a mission's goal, and its poster says who it is for.
4. **They return, quietly.** A bottle on a table in one decade and its crate in another is the joke; no character advertises them.
5. **Each is known by its shape** (owner: "תעשה ל LEAH בקבוק יותר ייחודי לשתייה קלה, שיהיה הבדל מהבירה"). Leah's outline is one set of numbers
   (`LEAH` in `scripts/life/products/art.mjs`) for the poster, the label and the model.
6. **How they are made:** `labels.mjs` draws, `build.py` models in Blender, `sheet.mjs` shows them; `public/life/products/<id>.glb` with a
   phone copy, on the one index (rule life-models-one-index). In a scene: `placeProp(group, 'product:leah-bottle', …)`.
7. In another club's hall their red and blue stay off the benches and the kiosk; the posters there are in the club's one ink.
