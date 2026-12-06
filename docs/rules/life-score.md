# LIFE · the score is the owner's music (6.12.2026)

The owner: "Take the soundtrack from the music I made. Integrate it wisely, in the background, not loud, to complete the atmosphere and help the story be told; divide it by missions and by places; smart background music all the time; slow or rhythmic by the type of mission."

1. **Only his tracks.** The nine files in `public/life/music` come from his Drive folder (`1ef4Pra2AL7vulTKsDxYDpuHB9ua-2vak`) through `.github/workflows/life-music.yml` (`scripts/life/music/encode.py`: Opus + AAC, about -20 LUFS). Provenance row `music-owner`. A new track is added to the script's list and the job is run again; never a track from elsewhere.
2. **One director decides.** `lib/life/hood/music.ts → direct` chooses by place, town, hour and mission mood (slow / rhythmic / urgent / talk; a mission's own `music` mood wins over the guess from its challenge). "greek vibe" and "way to syntagma" belong to Greek towns; urgent street missions take "cobblestone pursuit", "hustle" or "street match point"; talk lays "vocal background" low.
3. **Background, always.** The music bus sits about 18–22 dB under the cues; it steps back under talk, is silent under a film, and is always below the stand's crowd. Changes crossfade in 2–4 s; a zone re-entered within 30 s resumes where it was.
4. **Never in the way.** It starts only after the first gesture, streams (media element, never decoded whole), never delays the first frame, and has its own setting (off / low / normal) under Sound.
5. **Every action has a sound** through `lib/life/hood/sfx.ts → sfx(name)`; new UI calls it by name and never plays audio of its own.
6. Locked by `tests/life-hood-music.test.ts`.
