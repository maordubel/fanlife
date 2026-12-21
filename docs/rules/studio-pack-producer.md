# Owner folders become scheduled films in one flow, with campaigns in every film (owner, 21.12.2026)

Owner: *"make sure the studio knows how to read and work correctly with folders I attach a Google Drive link to,
like the folder in the ZIP; that it produces films smartly and uploads them without faults, in a full flow; a high
design and script standard; varied editing, pace and hooks; campaigns to visit the site, follow, and share."*

1. **A Drive link or a ZIP is a pack.** It is fetched whole (Drive connector + `directors_room/drive_unpack.py`, or
   unzip into a fresh folder), read by `directors_room/intake.py` in every pack shape, and never executed.
2. **The pack is a brief.** Facts are verified against two publishers; where they disagree the film states neither.
   The owner's best lines are kept where they pass the script doctor; "read verbatim" lines that fail it are re-cut
   and the report names them.
3. **The flow is fixed** (skill `football-stories-pack-producer`): intake → facts → treatment → script doctor → voice
   (pace by structure) → pictures (pack media, Commons, kit archive, crests) → frames checked → render → mix → three
   Shorts with three hook kinds → package (SRT, chapters, campaign block, sources, credits) → scheduled upload →
   post-publish check-in → ledger.
4. **Campaigns in every film** (`directors_room/cta.py`): one follow overlay, one share overlay, one archive link,
   never stacked and never over a key line; a spoken end line and a description block, rotated so films never repeat.
