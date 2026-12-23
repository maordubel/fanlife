/**
 * LIFE · what a phone's frame leaves out that nobody can see (owner's budget, 22.12.2026: under 500 draws and 600k
 * triangles at 390×844). Two culls, both by the camera's layer (never `visible`, never a zero-scale matrix), both put
 * back the moment the thing could be seen again:
 *
 *  · THE FLAT THROUGH ITS DOOR (`homePortal`): while he is out in the street the flat is seen only through its open
 *    doorway, so a piece of it whose bounds are outside the pyramid from the lens through the doorway is not drawn. In
 *    the flat, in a film, or in the doorway itself, every piece is drawn.
 *  · SMALL THINGS FAR OFF (`rootFar`): the places' loose pieces stood straight in the scene (a stall's crates, a kiosk's
 *    boards, a bush, a sign: hundreds along a route of kilometres) leave the lens where they are a speck (`farReach`:
 *    about a quarter of a degree); a place's batches the same, by their
 *    instances' bounds. A skinned body, the people's own batches, a gameplay marker (`keepsFar`: `keepFar`, `dayFixed`,
 *    `fog: false`) and anything drawn on top (`renderOrder`, no depth test) are never touched. Past the fog's full colour (`hazeOf`) a loose piece of any size leaves as well: there it
 *    is the haze's colour and nothing else.
 */
import * as THREE from 'three'

const ON = 1
/** a loose piece leaves a phone's lens only where it is a speck: under FAR_ANGLE radians of radius (about a quarter of a
 *  degree: two or three pixels on a phone held upright), and never nearer than FAR_FROM metres. The review of #898 saw a
 *  stall's crate and a passer-by 95 m off cut while they read plainly in the picture; at this angle they stay */
export const FAR_FROM = 64
export const FAR_R = 4
export const FAR_ANGLE = 0.004
export const farReach = (r: number) => Math.max(FAR_FROM + 16 * Math.min(r, FAR_R), r / FAR_ANGLE)
/** the same for a bigger piece (a place's room shell, a stall's awning), and past the fog's full colour (`hazeOf`) anything */
export const bigReach = (r: number, haze: number) => Math.min(haze, farReach(r))

const sphereOf = (m: THREE.Mesh, out: THREE.Sphere): THREE.Sphere | null => {
  const g = m.geometry; if (!g) return null
  if (!g.boundingSphere) g.computeBoundingSphere()
  const b = g.boundingSphere; if (!b || !Number.isFinite(b.radius)) return null
  return out.copy(b).applyMatrix4(m.matrixWorld)
}

/** the doorway of the flat, in the street's metres: the facade is the plane x = wallX, the flat lies at x < wallX */
export type Doorway = {wallX: number; z0: number; z1: number; y0: number; y1: number}

export function homePortal(group: THREE.Object3D, door: Doorway): {update(eye: THREE.Vector3, open: boolean, shut?: boolean): number; culled(): number} {
  const cut = new Set<THREE.Object3D>(), planes = [0, 1, 2, 3].map(() => new THREE.Plane()), s = new THREE.Sphere()
  const m = 0.15, A = new THREE.Vector3(door.wallX, door.y0 - m, door.z0 - m), B = new THREE.Vector3(door.wallX, door.y0 - m, door.z1 + m)
  const C = new THREE.Vector3(door.wallX, door.y1 + m, door.z1 + m), D = new THREE.Vector3(door.wallX, door.y1 + m, door.z0 - m)
  const mid = new THREE.Vector3(door.wallX - 1, (door.y0 + door.y1) / 2, (door.z0 + door.z1) / 2)
  const restore = () => { for (const o of cut) o.layers.mask = ON; cut.clear() }
  return {
    culled: () => cut.size,
    /** `open`: every piece is drawn (he is in the flat or in its doorway, or a film looks in); `shut`: the door is closed, so
     *  nothing behind the facade is; through an open door a piece too small to tell from there is left out too */
    update(eye, open, shut = false) {
      if (open || eye.x <= door.wallX + 0.05) { restore(); return 0 }
      const ring = [A, B, C, D]
      for (let i = 0; i < 4; i++) { const p = planes[i]!.setFromCoplanarPoints(eye, ring[i]!, ring[(i + 1) % 4]!); if (p.distanceToPoint(mid) < 0) p.negate() }
      group.updateMatrixWorld()
      group.traverse(o => {
        const me = o as THREE.Mesh
        if (!me.isMesh || (me.layers.mask !== ON && !cut.has(me))) return
        const b = sphereOf(me, s)
        // what touches the facade (a frame, the threshold) is the street's to show; the rest only through the doorway
        let seen = !b || b.center.x + b.radius > door.wallX - 0.3
        if (!seen && !shut && b!.radius > 0.03 * eye.distanceTo(b!.center)) { seen = true; for (const p of planes) if (p.distanceToPoint(b!.center) < -b!.radius) { seen = false; break } }
        if (seen) { if (cut.delete(me)) me.layers.mask = ON }
        else if (!cut.has(me)) { cut.add(me); me.layers.mask = 0 }
      })
      return cut.size
    },
  }
}

