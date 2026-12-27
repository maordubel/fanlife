'use client'
/**
 * LIFE · THE CHANGING ROOM (owner, 25.12.2026; rule life-closet). He stands in the glass as he is dressed this moment, the
 * parts of his clothes are one row under him, and what hangs there is one rail for the thumb: a tap and it is on him.
 * In the cupboard it holds what he has and says how the rest comes to him; at the FAN LIFE store it is the rail of
 * what is for sale: a tap tries it on, and only the button under it takes his money.
 */
import {useEffect, useRef, useState} from 'react'
import {SLOTS, type Slot} from '@/lib/life/hood/closet'
import type {Tile} from '@/lib/life/hood/dressing'
import {Icon} from './Icons'
import d from './dressing.module.css'

type W = (k: string, extra?: Record<string, string>) => string
/** the five parts, drawn in one line weight */
const PART: Record<Slot, string> = {
  top: 'M9 4 4 7l2 4 2-1v10h8V10l2 1 2-4-5-3c-.6 1.4-1.7 2-3 2S9.600 5.400 9 4Z',
  bottom: 'M7 4h10l1.500 16h-4.500L12 10l-2 10H5.500L7 4Zm0 3h10',
  shoes: 'M3.500 8.500c1.600 1.200 3.400 1.200 5 0l3.500 3.500 6 1.400c1.700.4 2.500 1.300 2.500 2.800v1.300h-17v-9Zm0 6h17',
  head: 'M4 15c0-5 3.200-8.500 7.500-8.500S19 10 19 15H4Zm12 0c2.500 0 4.500.8 5 2.500-3-.6-6-.6-9-.6',
  extra: 'M6 10h12l1 10H5l1-10Zm3 0V8c0-2.200 1.200-3.500 3-3.500S15 5.800 15 8v2',
}
export const nameOf = (w: W, t: Tile): string => t.kind === 'shirt' ? w('hood.shop.item.shirt', {season: t.season ?? ''}) : t.kind === 'print' ? w(`hood.shop.item.print.${t.garment}`, {design: t.title ?? ''}) : w(`hood.wear.${t.ref}`)

export function Dressing({w, photo, rails, money, sale = false, trying = null, slot: first = 'top', onWear, onTry, onBuy, onMix}: {
  w: W; /** him, as he is dressed now (stage.ts → heroPhoto) */ photo: string | null; rails: Record<Slot, readonly Tile[]>; money: number
  /** the store's rail: a tap tries on, the button buys */ sale?: boolean; /** what he tries on and does not own */ trying?: string | null; slot?: Slot
  onWear: (t: Tile) => void; onTry?: (t: Tile | null) => void; onBuy?: (t: Tile) => void; onMix?: () => void
}) {
  const slots = SLOTS.filter(s => rails[s].length > 0), [at, setAt] = useState<Slot>(first), slot = slots.includes(at) ? at : slots[0] ?? 'top'
  const [look, setLook] = useState<string | null>(null), list = rails[slot], tried = list.find(t => t.key === trying) ?? null, seen = tried ?? list.find(t => t.key === look) ?? list.find(t => t.on) ?? null
  const worn = list.find(t => t.on)?.key ?? '', rail = useRef<HTMLUListElement | null>(null)
  useEffect(() => { rail.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({block: 'nearest', inline: 'center'}) }, [slot, worn])
  const tap = (t: Tile) => { setLook(t.key); if (t.has) { onTry?.(null); onWear(t) } else if (sale) onTry?.(t.key === trying ? null : t) }
  const how = !seen ? '' : seen.has ? w(seen.on ? 'hood.wear.on' : 'hood.wear.yours') : seen.won ? w('hood.wear.won', {title: w(`story.m.${seen.won}.title`)}) : sale ? w('hood.wear.try') : w('hood.wear.store', {n: String(seen.price ?? 0)})
  return (
    <section className={d.room} aria-label={w('hood.wear.title')} data-life="hood-dressing" data-sale={sale || undefined}>
      <figure className={d.glass} data-guide="glass">
        {photo ? <img key={photo.length} src={photo} alt={w('hood.bag.portrait')} /> : <span aria-hidden="true" />}
        {onMix && <button type="button" className={d.mix + ' min-h-tap'} aria-label={w('hood.wear.mix')} title={w('hood.wear.mix')} data-life="hood-wear-mix" onClick={() => { setLook(null); onMix() }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h3.500c5 0 6 10 11 10H21m0 0-3-3m3 3-3 3M3 17h3.500c1.700 0 2.900-1.100 3.900-2.700M13.600 9.700C14.600 8.100 15.800 7 17.500 7H21m0 0-3-3m3 3-3 3" /></svg><span>{w('hood.wear.mix')}</span></button>}
      </figure>
      <div className={d.side}>
        <div className={d.parts} role="tablist" aria-label={w('hood.wear.parts')}>
          {slots.map(s => <button key={s} type="button" role="tab" aria-selected={s === slot} className="min-h-tap" data-life={`hood-wear-${s}`} onClick={() => { setAt(s); setLook(null); onTry?.(null) }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={PART[s]} /></svg><span>{w(`hood.wear.part.${s}`)}</span></button>)}
        </div>
        <ul className={d.rail} ref={rail} key={slot}>
          {list.map(t => <li key={t.key}>
            <button type="button" aria-pressed={t.on || t.key === trying} data-has={t.has} data-kind={t.kind} aria-label={nameOf(w, t)} data-life={`hood-tile-${t.ref}`} onClick={() => tap(t)}>
              <img src={t.src} alt="" loading="lazy" decoding="async" draggable={false} />
              {!t.has && <em>{t.won ? <Icon n="lock" /> : <><Icon n="coin" />{t.price}</>}</em>}
              {t.on && <i aria-hidden="true"><Icon n="check" /></i>}
            </button></li>)}
        </ul>
        <div className={d.tell} role="status">
          <p><b>{seen ? nameOf(w, seen) : w(`hood.wear.none.${slot}`)}</b>{seen && <span>{how}</span>}</p>
          {sale && seen && !seen.has && seen.price !== undefined && <button type="button" className={d.buy + ' min-h-tap'} data-life="hood-wear-buy" disabled={money < seen.price} onClick={() => { onBuy?.(seen); onTry?.(null) }}>{money < seen.price ? w('hood.ward.window.short', {n: String(seen.price - money)}) : w('hood.ward.buy', {n: String(seen.price)})}</button>}
          {seen?.has && seen.on && (seen.kind !== 'shirt') && <button type="button" className={d.off + ' min-h-tap'} data-life="hood-wear-off" onClick={() => { setLook(null); onWear(seen) }}>{w('hood.ward.off')}</button>}
        </div>
      </div>
    </section>
  )
}
