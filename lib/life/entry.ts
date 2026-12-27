/**
 * LIFE · THE ENTRY (owner, 19.12.2026: "a main entry screen: a slide of the crests of the clubs we have new 3D cities for,
 * the language, the player's name, a settings button, Continue for those with a saved game"). `/life` shows it; the
 * choice is handed to the club's game (`/clubs/<id>/life`) once, in the current window, and carried out there.
 */
export type EntryClub = {id: string; name: string; primary: string; on: string; crest: string | null; place: string; born: number | null}
export type EntryHandoff = {club: string; go: 'new' | 'continue'; name?: string; at: number; /** nobody chose it: the page before this one was killed while he played */ crashed?: boolean}

// Same-document Next navigation only. A reload or duplicate tab cannot inherit a pending choice.
type EntryWindow = Window & {lifeChoice?: EntryHandoff}
const TTL_MS = 120_000
export function putEntry(h: Omit<EntryHandoff, 'at'>): void {
  if (typeof window !== 'undefined') (window as EntryWindow).lifeChoice = {...h, at: Date.now()}
}
export function takeEntry(club: string, now = Date.now()): EntryHandoff | null {
  if (typeof window === 'undefined') return null
  const w = window as EntryWindow
  const h = w.lifeChoice
  delete w.lifeChoice
  if (!h || h.club !== club || now < h.at || now - h.at > TTL_MS) return null
  return h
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
/** the life is open: he was in it when the page went away, and did not leave it by its menu (save.ts → openKey) */
export function isOpenLife(store: Pick<Storage, 'getItem'> | null, club: string): boolean { try { return store?.getItem(SAVE_PREFIX + club + '.open') === '1' && !!peekSave(store, club) } catch { return false } }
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
