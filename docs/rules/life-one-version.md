# LIFE · one version, and orderly work on it (owner, 22.12.2026)

The owner: "I asked to freeze the old version of the game and not allow it to be played … we work on nothing in the old version, only the new one … make sure you work in order and group pull requests, to prevent crashes and load on our servers."

1. **The old LIFE is frozen.** THE WORKER's `/life`, its QA scenes and its `/owner` door never open the old game, for the owner too: the owner's cookie leads to the new LIFE here, everyone else sees Coming soon (`middleware.ts` and `lib/owner/paths.ts` in THE WORKER). Old saves stay on the device.
2. **No work on it.** No fix, asset or test for the old game, in either repository. A piece worth having is rebuilt in the hood.
3. **Work is grouped.** Changes to one area travel in one pull request. A branch is pushed for review only after the precheck passes, and one pull request merges at a time.
4. **The runners are shared.** At most one heavy LIFE run (frames, playtest, bench, assets) waits per branch, a superseded run is cancelled by whoever started it, and a fix for a game that does not open goes before everything else.
5. **High is what is judged; the light picture comes last.** The owner reviews graphics on High only ("the light one is a poor version with no visuals"). A graphics change is shown, framed and approved on High. Work on the light picture starts after every other open task is done; until then it only has to open.
