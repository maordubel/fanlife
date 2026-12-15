/**
 * LIFE · the hood — the performance meter (GOLD 26 P1 "Performance", 22 targets: 30 FPS on a low/mid phone, 60 on a
 * desktop). A switch in Settings shows it over the game on the player's own device, so a real phone is measured on a real
 * matchday: frame time, its 95th percentile, the worst second, long frames, and the run's length. Pure: a ring of frame
 * times and the summary.
 */
export const PERF = {ring: 600, longMs: 50, targetPhone: 30, targetDesk: 60} as const
export type Perf = {dts: number[]; n: number; total: number; long: number; worstFps: number; secT: number; secN: number}
export const newPerf = (): Perf => ({dts: [], n: 0, total: 0, long: 0, worstFps: Infinity, secT: 0, secN: 0})
/** one frame of `dt` ms; a hidden tab's gap (over a second) is not a frame */
export function frame(p: Perf, dt: number): Perf {
  if (!(dt > 0) || dt > 1000) return p
  p.dts.push(dt); if (p.dts.length > PERF.ring) p.dts.shift()
  p.n++; p.total += dt; if (dt > PERF.longMs) p.long++
  p.secT += dt; p.secN++
  if (p.secT >= 1000) { p.worstFps = Math.min(p.worstFps, p.secN * 1000 / p.secT); p.secT = 0; p.secN = 0 }
  return p
}
const pct = (xs: readonly number[], q: number) => { if (!xs.length) return 0; const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(q * s.length))]! }
export type PerfSummary = {fps: number; ms: number; p95: number; worstFps: number; long: number; minutes: number; target: number; ok: boolean}
export function summary(p: Perf, phone: boolean): PerfSummary {
  const mean = p.dts.length ? p.dts.reduce((a, b) => a + b, 0) / p.dts.length : 0, target = phone ? PERF.targetPhone : PERF.targetDesk
  const fps = mean ? 1000 / mean : 0, worst = Number.isFinite(p.worstFps) ? p.worstFps : fps
  return {fps: Math.round(fps), ms: Math.round(mean * 10) / 10, p95: Math.round(pct(p.dts, 0.95) * 10) / 10, worstFps: Math.round(worst), long: p.long, minutes: Math.round(p.total / 6000) / 10, target, ok: fps >= target * 0.95 && pct(p.dts, 0.95) <= 1000 / target * 1.5}
}
/** the numbers as one line to paste into a message */
export const report = (s: PerfSummary, extra: Record<string, string | number>) =>
  [`fps ${s.fps}/${s.target}`, `ms ${s.ms}`, `p95 ${s.p95}`, `worst ${s.worstFps}`, `long ${s.long}`, `min ${s.minutes}`, ...Object.entries(extra).map(([k, v]) => `${k} ${v}`)].join(' · ')
