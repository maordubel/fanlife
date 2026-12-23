// LIFE · a high-tier body inside the standard (docs/rules/life-3d-standard.md: a person is 18-45 thousand triangles).
// hi_tier.py subdivides everything alike; a sole and a covered back do not need what a face needs. Each part is thinned to
// its own share, along its own shape (meshoptimizer, seams and borders kept), with its bones, its faces (morphs) and names.
//   cd <dir with @gltf-transform@4 and meshoptimizer> && node slim-hi.mjs <cast/<id>-hi.glb> [...]     (writes in place)
import {statSync} from 'node:fs'
import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {dequantize, weld, prune, simplifyPrimitive, meshopt} from '@gltf-transform/functions'
import {MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier} from 'meshoptimizer'
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready])
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder})
/** the most triangles a part keeps, by the node that carries it */
const MOST = {Head: 14500, Body: 8000, Hair: 7000, Clothes: 7500, Shoes: 3200, Eyes: 1400}
/** a body that carries caps and glasses in the same file (all hidden but one) shares the same total with them */
const MOST_WITH = {Head: 12500, Body: 6500, Hair: 6000, Hair_hat: 2000, Clothes: 6500, Shoes: 2800, Eyes: 1400, Acc_beanie: 1200, Acc_cap_flat: 1200, Acc_glasses_round: 1200, Acc_glasses_square: 1200}
const tris = p => (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3
for (const f of process.argv.slice(2)) {
  const doc = await io.read(f), was = statSync(f).size; let a = 0, b = 0
  await doc.transform(dequantize(), weld())
  const share = doc.getRoot().listNodes().some(n => n.getName() === 'Acc_cap_flat') ? MOST_WITH : MOST
  for (const n of doc.getRoot().listNodes()) { const m = n.getMesh(); if (!m) continue
    const all = m.listPrimitives().reduce((s, p) => s + tris(p), 0), most = share[n.getName()] ?? (n.getName().startsWith('Hair') ? share.Hair : 0); a += all
    if (most && all > most) for (const p of m.listPrimitives()) simplifyPrimitive(p, {simplifier: MeshoptSimplifier, ratio: most / all, error: 0.02, lockBorder: false})
    b += m.listPrimitives().reduce((s, p) => s + tris(p), 0) }
  await doc.transform(prune({keepLeaves: true, keepSolidTextures: true}), meshopt({encoder: MeshoptEncoder, level: 'medium'}))
  await io.write(f, doc); console.log(f.split('/').pop(), Math.round(a), '->', Math.round(b), 'triangles,', Math.round(was / 1024), '->', Math.round(statSync(f).size / 1024), 'KB')
}
