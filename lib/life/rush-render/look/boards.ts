/**
 * LIFE · the look — THE BILL FRAMES ON THE LAMP POSTS (lib/life/hood/boards.ts chooses what is in them).
 *
 * A small framed bill on every lamp post of the main street, at a grown man's eye, facing both ways along the pavement:
 * the club's own shirt of the season, its crest, the stickers he has found. Each is the pack's own picture pasted on
 * paper, a little crooked, with paste at the corners; a post whose picture has not arrived yet is a bare post (nothing
 * is waited for). One geometry, one material a picture: the street pays a few small draws, and the detail pass lets
 * the far ones go like any small thing. The kiosk wears two of them on its sides.
 */
import * as THREE from 'three'
import type {Level} from '../../rush/level'

export type Boards = {/** the pictures now pasted up, in the order the posts take them */ show(urls: readonly string[]): void; dispose(): void}

// (a bill a child can read from across the road: about a metre tall, its foot above a grown man's head)
const W = 0.92, H = 1.26, Y = 2.75

/** a quad seen from both ways along the street, each face reading the right way round */
function billGeometry(): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry(), w = W / 2, h = H / 2, d = 0.022
  // (the bill lies in the x–y plane: one face looks up the street, +z, the other down it)
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-w, -h, d, w, -h, d, w, h, d, -w, h, d, w, -h, -d, -w, -h, -d, -w, h, -d, w, h, -d]), 3))
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1]), 2))
  g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]); g.computeVertexNormals(); return g
}

/** the picture pasted on a sheet of paper: contained, a little crooked, paste at the corners */
function paste(img: HTMLImageElement, k: number): HTMLCanvasElement {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 352
  const c = cv.getContext('2d')!
  c.fillStyle = '#e9e2d3'; c.fillRect(0, 0, cv.width, cv.height)
  // older paper showing at the edges, and the faint grid of the frame's mesh behind
  c.fillStyle = '#d6cdbb'; c.fillRect(0, 0, cv.width, 10); c.fillRect(0, cv.height - 14, cv.width, 14)
  const pad = 22, bw = cv.width - pad * 2, bh = cv.height - pad * 2, s = Math.min(bw / img.naturalWidth, bh / img.naturalHeight), dw = img.naturalWidth * s, dh = img.naturalHeight * s
  c.save(); c.translate(cv.width / 2, cv.height / 2); c.rotate(((k * 37) % 7 - 3) * 0.012)
  c.fillStyle = '#f6f1e6'; c.fillRect(-dw / 2 - 8, -dh / 2 - 8, dw + 16, dh + 16)
  c.drawImage(img, -dw / 2, -dh / 2, dw, dh)
  c.fillStyle = '#cfc6b2'; for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) { c.beginPath(); c.arc(sx * (dw / 2 + 2), sy * (dh / 2 + 2), 7, 0, Math.PI * 2); c.fill() }
  c.restore()
  return cv
}

export function dressBoards(o: {scene: THREE.Scene; level: Level; lite: boolean}): Boards {
  const {scene, level} = o, half = level.half, zTop = level.bounds.z1, goalZ = level.goal.z
  const group = new THREE.Group(); group.name = 'bills'; scene.add(group)
  const geo = billGeometry(), frameG = new THREE.BoxGeometry(W + 0.07, H + 0.07, 0.03), frameM = new THREE.MeshStandardMaterial({color: '#23262d', roughness: 0.6, metalness: 0.4})
  // the same posts the street lamps stand on (look/dusk.ts): every sixteen metres, the far side eight metres on
  const spots: {x: number; z: number}[] = []
  for (let z = zTop + 4; z > goalZ + 20; z -= 16) for (const s of [-1, 1]) spots.push({x: s * (half + 1.2 + W / 2 + 0.1), z: z + (s > 0 ? 8 : 0)}) // (hung on the pavement side of the post, so the post never crosses the picture)
  const bills = spots.map(p => {
    const fr = new THREE.Mesh(frameG, frameM); fr.position.set(p.x, Y, p.z); fr.visible = false; group.add(fr)
    const m = new THREE.Mesh(geo, frameM); m.position.set(p.x, Y, p.z); m.visible = false; group.add(m)
    return {fr, m}
  })
  // the kiosk's two sides, at a boy's eye as he walks the pavement: this season's shirt on the side he comes to first,
  // the crest on the other (the first two pictures of the order `boardsFor` gives)
  const k = level.hood?.kiosk, kiosk = k ? [1, -1].map(s => { const m = new THREE.Mesh(geo, frameM); m.position.set(k.x, 1.42, k.z + s * 1.37); m.scale.setScalar(0.86); m.visible = false; group.add(m); return m }) : []
  const mats = new Map<string, THREE.MeshStandardMaterial>(), failed = new Set<string>()
  let want: readonly string[] = [], gone = false
  const lay = () => { const ready = want.filter(u => mats.has(u)); bills.forEach((b, i) => { const u = ready.length ? ready[i % ready.length]! : null; b.m.visible = b.fr.visible = !!u; if (u) b.m.material = mats.get(u)! })
    kiosk.forEach((m, i) => { const u = ready.length ? ready[i % ready.length]! : null; m.visible = !!u; if (u) m.material = mats.get(u)! }) }
  function show(urls: readonly string[]) {
    want = urls.filter(u => !failed.has(u))
    want.forEach((u, k) => {
      if (mats.has(u)) return
      const img = new Image(); img.decoding = 'async'
      img.onload = () => { if (gone || mats.has(u)) return
        const tex = new THREE.CanvasTexture(paste(img, k)); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = o.lite ? 2 : 4
        // (paper under a street lamp: it keeps a little of its own light at dusk, so the picture reads from the far kerb)
        mats.set(u, new THREE.MeshStandardMaterial({map: tex, roughness: 0.92, metalness: 0, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.42})); lay() }
      img.onerror = () => { failed.add(u) }
      img.src = u
    })
    lay()
  }
  function dispose() { gone = true; scene.remove(group); geo.dispose(); frameG.dispose(); frameM.dispose(); for (const m of mats.values()) { m.map?.dispose(); m.dispose() } mats.clear() }
  return {show, dispose}
}
