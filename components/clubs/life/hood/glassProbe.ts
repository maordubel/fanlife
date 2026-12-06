/**
 * LIFE · the game — the glass's eye: right after the street is drawn, the picture under the HUD's glass corners is read
 * into a few pixels (lib/life/hood/hud.ts brightestOf → scrimNow). Read in the same frame as the draw, so the WebGL
 * buffer is still there; a few times a second at most; anything that fails answers `null` and the hour's model stands.
 */
import {brightestOf} from '@/lib/life/hood/hud'

const N = 6
let probe: HTMLCanvasElement | null = null, ctx: CanvasRenderingContext2D | null = null

export function measureUnder(canvas: HTMLCanvasElement | null, glass: readonly (Element | null)[]): number | null {
  try {
    if (!canvas || !canvas.width || !canvas.clientWidth) return null
    if (!probe) { probe = document.createElement('canvas'); probe.width = N; probe.height = N; ctx = probe.getContext('2d', {willReadFrequently: true}) }
    if (!ctx) return null
    const box = canvas.getBoundingClientRect(), kx = canvas.width / box.width, ky = canvas.height / box.height
    let best: number | null = null
    for (const el of glass) {
      if (!el) continue
      const r = el.getBoundingClientRect()
      if (r.width < 4 || r.height < 4) continue
      const sx = Math.max(0, (r.left - box.left) * kx), sy = Math.max(0, (r.top - box.top) * ky)
      const sw = Math.min(canvas.width - sx, r.width * kx), sh = Math.min(canvas.height - sy, r.height * ky)
      if (sw < 1 || sh < 1) continue
      ctx.clearRect(0, 0, N, N)
      ctx.drawImage(canvas, sx, sy, sw, sh, 0, 0, N, N)
      const b = brightestOf(ctx.getImageData(0, 0, N, N).data)
      if (b !== null) best = best === null ? b : Math.max(best, b)
    }
    return best
  } catch { return null }
}
