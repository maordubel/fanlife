// LIFE · the high tier's last step: what Blender's exporter cannot say, then the same compression as the shipped bodies.
//   npm i --no-save @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4   (once, outside the app's deps)
//   node scripts/life/blender/characters/pack-hi.mjs <blender.glb> <public/life/assets/cast/<id>-hi.glb>
// - skin: metalness 0 (hi_tier.py keeps thickness in the ORM picture's blue channel; three reads it as the subsurface term
//   on the high tier, human/skin.ts), `extras.hiSkin`;
// - eyes: a clear coat (a wet cornea over the iris);
// - prune, dedup, then meshopt (medium) as scripts/life/assets/finish.py does for every shipped body.
import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS, KHRMaterialsClearcoat} from '@gltf-transform/extensions'
import {dedup, prune, meshopt} from '@gltf-transform/functions'
import {MeshoptDecoder, MeshoptEncoder} from 'meshoptimizer'

await MeshoptDecoder.ready; await MeshoptEncoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder})
const [src, dst] = process.argv.slice(2)
const doc = await io.read(src)
const coat = doc.createExtension(KHRMaterialsClearcoat)
for (const m of doc.getRoot().listMaterials()) {
  const n = m.getName()
  if (n === 'skin') { m.setMetallicFactor(0); m.setRoughnessFactor(1); m.setExtras({...m.getExtras(), hiSkin: true, thickness: 'metallicRoughnessTexture.b'}) }
  else if (n.endsWith('_eyes')) m.setExtension('KHR_materials_clearcoat', coat.createClearcoat().setClearcoatFactor(1).setClearcoatRoughnessFactor(0.03))
  else if (m.getMetallicFactor() > 0 && !m.getMetallicRoughnessTexture()) m.setMetallicFactor(0)
}
await doc.transform(prune({keepLeaves: true, keepSolidTextures: true}), dedup(), meshopt({encoder: MeshoptEncoder, level: 'medium'}))
await io.write(dst, doc)
console.log('[pack]', dst)
