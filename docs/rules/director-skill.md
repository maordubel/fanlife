# Every film is directed with the owner's director (owner, 31.12.2026)

The owner: "Build us a director SKILL that really does directing work the way I like it."

1. A trailer, an advert, a Short, a Reel or an in-game film starts with the skill `fanlife-director` (`.claude/skills/fanlife-director`): one sentence, the music, the beat table, then pictures.
2. Before anything is rendered the beat table passes `scripts/beatcheck.py`; before he sees a cut it goes through `scripts/review.sh` and the sheets are looked at.
3. After every verdict of his, his words and the lesson are added to `references/taste.md`. What he has not yet judged is marked as waiting, never as approved.
4. Inside the game the LIFE film rules win (`life-films-shown`, `life-direction-craft`, `life-opening-film`).
