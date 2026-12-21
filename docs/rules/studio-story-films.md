# Every Football Stories film is made by the countdown method (owner, 20.12.2026)

Owner: *"Make me these two films in the latest style, upload them to YouTube, and update our studio to make films the
new, updated way — including beautiful, smart, up-to-date editing."*

1. **The method is the house method.** A single-night film (a final, a derby inside one city, a comeback) is cut like
   an ULTRAS episode (`studio-countdown-hook`): a cold open on the record's own clock that freezes before the end, a
   question card before 0:40, N steps counted down with the HUD and No.1 locked till its chapter, a "two steps left"
   card, a bookend that answers the question, ~3 minutes.
2. **An owner pack is a brief, not the final text.** `storyfilms/pack_import.py` drafts the script and lists every
   number and name; each is checked against two publishers before the voice is made. The pack can be wrong (the 1986
   pack said "Piotr Packert"; the record says Petr Packert); a contested detail is left out or told as contested
   (the minute of the fourth 1986 goal: 72' or 78').
3. **Club colours, never a rival's.** The film takes its accent from the club (`META.accent/root/gold`); the opponent's
   colour appears only on the opponent's own beats, and the opponent is treated with respect on screen.
4. **Pictures say what they are.** Archive pictures the owner points at are credited with their source and keep their
   watermark; a Commons picture from another day says so when it could mislead ("pictured in 2014"). No invented
   testimony, no reconstructed graphic passed off as archive.
5. **Every film ships with two Shorts** that stop before the answer (one the film's narrated cold open), chapters and
   sources in the description, Related video on the Shorts, an end screen, English subtitles and a pinned question.
6. **Show the move, label the drawing.** Where the narration describes a move (a corner, a saved penalty and its
   rebound, a run past two men), it is drawn on the paper pitch, step by step on the spoken line, stamped
   RECONSTRUCTION; the live score bug follows the goals as they are spoken and never shows a score early.

Toolkit: `scripts/football-stories/storyfilms/` (README) on the engine in `scripts/football-stories/ultras/`.


**21.12.2026:** the countdown is now one structure among twelve in the directors' room (rule studio-directors-room); a film uses it only when its facts fit it and the last two films did not.
