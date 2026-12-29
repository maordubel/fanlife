/**
 * LIFE · what a face can do weighs half on the card and nothing in the page (owner, 29.12.2026: "a perfect phone game, on High").
 *
 * three writes the shapes of a face (66 of them on a head) into a picture of four full floats a point, sends it to the card, and
 * then keeps its own copy of it for ever. A man at the wheel is 8 MB on the card and 8 MB more in the page, and nobody reads the
 * page's copy again: a card given back starts from the shape itself, never from that copy.
 *
 * Here the same picture goes to the card in half floats and the page's copy is let go once it is there. A shape moves a point by
 * a few centimetres at most, and a half float holds that to a few hundredths of a millimetre: the face is the same face.
 */
import * as THREE from 'three'

const ONE = 1 << 23, f = new Float32Array(1), u = new Uint32Array(f.buffer)
/** a full float as a half, rounded to the nearest. Pure (three's own warns and tables: this one runs over millions of zeros) */
export function half(v: number): number {
  if (v === 0) return 0
  f[0] = v; const x = u[0]!, sign = (x >>> 16) & 0x8000, e = ((x >>> 23) & 0xff) - 112, m = x & (ONE - 1)
  if (e >= 31) return sign | 0x7bff
  if (e > 0) return sign | Math.min(0x7bff, (e << 10) + ((m + 0x1000) >>> 13))
  return e < -10 ? sign : sign | (((m | ONE) + (1 << (13 - e))) >>> (14 - e))
}
export function halves(a: Float32Array): Uint16Array { const out = new Uint16Array(a.length); for (let i = 0; i < a.length; i++) { const v = a[i]!; if (v !== 0) out[i] = half(v) } return out }

type Held = {data: ArrayBufferView | null; width: number; height: number; depth: number}
/** makes one picture of floats light. Its floats are read when the card asks for them: three fills them after it has made the picture */
export function lighten(t: THREE.DataArrayTexture): boolean {
  const held = t.image as unknown as Held
  if (t.type !== THREE.FloatType || t.format !== THREE.RGBAFormat || !(held?.data instanceof Float32Array)) return false
  let src: Float32Array | null = held.data
  Object.defineProperty(held, 'data', {configurable: true, enumerable: true, get: () => (src ? halves(src) : null)})
  t.type = THREE.HalfFloatType
  const was = t.onUpdate as ((x: THREE.Texture) => void) | null
  t.onUpdate = ((x: THREE.Texture) => { src = null; was?.(x) }) as never
  return true
}

let done = false
/** every picture of shapes three makes from here on is a light one. The street keeps no other array of full floats */
export function lightFaces(): void {
  if (done) return
  done = true
  const own = Object.getOwnPropertyDescriptor(THREE.Texture.prototype, 'needsUpdate')
  if (!own?.set) return // (three was changed: the heavy picture is still the right picture)
  Object.defineProperty(THREE.DataArrayTexture.prototype, 'needsUpdate', {configurable: true, set(this: THREE.DataArrayTexture, v: boolean) { if (v) lighten(this); own.set!.call(this, v) }})
}
