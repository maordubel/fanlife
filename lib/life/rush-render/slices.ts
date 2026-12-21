/**
 * LIFE · work in slices (owner's report, Panathinaikos 21.12.2026: "the entry flickers and takes a long time to load").
 * A long build (the full city round the district: 20 000+ footprints decoded and stood up) used to run in one go on the
 * main thread a moment after the street opened, so the walk froze for a beat and the whole city then appeared at once.
 * Here a build is a generator that yields between small pieces of work, and the scheduler runs it only in the browser's
 * idle time (requestIdleCallback, with a short timer where there is none), a few milliseconds at a time.
 * Pure apart from the default scheduler, which reads `window`; the tests pass their own clock and scheduler.
 */

/** what an idle callback is told: how long it may still run */
export type IdleDeadline = {timeRemaining(): number; didTimeout?: boolean}
/** asks for one call in idle time; returns a cancel */
export type IdleSchedule = (cb: (d: IdleDeadline) => void) => () => void

/** the most one idle slice may run, ms (the browser's own deadline already ends it before the next frame is due) */
export const SLICE_MS = 12
/** the longest an idle request waits before it is run anyway, ms: a phone drawing every frame has little idle time, and the
 *  build still has to finish in seconds, so a few frames at most */
export const IDLE_TIMEOUT_MS = 60
/** what a slice that was forced by the timeout may run, ms (no idle time was found, so a frame's small share is taken) */
export const FORCED_MS = 8

/** the browser's idle time, or a timer that grants FORCED_MS where requestIdleCallback is missing (Safari) */
export function idleSchedule(now: () => number = () => performance.now()): IdleSchedule {
  const w = (typeof window !== 'undefined' ? window : undefined) as (Window & {requestIdleCallback?: (cb: (d: IdleDeadline) => void, o?: {timeout: number}) => number; cancelIdleCallback?: (id: number) => void}) | undefined
  if (w?.requestIdleCallback && w.cancelIdleCallback) {
    const ric = w.requestIdleCallback.bind(w), cic = w.cancelIdleCallback.bind(w)
    return cb => { const id = ric(cb, {timeout: IDLE_TIMEOUT_MS}); return () => cic(id) }
  }
  return cb => {
    const id = setTimeout(() => { const t0 = now(); cb({timeRemaining: () => Math.max(0, FORCED_MS - (now() - t0)), didTimeout: false}) }, 16)
    return () => clearTimeout(id)
  }
}

export type Sliced<T> = {
  /** the generator's return value; rejects if a step throws, never settles once cancelled */
  done: Promise<T>
  cancel(): void
  /** QA: slices run so far, and the longest one, ms */
  stats(): {slices: number; longestMs: number; busyMs: number}
}

/**
 * Run `steps` a slice at a time. Each slice runs at least one step and stops once it has spent the smaller of the idle
 * time it was given and `budgetMs` (a deadline that timed out is given FORCED_MS). The first slice waits for idle time too.
 */
export function runSliced<T>(steps: Iterator<unknown, T>, o: {schedule?: IdleSchedule; budgetMs?: number; now?: () => number} = {}): Sliced<T> {
  const now = o.now ?? (() => performance.now()), schedule = o.schedule ?? idleSchedule(now), budget = o.budgetMs ?? SLICE_MS
  let cancelled = false, stop: (() => void) | null = null, slices = 0, longestMs = 0, busyMs = 0
  const done = new Promise<T>((resolve, reject) => {
    const slice = (d: IdleDeadline) => {
      stop = null
      if (cancelled) return
      const t0 = now(), allow = d.didTimeout ? Math.min(budget, FORCED_MS) : Math.max(1, Math.min(budget, d.timeRemaining()))
      slices++
      try {
        for (;;) {
          const r = steps.next()
          if (r.done) { note(t0); resolve(r.value); return }
          if (now() - t0 >= allow) break
        }
      } catch (e) { note(t0); reject(e); return }
      note(t0)
      stop = schedule(slice)
    }
    const note = (t0: number) => { const ms = now() - t0; busyMs += ms; if (ms > longestMs) longestMs = ms }
    stop = schedule(slice)
  })
  return {done, cancel() { cancelled = true; stop?.(); stop = null; try { steps.return?.(undefined as never) } catch { /* already finished */ } }, stats: () => ({slices, longestMs, busyMs})}
}

/** drain a generator in one go (the tests, and anywhere the work is wanted now) */
export function drain<T>(steps: Iterator<unknown, T>): T {
  for (;;) { const r = steps.next(); if (r.done) return r.value }
}
