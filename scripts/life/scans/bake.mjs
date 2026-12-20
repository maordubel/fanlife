/**
 * LIFE · street scans — step 1 of 2: one downloaded scan → one mesh in its own metres, Y up, nothing executed from it.
 *   node scripts/life/scans/bake.mjs <tools-dir> <in.glb> <out.glb>
 * Every node's transform is baked into its vertices, the primitives that share a material are joined, specular-gloss
 * materials become metal-rough, and the extra UV sets photogrammetry exports carry are dropped. `build.mjs` does the rest.
 */
import path from 'node:path'; import {createRequire} from 'node:module'
const [, , TOOLS, IN, OUT] = process.argv
if (!OUT) { console.error('usage: bake.mjs <tools-dir> <in.glb> <out.glb>'); process.exit(1) }
const req = createRequire(path.join(path.resolve(TOOLS), 'package.json'))
const {NodeIO} = req('@gltf-transform/core'), {ALL_EXTENSIONS} = req('@gltf-transform/extensions')
const {flatten, join, clearNodeTransform, metalRough, prune, dedup} = req('@gltf-transform/functions')
const {MeshoptDecoder, MeshoptEncoder} = req('meshoptimizer')
await MeshoptDecoder.ready; await MeshoptEncoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder})
const doc = await io.read(IN)
await doc.transform(metalRough(), flatten())
for (const n of doc.getRoot().listNodes()) if (n.getMesh()) clearNodeTransform(n)
for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) for (const s of ['TEXCOORD_1', 'TEXCOORD_2', 'TEXCOORD_3', 'COLOR_1']) if (p.getAttribute(s)) p.setAttribute(s, null)
await doc.transform(dedup(), join({keepNamed: false}), prune())
await io.write(OUT, doc)
