# Infinigen, for LIFE

[princeton-vl/infinigen](https://github.com/princeton-vl/infinigen) (BSD-3-Clause) grows things by rule in Blender: plants, trees, books, lamps, rugs. It needs no graphics card. `.github/workflows/life-toolbox.yml` runs it in Actions and hands back the meshes and a picture of each as an artifact.

What it makes is far too heavy for a phone. A thing goes into the game only through `scripts/life/props/build.mjs` like every other prop: thinned, its light baked, and inside the limits of the phone gate. Our own things and the CC0 props already here are looked at first (rule our-own-art-first).
