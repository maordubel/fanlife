"""Offline preflight, using the MIT Trimesh library. Never rewrite a rig."""
from pathlib import Path
import json
import sys
import trimesh

failed = False
for path in sorted(sys.argv[1:]):
    if Path(path).suffix.lower() != '.glb':
        raise ValueError(path)
    scene = trimesh.load_scene(path, process=False)
    meshes = [m for m in scene.geometry.values() if isinstance(m, trimesh.Trimesh)]
    issues = []
    for m in meshes:
        bad = int((~m.nondegenerate_faces()).sum())
        if bad:
            issues.append(dict(mesh=m.metadata.get('name'), degenerate=bad))
    print(json.dumps(dict(path=path, meshes=len(meshes), bounds=scene.bounds.tolist() if meshes else None,
                          triangles=sum(len(m.faces) for m in meshes), issues=issues)))
    failed |= not meshes or bool(issues)
sys.exit(int(failed or len(sys.argv)<2))
