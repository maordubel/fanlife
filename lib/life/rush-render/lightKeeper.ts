/**
 * LIFE · the picture — THE LIGHT KEEPER (owner, 16.12.2026: "the walk must be smooth, smooth, smooth"). In three.js the
 * NUMBER of lights a frame sees is part of every material's program: when a lamp, a flat's lights or a flare is hidden
 * with `visible = false` (or its room group is), every lit material in the street is compiled again, on the main thread,
 * in the middle of the walk. Measured (16.12.2026, Hapoel, phone quality): a third of the walk's CPU was shader compiling
 * (`getProgramInfoLog`, `shaderSource`, `replaceLightNums`), 333 objects compiled after the boot card.
 *
 * So the count never changes. Every point and spot light is moved to the scene's root where it stands (its room's group
 * may be hidden, the light is not), and its `visible` becomes a switch on its brightness: off is intensity 0, still counted.
 * A light whose old parent is hidden, or no longer in the scene, is dark the same way. The game's own code keeps writing
 * `visible` and `intensity` as before; nothing else changes.
 */
import * as THREE from 'three'

type Kept = {light: THREE.Light; home: THREE.Object3D | null; on: boolean; raw: number}

export function createLightKeeper(scene: THREE.Scene) {
  const kept: Kept[] = []
  const known = new WeakSet<THREE.Light>()
  const inScene = (o: THREE.Object3D | null): boolean => { let p: THREE.Object3D | null = o; while (p) { if (!p.visible) return false; if (p === scene) return true; p = p.parent } return false }

  /** take every point and spot light that is not kept yet (call after content is built or arrives) */
  function adopt(): number {
    const found: THREE.Light[] = []
    scene.traverse(o => { const l = o as THREE.Light; if ((l as THREE.PointLight).isPointLight || (l as THREE.SpotLight).isSpotLight) if (!known.has(l)) found.push(l) })
    for (const light of found) {
      known.add(light)
      const home = light.parent && light.parent !== scene ? light.parent : null
      if (home) { home.updateWorldMatrix(true, false); scene.attach(light) }
      const k: Kept = {light, home, on: light.visible, raw: light.intensity}
      // `visible` is a switch on the brightness; `intensity` is the brightness he asked for
      Object.defineProperty(light, 'visible', {configurable: true, get: () => true, set: (v: boolean) => { k.on = v }})
      Object.defineProperty(light, 'intensity', {configurable: true, get: () => (k.on && (k.home === null || inScene(k.home)) ? k.raw : 0), set: (v: number) => { k.raw = v }})
      kept.push(k)
    }
    return found.length
  }
  return {adopt, count: () => kept.length}
}
