/**
 * LIFE · the hood — THE CARD SYSTEM's rules (round 4, docs/life/ui-critique-r4.md). One family for everything that
 * comes up over the street: a chapter card, a dialog, a sheet above the thumbs, a pop-up, a toast, the reward stamp.
 * Pure: the queue that decides what is on the glass now, what waits, and how long each thing stays. Nothing ever piles
 * up: one modal at a time, at most two toasts, the stamp alone, and everything small waits while a modal is up.
 * Components: components/clubs/life/hood/card/*. Tests: tests/life-hood-cards.test.ts.
 */

export type CardKind = 'chapter' | 'dialog' | 'sheet' | 'popup' | 'toast' | 'stamp'

export type CardSpec = {
  /** paint order: a higher layer sits over a lower one */
  layer: number
  /** a modal holds everything small back until it has gone */
  modal: boolean
  /** how many of this kind can be on the glass at once */
  max: number
  enterMs: number; exitMs: number
  /** how long it stays by itself; null = until it is answered */
  dwellMs: number | null
}

export const CARD_SPEC: Readonly<Record<CardKind, CardSpec>> = {
  chapter: {layer: 60, modal: true, max: 1, enterMs: 640, exitMs: 380, dwellMs: null},
  dialog: {layer: 50, modal: true, max: 1, enterMs: 340, exitMs: 220, dwellMs: null},
  sheet: {layer: 40, modal: false, max: 1, enterMs: 380, exitMs: 260, dwellMs: null},
  popup: {layer: 30, modal: false, max: 1, enterMs: 320, exitMs: 240, dwellMs: 2600},
  stamp: {layer: 25, modal: false, max: 1, enterMs: 420, exitMs: 300, dwellMs: 1700},
  toast: {layer: 20, modal: false, max: 2, enterMs: 280, exitMs: 220, dwellMs: 1900},
}

/** two toasts never land in the same instant: the second waits this long after the first came in */
export const STAGGER_MS = 260
/** a toast that waited this long is old news and is dropped rather than shown late */
export const STALE_MS = 9000
/** at most this many things wait; the oldest small ones go first */
export const WAIT_MAX = 8

export type QCard<V = unknown> = {id: string; kind: CardKind; view: V; /** stays until dismissed, whatever its kind's dwell */ hold?: boolean; /** the words it says: while they are on the glass or waiting, they are not said a second time */ same?: string}
export type Shown<V = unknown> = {card: QCard<V>; since: number; /** when its exit began (it is on its way out) */ leaving: number | null}
export type CardQueue<V = unknown> = {shown: Shown<V>[]; waiting: {card: QCard<V>; at: number}[]; seen: readonly string[]; /** modals mounted outside the queue (a screen that is a card) */ outside: number}

export const emptyQueue = <V = unknown>(): CardQueue<V> => ({shown: [], waiting: [], seen: [], outside: 0})

const SEEN_MAX = 200

/** one cause = one card: an id already seen is never shown again */
export function push<V>(q: CardQueue<V>, card: QCard<V>, now: number): CardQueue<V> {
  if (q.seen.includes(card.id)) return q
  if (card.same && (q.shown.some(s => s.leaving === null && s.card.same === card.same) || q.waiting.some(w => w.card.same === card.same))) return q
  const seen = [...q.seen, card.id].slice(-SEEN_MAX)
  let waiting = [...q.waiting, {card, at: now}]
  if (waiting.length > WAIT_MAX) {
    // drop the oldest of the lowest layer, never a modal
    const low = waiting.reduce((m, x, i) => (CARD_SPEC[x.card.kind].layer < CARD_SPEC[waiting[m]!.card.kind].layer ? i : m), 0)
    waiting = waiting.filter((_, i) => i !== low)
  }
  return step({...q, waiting, seen}, now)
}

/** a modal mounted by a screen of its own (a card the host shows outside the queue) holds the small things back too */
export function holdOutside<V>(q: CardQueue<V>, on: boolean, now: number): CardQueue<V> {
  // a screen coming up sends the small things on the glass out (they were shown), exactly as a modal of the queue does
  const shown = on ? q.shown.map(s => (s.leaving === null && !CARD_SPEC[s.card.kind].modal && s.card.kind !== 'sheet' ? {...s, leaving: now} : s)) : q.shown
  return step({...q, shown, outside: Math.max(0, q.outside + (on ? 1 : -1))}, now)
}

export function dismiss<V>(q: CardQueue<V>, id: string, now: number): CardQueue<V> {
  return step({...q, shown: q.shown.map(s => (s.card.id === id && s.leaving === null ? {...s, leaving: now} : s)), waiting: q.waiting.filter(w => w.card.id !== id)}, now)
}

const modalUp = <V>(q: CardQueue<V>) => q.outside > 0 || q.shown.some(s => CARD_SPEC[s.card.kind].modal)

