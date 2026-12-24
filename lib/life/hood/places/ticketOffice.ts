/**
 * LIFE · the ticket office: the window sells this week's match. One ticket a week, at the screenplay's one price
 * (`TICKET_PRICE`, the kiosk window's own). It is whole until the gate; the bar tears it, and only then is there a stub: the
 * first one goes in his Box (`tornAtGate`). Pure.
 */
import {ticketNow, type Art} from '../keepArt'
import {TICKET_PRICE} from '../story/heist'
import type {StoryState} from '../story/types'

export const ticketFlag = (week: number): string => `ticket:week:${week}`
/** … and torn at the gate this week: from then on it is a stub */
export const tornFlag = (week: number): string => `ticket:torn:${week}`
/** this week's ticket as he holds it: whole until the bar turns, then its stub; null when he bought none */
export const ticketHand = (s: Pick<StoryState, 'flags' | 'week'>): Art | null => ticketNow({bought: !!s.flags[ticketFlag(s.week)], through: !!s.flags[tornFlag(s.week)]})
export const STUB_KEEP = 'first-stub'
export type TicketAt = 'window' | 'price' | 'seat' | 'queue'

/** what a prop of the ticket office is, by its bible id (gold/interiors.json: ticket.ticket-window.01..05) */
export function ticketUse(id: string): TicketAt | null {
  const n = /^ticket\.ticket-window\.0([1-5])$/.exec(id)?.[1]
  return n === '1' || n === '3' ? 'window' : n === '2' ? 'price' : n === '4' ? 'seat' : n === '5' ? 'queue' : null
}

export type TicketOutcome = {say: 'bought' | 'have' | 'broke' | 'price' | 'seat' | 'none' | 'queue'; state: StoryState}

export function atTicketOffice(s: StoryState, at: TicketAt): TicketOutcome {
  const have = !!s.flags[ticketFlag(s.week)]
  if (at === 'price') return {say: 'price', state: s}
  if (at === 'queue') return {say: 'queue', state: s}
  if (at === 'seat') return {say: have ? 'seat' : 'none', state: s}
  if (have) return {say: 'have', state: s}
  if (s.money < TICKET_PRICE) return {say: 'broke', state: s}
  return {say: 'bought', state: {...s, money: s.money - TICKET_PRICE, flags: {...s.flags, [ticketFlag(s.week)]: true}}}
}

/** through the gate with this week's ticket: torn once, and the first stub of his life is his now (null: no ticket, or torn already) */
export function tornAtGate(s: StoryState): StoryState | null {
  if (!s.flags[ticketFlag(s.week)] || s.flags[tornFlag(s.week)]) return null
  return {...s, flags: {...s.flags, [tornFlag(s.week)]: true}, keeps: s.keeps.includes(STUB_KEEP) ? s.keeps : [...s.keeps, STUB_KEEP]}
}
