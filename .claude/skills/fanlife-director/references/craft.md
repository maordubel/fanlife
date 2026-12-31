# Numbers to start from

Starting points measured on our own cuts, to be broken on purpose. Those of trailer 04 v2 wait for the owner's verdict.

## Lengths (24 fps)

| Shot | Seconds |
|---|---|
| Hook, extreme close-up | 1.2 to 1.8 |
| Dialogue shot | its line + 0.4 before + 0.5 to 1.2 after |
| Look with no words | 1.5 to 3 |
| Freeze with a name | 1.5 to 1.8 (two short lines must be readable) |
| Card, one to three words | 1.4 to 1.8 |
| Flash cutaway | 0.7 to 0.9 |
| Slow-motion walk | 4 to 5 |
| Flight over a city | 5 to 6, ending on a person or an object |
| Black | 5 to 8 frames as a blink; 1.5 s as a statement |
| Last card with address | 3 or more |

A trailer is 60 to 85 s, and more than half of its shots should be longer than 1.5 s.

## Lens and camera

- Eyes 300 mm at f/7. Faces 85 to 122 mm at f/2 to 2.8. Two people 58 to 75 mm. Tight places (a boot) 35 to 40 mm. City
  40 to 46 mm, widening as it comes down. Camera at the height of the eyes, unless the angle says something.
- One move per shot: a push of 3 to 12 %, eased at both ends. Drift under 5 mm. No handheld.
- Accents only: four frames of zoom into a cut; a 5 to 7 % jolt that dies within three frames when a word or a drum lands.
- A cut has a motive: a look, an answer, a slam, a word, a landing in the music. Hard cuts; no dissolves for prettiness.
- Low warm sun, a large soft bounce beside the lens on faces, warm brown eyes.
- Finish: soft bloom on the highlights, very slightly blue blacks, light grain, wide bars. LIFE lettering: Anton, cream
  on dark, few words.

## Sound

- Build order: voices, silence, drops, room, single effects. Every layer needs a reason; when in doubt, take one away.
- Voice first: under a line the music falls to about 40 % and, in conversation, loses everything above 1.1 kHz.
- Music may stop dead for a joke, and must be gone before the biggest line.
- Cards carry no street sound. A hit of the drum, then the word.
- Real crowd, heart, doors, engine: `public/life/sfx`. Only our own recordings.
- About -14.5 LUFS with a limiter. A dynamic normaliser flattens the silences you built, so measure and apply one gain.
- Check: the drop is louder than the cards before it, and every spoken word is heard back correctly.

## Measured landings in the owner's tracks (seconds)

before-the-collapse 14.75, 80.72, 126.80 · hustle 18.40 · a-stand-of-thousands 16.35, 103.35 · against-the-concrete-wall
87.15 · under-the-iron-watch 43.70, 103.40 · way-to-syntagma 47.45 · ninety-minutes-of-glory 2.00, 80.55 ·
steps-to-the-terrace 26.15. Others: `scripts/drops.py`.

## Where the tools are

`scripts/life/film/` (Blender kit: `ride_act.py` acting and lips, `ride.py` cameras, `athens.py`, `end.py`, `plan.json`).
A changed plan pushed to a branch renders on the free runners; before pushing, run one frame of every new shot through the
same script the workflow will call. A queue can take an hour or two, so the draft is always made locally.
