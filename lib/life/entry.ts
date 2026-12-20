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

/* light reads of what LIFE keeps in this browser (the same keys as lib/life/hood/save.ts, which the entry does not import:
   it pulls the whole story in, and the entry must open fast) */
export const SAVE_PREFIX = 'fanlife.life.hood.v1.'
export const SETTINGS_KEY = 'fanlife.life.hood.settings.v1'
/** save.ts `checksum`, the same FNV-1a (held by test) */
export function sum36(body: string): string { let h = 2166136261; for (let i = 0; i < body.length; i++) { h ^= body.charCodeAt(i); h = Math.imul(h, 16777619) } return (h >>> 0).toString(36) }
export type SavePeek = {name: string; age: number | null}
function peekRaw(raw: string | null): SavePeek | null {
  if (!raw) return null
  try {
    let o = JSON.parse(raw) as {sum?: unknown; body?: unknown; v?: unknown; name?: unknown; story?: {state?: {age?: unknown}}}
    if (typeof o.sum === 'string' && typeof o.body === 'string') { if (sum36(o.body) !== o.sum) return null; o = JSON.parse(o.body) }
    if (o.v !== 1) return null
    const age = o.story?.state?.age
    return {name: typeof o.name === 'string' ? o.name.slice(0, 14) : '', age: typeof age === 'number' && Number.isFinite(age) ? age : null}
  } catch { return null }
}
export function peekSave(store: Pick<Storage, 'getItem'> | null, club: string): SavePeek | null {
  try { return store ? peekRaw(store.getItem(SAVE_PREFIX + club)) ?? peekRaw(store.getItem(SAVE_PREFIX + club + '.prev')) : null } catch { return null }
}
export type EntrySettings = {sound: boolean; music: number; quality: 'lite' | 'high' | null; reduced: boolean; captions: boolean; lang?: 'en' | 'he' | 'el'}
export function readEntrySettings(store: Pick<Storage, 'getItem'> | null): EntrySettings {
  let o: Record<string, unknown> = {}; try { o = JSON.parse(store?.getItem(SETTINGS_KEY) ?? '{}') ?? {} } catch { /* defaults */ }
  const l = o.lang
  return {sound: o.sound !== false, music: typeof o.music === 'number' && Number.isFinite(o.music) ? Math.max(0, Math.min(1, o.music)) : 0.8, quality: o.quality === 'lite' || o.quality === 'high' ? o.quality : null, reduced: o.reduced === true, captions: o.captions !== false, ...(l === 'en' || l === 'he' || l === 'el' ? {lang: l} : {})}
}
/** writes the entry's settings over what is stored, keeping every other field the game keeps there (keys, voices, …) */
export function writeEntrySettings(store: Pick<Storage, 'getItem' | 'setItem'> | null, s: EntrySettings): void {
  try { let o: Record<string, unknown> = {}; try { o = JSON.parse(store?.getItem(SETTINGS_KEY) ?? '{}') ?? {} } catch { /* fresh */ } store?.setItem(SETTINGS_KEY, JSON.stringify({keepAwake: true, invert: false, ...o, ...s})) } catch { /* not saved */ }
}
export const ENTRY_MUSIC = {off: 0, low: 0.45, full: 0.8} as const
export const NAME_MAX_ENTRY = 14
export const cleanEntryName = (raw: string): string => raw.replace(/[^\p{L}\p{N} '’-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX_ENTRY)
