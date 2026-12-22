## life-blender-skills-pack · Blender work follows the imported technical-art skill pack (22.12.2026)

Owner, 22.12.2026: install the blender-skills pack, merge it, and use it for an aggressive graphics upgrade.

1. **Imported, not rebuilt.** 29 skills from github.com/arjun988/blender-skills (MIT, commit 7b6c2b1) live in `.claude/skills/` with their licence in `.claude/skills/BLENDER-SKILLS-LICENSE`. Where a name clashed with a house skill (`asset-optimization`), the pack's copy is `blender-asset-optimization`.
2. **Every Blender asset round starts at `blender-director`** and goes through the pack's specialists: `realistic-style` and its PBR values, `materials`, `texture-workflow`, `lighting`, `lookdev`, `lod-pipeline`, `vehicle-artist`, `environment-artist`, `archviz`, `historical-worlds`. It ends with `qa-review` and `references/visual-match-checklist.md` against real photographs.
3. **Headless, not MCP.** The pack drives Blender through an MCP server. Here the same steps run as headless `blender -b --python` scripts in `scripts/life/blender/`, so every asset can be rebuilt from source.
4. **House rules win where they meet.** Free tiers only, so the paid `meshy-3d` skill is not imported. Art licences stay CC0, owner-approved CC-BY or the Old Jaffa scan, with provenance in `content/manual/asset-provenance.json`. No yellow on Hapoel surfaces. The phone frame stays under 500 draws and 600k triangles (rule life-day-and-weight); the pack's polycounts apply to the high tier and its LOD chain.