/** where the scene's fog has the whole colour (a FogExp2 at 99.7 %, a linear fog at its far end): past it a thing of any
 *  size is the haze and nothing else */
export const hazeOf = (fog: THREE.Fog | THREE.FogExp2 | null | undefined): number =>
  !fog ? Infinity : (fog as THREE.FogExp2).isFogExp2 ? 2.4 / Math.max(1e-6, (fog as THREE.FogExp2).density) : (fog as THREE.Fog).far

/**
 * What the player steers by is never cut, however far: a marker (`userData.keepFar` on it, or `dayFixed` on it or its
 * material: the beacon, the halo, the arrow, a pickup, a ring), anything the fog does not touch (`fog: false`: it is
 * meant to be seen through the haze), and anything drawn on top (`renderOrder`, no depth test).
 */
export function keepsFar(o: THREE.Mesh): boolean {
  if (o.userData.keepFar || o.userData.dayFixed || o.renderOrder !== 0) return true
  const mats = ([] as THREE.Material[]).concat(o.material ?? [])
  return mats.some(m => m.userData?.dayFixed || (m as THREE.MeshBasicMaterial).fog === false || !m.depthTest)
}

export function rootFar(scene: THREE.Object3D): {update(eye: THREE.Vector3): number; culled(): number} {
  const cut = new Set<THREE.Object3D>(), s = new THREE.Sphere()
  return {
    culled: () => cut.size,
    update(eye) {
      for (const o of scene.children) {
        const me = o as THREE.Mesh
        const im = me as unknown as THREE.InstancedMesh
        if (!me.isMesh || (me as unknown as THREE.SkinnedMesh).isSkinnedMesh || (im.isInstancedMesh && (im.count === 0 || me.name.startsWith('people-')))) continue
        if (me.layers.mask !== ON && !cut.has(me)) continue
        if (keepsFar(me)) { if (cut.delete(me)) me.layers.mask = ON; continue }
        // a batch's bounds are its instances' as they stand now (measured again each pass: one that moves is never left behind)
        const b = im.isInstancedMesh ? (im.computeBoundingSphere(), im.boundingSphere ? s.copy(im.boundingSphere).applyMatrix4(im.matrixWorld) : null) : sphereOf(me, s)
        const gap = b ? b.center.distanceTo(eye) - b.radius : 0
        const far = !!b && Number.isFinite(b.radius) && gap > (b.radius <= FAR_R ? farReach(b.radius) : bigReach(b.radius, hazeOf((scene as THREE.Scene).fog)))
        if (!far) { if (cut.delete(me)) me.layers.mask = ON }
        else if (!cut.has(me)) { cut.add(me); me.layers.mask = 0 }
      }
      // a piece taken out of the scene is not ours to hold
      for (const o of cut) if (o.parent !== scene) { o.layers.mask = ON; cut.delete(o) }
      return cut.size
    },
  }
}
