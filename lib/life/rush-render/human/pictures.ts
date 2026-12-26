import * as THREE from 'three'

/**
 * LIFE · the people's pictures that no body's file carries: the face of a sheet (faces.ts) and the strands of the hair (groom.ts).
 * A film asks `picturesHere` before its first frame, so nobody opens it without brows or hair. A picture that never comes keeps nobody waiting.
 */
const coming = new Set<Promise<void>>()
export function pictureOf(url: string, set: (t: THREE.Texture) => void): THREE.Texture {
  let t!: THREE.Texture
  const here = new Promise<void>(ok => { t = new THREE.TextureLoader().load(url, () => ok(), undefined, () => ok()) }).then(() => { coming.delete(here) })
  coming.add(here); set(t); return t
}
export const picturesHere = (wait = 6000): Promise<void> => Promise.race([Promise.all([...coming]).then(() => undefined), new Promise<void>(ok => { setTimeout(ok, wait) })])
