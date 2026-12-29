/**
 * LIFE · the game — the glass's eye: right after the street is drawn, the picture under the HUD's glass corners is read
 * into a few pixels (lib/life/hood/hud.ts brightestOf → scrimNow). Read in the same frame as the draw, so the WebGL
 * buffer is still there; a few times a second at most; anything that fails answers `null` and the hour's model stands.
 *
 * The card is never waited for (29.12.2026): reading the picture straight away stopped the whole street until the card had
 * finished it, twice a second, all through the game. The few pixels are asked for now and picked up at the next look, half a
 * second later; the light under a corner does not change faster than that.
 */
import {brightestOf} from '@/lib/life/hood/hud'

const N = 6
let probe: HTMLCanvasElement | null = null, ctx: CanvasRenderingContext2D | null = null

const MOST = 4
type Eye = {fb: WebGLFramebuffer; rb: WebGLRenderbuffer; buf: WebGLBuffer; out: Uint8Array; /** how many corners were asked for, and the card's word that they are there */ n: number; sync: WebGLSync | null; last: number | null}
const eyes = new WeakMap<WebGL2RenderingContext, Eye>()

function makeEye(gl: WebGL2RenderingContext): Eye | null {
  const fb = gl.createFramebuffer(), rb = gl.createRenderbuffer(), buf = gl.createBuffer()
  if (!fb || !rb || !buf) return null
  gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, N, N * MOST); gl.bindRenderbuffer(gl.RENDERBUFFER, null)
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rb); gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf); gl.bufferData(gl.PIXEL_PACK_BUFFER, N * N * MOST * 4, gl.STREAM_READ); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
  return {fb, rb, buf, out: new Uint8Array(N * N * MOST * 4), n: 0, sync: null, last: null}
}
/** what was asked for at the last look, if the card has it by now; and the next look is asked for. Everything bound is let go
 *  again: the street has just been drawn to the canvas, and three left nothing bound there */
function look(gl: WebGL2RenderingContext, canvas: HTMLCanvasElement, glass: readonly (Element | null)[]): number | null {
  if (gl.isContextLost()) { eyes.delete(gl); return null }
  let eye = eyes.get(gl)
  if (!eye || !gl.isBuffer(eye.buf)) { const made = makeEye(gl); if (!made) return null; eyes.set(gl, eye = made) }
  if (eye.sync) {
    if (gl.getSyncParameter(eye.sync, gl.SYNC_STATUS) !== gl.SIGNALED) return eye.last
    gl.deleteSync(eye.sync); eye.sync = null
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, eye.buf); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, eye.out); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
    eye.last = brightestOf(eye.out.subarray(0, eye.n * N * N * 4))
  }
  const box = canvas.getBoundingClientRect(), kx = canvas.width / box.width, ky = canvas.height / box.height
  const cut = gl.isEnabled(gl.SCISSOR_TEST); if (cut) gl.disable(gl.SCISSOR_TEST)
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, eye.fb); eye.n = 0
  for (const el of glass) {
    if (!el || eye.n >= MOST) continue
    const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4) continue
    const x0 = Math.max(0, Math.round((r.left - box.left) * kx)), x1 = Math.min(canvas.width, Math.round((r.right - box.left) * kx))
    const y1 = Math.min(canvas.height, Math.round(canvas.height - (r.top - box.top) * ky)), y0 = Math.max(0, Math.round(canvas.height - (r.bottom - box.top) * ky))
    if (x1 - x0 < 1 || y1 - y0 < 1) continue
    gl.blitFramebuffer(x0, y0, x1, y1, 0, eye.n * N, N, (eye.n + 1) * N, gl.COLOR_BUFFER_BIT, gl.LINEAR); eye.n++
  }
  if (eye.n) {
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, eye.fb); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, eye.buf)
    gl.readPixels(0, 0, N, N * eye.n, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
    eye.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  } else eye.last = null // (the corner is not on the screen: nothing is known of it)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); if (cut) gl.enable(gl.SCISSOR_TEST)
  return eye.last
}

export function measureUnder(canvas: HTMLCanvasElement | null, glass: readonly (Element | null)[]): number | null {
  try {
    if (!canvas || !canvas.width || !canvas.clientWidth) return null
    const gl = canvas.getContext('webgl2')
    // (a canvas the browser smooths by itself cannot be read this way: the old way, below)
    if (gl && !gl.getContextAttributes()?.antialias) return look(gl, canvas, glass)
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
