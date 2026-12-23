// the tunnel's rods stood outside it: `kit.cyl(axis='z')` runs towards the street, so the handrail and the two conduits
// started at the mouth and came out over Sheerit Israel. tunnel.py is right now; this moves them in the packed files, so
// the bake need not run again. Idempotent.   node scripts/life/blender/rooms/tunnel-inside.cjs
const fs = require('node:fs'), {createHash} = require('node:crypto'), {MeshoptDecoder, MeshoptEncoder} = require('meshoptimizer')
const dir = 'public/life/blender/rooms/'
;(async () => {
  await MeshoptDecoder.ready; await MeshoptEncoder.ready
  const man = JSON.parse(fs.readFileSync(dir + 'manifest.json', 'utf8'))
  for (const file of ['tunnel-lod0.glb', 'tunnel-lod1.glb']) {
    const b = fs.readFileSync(dir + file), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n).toString()), bin = b.subarray(28 + n), parts = []
    const edits = new Map()
    for (const m of j.meshes) for (const p of m.primitives) { const a = j.accessors[p.attributes.POSITION], name = j.materials[p.material].name
      if (name === 'base.steel' || name === 'base.solid') { if (!edits.has(a.bufferView)) edits.set(a.bufferView, []); edits.get(a.bufferView).push(a) } }
    let at = 0, moved = 0
    j.bufferViews.forEach((v, i) => {
      const c = v.extensions.EXT_meshopt_compression; let data = bin.subarray(c.byteOffset, c.byteOffset + c.byteLength)
      if (edits.has(i)) { const raw = new Uint8Array(c.count * c.byteStride); MeshoptDecoder.decodeGltfBuffer(raw, c.count, c.byteStride, data, c.mode, c.filter)
        const u = new Uint16Array(raw.buffer), s = c.byteStride / 2
        // the mouth is at 8192 (z 0): a rod's own points are the ones at the far end, 11 m out, and at the mouth
        for (const a of edits.get(i)) { const f = (a.byteOffset || 0) / 2, z = [...Array(a.count)].map((_, k) => u[f + k * s + 2]); if (Math.max(...z) < 16000) continue
          const rods = new Set(z.flatMap((q, k) => (q > 16000 ? [u[f + k * s] + ':' + u[f + k * s + 1]] : [])))
          for (let k = 0; k < a.count; k++) { const o = f + k * s; if (z[k] >= 8190 && rods.has(u[o] + ':' + u[o + 1])) { u[o + 2] = z[k] - 8191; moved++ } }
          for (let d = 0; d < 3; d++) { const q = [...Array(a.count)].map((_, k) => u[f + k * s + d]); a.min[d] = Math.min(...q); a.max[d] = Math.max(...q) } }
        data = Buffer.from(MeshoptEncoder.encodeGltfBuffer(raw, c.count, c.byteStride, c.mode)) }
      c.byteOffset = at; c.byteLength = data.length; parts.push(data); const pad = (4 - data.length % 4) % 4; parts.push(Buffer.alloc(pad)); at += data.length + pad })
    if (!moved) { console.log(file, 'already inside'); continue }
    j.buffers[0].byteLength = at
    let js = Buffer.from(JSON.stringify(j)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 32)])
    const head = Buffer.alloc(20), h2 = Buffer.alloc(8); head.write('glTF', 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + js.length + at, 8); head.writeUInt32LE(js.length, 12); head.write('JSON', 16); h2.writeUInt32LE(at, 0); h2.write('BIN\0', 4)
    const out = Buffer.concat([head, js, h2, ...parts]); fs.writeFileSync(dir + file, out)
    const row = man.files.find(f => f.file === file); row.bytes = out.length; row.sha1 = createHash('sha1').update(out).digest('hex').slice(0, 16)
    console.log(file, 'moved', moved, out.length)
  }
  fs.writeFileSync(dir + 'manifest.json', JSON.stringify(man, null, 1))
})()
