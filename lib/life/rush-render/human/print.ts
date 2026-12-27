/**
 * LIFE · what the small things in people's hands are painted with: a newspaper's page, and parts in one mesh with their colours in
 * the vertices. Used by what somebody holds as he stands (human.ts) and by what passes from hand to hand (handThing.ts).
 */
import * as THREE from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/** a folded newspaper's front page: a masthead, a picture and columns, so that what is in the hands reads as a newspaper and
 *  not as a blank board (owner, 25.12.2026). No words: at this size they would be a smear */
export function newsprint(): THREE.DataTexture {
  const w = 96, h = 72, px = new Uint8Array(w * h * 4)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const r = h - 1 - y, i = (y * w + x) * 4, edge = x < 5 || x > w - 6 || r < 4 || r > h - 5
    const head = r >= 6 && r < 15 && x > 14 && x < 82 && (x * 7 + (r >> 2) * 3) % 11 < 8, rule = r === 18, photo = r >= 22 && r < 46 && x >= 8 && x < 48
    const col = x < 50 ? r >= 50 : r >= 22, line = col && r % 3 === 0 && (x % 22) > 2 && ((x * 13 + r * 29) % 17 > 2)
    const v = edge ? 255 : head ? 40 : rule ? 90 : photo ? 105 + ((x * 31 + r * 17) % 60) : line ? 120 : 255
    px[i] = px[i + 1] = px[i + 2] = v; px[i + 3] = 255 }
  const t = new THREE.DataTexture(px, w, h); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t
}
/** painted parts merged into one: one draw */
export function paintedParts(list: readonly (readonly [THREE.BufferGeometry, string])[]): THREE.BufferGeometry {
  const gs = list.map(([g, c]) => { const n = g.attributes.position!.count, col = new THREE.Color(c), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) col.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g })
  /* (a merge takes all of them with an index or none) */ const all = gs.every(g => g.index) || gs.every(g => !g.index) ? gs : gs.map(g => g.index ? g.toNonIndexed() : g)
  const out = mergeGeometries(all) ?? gs[0]!; for (const g of gs) if (g !== out) g.dispose(); return out
}
