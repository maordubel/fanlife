/**
 * LIFE · how long the card itself works on a picture (31.12.2026). A computer ran at 5 pictures a second, and its report could
 * not say who was slow: the game's own clock stops when the picture is handed over, and what the card does with it comes after.
 * One picture in thirty is timed where the browser lets the card be asked (EXT_disjoint_timer_query_webgl2); elsewhere the
 * answer is null, and nothing is asked twice while an answer is on its way.
 */
const TIME_ELAPSED = 0x88BF, DISJOINT = 0x8FBB
export const EVERY = 30

export type CardTime = {begin(): void; end(): void; /** ms a picture; null: this browser does not say */ ms(): number | null}

export function cardTime(gl: WebGL2RenderingContext): CardTime {
  let can = false, n = 0, open: WebGLQuery | null = null, asked: WebGLQuery | null = null, ms: number | null = null
  try { can = typeof gl.createQuery === 'function' && !!gl.getExtension('EXT_disjoint_timer_query_webgl2') } catch { /* it does not say */ }
  const read = () => {
    if (!asked || !gl.getQueryParameter(asked, gl.QUERY_RESULT_AVAILABLE)) return
    // (the card was interrupted: the number means nothing)
    if (!gl.getParameter(DISJOINT)) { const v = gl.getQueryParameter(asked, gl.QUERY_RESULT) / 1e6; ms = ms === null ? v : ms + (v - ms) * 0.3 }
    gl.deleteQuery(asked); asked = null
  }
  return {
    begin() { if (!can || open || n++ % EVERY) return
      if (gl.isContextLost()) { asked = null; return }
      read(); if (asked) return
      open = gl.createQuery(); if (open) gl.beginQuery(TIME_ELAPSED, open) },
    end() { if (!open) return; gl.endQuery(TIME_ELAPSED); asked = open; open = null },
    ms: () => (ms === null ? null : Math.round(ms * 10) / 10),
  }
}
