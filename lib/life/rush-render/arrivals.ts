/**
 * LIFE · the boot card's readiness gate (owner's report, Panathinaikos 21.12.2026: "the entry flickers"). The street used
 * to open the moment its geometry was warm, and then its pictures arrived one by one in front of him: the ground's
 * textures, the facades' pictures, the full city, his own clothes. The stage tracks what is still on its way; the boot
 * card stays up until it has come or a hard cap has passed. Never forever, and never an error: what is late is late,
 * and comes in softly (a look waits for a cut). The full city is never waited for: it fades in (look/wideCity.ts).
 * Pure apart from the default timer.
 */

/** the most the card ever waits for late pieces, ms (on a phone the wait is the same; slowness never becomes the error card) */
export const SETTLE_CAP_MS = 2000

export type SettleReport = {/** ms waited */ waited: number; /** what arrived in time */ arrived: string[]; /** what was still on its way at the cap */ late: string[]}

export type Arrivals = {
  /** something on its way: a promise (its rejection counts as arrived: a failed load never holds the card), or a test read each poll */
  track(name: string, what: Promise<unknown> | (() => boolean)): void
  /** what has not arrived yet */
  pending(): string[]
  /** resolves when everything tracked has arrived or `capMs` has passed; never rejects */
  settle(capMs?: number): Promise<SettleReport>
}

export function createArrivals(o: {now?: () => number; wait?: (ms: number) => Promise<void>; pollMs?: number} = {}): Arrivals {
  const now = o.now ?? (() => performance.now()), wait = o.wait ?? (ms => new Promise<void>(r => setTimeout(r, ms))), poll = o.pollMs ?? 50
  const items = new Map<string, {done: boolean; test?: () => boolean}>()
  const check = () => { for (const it of items.values()) if (!it.done && it.test) { try { it.done = it.test() } catch { it.done = true } } }
  return {
    track(name, what) {
      if (typeof what === 'function') { items.set(name, {done: false, test: what}); return }
      const it = {done: false}; items.set(name, it)
      what.then(() => { it.done = true }, () => { it.done = true })
    },
    pending() { check(); return [...items].filter(([, it]) => !it.done).map(([k]) => k) },
    async settle(capMs = SETTLE_CAP_MS) {
      const t0 = now()
      for (;;) {
        check()
        const late = [...items].filter(([, it]) => !it.done).map(([k]) => k)
        if (!late.length || now() - t0 >= capMs) return {waited: Math.round(now() - t0), arrived: [...items].filter(([, it]) => it.done).map(([k]) => k), late}
        await wait(Math.min(poll, Math.max(1, capMs - (now() - t0))))
      }
    },
  }
}
