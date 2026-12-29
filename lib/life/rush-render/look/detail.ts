/**
 * LIFE · the hood — small things are drawn only where they can be seen (owner, 28.11.2026: "the game is very heavy").
 *
 * The street is 350 m of dressing: bins, chairs, pots, signs, pipes, crates, hundreds of small meshes with a draw call
 * each. From the far end of it they are a few pixels inside the haze, and in the wet road's mirror they are nothing at
 * all, yet every one was drawn in both, every frame. Here each small mesh is found once and moved off the camera's layer
 * when it is past the distance at which it reads; the mirror keeps only what stands close to the lens.
 * Layers, never `visible`: the game shows and hides its own things, and this must not fight it.
 */
import * as THREE from 'three'

type Item = {o: THREE.Object3D; /** the middle of the thing itself: a mesh built where it stands has its own zero at the world's (a place's sign was measured from there, and was gone up close: 24.12.2026) */ c: THREE.Vector3; r: number; near: boolean; held: boolean}
export type Detail = {
  /** look for small meshes that arrived since the last look */
  scan(): void
  /** from where the lens stands: a share of the list each frame, so no frame pays for all of it */
  update(eye: THREE.Vector3): void
  /** the next look goes over all of them: before a picture that has to be right at once, and when things were given back to the camera */
  again(): void
  /** round the mirror's own draw: `true` before it, `false` after */
  mirror(on: boolean): void
  readonly count: number
}

const FAR = 1 << 1

export function createDetail(scene: THREE.Scene, lite: boolean): Detail {
  const items: Item[] = [], seen = new WeakSet<THREE.Object3D>()
  // how far a thing of one metre's radius is drawn; bigger things proportionally farther
  const REACH = lite ? 44 : 110, MIRROR = lite ? 6 : 30, SMALL = 2.6
  const v = new THREE.Vector3(), sc = new THREE.Vector3(), eyeAt = new THREE.Vector3(1e9, 0, 0)
  let cursor = 0, /** the lens has a place */ looked = false
  function scan() {
    const had = items.length
    scene.traverse(o => {
      const m = o as THREE.Mesh & {isInstancedMesh?: boolean; isSkinnedMesh?: boolean}
      if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || seen.has(o) || !m.geometry) return
      seen.add(o)
      const mat = m.material as THREE.Material | THREE.Material[]
      // what the player steers by, and anything that is light itself, is never dropped
      if ((Array.isArray(mat) ? mat : [mat]).some(k => k?.userData?.dayFixed || k?.blending === THREE.AdditiveBlending || (k as THREE.Material & {fog?: boolean})?.fog === false)) return
      // a stretch of small things merged into one mesh (town.ts extras) says how far it reads: `userData.detail`, in metres of one
      const own = typeof m.userData?.detail === 'number' ? m.userData.detail as number : null
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere()
      const c = m.geometry.boundingSphere?.center.clone() ?? new THREE.Vector3()
      if (own !== null) { items.push({o, c, r: own, near: true, held: false}); return }
      m.getWorldScale(sc)
      const r = (m.geometry.boundingSphere?.radius ?? 9) * Math.max(Math.abs(sc.x), Math.abs(sc.y), Math.abs(sc.z))
      if (!(r > 0) || r > SMALL) return
      items.push({o, c, r: Math.max(0.35, r), near: true, held: false})
    })
    // (what has just come is judged at once: a town's worth of it stood in the picture until its turn came, 1,362 draws where the street has 340; phone gate, 29.12.2026)
    if (looked) for (let i = had; i < items.length; i++) { items[i]!.o.updateWorldMatrix(true, false); judge(items[i]!) }
  }
  const judge = (it: Item) => { const reach = REACH * it.r, near = dist2(it) < reach * reach; if (near !== it.near) { it.near = near; if (near) it.o.layers.enable(0); else it.o.layers.mask = FAR }
    // (somebody else held it back to make it ready, and gave it back to the picture though it is far: it goes out again. A town's worth of it
    // came back so on a slow loading, 1,362 draws; phone gate, 29.12.2026)
    else if (!near && it.o.layers.isEnabled(0)) it.o.layers.mask = FAR }
  /** everything is judged in the next frame, not a part of it */
  const again = () => { eyeAt.set(1e9, 0, 0) }
  const dist2 = (it: Item) => { v.copy(it.c).applyMatrix4(it.o.matrixWorld).sub(eyeAt); v.y = 0; return v.lengthSq() }
  function update(eye: THREE.Vector3) {
    // (the lens jumped: a cut to a place ends on its door, and a hundred and sixty a frame brought it back half a second late)
    const jump = eyeAt.distanceToSquared(eye) > 64; eyeAt.copy(eye); looked = true
    const n = jump ? items.length : Math.min(items.length, 160)
    for (let k = 0; k < n; k++) judge(items[cursor++ % items.length]!)
  }
  function mirror(on: boolean) {
    if (on) { for (const it of items) { if (!it.near) continue; const reach = MIRROR * it.r; if (dist2(it) > reach * reach) { it.held = true; it.o.layers.mask = FAR } } }
    else for (const it of items) if (it.held) { it.held = false; it.o.layers.mask = 1 }
  }
  scan()
  return {scan, update, again, mirror, get count() { return items.length }}
}

/** the meshes under anything marked `userData.noMirror` that do not light (an unlit material, not additive): the wet
 *  road's mirror leaves them out. Rebuilt when the scene's dressing changes. */
export function noMirrorList(scene: THREE.Object3D): THREE.Object3D[] {
  const out: THREE.Object3D[] = [], seen = new Set<THREE.Object3D>()
  scene.traverse(o => {
    if (!o.userData?.noMirror) return
    o.traverse(c => {
      const m = c as THREE.Mesh; if (!m.isMesh || seen.has(c)) return; seen.add(c)
      const mats = Array.isArray(m.material) ? m.material : [m.material]
      if (mats.some(k => !k || (k as THREE.MeshBasicMaterial).isMeshBasicMaterial || k.blending === THREE.AdditiveBlending || (k as THREE.MeshStandardMaterial).emissiveMap)) return
      out.push(c)
    })
  })
  return out
}
