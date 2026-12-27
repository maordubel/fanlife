/**
 * LIFE · the way back after a crash: the page is opened anew, with an empty memory, and goes straight to where he was, with no
 * front door between. The note lives in this window only and is read once. Pure: the store is passed in.
 */
export const backKey = 'fanlife.life.hood.comeback.v1'
/** a note older than this is of another visit */
export const BACK_MS = 120_000
/** the phone gives a picture it took back within a second or two; after this long he is not left before a still one */
export const LOST_MS = 5_000
/** back within this long, he goes straight on; after it, two lines say where the life stood */
export const AWAY_MS = 6 * 3_600_000
type Few = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/** crash: he pressed the way back. same: the game opened itself anew (a new picture, a newer version): nothing went wrong, and nothing is said */
export type BackWhy = 'crash' | 'same'
export function noteBack(s: Few | null, club: string, why: BackWhy = 'crash', now = Date.now()): void { try { s?.setItem(backKey, JSON.stringify({club, at: now, why})) } catch { /* he presses once more */ } }
/** why the note was left (read before it is taken) */
export function backWhy(s: Few | null): BackWhy { try { return (JSON.parse(s?.getItem(backKey) ?? 'null') as {why?: string} | null)?.why === 'same' ? 'same' : 'crash' } catch { return 'crash' } }
/** a fresh note is there (it is left for the game to take) */
export function seesBack(s: Few | null, club: string, now = Date.now()): boolean { const o = s?.getItem(backKey) ?? null, ok = takeBack(s, club, now); if (ok && o) s?.setItem(backKey, o); return ok }
export function takeBack(s: Few | null, club: string, now = Date.now()): boolean {
  try {
    const o = JSON.parse(s?.getItem(backKey) ?? 'null') as {club?: string; at?: number} | null; s?.removeItem(backKey)
    return !!o && o.club === club && now - Number(o.at) >= 0 && now - Number(o.at) < BACK_MS
  } catch { return false }
}
