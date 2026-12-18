"""Run in a disposable, headless Blender process only. No writes to the source file."""
import argparse
import json
import sys
from pathlib import Path
import bpy

if not bpy.app.background:
    raise RuntimeError("Requires background mode")
sys.path.insert(0, str(Path(__file__).resolve().parent / "blender"))
import check_export
import qa_check
import rig_check
import loop_check

parser = argparse.ArgumentParser()
parser.add_argument("asset", type=Path)
parser.add_argument("report", type=Path)
parser.add_argument("--character", action="store_true")
parser.add_argument("--loop")
parser.add_argument("--budget", type=int, default=60000)
parser.add_argument("--strict", action="store_true")
a = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
if a.asset.suffix.lower() != ".glb" or a.report.suffix.lower() != ".json":
    raise ValueError("Expected GLB input and JSON report")
checks = {"export": check_export.run(file=str(a.asset.resolve()), max_tris=a.budget,
          require=["materials", "uv"] + (["skin"] if a.character else []))}
checks["mesh"] = qa_check.run(profile="game", max_tris=a.budget)
if a.character or a.loop:
    rigs = [o for o in bpy.context.scene.objects if o.type == "ARMATURE"]
    if len(rigs) != 1:
        checks["rig"] = {"pass":False, "errors":["Expected one armature"]}
    else:
        checks["rig"] = rig_check.run(armature=rigs[0].name, profile="game")
        if a.loop:
            checks["loop"] = loop_check.run(object=rigs[0].name, action=a.loop)
a.report.parent.mkdir(exist_ok=True, parents=True)
a.report.write_text(json.dumps(checks, indent=2, default=str), encoding="utf-8")
for k, result in checks.items():
    print("LIFE_ASSET", k, result.get("pass"), str(result.get("errors", []))[:240])
if not checks["export"]["pass"] or (a.strict and not all(c.get("pass") for c in checks.values())):
    raise RuntimeError("See asset checks in " + str(a.report))

