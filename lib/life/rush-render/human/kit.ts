/**
 * LIFE · the human kit — the skinned people the asset pipeline builds (docs/life/ASSETS-PIPELINE.md): nine MakeHuman
 * characters on one skeleton, one file of clips. Loaded once for the whole app (the GLBs, their textures and clips are
 * shared by every stage and never disposed per stage); a stage clones a character per person (`human.ts`).
 * Geometry is meshopt-compressed: the decoder is three's own module (wasm inside the script, nothing copied to public/).
 */
import * as THREE from 'three'
import {batyaCurls} from './batyaCurls'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import {markRelief, onPhone} from '../look/diet'
import {loadForDevice} from '../look/packed'
import {mendSeams} from './seams'
import {easeCloth} from './cloth'
import {wholeLegs} from './shins'
import {EYE_LIFT, lift, shadeSkin, shadeTeeth, TEETH_LIFT} from './skin'

export const CAST = ['boy', 'girl', 'teen', 'father', 'father_heavy', 'mother', 'mother_heavy', 'grandfather', 'grandmother'] as const
export type CastId = typeof CAST[number]
/** what a phone downloads: four bodies and the clips, under 7 MB (the clips grew to 37 in the second asset round, so the
 *  grandfather left the phone's set: his grey head is the father's there; the far crowd still has his light body). A full
 *  machine takes all nine. */
export const CAST_LITE: readonly CastId[] = ['boy', 'father', 'mother', 'teen']
/** who stands in for a character that is not loaded (the lite set covers every one) */
export const STAND_IN: Record<CastId, CastId> = {boy: 'boy', girl: 'boy', teen: 'teen', father: 'father', father_heavy: 'father', mother: 'mother', mother_heavy: 'mother', grandfather: 'father', grandmother: 'mother'}
/** the bodies that wear a skirt (scripts/life/assets/cast.json: only the girl, `toigo_skirt_with_lace_ruffle`); the stand-in
 *  figure draws a skirt only on these, so nobody changes clothes when the skinned body takes over from it */
export const SKIRTED: readonly CastId[] = ['girl']
/** the body a person is actually drawn on: his own, or on a phone the lite set's stand-in for it */
export const drawnBody = (cast: CastId, lite: boolean): CastId => !lite || CAST_LITE.includes(cast) ? cast : STAND_IN[cast]
export const ASSET_BASE = '/life/assets/'

const FINGER = /^(thumb|index|middle|ring|pinky)_/
const LEFT_ARM = /^(clavicle|upperarm|lowerarm|hand|thumb|index|middle|ring|pinky).*_l\./
export type Layer = 'full' | 'lo' | 'up' | 'arms'
/** the legs and the trunk under the ribs carry the walk; the chest, arms, neck and head carry what he says */
/** a hand that goes to somebody leaves the head to whoever he is looking at */
const HEAD = /^(neck_01|head|eye_)/
const LOWER = /^(Root|pelvis|spine_01|spine_02|thigh_|calf_|foot_|ball_)/
export type CharAsset = {
  /** a body of the nine, or a dressed look's asset (`look-…`) */
  id: CastId | LookAsset; /** a dressed look: what it wears by default, and whose it is */ look?: LookRow
  /** the desk's high tier (`<id>-hi.glb`, scripts/life/blender/characters): the same skeleton, morphs and names, a subdivided
   *  surface, realistic eyes and a baked PBR skin (normal, occlusion, roughness, thickness) */
  hi?: boolean; scene: THREE.Object3D; height: number; hip: number; k: number; bytes: number
  clip(name: string, layer: Layer): THREE.AnimationClip | null
  /** a captured gait's stride for this body (metres per loop) and its loop's length, once that gait has arrived */
  gait(name: string): {len: number; dur: number} | null
  /** one stride of the captured walk and run, in this body's metres */
  stride: {walk: number; run: number; walkT: number; runT: number}
}
type ClipSet = {clips: Map<string, THREE.AnimationClip>; hip: number; stride: {walk: number; run: number}; bytes: number
  /** the stride of every captured gait, walk and run included (metres per loop at the clips' hip height, and seconds) */
  gaits: Map<string, {len: number; dur: number}>}
