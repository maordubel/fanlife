/**
 * LIFE · pictures in the card's own packed form (owner, 23.12.2026: they want the level of the pictures sent to them on their phone).
 * A webp is unpacked to 4 bytes a pixel on the card, so a phone was held to 512 px. `scripts/life/studio/phone-pictures.mjs`
 * writes a phone's copy of a model (`<id>-m.glb`) whose pictures stay packed there: a 1024 with its mips weighs 0.7 MB, not 5.6.
 * One reader for the whole visit; its helper (Basis Universal, Apache 2.0) is fetched only by a device that reads such a file.
 *
 * The desk's files are what a phone falls back to, always: three's model reader hides a picture it could not unpack and hands
 * over a grey model, and its picture reader keeps a helper that failed to arrive for the whole visit. So the helper is tried on
 * a tiny picture before anything asks for it, and a model that lost its colour on the way is not taken.
 */
import type * as THREE from 'three'
import type {GLTF, GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {KTX2Loader} from 'three/examples/jsm/loaders/KTX2Loader.js'
import {readsPacked} from './diet'
import {readsWith, takeIn} from './stream'

export const HELPER = '/life/lib/basis/'
const TRY_MS = 12_000
/** a helper that answered once may still stop in the middle of a file: after this long the desk's own file is read */
const READ_MS = 45_000
type Reader = Pick<KTX2Loader, 'loadAsync' | 'dispose'> & Partial<Pick<KTX2Loader, 'parse'>>

/** which packed forms this device's card reads, asked once on a drawing surface that is given straight back */
function forms(): string[] {
  if (typeof document === 'undefined') return []
  const gl = document.createElement('canvas').getContext('webgl2'); if (!gl) return []
  const all = gl.getSupportedExtensions() ?? []; gl.getExtension('WEBGL_lose_context')?.loseContext(); return all
}
let HAVE: string[] | null = null
const fresh = (): Reader => { const have = HAVE ??= forms(); return new KTX2Loader().setTranscoderPath(HELPER).setWorkerLimit(2).detectSupport({extensions: {has: (n: string) => have.includes(n)}} as unknown as THREE.WebGLRenderer) }
let MAKE: () => Reader = fresh, READER: Promise<Reader | null> | null = null, NO = 0
/** test seam: a harness hands in its own reader (null puts the real one back) */
export function setPackedReader(make: (() => Reader) | null) { MAKE = make ?? fresh; READER = null; NO = 0; BUSY = 0; clearTimeout(QUIET); LOOSE.clear() }

const within = <T>(p: Promise<T>, ms: number): Promise<T> => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('no answer')), ms); p.then(v => { clearTimeout(t); ok(v) }, e => { clearTimeout(t); no(e) }) })
/** the reader, once it has unpacked a tiny picture; null when this visit has none (the helper did not arrive twice, or no worker) */
function reader(): Promise<Reader | null> {
  if (READER) return READER
  const once = async (): Promise<Reader> => { const r = MAKE(); try { const t = await within(r.loadAsync(HELPER + 'try.ktx2'), TRY_MS); t.dispose(); return r } catch (e) { r.dispose(); throw e } }
  const p = once().catch(once).catch(() => null); READER = p
  // asked for again later in the visit, three times at most: a phone in a lift is not a phone without a helper
  void p.then(r => { if (!r && ++NO < 3) setTimeout(() => { if (READER === p) READER = null }, 20_000) })
  return p
}

/** The helper's workers keep tens of megabytes of their own. Once nothing has been read for a while they are given back;
 *  the next picture makes new ones (the helper's files are in the browser's cache by then) */
