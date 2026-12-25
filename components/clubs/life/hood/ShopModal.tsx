'use client'
/**
 * LIFE · the game — what opens over a shop when he uses one of its things (GOLD bible §20 U20–U25, §21 exact flows).
 * He is standing in the shop in the street; these are the modals of its props, never a menu in place of the shop:
 *   U20 product inspection (a hanger, the window, the display stand, the table, a price tag, the scarf rail, the cap shelf)
 *   U21 fitting room (a mirror, the booth) · U22 heritage (the case, the frames, the tickets, the model, the label)
 *   U23 the basket (the register, the bag, the receipt, the tray; the terminal opens its real-shop half)
 *   U25 the virtual purchase (balance before and after, the exact items).  U24 lives in `LeaveCard`.
 */
import {elderKnows} from '@/lib/life/hood/stores'
import {useState} from 'react'
import type {AccItem, Item, ShirtItem, Store} from '@/lib/life/hood/stores'
import {checkout} from '@/lib/life/hood/stores'
import {BLANK, PRINT_NAME_MAX, canPrint, cleanName, cleanNumber, type Print} from '@/lib/life/hood/print'
import {CardBtn, LgCard} from './card/Card'
import {Icon} from './Icons'
import css from './hood.module.css'
import st from './store.module.css'
import type {SwapView} from '@/lib/life/hood/swapRoom'

type W = (k: string, extra?: Record<string, string>) => string
export type ShopMode = {m: 'inspect'; key: string} | {m: 'fitting'} | {m: 'heritage'; i: number} | {m: 'bag'} | {m: 'confirm'} | {m: 'note'; key: string} | {m: 'print'; key: string} | {m: 'swap'} | /** the clothes rail (Dressing.tsx, drawn by the host) */ {m: 'rail'}

const label = (w: W, i: Item) => i.type === 'shirt' ? w('hood.shop.item.shirt', {season: i.kit.season}) : i.type === 'print' ? w(`hood.shop.item.print.${i.garment}`, {design: i.title}) : i.type === 'wear' ? w(`hood.wear.${i.id}`) : w(`hood.shop.item.${i.id}`, {store: w(`hood.store.${i.store}`)})

function Picture({i, turned}: {i: Item; turned: boolean}) {
  return i.type !== 'acc'
    ? <img className={st.pic} data-turned={turned || undefined} src={i.type === 'shirt' ? i.kit.src : i.src} alt="" decoding="async" />
    : <span className={st.acc} data-acc={i.id} aria-hidden="true" />
}