/**
 * A LOOK (docs/life/ASSETS-PIPELINE.md, `scripts/life/assets/looks.json`): a face, hair and the clothes of a decade on the
 * same skeleton, so every clip plays. `canon` looks are THE WORKER's own people and dress only that club; `universal`
 * looks are the archetypes for every club. A look keeps its own colours: the club's colour is not painted over it.
 */
export type LookAsset = `look-${string}`
export type LookRow = {rig?: CastId; id: string; asset: LookAsset; family: 'canon' | 'universal'; club: string | null; role: string; age: number; decade: string; bytes: number; wear: string[]; optional: string[]}
type Manifest = {assets: {id: string; bytes: number; height?: number; hipHeight?: number}[]; looks?: {index?: LookRow[]}
  /** the bodies that have a high tier (`cast/<id>-hi.glb`): a desk loads it for the player and the people with a name */
  hi?: {ids?: string[]}}

let LOADER: GLTFLoader | null = null
const loader = () => (LOADER ??= new GLTFLoader().setMeshoptDecoder(MeshoptDecoder))
let MANIFEST: Promise<Manifest> | null = null, MANIFEST_IN = false
let CLIPS: Promise<ClipSet> | null = null, CLIPS_IN = false
/** a fresh try of a file: three's FileLoader joins a pending request for the same URL, so a stalled download is only
 *  really asked for again under another URL (`?try=n`) */
const TRIES = new Map<string, number>()
const tried = (url: string) => { const n = TRIES.get(url); return n ? `${url}?try=${n}` : url }
const bump = (url: string) => TRIES.set(url, (TRIES.get(url) ?? 0) + 1)
const CHARS = new Map<string, Promise<CharAsset>>()
const READY = new Map<string, CharAsset>()
let FAILED = false

// a failed manifest or clip set is asked for again next time (never a rejection kept for ever)
const manifest = () => (MANIFEST ??= fetch(tried(ASSET_BASE + 'manifest.json')).then(r => { if (!r.ok) throw new Error('manifest'); return r.json() as Promise<Manifest> }).then(m => { MANIFEST_IN = true; return m }, e => { MANIFEST = null; throw e }))

function loadClips(): Promise<ClipSet> {
  if (CLIPS) return CLIPS
  const p: Promise<ClipSet> = Promise.all([loader().loadAsync(tried(ASSET_BASE + 'clips/clips.glb')), manifest()]).then(([g, m]) => {
    for (const a of g.animations) mendSeams(a) // (before the stride is measured: the bad frame was in it)
    const clips = new Map(g.animations.map(a => [a.name, a] as const))
    const hip = m.assets.find(a => a.id === 'clips')?.hipHeight ?? 0.95
    const walk = clips.get('walk'), run = clips.get('run')
    const cs: ClipSet = {clips, hip, bytes: m.assets.find(a => a.id === 'clips')?.bytes ?? 0, stride: {walk: walk ? strideRolled(g.scene, walk) : 1.4, run: run ? strideRolled(g.scene, run) : 2.6}, gaits: new Map()}
    if (walk) cs.gaits.set('walk', {len: cs.stride.walk, dur: walk.duration}); if (run) cs.gaits.set('run', {len: cs.stride.run, dur: run.duration})
    void loadUal(cs)
    CLIPS_IN = true
    return cs
  })
  // a failed clip set is asked for again next time
  CLIPS = p; p.catch(() => { if (CLIPS === p) CLIPS = null })
  return p
}

/** how far the body travels in one turn of a stride played in place. A real foot rolls, heel then sole then toe, so the ground goes by at the pace of
 *  whichever part of either foot is down (its ankle or its ball, each against its own lowest) */