let BUSY = 0, QUIET: ReturnType<typeof setTimeout> | undefined
export const QUIET_MS = 10_000
async function using<T>(job: (r: Reader | null) => Promise<T>): Promise<T> {
  BUSY++; clearTimeout(QUIET)
  try { return await job(await reader()) } finally {
    if (--BUSY <= 0) { BUSY = 0; clearTimeout(QUIET); QUIET = setTimeout(() => { const p = READER; if (BUSY || !p) return; void p.then(r => { if (!r || BUSY || READER !== p) return; READER = null; r.dispose() }) }, QUIET_MS) }
  }
}

/** one file read in good time; a helper that stopped is given back, and the next file asks a new one */
async function read<T>(r: Reader, p: Promise<T>): Promise<T> {
  const had = READER
  try { return await within(p, READ_MS) } catch (e) { if ((e as Error).message === 'no answer' && READER === had) { READER = null; r.dispose() } throw e }
}

/** every picture the file names for a material is there */
export function whole(g: Pick<GLTF, 'scene' | 'parser'>): boolean {
  const named = (g.parser.json as {materials?: {name?: string; normalTexture?: unknown; pbrMetallicRoughness?: {baseColorTexture?: unknown; metallicRoughnessTexture?: unknown}}[]}).materials ?? []
  let ok = true
  g.scene.traverse(o => {
    const mat = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | THREE.MeshStandardMaterial[] | undefined
    for (const m of Array.isArray(mat) ? mat : mat ? [mat] : []) {
      const i = g.parser.associations.get(m)?.materials, d = i === undefined ? undefined : named[i]
      if (d && ((d.pbrMetallicRoughness?.baseColorTexture && !m.map) || (d.normalTexture && 'normalMap' in m && !m.normalMap) || (d.pbrMetallicRoughness?.metallicRoughnessTexture && 'roughnessMap' in m && !m.roughnessMap))) ok = false
    }
  })
  return ok
}

type Json = {textures?: {extensions?: {KHR_texture_basisu?: {source?: number}}; source?: number}[]; images?: {bufferView?: number}[]; bufferViews?: {byteOffset?: number; byteLength: number}[]}
/** where a model's pictures lie in its file, counted from the start of the file's data */
export function picturesOf(json: Json): ({at: number; len: number} | null)[] {
  return (json.textures ?? []).map(t => { const i = t.extensions?.KHR_texture_basisu?.source ?? t.source, v = i === undefined ? undefined : json.images?.[i]?.bufferView, b = v === undefined ? undefined : json.bufferViews?.[v]; return b ? {at: b.byteOffset ?? 0, len: b.byteLength} : null })
}
/** the model's large copies go to the store: the page keeps a small one, and reads the rest again when he comes near (look/stream.ts) */
function storePictures(g: GLTF, url: string): void {
  const where = picturesOf(g.parser.json as Json)
  g.scene.traverse(o => {
    const mat = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined
    for (const m of Array.isArray(mat) ? mat : mat ? [mat] : []) for (const v of Object.values(m)) {
      const t = v as THREE.Texture | null; if (!t || !(t as THREE.CompressedTexture).isCompressedTexture) continue
      const i = (g.parser.associations.get(t) as {textures?: number} | undefined)?.textures, w = i === undefined ? null : where[i]
      if (w) takeIn(t, {url, ...w})
    }
  })
}

/** a picture read again: its file is in the browser's own store by then. One file is read once for all it is asked for together */
const FILES = new Map<string, Promise<ArrayBuffer>>()
const fileOf = (url: string): Promise<ArrayBuffer> => {
  let p = FILES.get(url)
  if (!p) { p = fetch(url, {cache: 'force-cache'}).then(r => { if (!r.ok) throw new Error('no file'); return r.arrayBuffer() }); FILES.set(url, p); const done = () => { setTimeout(() => FILES.delete(url), 400) }; p.then(done, done) }
  return p
}
/** the data of a model's file starts after its description */
export const dataStart = (b: ArrayBuffer): number => 12 + 8 + new DataView(b).getUint32(12, true) + 8
readsWith(from => using(async r => {
  if (!r?.parse) throw new Error('no reader')
  const file = await fileOf(from.url), at = from.at === undefined ? 0 : dataStart(file) + from.at, bytes = file.slice(at, from.len === undefined ? undefined : at + from.len)
  const t = await read(r, new Promise<THREE.CompressedTexture>((ok, no) => { r.parse!(bytes, x => ok(x as THREE.CompressedTexture), no) }))
  return t.mipmaps as unknown as {data: Uint8Array; width: number; height: number}[]
}))

