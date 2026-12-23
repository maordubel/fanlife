/**
 * LIFE · the game's rebuilt props (public/life/props, meshopt + quantised + WebP) as plain glTF Blender 4.2 can import, so
 * a room's set is dressed with the very pieces the game ships. Build tool only.
 *
 *   node scripts/life/blender/rooms/unpack_props.mjs <node_modules with @gltf-transform/* and meshoptimizer> <out dir> id...
 */
import {createRequire} from 'node:module'
import path from 'node:path'
import fs from 'node:fs'

const [mods, out, ...ids] = process.argv.slice(2)
const req = createRequire(path.join(path.resolve(mods), 'x.js'))
const {NodeIO} = req('@gltf-transform/core')
const {ALL_EXTENSIONS, EXTMeshoptCompression, KHRMeshQuantization} = req('@gltf-transform/extensions')
const {dequantize} = req('@gltf-transform/functions')
const {MeshoptDecoder} = req('meshoptimizer')
await MeshoptDecoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder})
fs.mkdirSync(out, {recursive: true})
for (const id of ids) {
  const doc = await io.read(`public/life/props/${id}.glb`)
  await doc.transform(dequantize())
  for (const e of doc.getRoot().listExtensionsUsed()) if (e instanceof EXTMeshoptCompression || e instanceof KHRMeshQuantization) e.dispose()
  await io.write(path.join(out, `${id}.glb`), doc)
  console.log('unpacked', id)
}
