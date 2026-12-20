"""Check the same decoded GLBs as the game without changing source assets."""
from pathlib import Path
import json
import subprocess
import sys
import trimesh

def check(path):
    if Path(path).suffix.lower() != '.glb':
        raise ValueError(path)
    decoder = Path(__file__).with_name('decode-geometry.mjs')
    rows = json.loads(subprocess.check_output(['node', str(decoder), str(Path(path).resolve())]))
    meshes = [trimesh.Trimesh(vertices=r['vertices'], faces=r['faces'], process=False) for r in rows]
    issues = []
    for r, mesh in zip(rows, meshes):
        bad = int((~mesh.nondegenerate_faces()).sum())
        if bad:
            issues.append(dict(mesh=r['name'], degenerate=bad))
    print(json.dumps(dict(path=path, meshes=len(meshes), bounds=trimesh.Scene(meshes).bounds.tolist() if meshes else None,
                          triangles=sum(len(m.faces) for m in meshes), issues=issues)))
    return not meshes or bool(issues)

failed = len(sys.argv)<2
for path in sorted(sys.argv[1:]):
    try:
        failed |= check(path)
    except Exception as exc:
        print(json.dumps(dict(path=path, error=str(exc))))
        failed = True
sys.exit(int(failed))
