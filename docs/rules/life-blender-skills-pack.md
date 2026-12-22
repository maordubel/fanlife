## life-blender-skills-pack · Blender work follows the imported technical-art skill pack (22.12.2026)

Owner, 22.12.2026: install the blender-skills pack, merge it, and use it for an aggressive graphics upgrade.

1. **Imported in full, on the owner's approval (22.12.2026).** Both packs he supplied live in `.claude/skills/`:
   - all 95 skills plus the shared `references/` from github.com/arjun988/blender-skills (MIT, commit 7b6c2b1), with the licence in `.claude/skills/BLENDER-SKILLS-LICENSE`;
   - all 16 skills from github.com/kevinbadi/blender-skills (commit b2f0f81), including their helper scripts, with the upstream README in `.claude/skills/KEVINBADI-BLENDER-SKILLS-README.md`. That repository publishes no licence file; the owner approved importing it.

   Where a name clashed with a house skill (`asset-optimization`), the pack's copy is `blender-asset-optimization`.
2. **Every Blender asset round starts at `blender-director`** and goes through the pack's specialists: `realistic-style` and its PBR values, `materials`, `texture-workflow`, `lighting`, `lookdev`, `lod-pipeline`, `vehicle-artist`, `environment-artist`, `archviz`, `historical-worlds`. It ends with `qa-review` and `references/visual-match-checklist.md` against real photographs.
3. **Headless, not MCP.** The pack drives Blender through an MCP server. Here the same steps run as headless `blender -b --python` scripts in `scripts/life/blender/`, so every asset can be rebuilt from source.
4. **House rules win where they meet.** Free tiers only: skills built on paid services (`meshy-3d`, `image-to-3d`, `multi-image-to-3d`) are imported but run only if the owner adds a key. Art licences stay CC0, owner-approved CC-BY or the Old Jaffa scan, with provenance in `content/manual/asset-provenance.json`. No yellow on Hapoel surfaces. The phone frame stays under 500 draws and 600k triangles (rule life-day-and-weight); the pack's polycounts apply to the high tier and its LOD chain.
5. **Routing.** The pack files stay byte-identical to upstream, except the one `name:` line in point 1. Where `blender-director` or `blender-modeler` route to `asset-optimization`, use `blender-asset-optimization`. The engine-export skills (Unity, Unreal, Godot) are here for reference; the game's own export path is GLB for three.js.
