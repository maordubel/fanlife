# Studio: street voice, our own signature, and "derby" means one city (owner, 6.12.2026)

Owner, 6.12.2026, after the ULTRAS series pilot: give the studio the new atmosphere and pace — street language, fast,
flowing, sexy, inviting; be original and creative, not like every documentary on YouTube today, with our own brand,
atmosphere and visuals; and *"the system must stop calling a big rivalry a 'derby' when the rivals are not from the same
city — I can't upload a film whose talk doesn't match how football is really spoken."*

## Derby = one city
- A match is a **derby** only when both clubs are from the same city (its metro area: Piraeus and Nea Filadelfeia are
  Athens). Across cities it is a **rivalry** — "the rivalry", "the big one", "the clash" — however fierce
  (PAOK–Olympiacos, Atalanta–Brescia).
- `studio/derby.py` holds the city of every club the studio films and of their rivals (`METRO`). An unknown club is never
  called a derby.
- Every script passes `derby.clean_script` in `script.ensure_football_accuracy` (all writers, all formats) and the
  corrected script is written back before the voice. Thumbnail hooks (`thumbs/hooks.py`), the DERBY bands
  (`cinema/direct.py`) and the VOX stamp (`vox/compose.py`) choose DERBY or RIVALRY with `derby.word`. The house
  writer's cold-open lines say "One city." only for a same-city match. Tests: `tests/test_derby.py`.

## Street voice
- The writer brief (`writer.py`, STREET VOICE) and the house soul (`soul.py`): a supporter on the terrace telling his
  mate the story — short lines, present tense for the big moment, concrete terrace nouns, no TV clichés, no swearing, no
  hate, respect for every club and every terrace.
- Pace: Kokoro default speed 1.06 (`STORIES_KOKORO_SPEED`), normal-delivery gap 0.26 s, breath 0.34 s.

## Our own signature
- Not another YouTube football documentary: THE FANLIFE GAZETTE world (newsprint, ink, stamps), one structural device
  per film that pays off (a date that happens twice, a gate number, an object that returns), chapter slugs
  "CITY · YEAR" with the local language under them, and a mid-film case-file card that sends the viewer to another of
  our films. Never "in this video", countdown framing or stock drone-and-Ken-Burns filler.

## Shorts cadence (owner, 6.12.2026)
- Every long film gets at least four Shorts: two in its own week, one three weeks after it, one six weeks after it — a
  constant stream of traffic back to the film.