function strideRolled(scene: THREE.Object3D, clip: THREE.AnimationClip): number {
  const mixer = new THREE.AnimationMixer(scene), act = mixer.clipAction(clip); act.play()
  const N = 60, parts = ['foot_l', 'ball_l', 'foot_r', 'ball_r'].map(n => scene.getObjectByName(n)), at: THREE.Vector3[][] = parts.map(() => [])
  for (let i = 0; i <= N; i++) { act.time = clip.duration * Math.min(0.9999, i / N); mixer.update(0); scene.updateMatrixWorld(true); parts.forEach((p, k) => { if (p) at[k]!.push(p.getWorldPosition(new THREE.Vector3())) }) }
  mixer.stopAllAction(); mixer.uncacheRoot(scene)
  const pace: number[] = []
  for (const pts of at) { const low = Math.min(...pts.map(p => p.y)); for (let i = 0; i < pts.length - 1; i++) if (pts[i]!.y < low + 0.012 && pts[i + 1]!.y < low + 0.012) pace.push(pts[i]!.z - pts[i + 1]!.z) }
  // (the middle one: a heel just landing and a toe just leaving are not yet, or no longer, still)
  pace.sort((a, b) => a - b)
  return pace.length > 4 && pace[pace.length >> 1]! > 0 ? pace[pace.length >> 1]! * N : 1.9
}

/** the Universal Animation Library's walks, jog and everyday actions (Quaternius, CC0), retargeted onto LIFE's skeleton
 *  (`scripts/life/assets/ual-retarget.mjs`): never waited for. They join the clip set when they arrive, and a body that
 *  asked for one walks LIFE's own stride until then. */
export const UAL_GAITS = ['ual_walk', 'ual_walk_formal'] as const
/** the player's own steps, captured from real people (CMU; `scripts/life/assets/cmu-retarget.mjs`) */
export const CMU_GAITS = ['cmu_stride', 'cmu_run'] as const
const GAITS: readonly string[] = [...UAL_GAITS, ...CMU_GAITS]
function loadUal(cs: ClipSet): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve()
  return Promise.all(['clips/cmu.glb', 'clips/ual.glb'].map(f => loader().loadAsync(ASSET_BASE + f).then(g => {
    for (const a of g.animations) { mendSeams(a); cs.clips.set(a.name, a); if (GAITS.includes(a.name)) cs.gaits.set(a.name, {len: strideRolled(g.scene, a), dur: a.duration}) }
  }).catch(() => { /* a body walks its own stride */ }))).then(() => undefined)
}

/** skin that is alive at dusk, eyes that are wet, teeth that are not black: once per character, shared by every clone */
/** the optional pieces inside a body (manifest `accessories`): hidden on load; a person shows the ones he wears (`human.ts`) */
export const isAccessory = (name: string) => name.startsWith('Acc_') || name === 'Hair2' || name === 'Hair_hat'

function dress(scene: THREE.Object3D, hi = false): void {
  const seen = new Set<THREE.Material>()
  scene.traverse(o => {
    if (isAccessory(o.name) || (o.userData as {accessory?: string}).accessory) o.visible = false
    const m = o as THREE.Mesh; if (!m.isMesh) return
    m.frustumCulled = false; m.castShadow = true; m.receiveShadow = false
    const mats = Array.isArray(m.material) ? m.material : [m.material]
    for (const mat of mats as THREE.MeshStandardMaterial[]) {
      if (seen.has(mat)) continue
      seen.add(mat)
      markRelief(mat)
      const n = mat.name
      // skin is lit, never lighting (human/skin.ts): no self-glow, a warm wrap at the terminator instead
      // the high tier's skin carries its own roughness, occlusion and thickness (hi_tier.py): keep them, and let light pass
      if (n === 'skin' && hi && mat.roughnessMap) { mat.roughness = 1; mat.metalness = 0; mat.envMapIntensity = 1.1; shadeSkin(mat, false, true) }
      else if (n === 'skin') { mat.roughness = 0.6; mat.envMapIntensity = 1.1; shadeSkin(mat) }
      else if (n.endsWith('_eyes')) { mat.roughness = 0.08; mat.envMapIntensity = 1.6; mat.emissiveMap = mat.map; lift(mat, EYE_LIFT, '#ffffff') }
      else if (n.endsWith('_teeth')) { mat.emissiveMap = mat.map; lift(mat, TEETH_LIFT, '#fff2e6'); mat.roughness = 0.35; shadeTeeth(mat) }
      // a look's hair material is named plain `hair`: the same cut-out and both faces, or its cards draw as solid sheets
      else if (n.endsWith('_hair') || n === 'hair') { mat.roughness = 0.62; mat.emissiveMap = null; lift(mat, 0, '#000000'); mat.alphaTest = 0.4; mat.side = THREE.DoubleSide
        // on the high tier a card's edge is softened by the multisampled coverage, not cut at one threshold
        if (hi) { mat.alphaToCoverage = !onPhone(); mat.alphaTest = 0.25 } }
      // a moustache and a beard are hair: cut out at the same threshold, both faces, never a solid black plate
      else if (n === 'acc_moustache' || n === 'acc_beard') { mat.alphaTest = 0.4; mat.transparent = false; mat.depthWrite = true; mat.side = THREE.DoubleSide; mat.roughness = 0.7 }
      else if (n === 'tint_top' || n.includes('_clothes')) { mat.emissiveMap = mat.map; lift(mat, 0.05, '#ffffff') }
      if (mat.map) mat.map.anisotropy = 4
    }
  })
}

