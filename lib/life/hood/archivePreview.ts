/**
 * LIFE · the hood — U09, the archive preview (GOLD 20 · U09, 26 P0 "Archive popup"). One sourced picture at a time,
 * its caption, era, source and rights; previous / next; pinch, wheel or double tap to zoom and drag to look around.
 * Pure: the state, the gestures and the return ticket that brings the same picture back after a trip to the archive.
 *
 * Spoiler-safe by construction (12 INV-04): an item carries only caption, era, source and rights, never a score,
 * a scorer, a minute or an attendance, and nothing dated after the life's own year is ever offered.
 */
export type ArchiveItem = {id: string; src: string; year: number; era: string; /** a words key or plain words */ caption: string; source: string; rights: string}
export type Preview = {items: ArchiveItem[]; i: number; zoom: number; pan: {x: number; y: number}; failed: boolean; origin: string}
export const ZOOM = {min: 1, max: 4, step: 1.25, tap: 2.5, swipe: 0.18} as const
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

/** what may be shown at `storyYear`: nothing after it, and nothing that is not a picture with a source */
export function previewable(list: readonly ArchiveItem[], storyYear: number): ArchiveItem[] {
  return list.filter(k => k.year <= storyYear && !!k.src && !!k.source && !!k.rights)
}
export function openPreview(list: readonly ArchiveItem[], storyYear: number, origin: string, at = 0): Preview | null {
  const items = previewable(list, storyYear)
  if (!items.length) return null
  return {items, i: clamp(at, 0, items.length - 1), zoom: 1, pan: {x: 0, y: 0}, failed: false, origin}
}
export const current = (p: Preview): ArchiveItem => p.items[p.i]!
/** previous / next wrap; a new picture opens unzoomed and not failed */
export function step(p: Preview, d: number): Preview {
  const n = p.items.length
  return {...p, i: ((p.i + d) % n + n) % n, zoom: 1, pan: {x: 0, y: 0}, failed: false}
}
/** the pan is held inside the picture: at zoom z the picture may move (z-1)/2 of its size each way */
const bound = (pan: {x: number; y: number}, z: number) => { const m = (z - 1) / 2; return {x: clamp(pan.x, -m, m), y: clamp(pan.y, -m, m)} }
export function zoomTo(p: Preview, z: number): Preview { const zoom = clamp(z, ZOOM.min, ZOOM.max); return {...p, zoom, pan: zoom === 1 ? {x: 0, y: 0} : bound(p.pan, zoom)} }
export const zoomBy = (p: Preview, f: number) => zoomTo(p, p.zoom * f)
/** a double tap toggles between whole and close */
export const toggleZoom = (p: Preview) => zoomTo(p, p.zoom > 1 ? 1 : ZOOM.tap)
/** wheel: up (negative dy) zooms in */
export const wheel = (p: Preview, dy: number) => zoomBy(p, dy < 0 ? ZOOM.step : 1 / ZOOM.step)
/** pinch: the ratio of the two fingers' distance now to when they landed */
export const pinch = (p: Preview, z0: number, ratio: number) => zoomTo(p, z0 * ratio)
/** a drag, in fractions of the picture's size: zoomed it pans, whole it is a swipe that may turn the page */
export function drag(p: Preview, dx: number, dy: number): Preview {
  if (p.zoom > 1) return {...p, pan: bound({x: p.pan.x + dx, y: p.pan.y + dy}, p.zoom)}
  return p
}
export function swipeEnd(p: Preview, dx: number, dy: number): Preview {
  if (p.zoom > 1 || Math.abs(dx) < ZOOM.swipe || Math.abs(dx) < Math.abs(dy)) return p
  return step(p, dx < 0 ? 1 : -1)
}
/** the keyboard on a desktop: arrows turn, + and - zoom, 0 resets */
export function key(p: Preview, k: string): Preview | 'close' {
  switch (k) {
    case 'ArrowRight': return step(p, 1)
    case 'ArrowLeft': return step(p, -1)
    case '+': case '=': return zoomBy(p, ZOOM.step)
    case '-': return zoomBy(p, 1 / ZOOM.step)
    case '0': return zoomTo(p, 1)
    case 'Escape': return 'close'
    default: return p
  }
}
export const failed = (p: Preview): Preview => ({...p, failed: true})
export const retry = (p: Preview): Preview => ({...p, failed: false})

/** the return ticket: written with the checkpoint before leaving for the full archive, read once on the way back */
export type Ticket = {club: string; origin: string; id: string; at: number}
export const TICKET_KEY = (club: string) => `fanlife:life:${club}:archive-return`
export const TICKET_FRESH_MS = 6 * 3600 * 1000
export const ticketOf = (club: string, p: Preview, now: number): Ticket => ({club, origin: p.origin, id: current(p).id, at: now})
/** the ticket, if it is this club's, fresh, and still names a picture that can be shown: the preview reopens on it */
export function reopen(t: unknown, club: string, list: readonly ArchiveItem[], storyYear: number, now: number): Preview | null {
  if (!t || typeof t !== 'object') return null
  const k = t as Partial<Ticket>
  if (k.club !== club || typeof k.id !== 'string' || typeof k.at !== 'number' || typeof k.origin !== 'string' || now - k.at > TICKET_FRESH_MS || now < k.at) return null
  const items = previewable(list, storyYear), i = items.findIndex(x => x.id === k.id)
  return i < 0 ? null : openPreview(items, storyYear, k.origin, i)
}

/** the club's shirts before he was born, as archive pictures: drawn by FAN LIFE from its own kit archive */
export function kitPictures(kits: readonly {id?: string; year: number; season: string; src: string}[], clubName: string): ArchiveItem[] {
  return kits.map(k => ({id: `kit:${k.id ?? k.year}`, src: k.src, year: k.year, era: k.season, caption: `${clubName} · ${k.season}`, source: 'hood.archive.source.kit', rights: 'hood.archive.rights.kit'}))
}
