/**
 * LIFE · what build.py made into what the game downloads: public/life/games/<id>.glb (meshopt, quantised, WebP at 256 px:
 * a body in the end is a hand high on a phone, so one file serves every device).
 *   node scripts/life/blender/games/pack.mjs <folder with @gltf-transform/*, meshoptimizer, sharp> <build folder>
 */
import fs from 'node:fs'; import path from 'node:path'; import {createRequire} from 'node:module'; import {pathToFileURL} from 'node:url'
const [tools, SRC] = process.argv.slice(2), need = createRequire(path.resolve(tools, 'x.js')), im = n => import(pathToFileURL(need.resolve(n)).href)
const {NodeIO} = await im('@gltf-transform/core'), {ALL_EXTENSIONS, EXTMeshoptCompression} = await im('@gltf-transform/extensions'), {dedup, prune, weld, quantize, reorder, textureCompress} = await im('@gltf-transform/functions'), {MeshoptDecoder, MeshoptEncoder} = await im('meshoptimizer'), sharp = need('sharp')
await MeshoptDecoder.ready; await MeshoptEncoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder}), OUT = 'public/life/games'
fs.mkdirSync(OUT, {recursive: true})
for (const f of fs.readdirSync(SRC).filter(f => f.endsWith('.glb')).sort()) {
  const doc = await io.read(path.join(SRC, f))
  for (const m of doc.getRoot().listMaterials()) m.setNormalTexture(null).setMetallicRoughnessTexture(null).setOcclusionTexture(null).setEmissiveTexture(null)
  await doc.transform(dedup({propertyTypes: ['Accessor', 'Mesh', 'Texture']}), weld(), prune({keepAttributes: true}), textureCompress({encoder: sharp, targetFormat: 'webp', resize: [256, 256], quality: 82}), reorder({encoder: MeshoptEncoder}), quantize({quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 12, quantizeColor: 8}))
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method: EXTMeshoptCompression.EncoderMethod.QUANTIZE})
  await io.write(path.join(OUT, f), doc); console.log(f, Math.round(fs.statSync(path.join(OUT, f)).size / 1024) + ' KB', doc.getRoot().listTextures().length, 'pictures')
}
