import * as THREE from 'three'

/**
 * Our own products in another club's streets (rule life-own-products 7): the printed red and blue go into the club's one
 * ink, and everything that is not ink stays what it is, the brown of the glass and of the cardboard with it.
 */
export function oneInk(tex: THREE.Texture | null, ink: string | null, keep: <T extends {dispose(): void}>(x: T) => T): THREE.Texture | null {
  const im = tex?.image as (CanvasImageSource & {width: number; height: number}) | undefined; if (!tex || !im || !ink || typeof document === 'undefined') return tex
  const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const g = cv.getContext('2d', {willReadFrequently: true}); if (!g) return tex
  g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, cv.width, cv.height), p = d.data, i0 = new THREE.Color(ink).getHex(THREE.SRGBColorSpace), R = i0 >> 16 & 255, G = i0 >> 8 & 255, B = i0 & 255
  for (let i = 0; i < p.length; i += 4) { const r = p[i]!, gr = p[i + 1]!, bl = p[i + 2]!, hi = Math.max(r, gr, bl), lo = Math.min(r, gr, bl), s = hi ? (hi - lo) / hi : 0
    // (a printed red or blue, not the brown of the glass)
    if (s > 0.5 && hi > 120 && (bl === hi || (r === hi && Math.abs(gr - bl) < 60))) { const k = hi / 255, w = 1 - s; p[i] = 255 * w * k + R * (1 - w); p[i + 1] = 255 * w * k + G * (1 - w); p[i + 2] = 255 * w * k + B * (1 - w) } }
  g.putImageData(d, 0, 0); const t = keep(new THREE.CanvasTexture(cv)); t.colorSpace = tex.colorSpace; t.flipY = tex.flipY; t.wrapS = tex.wrapS; t.wrapT = tex.wrapT; t.anisotropy = tex.anisotropy; return t
}
