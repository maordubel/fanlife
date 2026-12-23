/**
 * LIFE · pictures in the card's own packed form (owner, 23.12.2026: they want the level of the pictures sent to them on their phone).
 * A webp is unpacked to 4 bytes a pixel on the card, so a phone was held to 512 px. `scripts/life/studio/phone-pictures.mjs`
 * writes a phone's copy of a model (`<id>-m.glb`) whose pictures stay packed there: a 1024 with its mips weighs 0.7 MB, not 5.6.
 * One reader for the whole visit; its helper (Basis Universal, Apache 2.0) is fetched only by a device that reads such a file.
 */
import type * as THREE from 'three'
import type {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {KTX2Loader} from 'three/examples/jsm/loaders/KTX2Loader.js'

export const HELPER = '/life/lib/basis/'
let READER: KTX2Loader | null = null

/** which packed forms this device's card reads, asked once on a drawing surface that is given straight back */
function forms(): string[] {
  if (typeof document === 'undefined') return []
  const gl = document.createElement('canvas').getContext('webgl2'); if (!gl) return []
  const all = gl.getSupportedExtensions() ?? []; gl.getExtension('WEBGL_lose_context')?.loseContext(); return all
}

function reader(): KTX2Loader {
  if (READER) return READER
  const have = forms()
  return READER = new KTX2Loader().setTranscoderPath(HELPER).setWorkerLimit(2).detectSupport({extensions: {has: (n: string) => have.includes(n)}} as unknown as THREE.WebGLRenderer)
}
/** a model reader that also reads packed pictures */
export const readsPacked = (l: GLTFLoader): GLTFLoader => l.setKTX2Loader(reader())
const LOOSE = new Map<string, Promise<THREE.Texture>>()
/** a loose packed picture (it was turned when it was packed: `flipY` does nothing for one). Read once and held on the card
 *  once, however many surfaces ask: each gets its own texture over the same picture. One that failed is forgotten */
export function packedPicture(url: string): Promise<THREE.Texture> {
  let p = LOOSE.get(url)
  if (!p) { p = reader().loadAsync(url) as Promise<THREE.Texture>; LOOSE.set(url, p); p.catch(() => LOOSE.delete(url)) }
  return p.then(t => t.clone())
}
