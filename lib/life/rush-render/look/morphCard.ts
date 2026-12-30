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

/** a half float as a full one. Pure */
export function whole(h: number): number {
  const s = h & 0x8000 ? -1 : 1, e = (h >> 10) & 31, m = h & 1023
  return e ? s * 2 ** (e - 15) * (1 + m / 1024) : s * 2 ** -14 * (m / 1024)
}
let TABLE: Float32Array | null = null
type Packed = THREE.BufferAttribute & {packed?: Uint16Array; isGLBufferAttribute?: boolean}
/**
 * three also sends every shape of a face to the card as points of its own, which no program reads since the picture of shapes
 * took their place: 62 MB of a street on 30.12.2026, on the card and once more in the page. Here they are kept by the page in half
 * floats and are never sent; whoever asks for the array itself gets a fresh copy in full floats. The picture is made from them.
 */
export function packShapes(g: THREE.BufferGeometry): number {
  let saved = 0; const T = (TABLE ??= Float32Array.from({length: 65536}, (_, i) => whole(i)))
  for (const list of Object.values(g.morphAttributes)) for (const a of (list ?? []) as Packed[]) {
    if (a.packed || a.isInterleavedBufferAttribute as unknown || !(a.array instanceof Float32Array)) continue
    const h = halves(a.array), n = a.itemSize; saved += a.array.byteLength; a.packed = h
    a.getComponent = (i, c) => T[h[i * n + c]!]!; a.getX = i => T[h[i * n]!]!; a.getY = i => T[h[i * n + 1]!]!; a.getZ = i => T[h[i * n + 2]!]!
    a.getW = i => T[h[i * n + 3] ?? 0]! // (three asks for a fourth of every point; left to itself that was a fresh copy of the array for each)
    Object.defineProperty(a, 'array', {configurable: true, enumerable: true, get: () => { const out = new Float32Array(h.length); for (let i = 0; i < h.length; i++) out[i] = T[h[i]!]!; return out }})
    ;(a as {isGLBufferAttribute: boolean}).isGLBufferAttribute = true // (three's own word for "the card's points are not mine to send")
  }
  return saved
}

let done = false
/** every picture of shapes three makes from here on is a light one. The street keeps no other array of full floats */
export function lightFaces(): void {
  if (done) return
  done = true
  const own = Object.getOwnPropertyDescriptor(THREE.Texture.prototype, 'needsUpdate')
  if (!own?.set) return // (three was changed: the heavy picture is still the right picture)
  // (the renderer listens for a shape's end in the moment it first takes it, before anything of it is sent)
  const listen = THREE.EventDispatcher.prototype.addEventListener
  THREE.BufferGeometry.prototype.addEventListener = function (this: THREE.BufferGeometry, ...a: Parameters<typeof listen>) { if (a[0] === ('dispose' as never)) packShapes(this); listen.apply(this, a) } as never
  Object.defineProperty(THREE.DataArrayTexture.prototype, 'needsUpdate', {configurable: true, set(this: THREE.DataArrayTexture, v: boolean) { if (v) lighten(this); own.set!.call(this, v) }})
}
