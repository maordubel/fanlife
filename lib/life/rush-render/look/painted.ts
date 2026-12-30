/**
 * LIFE · a picture the game paints, painted when it is needed (rule life-paint-when-seen; owner, 25.12.2026: it still stops
 * on the phone). Every place in the street painted its rug, its sign and its pictures at the opening and kept the canvases:
 * 119 MB of them, for rooms he may never enter. A phone keeps a canvas beside the graphics card, and gives nothing back while
 * it is held. Here the canvas is made the moment its picture goes up to the card, and let go when it is up; if the card puts
 * the picture down (look/cold.ts), it is painted again when his eyes come back.
 *
 * `paint` must draw the same thing every time: its own seed, nothing taken from the street's shared one, and nobody draws on
 * the canvas afterwards (what arrives late is kept by the caller, who asks for `needsUpdate`).
 */
import * as THREE from 'three'
import {fitTo} from './diet'

export function painted(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void, anisotropy = 4): THREE.CanvasTexture {
  let held: HTMLCanvasElement | null = null, idle: ReturnType<typeof setTimeout> | undefined
  const t = new THREE.CanvasTexture(null as unknown as HTMLCanvasElement)
  Object.defineProperty(t.source, 'data', {configurable: true, get: () => {
    const to = t.userData.at ? fitTo(w, h, t.userData.at as number) : null, W = to?.width ?? w, H = to?.height ?? h
    if (held && held.width === W && held.height === H) return held
    letGo(); held = document.createElement('canvas'); held.width = w; held.height = h
    const g = held.getContext('2d'); if (g) paint(g)
    // seen from afar it goes up small (look/stream.ts): painted whole, drawn down, and the whole one let go
    if (to) { const small = document.createElement('canvas'); small.width = W; small.height = H; const s = small.getContext('2d'); if (s) { s.imageSmoothingQuality = 'high'; s.drawImage(held, 0, 0, W, H) } held.width = held.height = 0; held = small }
    clearTimeout(idle); idle = setTimeout(letGo, 3000) // asked for by someone who did not send it
    return held
  }, set: () => undefined})
  // (an emptied canvas gives its memory back at once; one only forgotten waits for the browser's own round)
  const letGo = () => { clearTimeout(idle); if (held) { held.width = held.height = 0; held = null } }
  t.onUpdate = letGo; t.addEventListener('dispose', letGo)
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = anisotropy; t.needsUpdate = true
  t.userData.size = [w, h] // (who counts megabytes reads this: to ask for the picture is to paint it)
  return t
}

/**
 * A canvas that is painted once and never again (30.12.2026). The page held 156 of them while the street loaded, 53 MB beside the
 * pictures already sent from them, and on a phone a canvas lives in the graphics process: the very one that ran out. Once such a
 * picture is on the card its dots are kept by the page, exactly as they were, and the canvas gives its memory back; a card that
 * was taken away is sent the dots again.
 *
 * Only for a canvas nobody draws on afterwards: whoever does keeps his canvas, and does not say `still`.
 */
export const still = <T extends THREE.Texture>(t: T): T => { t.userData.still = true; return t }
/** its picture is on the card: the canvas is put down. True when it was */
export function putDown(t: THREE.Texture): boolean {
  const c = t.userData.still && !t.userData.size ? t.source.data as HTMLCanvasElement | null : null
  if (!c || typeof HTMLCanvasElement === 'undefined' || !(c instanceof HTMLCanvasElement) || !c.width || !c.height) return false
  try { const dots = c.getContext('2d')?.getImageData(0, 0, c.width, c.height); if (!dots) return false; t.source.data = dots; c.width = c.height = 0; return true } catch { return false /* a picture from elsewhere may not be read: it stays as it is */ }
}
