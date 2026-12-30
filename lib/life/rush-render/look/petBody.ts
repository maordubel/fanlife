/**
 * LIFE · the real bodies of the family's dog and cat (public/life/pets, built by scripts/life/pets): one skinned mesh and
 * one material each, with their own movements in the file. Two versions: the full one for the room he stands in, a light
 * one (a fifth of the triangles, half the texture) from further away and for the dogs of the street, in other coats.
 * Nothing here is asked for until somebody is near enough to see it; a file that never comes leaves the drawn animal.
 */
import * as THREE from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import {loadForDevice} from './packed'
import {clone} from 'three/examples/jsm/utils/SkeletonUtils.js'
import type {Coat} from '@/lib/life/hood/pets'

export const PET_FILES = ['dubel', 'dubel-lod1', 'tul', 'tul-lod1', 'shahor', 'shahor-lod1'] as const
export type PetFile = (typeof PET_FILES)[number]
export const DOG_CLIPS = ['idle', 'look', 'walk', 'trot', 'sit', 'lie-down', 'lying', 'yawn', 'wag'] as const
/** the labrador on his round (look/stroll.ts): he never lies down there */
export const LAB_CLIPS = ['idle', 'look', 'walk', 'trot', 'sit', 'wag'] as const
export const CAT_CLIPS = ['idle', 'walk', 'sit', 'asleep'] as const
/** metres the ground runs under one turn of each gait (scripts/life/pets/clips.py): his paws stay where they land */
export const STRIDE = {dog: {walk: 0.66, trot: 0.9}, cat: {walk: 0.34, trot: 0.34}} as const

type Keep = <T extends {dispose(): void}>(x: T) => T
export type PetSource = {scene: THREE.Object3D; clips: THREE.AnimationClip[]}
const CACHE = new Map<PetFile, Promise<PetSource | null>>()
let loader: GLTFLoader | null = null
const fetchPet = (id: PetFile): Promise<PetSource | null> => typeof window === 'undefined' ? Promise.resolve(null)
  : loadForDevice(loader ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), `/life/pets/${id}.glb`).then(g => ({scene: g.scene, clips: g.animations})).catch(() => null)
let LOAD = fetchPet
/** test seam: lets a test hand in its own animals */
export function setPetLoader(l: ((id: PetFile) => Promise<PetSource | null>) | null) { CACHE.clear(); LOAD = l ?? fetchPet }
export function loadPet(id: PetFile) { let p = CACHE.get(id); if (!p) { p = LOAD(id); CACHE.set(id, p) } return p }

/** short fur: the light catches the tips of the hair along the edge of the body. A coat of another animal: the brown takes
 *  `base`, the white takes `patch`, and the light and dark of the painted hair stay. */
