# LIFE · two clubs until the final approval (owner, 22.12.2026)

The owner: "I don't understand why you are working on files of other clubs besides Hapoel Tel Aviv and Panathinaikos, which we set as the test for the new version. After the final approval we move to all the other clubs."

1. **The new LIFE is built, checked and judged on Hapoel Tel Aviv and Panathinaikos only** (`lib/life/hood/pilots.ts`).
2. **No other club's own content changes** before the owner's final approval: no scene, line, translation, picture, night, club pack or generated document. A fault seen in another club is written down for later, not fixed.
3. **Shared engine work is allowed** when the two pilots need it. Another club may feel it; it gets no words or art of its own from it.
4. **Generated documents:** the canon ledger's pages and the master script are written and held to the code for the two pilots; `ledger.json`, the index the tests read, still lists every club. The other clubs' files stay as they are, and are rebuilt when their turn comes. The baseline check (no blocked node, no dangling read) still covers every club, so nothing breaks unseen.
5. **After the approval** the clubs return to the list, and the same round is done for each of them.
6. **One exception, on the owner's order of 25.12.2026:** the stadiums of AEK and Olympiacos are built already (rule life-rival-grounds). They are the pilots' away grounds first; nothing else of the two clubs changes.
7. **Second exception, on the owner's order of 31.12.2026:** the two clubs' streets, gates, colours and Greek boards are prepared on the one map of Athens (rule life-athens-three-clubs). Their story still waits, and they are not opened.
