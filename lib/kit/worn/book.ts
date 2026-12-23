/**
 * THE KIT BOOK of a club, for any feature in the browser (owner, 23.12.2026): `public/club-kits/worn/<club>.json` read once and
 * kept. A record is asked for by the archive's own kit id; a server or a script reads the same file from disk.
 */
import {BOOK_URL, type KitBook, type WornKit} from './record'

const BOOKS = new Map<string, Promise<KitBook | null>>()
/** never throws: a book that cannot be had is null, and is asked for again the next time */
export function loadKitBook(club: string, get: (url: string) => Promise<unknown> = url => fetch(url).then(r => { if (!r.ok) throw new Error('kits'); return r.json() })): Promise<KitBook | null> {
  let p = BOOKS.get(club)
  if (!p) { p = get(BOOK_URL(club)).then(b => b as KitBook, () => { BOOKS.delete(club); return null }); BOOKS.set(club, p) }
  return p
}
/** the archive's id with or without its club in front */
export const kitKeyOf = (id: string) => id.slice(id.indexOf(':') + 1)
export const wornById = (b: KitBook | null, id: string): WornKit | null => { const k = kitKeyOf(id); return b?.kits.find(x => x.id === k) ?? null }
/** a record by its own address, `<club>/<id>` */
export const loadWorn = async (at: string, get?: (url: string) => Promise<unknown>): Promise<WornKit | null> => { const i = at.indexOf('/'); return wornById(await loadKitBook(at.slice(0, i), get), at.slice(i + 1)) }
export const _forgetBooks = () => BOOKS.clear()
