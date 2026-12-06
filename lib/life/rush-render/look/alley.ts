/**
 * LIFE · the open world — THE ALLEY, built (the hybrid trial, round 2: `docs/life/hybrid-trial.md`, plan
 * `hood/places/alley.ts`). The scene is modelled in Blender and its light baked by Cycles
 * (`scripts/life/hybrid/alley-blender.py`): one GLB with two UV sets (the tiling materials on the first, the baked light
 * on the second) and vertex colours, and one lightmap. Here every surface is drawn unlit as its material times the
 * baked light: the warm sun, the cool sky, the leaf shade on the paving, the dark under the balconies and in the
 * doorways are the bake's, so the alley looks rendered at the price of a texture lookup. One draw per material (7).
 *
 * Everything arrives after the street is up (GLTFLoader and ImageBitmapLoader: decoded off the main thread); until then
 * the side street simply ends in the square's open paving. Nothing here allocates per frame.
 */
import * as THREE from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {ALLEY_FILES, LIGHT_SCALE, type AlleyPlan} from '@/lib/life/hood/places/alley'

type Keep = <T extends {dispose(): void}>(x: T) => T
export type AlleyCtx = {scene: THREE.Scene; plan: AlleyPlan; lite: boolean; keep: Keep}
export type AlleyDress = {/** QA probe */ probe(): Record<string, unknown>; dispose(): void}

/** the tiling materials, by the name the Blender script gives them: which texture, how it is cut */
const LOOK: Record<string, {tex: keyof typeof ALLEY_FILES | null; alpha?: boolean; tile?: boolean}> = {
  plaster: {tex: 'plaster', tile: true}, ground: {tex: 'ground', tile: true}, wood: {tex: 'wood', tile: true},
  paint: {tex: null}, cloth: {tex: 'cloth', alpha: true}, leaves: {tex: 'leaves', alpha: true}, bouga: {tex: 'bouga', alpha: true},
}

export function dressAlley(c: AlleyCtx): AlleyDress {
  const {plan, keep} = c
  // a hair over the side street's asphalt, which runs on under it
  const root = new THREE.Group(); root.name = 'alley'; root.position.set(plan.x0, 0.02, plan.z0); c.scene.add(root)
  let gone = false, meshes = 0, tris = 0, ready = 0, light: THREE.Texture | null = null
  const loaded: THREE.Texture[] = []
  const mats = new Map<string, THREE.MeshBasicMaterial>()
  const mat = (name: string) => { let m = mats.get(name); if (m) return m
    const look = LOOK[name] ?? LOOK.paint!
    m = keep(new THREE.MeshBasicMaterial({color: '#ffffff', vertexColors: true, side: THREE.DoubleSide, alphaTest: look.alpha ? 0.5 : 0, lightMap: light, lightMapIntensity: LIGHT_SCALE * Math.PI}))
    m.name = `alley-${name}`; mats.set(name, m); return m }
  const bitmap = (src: string, done: (t: THREE.Texture) => void) => {
    const l = new THREE.ImageBitmapLoader(); l.setOptions({imageOrientation: 'none', premultiplyAlpha: 'none'})   // glTF's UVs start at the top-left: the picture is not turned
    l.load(src, bmp => { if (gone) { (bmp as ImageBitmap).close?.(); return } const t = new THREE.Texture(bmp as unknown as HTMLImageElement); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = c.lite ? 2 : 4; t.needsUpdate = true; loaded.push(keep(t)); done(t); ready++ }, undefined, () => { ready++ })
  }
  // the baked light (stored sRGB-encoded at 1/LIGHT_SCALE): on every material, on the second UV set. three's unlit
  // material divides a lightmap by pi (it is read as irradiance), so the intensity carries pi back
  bitmap(ALLEY_FILES.light, t => { t.channel = 1; light = t; for (const m of mats.values()) { m.lightMap = t; m.needsUpdate = true } })
  for (const [name, look] of Object.entries(LOOK)) { const key = look.tex; if (key) bitmap(ALLEY_FILES[key], t => { if (look.tile) t.wrapS = t.wrapT = THREE.RepeatWrapping; const m = mat(name); m.map = t; m.needsUpdate = true }) }
  new GLTFLoader().load(ALLEY_FILES.glb, gltf => {
    if (gone) return
    gltf.scene.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh) return
      const was = Array.isArray(m.material) ? m.material : [m.material], name = was[0]?.name ?? 'paint'
      was.forEach(x => x.dispose()); m.material = mat(name)
      keep(m.geometry); m.castShadow = false; m.receiveShadow = false
      meshes++; tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position!.count) / 3 })
    root.add(gltf.scene); ready++
  }, undefined, () => { ready++ })
  const texMB = () => loaded.reduce((t, x) => { const im = x.image as {width?: number; height?: number} | null; return t + (im?.width ?? 0) * (im?.height ?? 0) * 4 * 1.333 / 1048576 }, 0)
  const want = Object.values(LOOK).filter(l => l.tex).length + 2
  return {
    probe: () => { const b = new THREE.Box3().setFromObject(root); const m0 = [...mats.values()][0]; return {ready: ready >= want, meshes, tris: Math.round(tris), texMB: Math.round(texMB() * 10) / 10, box: [b.min.toArray().map(Math.round), b.max.toArray().map(Math.round)], inScene: !!root.parent, vis: root.visible, layers: root.children[0]?.children[0]?.layers.mask ?? null, mat: m0 ? {map: !!m0.map, lm: !!m0.lightMap, t: m0.transparent, at: m0.alphaTest} : null} },
    dispose: () => { gone = true; c.scene.remove(root) },
  }
}