export function furMaterial(from: THREE.MeshStandardMaterial, coat?: Coat): THREE.MeshStandardMaterial {
  const m = from.clone(); m.envMapIntensity = 0.4; if (m.map) m.map.anisotropy = 4
  const base = {value: new THREE.Color(coat?.base ?? '#fff')}, patch = {value: new THREE.Color(coat?.patch ?? '#fff')}
  m.onBeforeCompile = s => {
    s.uniforms.uBase = base; s.uniforms.uPatch = patch
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uBase, uPatch;')
    if (coat) s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 c = diffuseColor.rgb; float hi = max(c.r, max(c.g, c.b)), sat = 1. - min(c.r, min(c.g, c.b)) / max(hi, .001);
        float brown = smoothstep(.34, .62, sat) * smoothstep(.03, .08, hi), white = (1. - brown) * smoothstep(.16, .42, hi);
        diffuseColor.rgb = mix(mix(c, uPatch * clamp(hi / .82, .3, 1.15), white), uBase * clamp(hi / .36, .35, 1.6), brown); }`)
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{ float rim = 1. - abs(dot(normalize(normal), normalize(vViewPosition)));
        outgoingLight += (reflectedLight.indirectDiffuse * .9 + reflectedLight.directDiffuse * .35) * rim * rim * rim * (1. - metalnessFactor); }\n#include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => coat ? 'pet-fur-coat' : 'pet-fur'
  return m
}

export type PetBody = {group: THREE.Object3D; mesh: THREE.SkinnedMesh; mixer: THREE.AnimationMixer; act: Record<string, THREE.AnimationAction>}
/** one animal of its own from a loaded file: its skeleton, its material, every clip ready at weight 0 */
export function standPet(src: PetSource, keep: Keep, coat?: Coat, shadow = true): PetBody | null {
  const group = clone(src.scene); let mesh: THREE.SkinnedMesh | null = null
  group.traverse(o => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) mesh = o as THREE.SkinnedMesh })
  const body = mesh as THREE.SkinnedMesh | null; if (!body) return null
  body.material = keep(furMaterial(body.material as THREE.MeshStandardMaterial, coat)); body.castShadow = shadow; body.receiveShadow = true; body.frustumCulled = false
  keep(body.skeleton)
  const mixer = new THREE.AnimationMixer(group), act: PetBody['act'] = {}
  for (const c of src.clips) {
    const wag = c.name === 'wag', a = wag ? mixer.clipAction(THREE.AnimationUtils.makeClipAdditive(c.clone()), undefined, THREE.AdditiveAnimationBlendMode) : mixer.clipAction(c)
    if (c.name === 'lie-down') { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true }
    a.setEffectiveWeight(0).play(); act[c.name] = a
  }
  keep({dispose: () => { mixer.stopAllAction(); mixer.uncacheRoot(group) }})
  return {group, mesh: body, mixer, act}
}

const shape = (b: PetBody, name: string, v: number) => { const i = b.mesh.morphTargetDictionary?.[name]; if (i !== undefined && b.mesh.morphTargetInfluences) b.mesh.morphTargetInfluences[i] = v }
const ease = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

/** what the player of the clips remembers between frames */
export type PetPlay = {now: string; phase: number; down: number; next: number; blink: number; yawn: number; wag: number}
export const newPlay = (now: string): PetPlay => ({now, phase: 0, down: now === 'lying' ? 1 : 0, next: 14, blink: 3, yawn: -1, wag: 0})

/**
 * One frame of an animal. `want` is what it does (a clip's name; 'lying' goes through 'lie-down', both ways), `metres` how
 * far it went this frame: the gaits are turned by the ground, not by the clock, so a paw never slides.
 */
export function playPet(b: PetBody, p: PetPlay, kind: 'dog' | 'cat', want: string, metres: number, dt: number, wag = 0) {
  const has = (n: string) => !!b.act[n], lies = has('lie-down')
  if (lies) p.down = Math.min(1, Math.max(0, p.down + (want === 'lying' ? dt / 1.4 : -dt / 0.9)))
  let clip = lies && p.down > 0 && (p.down < 1 || want !== 'lying') ? 'lie-down' : want
  if (clip === 'lying' && has('yawn')) { p.next -= dt; if (p.next < 0) { p.yawn = 0; p.next = 24 + (p.phase * 97) % 17 }
    if (p.yawn >= 0) { p.yawn += dt; clip = 'yawn'; if (p.yawn > 2.6) { p.yawn = -1; clip = 'lying' } } } else p.yawn = -1
  if (!has(clip)) clip = has('idle') ? 'idle' : Object.keys(b.act)[0]!
  // the way in and out of lying starts exactly where the pose before it ends: no blend is needed there
  const quick = clip === 'lie-down' || p.now === 'lie-down' || clip === 'yawn' || p.now === 'yawn'
  p.now = clip; p.phase += metres / STRIDE[kind][clip === 'trot' ? 'trot' : 'walk']
  let sum = 0
  for (const n in b.act) { if (n === 'wag') continue; const a = b.act[n]!, to = n === clip ? 1 : 0, w = a.getEffectiveWeight(), v = Math.abs(to - w) < 0.004 ? to : w + (to - w) * Math.min(1, dt * (quick ? 22 : clip === 'sit' || clip === 'asleep' ? 5 : 9)); a.setEffectiveWeight(v); sum += v }
  if (sum <= 0.001) b.act[clip]!.setEffectiveWeight(1)
  for (const n of ['walk', 'trot']) if (b.act[n]) { b.act[n]!.timeScale = 0; b.act[n]!.time = (((p.phase % 1) + 1) % 1) * b.act[n]!.getClip().duration }
  if (b.act['lie-down']) { b.act['lie-down']!.paused = false; b.act['lie-down']!.enabled = true; b.act['lie-down']!.timeScale = 0; b.act['lie-down']!.time = p.down * b.act['lie-down']!.getClip().duration }
  if (b.act.yawn) { b.act.yawn!.timeScale = 0; b.act.yawn!.time = Math.max(0, p.yawn) }
  p.wag += (wag - p.wag) * Math.min(1, dt * 4); b.act.wag?.setEffectiveWeight(p.wag)
  b.mixer.update(dt)
  // the shapes that go with the clips: the lying body, the shut eyes, the wide yawn
  const w = (n: string) => b.act[n]?.getEffectiveWeight() ?? 0, all = Math.max(0.001, sum), y = p.yawn < 0 ? 0 : ease(0, 0.78, p.yawn) * (1 - ease(1.61, 2.21, p.yawn))
  p.blink -= dt; if (p.blink < -0.14) p.blink = 2.6 + (p.phase * 31 + p.next * 7) % 3
  shape(b, 'folded', Math.min(1, (w('lying') + w('yawn') + w('lie-down') * ease(0.55, 0.95, p.down)) / all))
  // sitting, the hind leg folds: his thigh is given back what the running body does without
  shape(b, 'seated', Math.min(1, w('sit') / all))
  shape(b, 'yawn', y * w('yawn') / all); shape(b, 'shut', Math.max(p.blink < 0 ? 1 : 0, y))
}
