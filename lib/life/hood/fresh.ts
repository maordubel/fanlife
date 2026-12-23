/**
 * LIFE · the game that is played is the game that is live (owner, 23.12.2026: "I did not feel for a moment that there is an
 * improved version"). A phone keeps a page open for days: a tab left on LIFE went on playing the version it was opened with,
 * and the owner judged a street that had been replaced. The page knows which version it is (the server writes it in), and
 * asks the live site when it opens and whenever it is looked at again; another version there opens the game anew.
 * The save is already written by then (a hidden page saves). Asked once per version, so it can never go round.
 */
const KEY = 'fanlife.life.fresh.v1'

/** should this page be opened anew? `tried`: the version it was last opened anew for */
export const isStale = (mine: string | null | undefined, live: string | null | undefined, tried: string | null): boolean =>
  !!mine && !!live && live.slice(0, 12) !== mine.slice(0, 12) && tried !== live.slice(0, 12)

export async function stale(mine: string | null | undefined): Promise<boolean> {
  if (!mine) return false
  try {
    const r = await fetch('/api/version', {cache: 'no-store'}); if (!r.ok) return false
    const live = ((await r.json()) as {sha?: string | null}).sha
    let tried: string | null = null; try { tried = sessionStorage.getItem(KEY) } catch { /* asked every time */ }
    if (!isStale(mine, live, tried)) return false
    try { sessionStorage.setItem(KEY, live!.slice(0, 12)) } catch { return false }
    return true
  } catch { return false }
}

/** while the page is up: asks now and each time it is seen again; returns how to stop */
export function keepFresh(mine: string | null | undefined, again: () => void): () => void {
  let on = true
  const ask = () => { if (!document.hidden) void stale(mine).then(s => { if (s && on) again() }) }
  ask(); document.addEventListener('visibilitychange', ask)
  return () => { on = false; document.removeEventListener('visibilitychange', ask) }
}
