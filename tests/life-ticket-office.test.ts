import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {atTicketOffice, STUB_KEEP, ticketFlag, ticketHand, ticketUse, tornAtGate} from '@/lib/life/hood/places/ticketOffice'
import {TICKET_PRICE} from '@/lib/life/hood/story/heist'
import {newLife} from '@/lib/life/hood/story/director'
import {roomsOf} from '@/lib/life/hood/places/venue'
import {cityLevel} from '@/lib/life/hood/district/level'
import {hoodLevel} from '@/lib/life/hood/level'
import {rowZ, throughGate, underRoar} from '@/lib/life/hood/places/stand'
import {HOOD_WORDS} from '@/lib/life/hood/words'

describe('the ticket office sells this week’s match', () => {
  it('every prop of the bible window has a use', () => {
    for (const r of roomsOf('ticket')) for (const p of r.props) expect(ticketUse(p.id), p.id).not.toBeNull()
  })
  it('one a week, at the one price', () => {
    const s = {...newLife(), money: TICKET_PRICE + 1}
    const a = atTicketOffice(s, 'window')
    expect(a.say).toBe('bought'); expect(a.state.money).toBe(1); expect(a.state.flags[ticketFlag(s.week)]).toBe(true)
    expect(atTicketOffice(a.state, 'window').say).toBe('have')
    expect(atTicketOffice(a.state, 'seat').say).toBe('seat')
    expect(atTicketOffice({...s, money: 0}, 'window')).toMatchObject({say: 'broke', state: {money: 0}})
  })
  it('the stub is his only after the gate tears it, once a week', () => {
    const s = {...newLife(), money: 9}, bought = atTicketOffice(s, 'window').state
    expect(tornAtGate(s)).toBeNull()
    expect(bought.keeps).not.toContain(STUB_KEEP); expect(ticketHand(bought)!.look).toBe('ticket')
    const inn = tornAtGate(bought)!
    expect(inn.keeps.filter(k => k === STUB_KEEP)).toHaveLength(1); expect(ticketHand(inn)!.look).toBe('stub')
    expect(tornAtGate(inn)).toBeNull()
    const next = atTicketOffice({...inn, week: inn.week + 1}, 'window').state
    expect(ticketHand(next)!.look).toBe('ticket'); expect(tornAtGate(next)!.keeps.filter(k => k === STUB_KEEP)).toHaveLength(1)
  })
  it('the gate tears it in the gate, and no street, shop or window of either real city does', () => {
    for (const id of ['hapoel-tel-aviv', 'panathinaikos']) {
      const h = cityLevel(hoodLevel({id, skin: {}, cast: {}, given: {}, nights: {}, things: null, born: 1980} as never, 1), JSON.parse(readFileSync(`public/life/city/${id}.json`, 'utf8')), 1).hood!, st = h.stand!
      expect(throughGate(st, 0, st.wallZ - 1), id).toBe(true); expect(throughGate(st, 0, st.wallZ + 1), id).toBe(false)
      expect(underRoar(st, st.terrace.x1 - 0.2, rowZ(st, st.terrace.rows - 1)), id).toBe(true)
      for (const v of Object.values(h.venues ?? {})) if (v) for (const z of [v.frontZ - v.dir, v.frontZ + v.dir]) expect(throughGate(st, v.door.x, z) || underRoar(st, v.door.x, z), id).toBe(false)
    }
  })
  it('every answer has its words', () => {
    for (const k of ['bought', 'have', 'broke', 'price', 'seat', 'none', 'queue', 'gate', 'gate.sub']) expect(HOOD_WORDS[`hood.ticket.${k}`]).toBeTruthy()
  })
})
