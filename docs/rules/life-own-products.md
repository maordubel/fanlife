## life-own-products · LIFE has its own brands: a series of invented products that run through the world (25.12.2026)

Owner, 25.12.2026: "בוא ניקח השראה מטרנטינו! בוא נבנה סדרה של מוצרים שלנו שיהיו חלק מחווית המשחק, תיצור להם פרסומות, תיצור להם תלת מימד."

1. **One list:** `lib/life/products.ts`. MAVRO (cigarettes; "black" in Greek), Leah (soft drink) and SUNNY (beer) are the owner's; GATE 5
   (sunflower seeds), KOL (throat sweets), LUCKY (the one shirt) and SIX O'CLOCK (coaches) were added to them. The script, the posters
   and the models read names and slogans from it.
2. **They are invented and stay invented.** Never sold, never linked, never near a real brand's name, mark or silhouette.
3. **The world smokes and drinks; he may from sixteen** (owner, 25.12.2026: "אני מעוניין שהדמויות יעשנו וישתו ויהיה אווירה של מציאות ... כבר מגיל 16
   של הדמות גם הוא יכול להתחיל לעשן ולשתות, כמו במציאות, חלק מהמרד"). Grown-ups do it as people do. Before sixteen it is never offered to him, in any
   scene. From sixteen it is a choice he can refuse with no loss, and it can bend his road. It is never a prize, a boost, points, a mission's goal or
   a lesson in how; what it costs is shown (breath, money, trust, the morning after), not preached.
   A product marked `adults` says on its poster who it is for.
4. **They return, quietly.** A bottle on a table in one decade and its crate in another is the joke; no character advertises them.
5. **Each is known by its shape** (owner: "תעשה ל LEAH בקבוק יותר ייחודי לשתייה קלה, שיהיה הבדל מהבירה"). Leah's outline is one set of numbers
   (`LEAH` in `scripts/life/products/art.mjs`) for the poster, the label and the model.
6. **How they are made:** `labels.mjs` draws, `build.py` models in Blender, `sheet.mjs` shows them; `public/life/products/<id>.glb` with a
   phone copy, on the one index (rule life-models-one-index). In a scene: `placeProp(group, 'product:leah-bottle', …)`.
7. In another club's hall their red and blue stay off the benches and the kiosk; the posters there are in the club's one ink.
8. **The house's own titles hang beside them** (owner, 25.12.2026): BROKEN COLLECTIVE (the novel), THE KYPSELI TAPES (the channel), DUBEL TEAM, DUBID,
   TAKE ME OUT, OFFSIDES and LEGENDS MANAGER, each with its own mark (`brand/source/universe`) and its own joke. These are real and ours.
9. **Out of doors is one sheet:** `lib/life/outdoorAds.ts` (what hangs in which year), `scripts/life/blender/bloomfield/ads.mjs` (the drawing),
   `look/outdoorPrint.ts` (the hanging: one draw a place). A sign painter's until 2000, a print shop's after. They hang on grounds' boards, poster
   pillars, bus shelters, roofs and a site's hoarding, and only where such a board really stands. No advertising place is left empty.
   In a town whose club is not Hapoel the sheet is printed in that club's one ink.
10. **A bottle on a table is open, a bottle on display is closed** (owner, 31.12.2026). Whoever sits by it has opened it: the cap lies
   beside it and the neck is a hole (`look/openBottle.ts`). On a counter, on a shelf and in a crate it has its cap on. Whoever drinks
   drinks from an open one.
