## life-phone-is-the-judge · LIFE: a picture is judged as the owner's phone draws it, and the phone plays the live version (23.12.2026)

Owner, 23.12.2026, beside a screenshot from the phone: the picture there is nothing like the pictures sent from the desk of the same spot, and that is not acceptable.

What was found: the tab still played the version it had been opened with, the day's new street was not in it at all; and the phone, held to 30 frames a second by Low Power Mode, had given its sharpness up to half a pixel per CSS pixel, while the desk's pictures were pinned at full sharpness.

- **No picture is sent to the owner as "how the game looks" unless it is drawn as the phone draws**: the phone's own path (High on a coarse pointer), its viewport with the browser's bars, and the sharpness the phone really held in its last report. A pinned or sharper picture is a working tool and is called one.
- **Sharpness comes first, 30 frames a second is a good street** (`look/sharp.ts`): a phone gives sharpness up only when a softer picture is really faster, and never goes under one drawn pixel per CSS pixel.
- **An open tab moves to the live version by itself** (`lib/life/hood/fresh.ts`): it asks when it opens and whenever it is seen again.
- **"It is live" is said only with the version**: a report carries `stats.build`; a complaint is read against the version it came from before anything is fixed.
- The owner's session sends one `[how it ran]` report per version after a minute of play (`blackbox.ts → ranReport`: speed, sharpness, what a frame cost; no name). The next graphics round starts from it.
- **A merge carries its own commit message.** A squash that keeps old "[skip ci]" lines is not deployed (22 to 23.12.2026: the home street waited for it).

*Why:* the owner judged a street that had already been replaced, on a picture a quarter as sharp as the one promised.
- A picture that a phone draws near is held packed on its card (KTX2; `scripts/life/studio/phone-pictures.mjs`, `lib/life/rush-render/look/packed.ts`): a packed 1024 weighs 0.7 MB there, an unpacked 512 weighs 1.4. Sharpness is bought by packing, never by asking a phone for more memory.
- After any new or changed body, street model or city-kit picture, its phone copy (`<id>-m.glb`, `<name>.ktx2`) is made again in the same PR; `tests/life-phone-models.test.ts` holds the shape, the packing and the weight.
- Memory is measured at a real opening before a graphics PR lands (peak on the card, pictures unpacked while opening), against the last version that opened on a phone: 457 MB and 392 MB on 23.12.2026.