/**
 * Glass that bends what is behind it is drawn by three in a second full picture of the whole scene, sharp and smoothed, in
 * every frame it is in view: a crate of bottles by the kiosk and the clock on his wall cost a second street and 42 MB of the
 * card (measured 26.12.2026). Here glass is a clear, shining skin over what is behind it; what stands in the bottle is solid.
 */
export function plainGlass(root: THREE.Object3D): void {
  root.traverse(o => {
    const mat = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined
    for (const x of Array.isArray(mat) ? mat : mat ? [mat] : []) {
      const m = x as THREE.MeshPhysicalMaterial; if (!(m.transmission > 0)) continue
      const see = m.transparent; m.transmission = 0
      if (/glass/i.test(m.name)) { m.transparent = true; m.depthWrite = false; m.opacity = see || !m.map ? 0.22 : 0.82; m.roughness = Math.min(m.roughness, 0.12) }
      m.needsUpdate = true
    }
  })
}

/** Models read side by side on a phone. Each stands in the page three times while it is read (its file, its unpacked shape, its
 *  pictures), and a street that asked for a hundred together held them all at once: 1.3 GB of page where a phone allows about
 *  one and a half (measured 30.12.2026). The rest wait in line; a person goes before a thing. */
export const AT_ONCE = 4
let READING = 0
const LINE: {first: boolean; go: () => void}[] = []
async function inTurn<T>(first: boolean, job: () => Promise<T>): Promise<T> {
  if (READING >= AT_ONCE) await new Promise<void>(go => { const e = {first, go}, i = first ? LINE.findIndex(x => !x.first) : -1; if (i < 0) LINE.push(e); else LINE.splice(i, 0, e) }); else READING++
  try { return await job() } finally { const n = LINE.shift(); if (n) n.go(); else READING-- }
}

/** a phone reads its own packed copy of a model (`-m`), and the desk's file if that one fails; a desk reads its own */
export const loadForDevice = (l: GLTFLoader, url: string, phone = readsPacked()): Promise<GLTF> => phone ? inTurn(url.includes('/cast/'), () => readModel(l, url, true)) : readModel(l, url, false)
async function readModel(l: GLTFLoader, url: string, phone: boolean): Promise<GLTF> {
  const g = phone ? await using(async r => {
    if (!r) return null
    try { const m = await read(r, l.setKTX2Loader(r as KTX2Loader).loadAsync(url.replace('.glb', '-m.glb'))); if (!whole(m)) return null; storePictures(m, url.replace('.glb', '-m.glb')); return m } catch { return null /* the desk's file, below */ }
  }) : null
  const got = g ?? await l.loadAsync(url)
  plainGlass(got.scene)
  return got
}

const LOOSE = new Map<string, Promise<THREE.Texture>>()
/** a loose packed picture (it was turned when it was packed: `flipY` does nothing for one). Read once and held on the card
 *  once, however many surfaces ask: each gets its own texture over the same picture. One that failed is forgotten */
export function packedPicture(url: string): Promise<THREE.Texture> {
  let p = LOOSE.get(url)
  if (!p) { p = using(async r => { if (!r) throw new Error('no reader'); const t = await read(r, r.loadAsync(url)) as THREE.CompressedTexture; if (t.isCompressedTexture) takeIn(t, {url}); return t as THREE.Texture }); LOOSE.set(url, p); p.catch(() => LOOSE.delete(url)) }
  return p.then(t => t.clone())
}
