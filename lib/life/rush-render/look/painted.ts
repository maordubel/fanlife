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