export function loadChar(id: CastId, hi = false): Promise<CharAsset> { return hi ? loadHi(id) : loadBody(id, false) }
const HIS = new Map<string, Promise<CharAsset>>()
/** a load that failed leaves its cache, so the next ask fetches again */
const forgetOnFail = (cache: Map<string, Promise<CharAsset>>, id: string, p: Promise<CharAsset>) => { p.catch(() => { if (cache.get(id) === p) cache.delete(id) }); return p }
/** does this body have a high tier? (the manifest's `hi.ids`; false when the manifest cannot be read) */
export const hasHi = (id: string): Promise<boolean> => manifest().then(m => !!m.hi?.ids?.includes(id), () => false)
/** the desk's high tier of a body or a look, or the shipped body when it has none (never a phone: the caller asks only on a desk) */
function loadHi(id: CastId | LookAsset, look?: LookRow): Promise<CharAsset> {
  let p = HIS.get(id)
  if (!p) { p = manifest().then(m => !!m.hi?.ids?.includes(id), () => { HIS.delete(id); return false }).then(y => y ? loadBody(id, false, look, true) : loadBody(id, false, look)); HIS.set(id, p); forgetOnFail(HIS, id, p) }
  return p
}
const LODS = new Map<string, Promise<CharAsset>>()
/** the far body (`cast/<id>-lod1.glb`: the same skeleton and clips, one ~4k-triangle mesh, the tint regions in COLOR_0) */
export function loadLod(id: CastId): Promise<CharAsset> { return loadBody(id, true) }
/** the light body of a cast body or a dressed look (`<id>-lod1.glb`): what the troupe draws between LOD_BODY and the skinned tier's edge */
export function loadLodBody(id: CastId | LookAsset): Promise<CharAsset> { return loadBody(id, true) }

/** the looks the pipeline built, as the manifest lists them (empty when it lists none) */
export const lookIndex = (): Promise<LookRow[]> => manifest().then(m => (m.looks?.index ?? []).filter(r => typeof r.asset === 'string' && r.asset.startsWith('look-')), () => [])
/** a dressed look, fetched when somebody is to wear it (about 1.4 MB each: the boot card waits for the player's and Dad's, rule life-hero-waited-for) */
/** the looks that are already here: a person dressed again (his scarf, another shirt) is dressed in the same frame */
const LOOKS_IN = new Map<string, CharAsset>()
export const lookNow = (row: LookRow, hi = false): CharAsset | null => LOOKS_IN.get(`${row.asset}|${row.rig ?? ''}|${hi}`) ?? null
export function loadLook(row: LookRow, hi = false): Promise<CharAsset> { return bringLook(row, hi).then(a => { LOOKS_IN.set(`${row.asset}|${row.rig ?? ''}|${hi}`, a); return a }) }
function bringLook(row: LookRow, hi: boolean): Promise<CharAsset> {
  if (row.rig) return loadChar(row.rig, hi).then(a=>({...a,id:row.asset,look:row}))
  return hi ? loadHi(row.asset, row).catch(() => loadBody(row.asset, false, row)) : loadBody(row.asset, false, row)
}

