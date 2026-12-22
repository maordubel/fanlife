## life-gamedev-studio-skills · game-development skills and the studio team, imported in full (22.12.2026)

Owner, 22.12.2026: install the two supplied game-development packs and use what they bring for an aggressive upgrade of the story, plot, experience, UI, screens and characters.

1. **Imported in full on the owner's approval.**
   - All 83 skills from github.com/gamedev-skills/awesome-gamedev-agent-skills (Apache-2.0, commit 2edd54a) are in `.claude/skills/`, with `GAMEDEV-SKILLS-LICENSE` and `GAMEDEV-SKILLS-NOTICE`.
   - From github.com/Donchitos/Claude-Code-Game-Studios (MIT, commit abc0de7): all 78 studio skills (`.claude/skills/`), all 49 studio agents (`.claude/agents/`), and the studio's `rules/`, `docs/`, `engines/`, `genres/` and `scripts/` under `.claude/`. The licence is in `GAME-STUDIOS-LICENSE`.
2. **The studio's hooks, `settings.json` and status line are held back.** Those files would run about 5,800 lines of shell on every session, read, write, commit and push, and would replace this repository's permissions. That changes how every session in the repo behaves, which is a step for the owner to switch on separately, not part of a skills import.
3. **LIFE uses the web-engine and discipline skills first:** threejs-scene-setup, threejs-materials-lighting, threejs-gltf-loading, game-ui-ux, game-feel, camera-systems, dialogue-systems, level-design, game-visuals, performance-optimization and save-systems. Rounds also use the studio's narrative, UX and QA teams (team-narrative, team-ui, team-polish, team-qa, ux-review, design-review, playtest-report). Unity, Unreal, Godot and Roblox skills are there for reference only; the game is Next.js with three.js.
4. **House rules win where they meet:** words modules in he and el; tokens and logical CSS; no yellow on Hapoel surfaces; free tiers only; the phone frame budget; a date or score only through the Fitter's archive night; independent role approval on the head commit before a merge.
