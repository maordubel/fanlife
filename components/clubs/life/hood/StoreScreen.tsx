'use client'
/**
 * LIFE · the game — a shop (GOLD bible §21, `lib/life/hood/stores.ts`): the window, the shirt wall with a fitting mirror,
 * the heritage case, the counter. Virtual in the game; the real shop is a door at the counter from eighteen only.
 */
import {useState} from 'react'
import {tryOn, type Store, type StoreId} from '@/lib/life/hood/stores'
import {Icon} from './Icons'
import css from './hood.module.css'
import st from './store.module.css'
import {useHoldLane} from './card/bus'

type W = (k: string, extra?: Record<string, string>) => string

export function StoreScreen({w, store, open, onStore, onBuy, onHold, onWear, onReal, onClose}: {w: W; store: Store; open: StoreId[]; onStore: (id: StoreId) => void; onBuy: (year: number) => void; onHold: (year: number) => void; onWear: (year: number) => void; onReal: () => void; onClose: () => void}) {
  useHoldLane()
  const [held, setHeld] = useState<number | null>(null)
  const kit = held !== null ? tryOn(store, held) : null
  return (
    <section className={css.lgScreen + ' ' + css.lgPanelPage} data-solid="true" aria-label={w(`hood.store.${store.id}`)} data-life="hood-store" data-store={store.id}>
      <div className={css.lgBar}><span className={css.lgBrandMark}>{w('hood.brand')}</span><span /><button type="button" className={css.lgIconBtn} aria-label={w('hood.store.leave')} onClick={onClose}><Icon n="close" /></button></div>
      <div className={st.shop}>
        <header className={st.sign}><div><h1>{w(`hood.store.${store.id}`)}</h1><small>{w(`hood.store.${store.id}.sub`)}</small></div><span className={st.purse}>{w('hood.store.purse', {n: String(store.money)})}</span></header>
        {open.length > 1 && <div className={st.doors} role="group" aria-label={w('hood.store.which')}>{open.map(id => <button key={id} type="button" aria-pressed={id === store.id} onClick={() => { setHeld(null); onStore(id) }}>{w(`hood.store.${id}`)}</button>)}</div>}
        {store.window && (
          <div className={st.window} data-life="hood-store-window">
            <img src={store.window.kit.src} alt="" decoding="async" />
            <div><h2>{w('hood.store.window')}</h2><p>{w('hood.store.window.line', {season: store.window.kit.season})}</p>
              <button type="button" className={st.btn} disabled={!store.window.can} onClick={() => onBuy(store.window!.kit.year)}>{store.window.can ? w('hood.store.buy', {n: String(store.window.price)}) : w('hood.store.short', {n: String(store.window.price - store.money)})}</button>
              {store.window.hold && <button type="button" className={st.ghostBtn} data-life="hood-store-hold" onClick={() => onHold(store.window!.kit.year)}>{w('hood.store.hold')}</button>}
              {store.window.until !== undefined && <p data-life="hood-store-held">{w('hood.store.held')}</p>}</div>
          </div>
        )}
        <div className={st.body}>
          {store.id === 'club' && (
            <section className={st.shelf} aria-label={w('hood.store.wall')}>
              <h2>{w('hood.store.wall')}</h2>
              {store.wall.length === 0 ? <p className={st.none}>{w('hood.store.wall.none')}</p> : (
                <ul className={st.wall}>{store.wall.map(k => (
                  <li key={k.year} data-state={k.state} data-held={held === k.year || undefined}>
                    <img src={k.src} alt="" loading="lazy" decoding="async" /><b>{k.season}</b><small>{w(`hood.store.state.${k.state}`)}</small>
                    <button type="button" className="min-h-tap" aria-pressed={held === k.year} onClick={() => setHeld(held === k.year ? null : k.year)}>{w(held === k.year ? 'hood.store.hang' : 'hood.store.try')}</button>
                  </li>))}</ul>)}
            </section>
          )}
          {store.id === 'club' && (
            <aside className={st.mirror} aria-live="polite" data-life="hood-store-mirror">
              {kit ? <>
                <img src={kit.src} alt={w('hood.store.mirror.on', {season: kit.season})} decoding="async" />
                <p>{w('hood.store.mirror.on', {season: kit.season})}</p>
                {kit.state === 'owned' && <button type="button" className={st.btn} onClick={() => onWear(kit.year)}>{w('hood.store.wear')}</button>}
                {kit.state === 'window' && store.window && <button type="button" className={st.btn} disabled={!store.window.can} onClick={() => onBuy(kit.year)}>{w('hood.store.buy', {n: String(store.window.price)})}</button>}
                {kit.state === 'lived' && <p>{w('hood.store.mirror.later')}</p>}
              </> : <p>{w('hood.store.mirror.empty')}</p>}
            </aside>
          )}
          {store.heritage.length > 0 && (
            <section className={st.shelf} aria-label={w('hood.store.case')}>
              <h2>{w('hood.store.case')}</h2>
              <ul className={st.case}>{store.heritage.map(k => <li key={k.year}><img src={k.src} alt="" loading="lazy" decoding="async" /><small>{k.season}</small></li>)}</ul>
            </section>
          )}
          {store.id === 'fanlife' && <p className={st.none}>{w('hood.store.fanlife.line')}</p>}
          <section className={st.counter} aria-label={w('hood.store.counter')}>
            <p>{w('hood.store.counter.line')}</p>
            {store.real && <button type="button" className={st.ghostBtn} data-life="hood-real-shop" onClick={onReal}>{w('hood.shop.real')}</button>}
            <button type="button" className={st.ghostBtn} onClick={onClose}>{w('hood.store.leave')}</button>
          </section>
        </div>
      </div>
    </section>
  )
}