export function ShopModal({w, store, mode, held, wearing, basket, onMode, onAdd, onRemove, onHold, onHeld, onEquip, onConfirm, onArchive, onReal, onClose, printOf, onPrint, onPhoto, myName = '', swap = null, onWearReal, onSwapLink}: {
  /** the Swap Room (FAN LIFE store): his real closet's shirts on the rails */ swap?: {s: 'loading' | 'out' | 'ready'; view: SwapView} | null; onWearReal?: (year: number) => void; /** from 18: out to the site's closet, after a real save */ onSwapLink?: () => void
  /** U26: the print on an owned shirt, and Apply */ printOf?: (year: number) => Print; onPrint?: (year: number, p: Print) => void; /** his name, the first suggestion for a print */ myName?: string
  w: W; store: Store; mode: ShopMode; /** what he has taken off a hanger (a preview: nothing changes hands) */ held: Item | null; /** the season he has on */ wearing: ShirtItem | null
  basket: readonly string[]; onMode: (m: ShopMode) => void; onAdd: (key: string) => void; onRemove: (key: string) => void; onHold: (year: number) => void; onHeld: (key: string | null) => void
  onEquip: (year: number) => void; onConfirm: () => void; onArchive: () => void; onReal: () => void; onClose: () => void
  /** U09: the heritage picture, looked at close (`ArchivePreview`) */
  onPhoto?: (i: number) => void
}) {
  const [turned, setTurned] = useState(false)
  const [draft, setDraft] = useState<Print | null>(null)
  const [shown, setShown] = useState<Print | null>(null)
  const wallKeys = [...(store.window ? [store.window.item.key] : []), ...store.wall.map(i => i.key).filter(k => k !== store.window?.item.key), ...store.accessories.map(a => a.key)]
  const all = (k: string): Item | null => [...(store.window ? [store.window.item] : []), ...store.wall, ...store.accessories].find(i => i.key === k) ?? null

  if (mode.m === 'inspect') {
    const i = all(mode.key); if (!i) return null
    const ix = wallKeys.indexOf(i.key), step = (d: number) => { setTurned(false); onMode({m: 'inspect', key: wallKeys[(ix + d + wallKeys.length) % wallKeys.length]!}) }
    const inBasket = basket.includes(i.key), win = store.window?.item.key === i.key ? store.window : null
    return (
      <LgCard kind="dialog" className="z-[60]" label={label(w, i)} kicker={w(`hood.store.${store.id}`)} title={label(w, i)} onClose={onClose} closeLabel={w('hood.shop.back')} life="hood-shop-inspect"
        actions={<>
          <CardBtn quiet onClick={() => setTurned(t => !t)} life="hood-shop-rotate">{w('hood.shop.rotate')}</CardBtn>
          <CardBtn quiet onClick={() => { onHeld(i.key); onMode({m: 'fitting'}) }} life="hood-shop-try">{w('hood.shop.try')}</CardBtn>
          {store.id === 'club' && <CardBtn quiet onClick={onArchive} life="hood-shop-explore">{w('hood.shop.explore')}</CardBtn>}
          {canPrint(i, store.id) && i.type === 'shirt' && onPrint && <CardBtn quiet onClick={() => { const cur = printOf?.(i.kit.year) ?? BLANK; setDraft(cur.name || cur.number ? cur : {name: cleanName(myName).trim(), number: null}); setShown(cur); onMode({m: 'print', key: i.key}) }} life="hood-shop-print">{w('hood.print.open')}</CardBtn>}
          {!i.owned && <CardBtn primary disabled={inBasket} onClick={() => onAdd(i.key)} life="hood-shop-add">{w(inBasket ? 'hood.shop.in-bag' : 'hood.shop.add', {n: String(i.price)})}</CardBtn>}
          <CardBtn quiet onClick={onClose} life="hood-shop-back">{w('hood.shop.back')}</CardBtn>
        </>}>
        <div className={st.inspect}>
          <button type="button" className={st.step + ' min-h-tap'} aria-label={w('hood.shop.prev')} onClick={() => step(-1)}><Icon n="back" /></button>
          <Picture i={i} turned={turned} />
          <button type="button" className={st.step + ' min-h-tap'} aria-label={w('hood.shop.next')} onClick={() => step(1)}><Icon n="chevron" /></button>
        </div>
        <dl className={st.tag}>
          <div><dt>{w('hood.shop.tag.kind')}</dt><dd data-kind={i.type === 'shirt' ? i.kind : 'virtual'}>{w(i.type === 'shirt' ? `hood.shop.kind.${i.kind}` : i.type === 'print' ? 'hood.shop.kind.house' : 'hood.shop.kind.virtual')}</dd></div>
          {i.type === 'shirt' && <div><dt>{w('hood.shop.tag.season')}</dt><dd>{i.kit.season}</dd></div>}
          <div><dt>{w('hood.shop.tag.price')}</dt><dd>{w('hood.shop.price', {n: String(i.price)})}</dd></div>
          <div><dt>{w('hood.shop.tag.pocket')}</dt><dd>{w('hood.shop.price', {n: String(store.money)})}</dd></div>
        </dl>
        {i.type === 'shirt' && store.id === 'club' && <p className={st.note} data-life="hood-shop-clerk">{w('hood.shop.clerk.collar')}</p>}
        {store.id === 'fanlife' && <p className={st.note} data-life="hood-shop-clerk">{w(store.real ? 'hood.shop.clerk.editions' : 'hood.shop.clerk.game')}</p>}
        {i.owned && <p className={st.note}>{w('hood.shop.owned')}</p>}
        {win?.hold && <p className={st.note}><button type="button" className={st.link + ' min-h-tap'} onClick={() => onHold(win.item.kit.year)} data-life="hood-store-hold">{w('hood.store.hold')}</button></p>}
        {win?.until !== undefined && <p className={st.note} data-life="hood-store-held">{w('hood.store.held')}</p>}
      </LgCard>
    )
  }

  if (mode.m === 'rail') return null
  if (mode.m === 'print') {
    const i = all(mode.key); if (!i || i.type !== 'shirt' || !canPrint(i, store.id) || !onPrint) return null
    const d = draft ?? BLANK, view = shown ?? BLANK, num = d.number
    return (
      <LgCard kind="sheet" className="z-[60]" label={w('hood.print.title')} kicker={w(`hood.store.${store.id}`)} title={w('hood.print.title')} onClose={() => onMode({m: 'inspect', key: i.key})} closeLabel={w('hood.shop.back')} life="hood-shop-print-sheet"
        actions={<>
          <CardBtn quiet onClick={() => setShown(d)} life="hood-print-preview">{w('hood.print.preview')}</CardBtn>
          <CardBtn quiet onClick={() => { setDraft(BLANK); setShown(BLANK) }} life="hood-print-reset">{w('hood.print.reset')}</CardBtn>
          <CardBtn primary onClick={() => { onPrint(i.kit.year, d); setShown(d); onMode({m: 'note', key: 'hood.print.done'}) }} life="hood-print-apply">{w('hood.print.apply')}</CardBtn>
        </>}>
        <div className={st.printPreview} data-life="hood-print-view">
          <img className={st.pic} data-turned src={i.kit.src} alt="" decoding="async" />
          <span className={st.printName} aria-hidden="true">{view.name}</span>
          <span className={st.printNum} aria-hidden="true">{view.number ?? ''}</span>
        </div>
        <p className={st.note}>{w('hood.print.variant', {season: i.kit.season})}</p>
        <label className={st.printField}><span>{w('hood.print.name')}</span>
          <input type="text" inputMode="text" autoCapitalize="characters" maxLength={PRINT_NAME_MAX} value={d.name} onChange={e => setDraft({...d, name: cleanName(e.target.value)})} data-life="hood-print-name" />
        </label>
        <div className={st.printField} role="group" aria-label={w('hood.print.number')}><span>{w('hood.print.number')}</span>
          <span className={css.lgStep}>
            <button type="button" className="min-h-tap" aria-label={w('hood.print.less')} disabled={num === null} onClick={() => setDraft({...d, number: num === null || num <= 1 ? null : num - 1})}>−</button>
            <output aria-live="polite">{num ?? w('hood.print.none')}</output>
            <button type="button" className="min-h-tap" aria-label={w('hood.print.more')} disabled={num === 99} onClick={() => setDraft({...d, number: cleanNumber((num ?? 0) + 1)})}>+</button>
          </span>
        </div>
      </LgCard>
    )
  }

  if (mode.m === 'swap') {
    const v = swap?.view, s = swap?.s ?? 'loading'
    return (
      <LgCard kind="sheet" className="z-[60]" label={w('hood.swap.title')} kicker={w(`hood.store.${store.id}`)} title={w('hood.swap.title')} onClose={onClose} closeLabel={w('hood.shop.close')} life="hood-swap"
        actions={<>{onSwapLink && s === 'ready' && <CardBtn quiet onClick={onSwapLink} life="hood-swap-site">{w('hood.swap.site')}</CardBtn>}<CardBtn primary onClick={onClose} life="hood-swap-close">{w('hood.shop.close')}</CardBtn></>}>
        <p className={st.note}>{w('hood.swap.line')}</p>
        {s === 'loading' && <p className={st.note} role="status">{w('hood.swap.loading')}</p>}
        {s === 'out' && <p className={st.note} data-life="hood-swap-out">{w('hood.swap.out')}</p>}
        {s === 'ready' && v && (v.rail.length === 0
          ? <p className={st.note} data-life="hood-swap-empty">{w('hood.swap.empty')}</p>
          : <ul className={st.lines} data-life="hood-swap-rail">{v.rail.map(r => <li key={r.item.id}>
              <img className={st.pic} src={r.kit.src} alt="" decoding="async" />
              <span><b>{r.kit.season}</b>{(r.item.forTrade || r.item.forSale) && <small> · {w('hood.swap.listed')}</small>}{r.item.wanters > 0 && <small> · {w('hood.swap.wanters', {n: String(r.item.wanters)})}</small>}</span>
              {r.worn ? <b>{w('hood.ward.worn')}</b> : r.wearable ? <button type="button" className={st.link + ' min-h-tap'} data-life="hood-swap-wear" onClick={() => onWearReal?.(r.kit.year)}>{w('hood.swap.wear')}</button> : <small>{w('hood.swap.later')}</small>}
            </li>)}</ul>)}
        {s === 'ready' && v && v.visitors > 0 && <p className={st.note}>{w('hood.swap.visitors', {n: String(v.visitors)})}</p>}
      </LgCard>
    )
  }

  if (mode.m === 'fitting') {
    const can = held?.type === 'shirt' && held.owned
    return (
      <LgCard kind="dialog" className="z-[60]" label={w('hood.shop.fitting')} kicker={w(`hood.store.${store.id}`)} title={w('hood.shop.fitting')} onClose={onClose} closeLabel={w('hood.shop.return')} life="hood-shop-fitting"
        actions={<>
          <CardBtn quiet onClick={() => setTurned(t => !t)} life="hood-shop-compare">{w('hood.shop.compare')}</CardBtn>
          <CardBtn primary disabled={!can} onClick={() => { if (held?.type === 'shirt') onEquip(held.kit.year) }} life="hood-shop-equip">{w('hood.shop.equip')}</CardBtn>
          <CardBtn quiet onClick={() => { onHeld(null); onClose() }} life="hood-shop-return">{w('hood.shop.return')}</CardBtn>
        </>}>
        <div className={st.mirror2} data-compare={turned || undefined}>
          <figure><figcaption>{w('hood.shop.mirror.now')}</figcaption>{wearing ? <img src={wearing.kit.src} alt="" decoding="async" /> : <span className={st.empty}>{w('hood.shop.mirror.none')}</span>}</figure>
          <figure><figcaption>{w('hood.shop.mirror.held')}</figcaption>{held ? <Picture i={held} turned={false} /> : <span className={st.empty}>{w('hood.shop.mirror.take')}</span>}</figure>
        </div>
        <p className={st.note}>{w(can ? 'hood.shop.mirror.yours' : held && !held.owned ? 'hood.shop.mirror.preview' : 'hood.shop.mirror.how')}</p>
      </LgCard>
    )
  }

  if (mode.m === 'heritage') {
    const list = store.heritage, n = list.length, k = list[((mode.i % Math.max(1, n)) + n) % Math.max(1, n)]
    return (
      <LgCard kind="dialog" className="z-[60]" label={w('hood.shop.heritage')} kicker={w(`hood.store.${store.id}`)} title={w('hood.shop.heritage')} onClose={onClose} closeLabel={w('hood.shop.close')} life="hood-shop-heritage"
        actions={<>
          <CardBtn quiet disabled={n < 2} onClick={() => onMode({m: 'heritage', i: mode.i + 1})} life="hood-shop-history">{w('hood.shop.history')}</CardBtn>
          <CardBtn primary onClick={onArchive} life="hood-shop-archive">{w('hood.shop.archive')}</CardBtn>
          <CardBtn quiet onClick={onClose} life="hood-shop-close">{w('hood.shop.close')}</CardBtn>
        </>}>
        {k ? <div className={st.heritage}><img src={k.src} alt="" decoding="async" /><p><b>{k.season}</b> {w('hood.shop.heritage.line')}</p>{onPhoto && <CardBtn quiet onClick={() => onPhoto(((mode.i % n) + n) % n)} life="hood-shop-photo">{w('hood.shop.use.frame')}</CardBtn>}{elderKnows(k) && <p className={st.note} data-life="hood-shop-elder"><b>{w('hood.shop.elder.who')}</b> {w('hood.shop.elder.line')}</p>}</div> : <p className={st.note}>{w('hood.shop.heritage.none')}</p>}
      </LgCard>
    )
  }

  if (mode.m === 'bag' || mode.m === 'confirm') {
    const c = checkout(basket, store)
    if (mode.m === 'confirm') return (
      <LgCard kind="dialog" className="z-[60]" label={w('hood.shop.confirm.title')} kicker={w(`hood.store.${store.id}`)} title={w('hood.shop.confirm.title')} onClose={() => onMode({m: 'bag'})} closeLabel={w('hood.shop.cancel')} life="hood-shop-confirm"
        actions={<><CardBtn quiet onClick={() => onMode({m: 'bag'})} life="hood-shop-cancel">{w('hood.shop.cancel')}</CardBtn><CardBtn primary disabled={!c.ok} onClick={onConfirm} life="hood-shop-ok">{w('hood.shop.confirm')}</CardBtn></>}>
        <ul className={st.lines}>{c.items.map(i => <li key={i.key}><span>{label(w, i)} · {w(i.type === 'shirt' ? `hood.shop.kind.${i.kind}` : i.type === 'print' ? 'hood.shop.kind.house' : 'hood.shop.kind.virtual')}</span><b>{w('hood.shop.price', {n: String(i.price)})}</b></li>)}</ul>
        <dl className={st.tag}><div><dt>{w('hood.shop.before')}</dt><dd>{w('hood.shop.price', {n: String(c.before)})}</dd></div><div><dt>{w('hood.shop.total')}</dt><dd>{w('hood.shop.price', {n: String(c.total)})}</dd></div><div><dt>{w('hood.shop.after')}</dt><dd>{w('hood.shop.price', {n: String(c.after)})}</dd></div></dl>
        {!c.ok && c.items.length > 0 && <p className={st.note}>{w('hood.shop.short', {n: String(c.total - c.before)})}</p>}
      </LgCard>
    )
    return (
      <LgCard kind="sheet" className="z-[60]" label={w('hood.shop.bag')} kicker={w(`hood.store.${store.id}`)} title={w('hood.shop.bag')} onClose={onClose} closeLabel={w('hood.shop.continue')} life="hood-shop-bag"
        actions={<><CardBtn quiet onClick={onClose} life="hood-shop-continue">{w('hood.shop.continue')}</CardBtn><CardBtn primary disabled={!c.items.length} onClick={() => onMode({m: 'confirm'})} life="hood-shop-checkout">{w('hood.shop.checkout')}</CardBtn></>}>
        <h3 className={st.h3}>{w('hood.shop.bag.virtual')}</h3>
        {c.items.length === 0 ? <p className={st.note}>{w('hood.shop.bag.empty')}</p> : <ul className={st.lines}>{c.items.map(i => <li key={i.key}><span>{label(w, i)}</span><b>{w('hood.shop.price', {n: String(i.price)})}</b><button type="button" className={st.link + ' min-h-tap'} onClick={() => onRemove(i.key)}>{w('hood.shop.remove')}</button></li>)}</ul>}
        <h3 className={st.h3}>{w('hood.shop.bag.real')}</h3>
        {store.real ? <p className={st.note}><button type="button" className={st.link + ' min-h-tap'} data-life="hood-real-shop" onClick={onReal}>{w('hood.shop.real')}</button></p> : <p className={st.note}>{w('hood.shop.bag.real.none')}</p>}
      </LgCard>
    )
  }

  return (
    <LgCard kind="dialog" className="z-[60]" label={w(mode.key)} kicker={w(`hood.store.${store.id}`)} title={w(mode.key)} onClose={onClose} closeLabel={w('hood.shop.close')} life="hood-shop-note"
      actions={<CardBtn primary onClick={onClose}>{w('hood.shop.close')}</CardBtn>}>
      <p>{w(`${mode.key}.sub`)}</p>
    </LgCard>
  )
}
export type {AccItem}
