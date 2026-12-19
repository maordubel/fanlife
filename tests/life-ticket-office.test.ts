import {describe, expect, it} from 'vitest'
import {atTicketOffice, STUB_KEEP, ticketFlag, ticketUse} from '@/lib/life/hood/places/ticketOffice'
import {TICKET_PRICE} from '@/lib/life/hood/story/heist'
import {newLife} from '@/lib/life/hood/story/director'
import {roomsOf} from '@/lib/life/hood/places/venue'
import {HOOD_WORDS} from '@/lib/life/hood/words'

describe('the ticket office sells this week’s match', () => {
  it('every prop of the bible window has a use', () => {
    for (const r of roomsOf('ticket')) for (const p of r.props) expect(ticketUse(p.id), p.id).not.toBeNull()
  })
  it('one a week, at the one price, the first stub kept', () => {
    const s = {...newLife(), money: TICKET_PRICE + 1}
    const a = atTicketOffice(s, 'window')
    expect(a.say).toBe('bought'); expect(a.state.money).toBe(1); expect(a.state.flags[ticketFlag(s.week)]).toBe(true); expect(a.state.keeps).toContain(STUB_KEEP)
    expect(atTicketOffice(a.state, 'window').say).toBe('have')
    expect(atTicketOffice(a.state, 'seat').say).toBe('seat')
    expect(atTicketOffice({...s, money: 0}, 'window')).toMatchObject({say: 'broke', state: {money: 0}})
  })
  it('every answer has its words', () => {
    for (const k of ['bought', 'have', 'broke', 'price', 'seat', 'none', 'queue', 'gate', 'gate.sub']) expect(HOOD_WORDS[`hood.ticket.${k}`]).toBeTruthy()
  })
})
