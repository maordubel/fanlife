/**
 * LIFE · THE ENTRY (owner, 19.12.2026: "a main entry screen: a slide of the crests of the clubs we have new 3D cities for,
 * the language, the player's name, a settings button, Continue for those with a saved game"). `/life` shows it; the
 * choice is handed to the club's game (`/clubs/<id>/life`) once, through sessionStorage, and carried out there.
 */
export type EntryClub = {id: string; name: string; primary: string; on: string; crest: string | null; place: string; born: number | null}
export type EntryHandoff = {club: string; go: 'new' | 'continue'; name?: string; at: number}

const KEY = 'fanlife.life.entry.v1'
/** a handoff older than this is ignored (a stale tab, a back button): the game opens on its own title */
const TTL_MS = 120_000

export function putEntry(h: Omit<EntryHandoff, 'at'>): void { try { window.sessionStorage.setItem(KEY, JSON.stringify({...h, at: Date.now()})) } catch { /* no storage: the game opens on its title */ } }

/** the handoff for this club, read once and removed */
export function takeEntry(club: string, now = Date.now()): EntryHandoff | null {
  try {
    const raw = window.sessionStorage.getItem(KEY); if (!raw) return null
    window.sessionStorage.removeItem(KEY)
    const h = JSON.parse(raw) as Partial<EntryHandoff>
    if (h.club !== club || (h.go !== 'new' && h.go !== 'continue') || typeof h.at !== 'number' || now - h.at > TTL_MS) return null
    return {club, go: h.go, name: typeof h.name === 'string' ? h.name.slice(0, 24) : undefined, at: h.at}
  } catch { return null }
}

/** the last club chosen at the entry, so it opens on it next time */
export const LAST_KEY = 'fanlife.life.entry.last'