const HI_BODIES = new Map<string, Promise<CharAsset>>()
/**
 * A look nobody wears any more leaves the phone's memory (owner, 30.12.2026: "many characters come only in the 2010s, a pity
 * they should take memory in 1994"; rule life-only-what-is-due). Its file is still in the browser's own store: worn again, it
 * is read again. `worn`: the looks somebody still has on. The plain bodies everybody shares stay.
 */
export function dropLooks(worn: ReadonlySet<string>): string[] {
  const out: string[] = []
  for (const [cache, tail] of [[CHARS, ''], [HI_BODIES, '-hi'], [LODS, '-lod1']] as const) for (const [id, p] of cache as Map<string, Promise<CharAsset>>) {
    if (!id.startsWith('look-') || worn.has(id)) continue
    cache.delete(id as never); out.push(id + tail)
    p.then(a => a.scene.traverse(o => { (o as THREE.Mesh).geometry?.dispose() }), () => undefined)
  }
  for (const k of LOOKS_IN.keys()) if (!worn.has(k.slice(0, k.indexOf('|')))) LOOKS_IN.delete(k)
  for (const id of READY.keys()) if (id.startsWith('look-') && !worn.has(id)) READY.delete(id)
  return out
}
function loadBody(id: CastId | LookAsset, lod: boolean, look?: LookRow, hi = false): Promise<CharAsset> {
  const cache = lod ? LODS : hi ? HI_BODIES : CHARS
  let p = cache.get(id)
  if (!p) {
    const url = tried(ASSET_BASE + `cast/${id}${lod ? '-lod1' : hi ? '-hi' : ''}.glb`)
    // one retry: a dropped connection on a phone is not a failed kit
    // a phone reads its own copy, the same body with its pictures packed for the card; the desk's file if that one fails
    p = Promise.all([loadForDevice(loader(), url).catch(() => loader().loadAsync(url)), loadClips(), manifest()]).then(([g, cs, m]) => {
      const row = m.assets.find(a => a.id === id) ?? (look ? m.assets.find(a => a.id === (look.role === 'father' ? 'father' : look.age < 13 ? 'boy' : look.age < 19 ? 'teen' : look.role === 'mother' ? 'mother' : 'father')) : undefined)
      const hip = row?.hipHeight ?? 0.95, height = row?.height ?? 1.75, k = hip / cs.hip
      if (!lod && id === 'look-hta-neighbour') batyaCurls(g.scene)
      if (!lod) dress(g.scene, hi)
      try { wholeLegs(g.scene) } catch (e) { console.warn('legs', id, e) }
      try { easeCloth(g.scene) } catch (e) { console.warn('cloth', id, e) } // (a body whose cloth cannot be read wears it as it was built)
      const made = new Map<string, THREE.AnimationClip | null>()
      const clip = (name: string, layer: Layer) => {
        const key = name + '.' + layer
        if (made.has(key)) return made.get(key)!
        const src = cs.clips.get(name)
        let out: THREE.AnimationClip | null = null
        if (src) {
          // (the fingers are laid after the clips, fingers.ts: the clips' own were a splayed fan)
          const tracks = src.tracks.filter(t => { if (FINGER.test(t.name) && !name.startsWith('hand_')) return false; const lo = LOWER.test(t.name); return layer === 'full' || (layer === 'lo' ? lo : layer === 'arms' ? !lo && !HEAD.test(t.name) : !lo) })
            // a man who calls somebody over lifts one hand: the clip throws up both, so the left arm stays where it hangs
            .map(t => { const h = name === 'wave' && LEFT_ARM.test(t.name) ? cs.clips.get('idle')?.tracks.find(x => x.name === t.name) : null; if (!h) return t; const c = h.clone(), n = h.getValueSize(); c.times = new Float32Array([0, src.duration]); c.values = new Float32Array([...h.values.slice(0, n), ...h.values.slice(0, n)]); return c })
            .map(t => { if (t.name !== 'pelvis.position') return t; const c = t.clone(); for (let i = 0; i < c.values.length; i++) c.values[i]! *= k; return c })
          out = new THREE.AnimationClip(key, src.duration, tracks)
        }
        // a clip that has not arrived yet is asked for again next time (the library's clips join after the body)
        if (out) made.set(key, out)
        return out
      }
      const a: CharAsset = {id, ...(look ? {look} : {}), ...(hi ? {hi} : {}), scene: g.scene, height, hip, k, bytes: look?.bytes ?? row?.bytes ?? 0, clip,
        gait: (name: string) => { const s = cs.gaits.get(name); return s ? {len: s.len * k, dur: s.dur} : null },
        stride: {walk: cs.stride.walk * k, run: cs.stride.run * k, walkT: cs.clips.get('walk')?.duration ?? 1.1, runT: cs.clips.get('run')?.duration ?? 0.74}}
      if (!lod && !hi) READY.set(id, a)
      return a
    })
    p.catch(() => { /* the caller falls back to the classic figure */ })
    cache.set(id, p); forgetOnFail(cache, id, p)
  }
  return p
}

