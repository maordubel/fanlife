/**
 * LIFE · a part of the game that did not arrive is asked for again (reports of 30.12.2026, 18:21: the street's own code
 * failed three thousandths of a second after it was asked for, twice in a row, and the player was shown the error card).
 * A phone that wakes, or changes from one network to another, refuses the first requests it is asked for. The bundler
 * forgets a part that failed, so asking again is a new request.
 */
export const AGAIN_MS = [400, 1500, 4000] as const

export async function fetched<T>(ask: () => Promise<T>, o: {again?: readonly number[]; told?: (n: number, why: unknown) => void; still?: () => boolean} = {}): Promise<T> {
  const again = o.again ?? AGAIN_MS
  for (let n = 0; ; n++) {
    try { return await ask() } catch (e) {
      if (n >= again.length || o.still?.() === false) throw e
      o.told?.(n + 1, e); await new Promise(r => setTimeout(r, again[n]))
    }
  }
}

/** what went wrong, by its name: Safari's stack leaves the message out, so a part that did not load read like a crash */
export const failWhy = (e: unknown): string => { const x = e as Error | null | undefined, said = x?.message ? `${x.name}: ${x.message}\n` : ''; return (said + String(x?.stack ?? (said ? '' : e))).slice(0, 1200) }
