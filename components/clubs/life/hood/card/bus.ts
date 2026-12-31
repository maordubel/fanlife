'use client'
/**
 * LIFE · the hood — the card bus: the one queue every pop-up goes through (lib/life/hood/cards.ts). Anything may `say`
 * a card; the one `CardLane` the host mounts (inside Indicators) draws it. A modal card mounted as a screen of its own
 * calls `useHoldLane` so the small things wait for it instead of piling on top.
 */
import {useEffect, useSyncExternalStore} from 'react'
import type {Art} from '@/lib/life/hood/keepArt'
import {dismiss as qDismiss, emptyQueue, holdOutside, nextChange, push, step, type CardQueue, type QCard} from '@/lib/life/hood/cards'

/** what a lane card prints, every word already looked up */
export type LaneView =
  | {t: 'toast'; text: string; tone: 'up' | 'down' | 'note'; icon?: 'trust' | 'promise' | 'owner' | 'keep' | 'gave' | 'money' | 'rep' | 'witness' | 'place'}
  | {t: 'place'; kicker: string; title: string}
  | {t: 'banner'; title: string; sub?: string; major: boolean; /** the thing it is about, drawn (keepArt.ts) */ thing?: {id: string; art: Art; year?: number | null}}
  | {t: 'stamp'; text: string; kind: 'done' | 'missed' | 'carried' | 'let-go'}

let q: CardQueue<LaneView> = emptyQueue()
let timer: number | null = null
const subs = new Set<() => void>()
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now())

function set(next: CardQueue<LaneView>) {
  if (next === q) return
  q = next
  subs.forEach(f => f())
  schedule()
}
function schedule() {
  if (typeof window === 'undefined') return
  if (timer !== null) window.clearTimeout(timer)
  const t = nextChange(q, now())
  timer = t === null ? null : window.setTimeout(() => { timer = null; set(step(q, now())); if (timer === null) schedule() }, Math.max(16, t - now()))
}

export const cardBus = {
  say(card: QCard<LaneView>) { set(push(q, card, now())) },
  dismiss(id: string) { set(qDismiss(q, id, now())) },
  hold(on: boolean) { set(holdOutside(q, on, now())) },
  get: () => q,
  subscribe(f: () => void) { subs.add(f); return () => { subs.delete(f) } },
  /** tests and the QA gallery: forget everything */
  reset() { q = emptyQueue(); subs.forEach(f => f()) },
}

export const useLane = () => useSyncExternalStore(cardBus.subscribe, cardBus.get, cardBus.get)

const GAP_MS = 450
/** a modal screen is up: the lane waits for it, and a moment longer */
export function useHoldLane(on = true) {
  useEffect(() => {
    if (!on) return
    cardBus.hold(true)
    // (one talk hands over to the next: what waited does not jump into the gap between them, 30.12.2026)
    return () => { window.setTimeout(() => cardBus.hold(false), GAP_MS) }
  }, [on])
}

// the QA stands only (app/qa/**): the bus is reachable from the page, so a shot can put several cards up at once
if (typeof window !== 'undefined' && window.location.pathname.startsWith('/qa/')) (window as unknown as {__hoodCards?: unknown}).__hoodCards = cardBus
