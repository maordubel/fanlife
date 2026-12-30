/**
 * LIFE · a file of the game that did not arrive is asked for again before anybody is told the game failed (owner's phone, 30.12.2026:
 * the street's own file failed fifteen thousandths of a second after the page opened, twice in a row, and "sorry, we crashed" came up over
 * a phone that had only lost its line for a moment). The loader forgets a file that failed, so asking again is a new request.
 */
export const WAITS: readonly number[] = [500, 1500, 4000]
export async function loadAgain<T>(load: () => Promise<T>, still: () => boolean = () => true, waits: readonly number[] = WAITS, wait: (ms: number) => Promise<void> = ms => new Promise(r => setTimeout(r, ms))): Promise<T> {
  for (let i = 0; ; i++) try { return await load() } catch (e) { if (i >= waits.length || !still()) throw e; await wait(waits[i]!); if (!still()) throw e }
}
