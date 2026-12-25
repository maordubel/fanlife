### The Printful line survives its own work (25.12.2026)

From 21.12 to 25.12 the shop's scheduled check-up was red in 12 of 15 runs. The run began dressing three products again, Printful came back to our one server (2 GB) for their print files, and the run answered 503 or ran past 120 s. Progress was written only at the end, so eleven products were begun every time and never finished.

- **One drawing at a time** in `/api/shop/pf-art`. Measured at 5000 × 6000: two together peak at 1.03 GB, one at 0.6 GB, in a server that also carries the site.
- **One product a run** from the schedule, written down before it starts (`artTries`) and again when it is done. After three unfinished starts it waits for the desk's "upgrade" and is named as a warning in the run; it is never begun for ever.
- Any loop over products that leaves the server saves each product as it finishes, not all of them at the end.
- **A supporter's print is known by its words too** (`PERSONAL_WORDS` in `lib/shop/types.ts`): "Bring in from Printify" gives a print a new id and no flag. The sentence it was made with travels with it, so `isPersonal` holds and the import skips it. A new kind of personal print uses one of these sentences.