/** move time on: expire what has stayed long enough, finish exits, and let in what may come in now */
export function step<V>(q: CardQueue<V>, now: number): CardQueue<V> {
  let shown = q.shown
    .map(s => {
      const sp = CARD_SPEC[s.card.kind]
      if (s.leaving === null && !s.card.hold && sp.dwellMs !== null && now - s.since >= sp.enterMs + sp.dwellMs) return {...s, leaving: now}
      return s
    })
    .filter(s => s.leaving === null || now - s.leaving < CARD_SPEC[s.card.kind].exitMs)
  // a modal coming in sends the small things out (they are not lost: they were shown)
  let waiting = q.waiting.filter(w => w.card.kind !== 'toast' || now - w.at < STALE_MS)
  const order = [...waiting].sort((a, b) => CARD_SPEC[b.card.kind].layer - CARD_SPEC[a.card.kind].layer || a.at - b.at)
  for (const w of order) {
    const sp = CARD_SPEC[w.card.kind]
    const live = shown.filter(s => s.leaving === null)
    const sameKind = shown.filter(s => s.card.kind === w.card.kind)
    if (sp.modal) {
      // one modal at a time, and only once the last one has fully gone
      if (q.outside > 0 || shown.some(s => CARD_SPEC[s.card.kind].modal)) continue
      shown = shown.map(s => (s.leaving === null && !CARD_SPEC[s.card.kind].modal && s.card.kind !== 'sheet' ? {...s, leaving: now} : s))
    } else {
      if (modalUp({...q, shown})) continue
      if (sameKind.length >= sp.max) continue
      if (w.card.kind === 'toast' && live.some(s => s.card.kind === 'toast' && now - s.since < STAGGER_MS)) continue
      if (w.card.kind === 'stamp' && live.some(s => s.card.kind === 'popup')) continue
      if (w.card.kind === 'popup' && live.some(s => s.card.kind === 'stamp')) continue
    }
    shown = [...shown, {card: w.card, since: now, leaving: null}]
    waiting = waiting.filter(x => x !== w)
  }
  return {...q, shown, waiting}
}

/** what is on the glass, bottom layer first; `phase` drives the enter / exit animation */
export function onGlass<V>(q: CardQueue<V>, now: number): {card: QCard<V>; phase: 'enter' | 'stay' | 'exit'; layer: number}[] {
  return [...q.shown]
    .sort((a, b) => CARD_SPEC[a.card.kind].layer - CARD_SPEC[b.card.kind].layer || a.since - b.since)
    .map(s => ({card: s.card, layer: CARD_SPEC[s.card.kind].layer, phase: s.leaving !== null ? 'exit' as const : now - s.since < CARD_SPEC[s.card.kind].enterMs ? 'enter' as const : 'stay' as const}))
}

/** the next moment the queue changes by itself (for a timer); null when nothing is pending */
export function nextChange<V>(q: CardQueue<V>, now: number): number | null {
  let t: number | null = null
  const at = (x: number) => { t = t === null ? x : Math.min(t, x) }
  for (const s of q.shown) {
    const sp = CARD_SPEC[s.card.kind]
    if (s.leaving !== null) at(s.leaving + sp.exitMs)
    else if (!s.card.hold && sp.dwellMs !== null) at(s.since + sp.enterMs + sp.dwellMs)
    if (s.card.kind === 'toast' && s.leaving === null) at(s.since + STAGGER_MS)
  }
  if (q.waiting.length && t === null) at(now + STAGGER_MS)
  return t === null ? null : Math.max(now + 16, t)
}

/* ───── layout measures the HUD is held to (the owner's main point, 7.12.2026) ───── */

/** the smallest thing a thumb may be asked to hit */
export const TAP_MIN = 48
/** during play the middle of the screen is the street's: this share of each axis stays clear */
export const CLEAR_CENTRE = 0.6
export type Box = {x0: number; y0: number; x1: number; y1: number}
export const centreBox = (vw: number, vh: number): Box => ({x0: vw * (1 - CLEAR_CENTRE) / 2, y0: vh * (1 - CLEAR_CENTRE) / 2, x1: vw * (1 + CLEAR_CENTRE) / 2, y1: vh * (1 + CLEAR_CENTRE) / 2})
export const overlaps = (a: Box, b: Box): boolean => a.x1 > b.x0 && a.x0 < b.x1 && a.y1 > b.y0 && a.y0 < b.y1
/** the hero's box on the glass from his feet and his head projected (any number of points) */
export function boxOf(pts: readonly {x: number; y: number}[], pad = 0): Box | null {
  if (!pts.length) return null
  const xs = pts.map(p => p.x), ys = pts.map(p => p.y)
  return {x0: Math.min(...xs) - pad, y0: Math.min(...ys) - pad, x1: Math.max(...xs) + pad, y1: Math.max(...ys) + pad}
}