/** a character that is already here (a stage builds people synchronously), or null */
export const charNow = (id: CastId): CharAsset | null => READY.get(id) ?? null
export const kitFailed = () => FAILED

/**
 * Before the stage is built: the player's body and his father (and the clips) must be there, the others arrive behind
 * them (rule life-hero-waited-for). A window of `first` ms; what has not come is fetched afresh (a stalled download as
 * well as a failed one) for `second` ms more; only then the code-built figures. Pure apart from the loader it is given.
 */
export function bootBodies(need: readonly string[], o: {load: (id: string, fresh: boolean) => Promise<unknown>; ready: (id: string) => boolean; wait: (ms: number) => Promise<void>; first?: number; second?: number}): Promise<boolean> {
  const all = (fresh: boolean) => Promise.all(need.filter(c => !fresh || !o.ready(c)).map(c => o.load(c, fresh))).then(() => true, () => false)
  const within = (p: Promise<boolean>, ms: number) => Promise.race([p, o.wait(ms).then(() => need.every(o.ready))])
  return within(all(false), o.first ?? 8000).then(ok => ok || need.every(o.ready) || within(all(true), o.second ?? 4000)).then(ok => ok || need.every(o.ready))
}
/** ask again, under a new URL, for whatever of the boot has not arrived: the clips and the manifest (once a round), a body */
function refetchShared(): void {
  if (!CLIPS_IN) { CLIPS = null; bump(ASSET_BASE + 'clips/clips.glb') }
  if (!MANIFEST_IN) { MANIFEST = null; bump(ASSET_BASE + 'manifest.json') }
}
function refetch(id: CastId): void {
  if (READY.has(id)) return
  CHARS.delete(id); bump(ASSET_BASE + `cast/${id}.glb`)
}
export function preloadHumans(lite: boolean, hero: CastId = 'boy', win: {first?: number; second?: number} = {}): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false)
  const need: CastId[] = hero === 'father' ? ['father'] : [hero, 'father'], rest = (lite ? [] : CAST).filter(c => !need.includes(c)) // (a phone reads a body when somebody who wears it is about to come: human.ts DUE)
  let round = false
  const load = (id: string, fresh: boolean) => { if (fresh && !round) { round = true; refetchShared() } if (fresh) refetch(id as CastId); return loadChar(id as CastId) }
  return bootBodies(need, {load, ready: id => READY.has(id), wait: ms => new Promise(r => window.setTimeout(r, ms)), ...win}).then(ok => {
    if (ok) rest.reduce((p, c) => p.then(() => loadChar(c).then(() => undefined, () => undefined)), Promise.resolve()); else FAILED = true
    return ok
  })
}
/** the bytes of the people a stage of this quality asks for (for the report and the tests) */
export async function humanBytes(lite: boolean): Promise<number> {
  const m = await manifest(), ids = new Set<string>([...(lite ? CAST_LITE : CAST), 'clips'])
  return m.assets.filter(a => ids.has(a.id)).reduce((s, a) => s + a.bytes, 0)
}
