'use client'
/**
 * LIFE · the hood — U37 TRAVEL (GOLD 20_SCREENS: "known journey, ticket, companion"; Choose seat / Board / Cancel). The
 * away list's second decision (trip.ts) as the journey itself: the way he picked and its fare against his pocket, the
 * mate he said he would wait for, and the seats as they are (one too few). He chooses a seat, then boards; Cancel puts
 * the list back on the corner for another day. Phone: a sheet; desktop: a card. No words in code.
 */
import {langDir, screenLang} from '@/lib/life/hood/lang'
import {useState} from 'react'
import {SEATS, TRIP, type Seat, type Way} from '@/lib/life/hood/trip'
import css from './citymap.module.css'
import tc from './travel.module.css'

type W = (k: string, v?: Record<string, string>) => string

export function TravelSheet({w, way, money, mate, onBoard, onCancel}: {w: W; way: Way; money: number; mate: string; onBoard: (seat: Seat) => void; onCancel: () => void}) {
  const [seat, setSeat] = useState<Seat | null>(null)
  const fare = TRIP.fare[way]
  return (
    <section className={tc.sheet + " z-[64]"} dir={langDir(screenLang())} role="dialog" aria-modal="true" aria-label={w('hood.travel.title')} data-life="hood-travel">
      <p className={tc.kicker}>{w('hood.travel.title')}</p>
      <h2 className={tc.title}>{w(`hood.trip.seat.title.${way}`)}</h2>
      <dl className={tc.facts}>
        <div><dt>{w('hood.travel.journey')}</dt><dd>{w(`hood.travel.way.${way}`)}</dd></div>
        <div><dt>{w('hood.travel.ticket')}</dt><dd data-short={money < fare}>{w('hood.travel.fare', {fare: String(fare), money: String(money)})}</dd></div>
        <div><dt>{w('hood.travel.with')}</dt><dd>{mate}</dd></div>
      </dl>
      <p className={tc.label}>{w('hood.travel.choose')}</p>
      <div className={tc.seats} role="radiogroup" aria-label={w('hood.travel.choose')}>
        {SEATS.map(q => (
          <button key={q} type="button" role="radio" aria-checked={seat === q} className={tc.seat + ' min-h-tap'} data-life={`hood-travel-seat-${q}`} onClick={() => setSeat(q)}>
            <i aria-hidden="true" data-seat={q} /><span>{w(`hood.trip.seat.${way}.${q}`)}</span>
          </button>
        ))}
      </div>
      <div className={css.acts} data-two="true">
        <button type="button" className={css.btn + ' min-h-tap'} data-life="hood-travel-cancel" onClick={onCancel}>{w('hood.travel.cancel')}</button>
        <button type="button" className={css.btn + ' ' + css.main + ' min-h-tap'} data-life="hood-travel-board" disabled={!seat} onClick={() => seat && onBoard(seat)}>{w('hood.travel.board')}</button>
      </div>
    </section>
  )
}
