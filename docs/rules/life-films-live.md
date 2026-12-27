# LIFE · every film comes straight from the live engine (owner, 22.12.2026)

> Since 27.12.2026 the films that are shown are listed in `life-films-shown.md`; the old staged and street transition films no longer play.

The owner: "make sure the older film versions are gone, they can be deleted; we settled that the system takes its films straight from our engine in the new version, and in perfect sync with the graphic changes."

1. **One source.** A film in LIFE is the engine's own scene (`lib/life/hood/cine`, `lib/life/rush-render/cine`) or a cut over the live street (`lib/life/hood/cinema`). A change to a face, a shirt, a room or a building is in the film the same day, with nothing to render again.
2. **No video file ships with LIFE.** Removed: the opening film and its clips, the eight transition clips, THE WORKER's 1983, 1989 and 1995 films, the bridge clips behind the chapter cards and the HyperFrames gate and night reels, with the code that played them. They are in git history.
3. **What stays.** The voices and the score (`public/life/vo`, `public/life/music`) are sound in a video container. The watch card opens a real match film on YouTube from the record (`lib/life/watch`). FOOTBALL STORIES and the marketing reels are other products.
4. This replaces the "transition videos" and "reel slots" of life-cinema-layer, the films of life-worker-art §7 and the opening film of u20.
5. Guard: `tests/life-films-live.test.ts`.
