'use client'
/**
 * LIFE · SHOPPING ON FOOT (owner, 22.12.2026; rule `life-shops-apart`). He is in the shop with his own body the whole
 * time: the goods stand on the shelves, a small tag comes up beside the one he faces, and one action takes it into his
 * hands. What is here is only what a shop puts in front of you: the tag, the few things you can do with what you hold,
 * the till, and the page of a real product. The room, the goods, his hands and the lens are the stage's
 * (`rush-render/look/shopScene.ts`); what may be sold where is `merchants.ts`; the money moves in `stores.commit` only.
 */
import {useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type MutableRefObject, type ReactNode} from 'react'
import {OPEN} from '@/lib/life/hood/accept'
import {langDir, type Lang} from '@/lib/life/hood/lang'
import {bagTakes} from '@/lib/life/hood/merchants'
import {inShop, type ShopId, type ShopPlan} from '@/lib/life/hood/places/shop'
import {realPrice, type RealGood} from '@/lib/life/hood/realGoods'
import {keeperSays, type KeeperEvent} from '@/lib/life/hood/keeper'
import {catalogue, emptied, fillSlots, goodOfItem, floorBack, FLOOR0, step, type Floor, type FloorEvent, type FloorGood, type Placed, type Shelf} from '@/lib/life/hood/shopFloor'
import {slotFacing, slotsOf} from '@/lib/life/hood/shopSlots'
import {checkout, type Item, type Store} from '@/lib/life/hood/stores'
import {printOf} from '@/lib/life/store/prints'
import {shopWear, wornHat, wornPrint, type Flags} from '@/lib/life/hood/shopWear'
import {canPrint} from '@/lib/life/hood/print'
import {loadKitWear, type KitWear} from '@/lib/life/hood/kitWear'
import type {HoodThings} from '@/lib/life/hood/things'
import type {Stage} from '@/lib/life/rush-render/stage'
import f from './shop-floor.module.css'

type W = (k: string, extra?: Record<string, string>) => string
export type FloorApi = {
  /** the good he is facing, if his hands are free */ facing(): Placed | null
  /** E, or the thumb's button: takes the thing he faces */ use(): void
  open(shop: ShopId, view: 'mirror' | 'counter' | 'terminal'): void
  /** something of the shop stands over the walk (the walk stops, the picture does not) */ busy(): boolean
  /** one step back (the phone's Back): the panel closes, or what he holds goes back */ back(): void
  /** his own thumb took the walk to the glass or the till back: nothing opens there */ walkCancelled(): void
}
export type ShopFloorProps = {
  w: W; lang: Lang; plans: Record<ShopId, ShopPlan>; things: HoodThings | null | undefined; skin: {p: string; s: string}
  age: number; /** the year he was born */ born: number; playing: boolean; reduced: boolean
  stage: () => Stage | null; at: () => {x: number; z: number; heading: number} | null
  store: (id: ShopId) => Store
  api: MutableRefObject<FloorApi | null>
  /** the walk stops (true) or goes on */ onHold: (v: boolean) => void
  /** he walks there himself */ onWalk: (to: {x: number; z: number} | null) => void
  onPay: (shop: ShopId, keys: readonly string[]) => boolean
  /** what he has on now, and the store's own things among it */ wearing: KitWear | null; flags: Flags; onPrintWear: (ref: string) => void
  onReserve: (year: number) => void; onWear: (year: number) => void; onArchive: () => void; /** the clothes rail of the FAN LIFE store (Dressing.tsx) */ onRail?: () => void; onPrint: (shop: ShopId, key: string) => void
  /** out to the real shop, after a true save */ onLeave: (href: string) => void
  cue: (name: string) => void
  /** another screen of the game stands over the shop now: nothing is drawn, the visit is kept */ covered: boolean
}
const GARMENT = new Set(['shirt', 'tee', 'hoodie', 'jacket'])

export function ShopFloor(p: ShopFloorProps) {
  const {w, lang, plans} = p, wornNow = {top: wornPrint(p.flags), hat: wornHat(p.flags)}, printWorn = (ref: string) => wornNow.top?.ref === ref || wornNow.hat?.ref === ref
  const [shop, setShop] = useState<ShopId | null>(null), [near, setNear] = useState<Placed | null>(null)
  const [floor, setFloor] = useState<Floor>(FLOOR0), fr = useRef(floor); fr.current = floor
  const [sold, setSold] = useState<{shop: ShopId; items: Item[]; total: number; after: number} | null>(null)
  const [spin, setSpin] = useState(0), [wear, setWear] = useState<KitWear | null>(null), [going, setGoing] = useState<'mirror' | 'counter' | null>(null)
  const pr = useRef(p); pr.current = p
  // the keeper's line is drawn here, with his name: the game's own strip is hidden while a panel of the shop is up
  const [line, setLine] = useState<{id: number; shop: ShopId; text: string} | null>(null), lineId = useRef(0)
  useEffect(() => { if (!line) return; const t = window.setTimeout(() => setLine(null), OPEN.voiceMs); return () => window.clearTimeout(t) }, [line])
  // the keeper: one visit's memory (what he has said, what went back, whether anything was bought) and how often he has been here
  /** the picture was built again under an open visit (another quality): what is in his hands is put into it again */
  const [rebuilt, setRebuilt] = useState(0)
  const visit = useRef({said: new Set<string>(), backs: 0, bought: false}), visits = useRef<Record<ShopId, number>>({club: 0, fanlife: 0})
  const keeper = useCallback((s: ShopId, e: KeeperEvent) => { const l = keeperSays(s, e, visit.current.said); if (l) { visit.current.said.add(l.key); setLine({id: ++lineId.current, shop: s, text: pr.current.w(l.key, l.extra)}) } }, [])
  const nearRef = useRef<Placed | null>(null), shopRef = useRef<ShopId | null>(null), tag = useRef<HTMLDivElement | null>(null), goingRef = useRef(going); goingRef.current = going
  const drag = useRef<{id: number; x: number} | null>(null), spinRef = useRef(0), greeted = useRef<Partial<Record<ShopId, number>>>({}), bagUntil = useRef(0), bagOf = useRef<ShopId | null>(null)
  const send = useCallback((e: FloorEvent) => { const n = step(fr.current, e); fr.current = n; setFloor(n) }, [])
  const goods = useMemo<readonly RealGood[]>(() => p.things?.goods ?? [], [p.things])

  /* what stands on the slots: again when he is a year older, or has bought something */
  const club = p.store('club'), fan = p.store('fanlife')
  const sig = `${p.age}|${club.window?.item.key ?? ''}|${club.wall.length}|${fan.wall.length}|${fan.prints.filter(x => x.owned).length}`
  const placed = useMemo<Record<ShopId, Placed[]>>(() => ({club: fillSlots('club', slotsOf(plans.club), club, [], p.age), fanlife: fillSlots('fanlife', slotsOf(plans.fanlife), fan, goods, p.age)}), [sig, goods, plans]) // eslint-disable-line react-hooks/exhaustive-deps
  const placedRef = useRef(placed); placedRef.current = placed
  const goodOf = (key: string): FloorGood | null => { const on = [...placed.club, ...placed.fanlife].find(x => x.good.key === key)?.good; if (on) return on
    for (const s of [club, fan]) { const i = [s.window?.item, ...s.wall, ...s.prints, ...s.accessories].find(x => x?.key === key); if (i) return goodOfItem(i) } return null }
  const [shelf, setShelf] = useState<Shelf | 'all'>('all')

  /* each frame: which shop, which thing, where its tag stands */
  useEffect(() => {
    let raf = 0, n = 0, filled: unknown = null, last: Stage | null = pr.current.stage()
    const tick = () => {
      raf = requestAnimationFrame(tick); n++
      const q = pr.current, st = q.stage(), s = q.at(); if (!st?.shopping || !s) return
      if (filled !== placedRef.current || last !== st) { if (last !== st) { setRebuilt(v => v + 1); if (bagUntil.current && bagOf.current) st.shopping.bag(bagOf.current) } filled = placedRef.current; last = st; for (const id of ['club', 'fanlife'] as const) st.shopping.fill(id, placedRef.current[id]) }
      const id = (['club', 'fanlife'] as const).find(k => inShop(q === pr.current ? q.plans[k] : plans[k], s.x, s.z)) ?? null
      if (id !== shopRef.current) { const was = shopRef.current; shopRef.current = id; setShop(id)
        if (id) { q.cue('bell'); visit.current = {said: new Set(), backs: 0, bought: false}; const now = performance.now(), again = visits.current[id]++ > 0
          if (now - (greeted.current[id] ?? -1e9) > 60e3) { greeted.current[id] = now; const real = placedRef.current[id].some(x => x.good.real); window.setTimeout(() => { if (shopRef.current === id) keeper(id, {t: 'enter', again, real}) }, 1400) } }
        else if (was) { if (visit.current.backs > 0 && !visit.current.bought) keeper(was, {t: 'leave', bought: false}); send({t: 'left', shop: was}); setGoing(null) } }
      if (bagUntil.current && performance.now() > bagUntil.current && !id) { bagUntil.current = 0; st.shopping.bag(null) }
      const free = q.playing && !q.covered && fr.current.view === 'floor' && !fr.current.hand && !goingRef.current
      if (n % 5 === 0) { const shown = id ? st.shopping.goods[id]?.shown() : null, off = emptied(fr.current)
        const list = id && shown ? placedRef.current[id].filter(x => shown.has(x.slot.id) && !off.includes(x.slot.id)) : []
        const hit = id && free ? slotFacing(list.map(x => x.slot), s, nearRef.current?.slot.id ?? null) : null, got = hit ? list.find(x => x.slot.id === hit.id) ?? null : null
        if (got?.slot.id !== nearRef.current?.slot.id || got?.good.key !== nearRef.current?.good.key) { nearRef.current = got; setNear(got) } }
      const el = tag.current, t = nearRef.current
      if (el && t) { const low = t.slot.kind === 'hang' || t.slot.kind === 'dress' ? -0.34 : t.slot.kind === 'scarf' ? -0.4 : 0.16, a = st.project(t.slot.x, t.slot.y + low, t.slot.z), b = el.parentElement!.getBoundingClientRect(), ew = el.offsetWidth, eh = el.offsetHeight
        const x = Math.max(10, Math.min(b.width - ew - 10, a.x + 18)); let y = Math.max(b.height * 0.2, Math.min(b.height * 0.68 - eh, a.y - eh / 2))
        // the hand's button stands where his hand is: the tag goes over it, never across it
        const use = document.querySelector('[data-life="hood-use"] > button')?.getBoundingClientRect(), ux = (use?.left ?? 0) - b.left, uy = (use?.top ?? 0) - b.top
        if (use && ux < x + ew && ux + use.width > x && uy < y + eh + 8 && uy + use.height > y - 8) y = Math.max(b.height * 0.12, uy - eh - 10)
        el.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`; el.dataset.on = String(a.visible) }
      // he has carried it there on his own feet
      const g = goingRef.current; if (g && id && !q.covered) { const to = goal(q.plans[id], g); if (Math.hypot(to.x - s.x, to.z - s.z) < 1.35) { setGoing(null); q.onWalk(null); send({t: g}) } }
    }
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf)
  }, [plans, send, keeper])

  /* what his body does with it */
  const hand = floor.hand ? goodOf(floor.hand.key) : null, handSlot = floor.hand ? placed[shop ?? 'club'].find(x => x.slot.id === floor.hand!.slot)?.slot ?? null : null
  const firstBag = shop ? floor.bags[shop][0] : undefined, lead = hand ?? (firstBag ? goodOf(firstBag) : null)
  const mode = floor.view === 'hand' || floor.view === 'details' ? 'hand' : floor.view === 'mirror' ? 'mirror' : floor.view === 'counter' || floor.view === 'paid' || floor.view === 'terminal' ? 'counter' : lead ? 'arm' : null
  useEffect(() => { const s = p.stage()?.shopping; if (!s) return; s.goods.club?.empty(shop === 'club' ? emptied(floor) : []); s.goods.fanlife?.empty(shop === 'fanlife' ? emptied(floor) : []) }, [floor, shop, p.playing, rebuilt]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const s = p.stage()?.shopping; if (!s) return
    s.set(shop && mode ? {shop, mode, good: floor.view === 'terminal' ? null : lead, slot: mode === 'hand' && handSlot ? {x: handSlot.x, z: handSlot.z, face: handSlot.face} : null, spin, wear: mode === 'mirror' ? wear : null, paid: floor.view === 'paid'} : null) }, [shop, mode, lead?.key, handSlot, spin, wear, floor.view, rebuilt]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (floor.view === 'mirror' && lead?.item?.type === 'print') { const it = lead.item; setWear(it.garment === 'bucket' ? shopWear(wornNow.top, printOf(it.ref), p.wearing) : shopWear(printOf(it.ref), wornNow.hat, null)); return }
    if (floor.view !== 'mirror' || lead?.item?.type !== 'shirt') { setWear(null); return } let on = true
    void loadKitWear(p.things, lead.item.kit.year, {main: p.skin.p, second: p.skin.s}).then(k => { if (on) setWear(k) }); return () => { on = false } }, [floor.view, lead?.key]) // eslint-disable-line react-hooks/exhaustive-deps
  const busy = floor.view !== 'floor'
  useEffect(() => { p.onHold(busy) }, [busy]) // eslint-disable-line react-hooks/exhaustive-deps

  const take = () => { const t = nearRef.current; if (!t || fr.current.view !== 'floor') return; spinRef.current = 0; setSpin(0); p.cue('pickup'); send({t: 'take', key: t.good.key, slot: t.slot.id}); nearRef.current = null; setNear(null)
    if (shopRef.current) { const s = shopRef.current; window.setTimeout(() => { if (fr.current.view === 'hand') keeper(s, {t: 'take', good: t.good, born: p.born}) }, 1800) } }
  /** a thing chosen on the page: off its shelf when it stands on one */
  const pick = (key: string) => { spinRef.current = 0; setSpin(0); p.cue('pickup'); send({t: 'take', key, slot: placed[shop ?? 'club'].find(x => x.good.key === key && !emptied(fr.current).includes(x.slot.id))?.slot.id ?? ''}) }
  const walk = (to: 'mirror' | 'counter') => { const s = shopRef.current; if (!s) return; p.cue('click'); fr.current = {...fr.current, view: 'floor'}; setFloor(fr.current); setGoing(to); p.onWalk(goal(plans[s], to)) }
  // a walk that something stopped (a chair, a person who will not move) still ends where he was going; the count waits while another screen is up
  useEffect(() => { if (!going || p.covered) return; const t = window.setTimeout(() => { if (goingRef.current === going) { setGoing(null); pr.current.onWalk(null); send({t: going}) } }, 9000); return () => window.clearTimeout(t) }, [going, send, p.covered])
  const putBack = () => { p.cue('pickup'); send({t: 'back'}); visit.current.backs++; if (shopRef.current) keeper(shopRef.current, {t: 'back', times: visit.current.backs}) }
  const close = () => { p.cue('click'); send({t: 'close'}) }
  const turn = (d: number) => { spinRef.current += d; setSpin(spinRef.current) }

  const back = () => { const b = floorBack(fr.current.view); if (b === 'put-back') putBack(); else if (b === 'leave-till') leaveTill(); else if (b === 'close') close() }
  p.api.current = {facing: () => nearRef.current, use: take, busy: () => fr.current.view !== 'floor', open: (s, v) => { if (shopRef.current === s) send({t: v}) }, back, walkCancelled: () => { goingRef.current = null; setGoing(null) }}
  // the street session is over: the hands and the paper bag go with the visit that held them
  useEffect(() => () => { const s = pr.current.stage()?.shopping; s?.set(null); s?.bag(null); pr.current.onWalk(null) }, [])

  /* keys: Escape steps back, the arrows turn it */
  useEffect(() => { if (!busy || p.covered) return; const k = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); back() }
    else if (fr.current.view === 'hand' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); turn(e.key === 'ArrowLeft' ? -0.35 : 0.35) } }
    window.addEventListener('keydown', k, true); return () => window.removeEventListener('keydown', k, true) }) // eslint-disable-line react-hooks/exhaustive-deps

  const name = (g: FloorGood): string => g.real ? g.real.title : g.item?.type === 'shirt' ? w('hood.shop.item.shirt', {season: g.item.kit.season}) : g.item?.type === 'print' ? w(`hood.shop.item.print.${g.item.garment}`, {design: g.item.title}) : g.item?.type === 'acc' ? w(`hood.shop.item.${g.item.id}`, {store: w(`hood.store.${g.item.store}`)}) : ''
  const kindLine = (g: FloorGood): string => g.real ? w('hood.floor.tag.real') : g.item?.type === 'shirt' ? w(`hood.shop.kind.${g.item.kind}`) : g.item?.type === 'print' ? w('hood.shop.kind.house') : w('hood.shop.kind.virtual')
  const coins = (n: number) => w('hood.shop.price', {n: String(n)})
  const cost = (g: FloorGood): ReactNode => g.real ? <><b dir="ltr">{realPrice(g.real.price, g.real.currency, lang)}</b>{g.real.was !== null && <s dir="ltr">{realPrice(g.real.was, g.real.currency, lang)}</s>}</> : <b>{g.item!.owned ? w('hood.floor.tag.owned') : coins(g.item!.price)}</b>

  const store = shop ? (shop === 'club' ? club : fan) : null, keys = shop ? [...floor.bags[shop], ...(hand?.item && !hand.item.owned && !floor.bags[shop].includes(hand.key) ? [hand.key] : [])] : []
  const bill = store ? checkout(keys, store) : null
  const pay = () => { if (!shop || !bill?.ok) return; const b = bill; if (!p.onPay(shop, keys)) return; p.cue('coin'); setSold({shop, items: b.items, total: b.total, after: b.after}); fr.current = {...fr.current, hand: null}; send({t: 'paid', shop}); window.setTimeout(() => p.cue('page'), 700) }
  /** bought where he stands: this one thing, at its price, and the keeper wraps it */
  const buyNow = () => { const i = hand?.item; if (!shop || !store || !i || i.owned) return; const b = checkout([i.key], store); if (!b.ok || !p.onPay(shop, [i.key])) return
    p.cue('coin'); setSold({shop, items: b.items, total: b.total, after: b.after}); const kept = floor.bags[shop].filter(k => k !== i.key); fr.current = {...fr.current, hand: null}; send({t: 'paid', shop}); fr.current = {...fr.current, bags: {...fr.current.bags, [shop]: kept}}; setFloor(fr.current); window.setTimeout(() => p.cue('page'), 700) }
  const wearIt = (i: Item) => { if (i.type === 'shirt') p.onWear(i.kit.year); else if (i.type === 'print' && !printWorn(i.ref)) p.onPrintWear(i.ref) }
  function leaveTill() { const s = shopRef.current; if (s) { pr.current.stage()?.shopping?.bag(s); bagOf.current = s; bagUntil.current = performance.now() + 90e3; visit.current.bought = true; keeper(s, {t: 'leave', bought: true}) } p.cue('pickup'); setSold(null); send({t: 'close'}) }
  const drop = (k: string) => { if (fr.current.hand?.key === k) { fr.current = {...fr.current, hand: null}; setFloor(fr.current) } send({t: 'drop', key: k}); p.cue('pickup') }

  if (p.covered) return null
  const free = p.playing && !busy
  return <div className={f.root} dir={langDir(lang)} data-life="hood-floor" data-view={floor.view}>
    {free && near && <div ref={tag} className={f.tag} data-real={!!near.good.real} data-on="false" role="status" data-life="hood-floor-tag">
      <i aria-hidden="true" /><span>{kindLine(near.good)}</span><strong>{name(near.good)}</strong><em>{near.good.real ? w('hood.floor.tag.from', {price: realPrice(near.good.real.price, near.good.real.currency, lang)}) : near.good.item!.owned ? w('hood.floor.tag.owned') : coins(near.good.item!.price)}</em>
    </div>}
    {free && shop && <div className={f.arm} data-life="hood-floor-arm">
      <button type="button" className="min-h-tap" data-life="hood-floor-btn-all" onClick={() => { p.cue('page'); send({t: 'list'}) }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h7v6H4zM13 5h7v6h-7zM4 13h7v6H4zM13 13h7v6h-7z" /></svg>{w('hood.floor.all')}</button>
      {shop === 'fanlife' && p.onRail && <button type="button" className={'min-h-tap'} data-life="hood-floor-btn-rail" onClick={() => { p.cue('pickup'); p.onRail!() }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7.500a2 2 0 1 1 2-2M12 7.500V9l8.500 7c.9.8.4 2-.7 2H4.200c-1.100 0-1.600-1.200-.7-2L12 9" /></svg>{w('hood.wear.rail')}</button>}
      {floor.bags[shop].length > 0 && <button type="button" data-life="hood-floor-btn-counter" onClick={() => walk('counter')} className="min-h-tap"><b>{floor.bags[shop].length}</b>{w('hood.floor.counter')}</button>}
      {shop === 'fanlife' && floor.bags.real.length > 0 && <button type="button" data-life="hood-floor-btn-real-bag" data-real onClick={() => send({t: 'terminal'})} className="min-h-tap"><b>{floor.bags.real.length}</b>{w('hood.floor.real.bag')}</button>}
    </div>}

    {floor.view === 'list' && store && shop && (() => { const all = catalogue(store), shelves = (['shirts', 'designs', 'extras'] as const).filter(s => all.some(x => x.shelf === s)), on = shelf !== 'all' && shelves.includes(shelf) ? shelf : 'all'
      return <Panel label={w('hood.floor.all.title')} life="hood-floor-list" tall>
        <button type="button" data-life="hood-floor-btn-close" className={f.x + ' ' + f.shut + ' min-h-tap'} aria-label={w('hood.floor.close')} onClick={close}><Cross /></button>
        <header className={f.head}><div><span className={f.kind}>{w(`hood.store.${shop}`)}</span><h2>{w('hood.floor.all.title')}</h2><p className={f.fine}>{w('hood.floor.pocket', {n: coins(store.money)})}</p></div></header>
        {shelves.length > 1 && <div className={f.shelves} role="group" aria-label={w('hood.floor.all.title')}>{(['all', ...shelves] as const).map(s => <button key={s} type="button" className="min-h-tap" aria-pressed={on === s} onClick={() => { p.cue('click'); setShelf(s) }}>{w(`hood.floor.shelf.${s}`)}</button>)}</div>}
        <ul className={f.tiles}>{all.filter(x => on === 'all' || x.shelf === on).map(x => <li key={x.good.key}><button type="button" data-life="hood-floor-tile" data-state={x.owned ? 'owned' : x.need ? 'short' : 'can'} onClick={() => pick(x.good.key)}>
          {x.good.src ? <img src={x.good.src} alt="" loading="lazy" decoding="async" /> : <i data-acc={x.good.form} aria-hidden="true" />}
          <strong>{name(x.good)}</strong><b>{x.owned ? w('hood.floor.tag.owned') : coins(x.price)}</b>{x.need > 0 && <small>{w('hood.floor.need', {n: coins(x.need)})}</small>}</button></li>)}</ul>
        {floor.bags[shop].length > 0 && <div className={f.acts}><button type="button" data-life="hood-floor-btn-counter" className={f.main + ' min-h-tap'} onClick={() => send({t: 'counter'})}>{w('hood.floor.counter')} · {floor.bags[shop].length}</button></div>}
      </Panel> })()}

    {floor.view === 'hand' && hand && <>
      <div className={f.turn} role="slider" tabIndex={0} aria-label={w('hood.floor.turn')} aria-valuemin={-180} aria-valuemax={180} aria-valuenow={Math.round((((spin * 180 / Math.PI) % 360) + 540) % 360 - 180)}
        onPointerDown={e => { drag.current = {id: e.pointerId, x: e.clientX}; e.currentTarget.setPointerCapture(e.pointerId) }} onPointerMove={e => { const d = drag.current; if (!d || d.id !== e.pointerId) return; turn((e.clientX - d.x) * 0.012); d.x = e.clientX }} onPointerUp={() => { drag.current = null }} onPointerCancel={() => { drag.current = null }} />
      <Panel label={name(hand)} real={!!hand.real} life="hood-floor-hand">
        <header className={f.head}><div><span className={f.kind} data-real={!!hand.real}>{kindLine(hand)}</span><h2>{name(hand)}</h2></div><p className={f.price}>{cost(hand)}</p></header>
        <p className={f.fine} data-life="hood-floor-sum">{hand.real ? w('hood.floor.turn') : hand.item!.owned || !store ? w('hood.shop.owned') : store.money >= hand.item!.price ? w('hood.floor.after', {n: coins(store.money), left: coins(store.money - hand.item!.price)}) : w('hood.floor.needs', {n: coins(store.money), need: coins(hand.item!.price - store.money)})}</p>
        <div className={f.acts}>
          {hand.real ? <button type="button" data-life="hood-floor-btn-details" className={f.main + ' min-h-tap'} data-real onClick={() => { p.cue('click'); send({t: 'details'}) }}>{w('hood.floor.details')}</button>
            : hand.item!.owned ? (hand.item!.type === 'shirt' || hand.item!.type === 'print') && <button type="button" data-life="hood-floor-btn-wear" className={f.main + ' min-h-tap'} onClick={() => { wearIt(hand.item!); p.cue('stamp-new'); send({t: 'back'}) }}>{w('hood.floor.wear.now')}</button>
            : <button type="button" data-life="hood-floor-btn-buy" className={f.main + ' min-h-tap'} disabled={!store || store.money < hand.item!.price} onClick={buyNow}>{w('hood.floor.buy', {n: coins(hand.item!.price)})}</button>}
          {!hand.real && !hand.item!.owned && <button type="button" data-life="hood-floor-btn-arm-in" className="min-h-tap" disabled={!shop || floor.bags[shop].includes(hand.key)} onClick={() => { p.cue('pickup'); send({t: 'arm', age: p.age}) }}>{w(shop && floor.bags[shop].includes(hand.key) ? 'hood.floor.arm.in' : 'hood.floor.arm')}</button>}
          {(GARMENT.has(hand.form) || hand.form === 'scarf' || hand.form === 'cap') && <button type="button" data-life="hood-floor-btn-mirror" onClick={() => walk('mirror')} className="min-h-tap">{w('hood.floor.mirror')}</button>}
          {!hand.real && <button type="button" data-life="hood-floor-btn-details" onClick={() => { p.cue('click'); send({t: 'details'}) }} className="min-h-tap">{w('hood.floor.details')}</button>}
          <button type="button" data-life="hood-floor-btn-back" onClick={putBack} className="min-h-tap">{w('hood.floor.back')}</button>
        </div>
      </Panel></>}

    {floor.view === 'details' && hand && (hand.real
      ? <RealPage w={w} lang={lang} g={hand.real} inBag={floor.bags.real.includes(hand.key)} canBag={bagTakes('real', hand.key, p.age)} onClose={close} onBag={() => { p.cue('click'); send({t: 'arm', age: p.age}) }} onBuy={() => p.onLeave(hand.real!.href)} />
      : <Panel label={name(hand)} life="hood-floor-details" tall>
        <header className={f.head}><div><span className={f.kind}>{kindLine(hand)}</span><h2>{name(hand)}</h2></div><p className={f.price}>{cost(hand)}</p></header>
        {hand.src && <Shot src={hand.src} alt={name(hand)} none={w('hood.floor.pic.none')} />}
        {hand.item!.owned && <p className={f.fine}>{w('hood.shop.owned')}</p>}
        <div className={f.acts}>
          {shop === 'club' && store?.window?.item.key === hand.key && store.window.hold && <button type="button" data-life="hood-floor-btn-hold" onClick={() => { if (hand.item?.type === 'shirt') p.onReserve(hand.item.kit.year) }} className="min-h-tap">{w('hood.floor.hold')}</button>}
          {shop === 'club' && store?.window?.item.key === hand.key && store.window.until !== undefined && <p className={f.fine}>{w('hood.floor.held')}</p>}
          {shop === 'club' && <button type="button" data-life="hood-floor-btn-archive" onClick={p.onArchive} className="min-h-tap">{w('hood.floor.archive')}</button>}
          {shop && hand.item && canPrint(hand.item, shop) && <button type="button" data-life="hood-floor-btn-print" onClick={() => { const k = hand.key; send({t: 'back'}); p.onPrint(shop, k) }} className="min-h-tap">{w('hood.floor.print')}</button>}
          <button type="button" data-life="hood-floor-btn-close" className={f.main + ' min-h-tap'} onClick={close}>{w('hood.floor.close')}</button>
        </div>
      </Panel>)}

    {floor.view === 'mirror' && <><i className={f.glass} aria-hidden="true" /><Panel label={w('hood.floor.glass')} life="hood-floor-mirror">
      <header className={f.head}><div><span className={f.kind} data-real={!!lead?.real}>{w('hood.floor.glass')}</span><h2>{lead ? name(lead) : w('hood.floor.glass')}</h2></div>{lead && <p className={f.price}>{cost(lead)}</p>}</header>
      <p className={f.fine}>{w(!lead ? 'hood.floor.glass.none' : lead.item?.owned ? 'hood.floor.glass.own' : 'hood.floor.glass.on')}</p>
      <div className={f.acts}>
        {hand?.item && !hand.item.owned && shop && !floor.bags[shop].includes(hand.key) && <button type="button" data-life="hood-floor-btn-arm" className={f.main + ' min-h-tap'} onClick={() => { p.cue('pickup'); send({t: 'arm', age: p.age}) }}>{w('hood.floor.arm')}</button>}
        {hand?.real && <button type="button" data-life="hood-floor-btn-details" className={f.main + ' min-h-tap'} data-real onClick={() => send({t: 'details'})}>{w('hood.floor.details')}</button>}
        {hand?.item?.type === 'shirt' && hand.item.owned && <button type="button" data-life="hood-floor-btn-glass-wear" className={f.main + ' min-h-tap'} onClick={() => { if (hand.item?.type === 'shirt') p.onWear(hand.item.kit.year); send({t: 'back'}) }}>{w('hood.floor.glass.wear')}</button>}
        {hand?.item?.type === 'print' && hand.item.owned && <button type="button" data-life="hood-floor-btn-glass-print" className={f.main + ' min-h-tap'} onClick={() => { if (hand.item?.type === 'print' && !printWorn(hand.item.ref)) p.onPrintWear(hand.item.ref); send({t: 'back'}) }}>{w('hood.floor.glass.wear')}</button>}
        {hand && <button type="button" data-life="hood-floor-btn-back" onClick={putBack} className="min-h-tap">{w('hood.floor.back')}</button>}
        {!hand && <button type="button" data-life="hood-floor-btn-glass-done" className={f.main + ' min-h-tap'} onClick={() => send({t: 'back'})}>{w('hood.floor.glass.done')}</button>}
      </div>
    </Panel></>}

    {floor.view === 'counter' && store && bill && shop && <Panel label={w('hood.floor.counter.title')} life="hood-floor-counter">
      <header className={f.head}><div><span className={f.kind}>{w(`hood.store.${shop}`)}</span><h2>{w('hood.floor.counter.title')}</h2></div></header>
      {!bill.items.length ? <p className={f.fine}>{w('hood.floor.counter.empty')}</p> : <Lines items={bill.items} name={i => name({key: i.key, form: 'shirt', src: null, real: null, item: i})} coins={coins} onDrop={drop} dropWord={x => w('hood.floor.remove', {what: x})} />}
      {bill.items.length > 0 && <dl className={f.sum}><div><dt>{w('hood.floor.total')}</dt><dd>{coins(bill.total)}</dd></div><div><dt>{w('hood.floor.left')}</dt><dd>{coins(Math.max(0, bill.after))}</dd></div></dl>}
      {bill.items.length > 0 && !bill.ok && <p className={f.fine} role="alert">{w('hood.floor.short', {n: coins(bill.total - bill.before)})}</p>}
      <div className={f.acts}>
        {bill.items.length > 0 && <button type="button" data-life="hood-floor-btn-pay" className={f.main + ' min-h-tap'} disabled={!bill.ok} onClick={pay}>{w('hood.floor.pay', {n: coins(bill.total)})}</button>}
        <button type="button" data-life="hood-floor-btn-keep" onClick={() => send({t: 'close'})} className="min-h-tap">{w('hood.floor.keep')}</button>
      </div>
    </Panel>}

    {floor.view === 'paid' && sold && <Panel label={w('hood.floor.receipt')} life="hood-floor-paid">
      <header className={f.head}><div><span className={f.kind}>{w(`hood.store.${sold.shop}`)} · {w('hood.floor.receipt')}</span><h2>{w('hood.floor.paid')}</h2></div><p className={f.price}><b>{coins(sold.total)}</b></p></header>
      <Lines items={sold.items} name={i => name({key: i.key, form: 'shirt', src: null, real: null, item: i})} coins={coins} />
      <dl className={f.sum}><div><dt>{w('hood.floor.left')}</dt><dd>{coins(sold.after)}</dd></div></dl>
      <div className={f.acts}>
        {sold.items.length === 1 && (sold.items[0]!.type === 'shirt' || sold.items[0]!.type === 'print') && <button type="button" data-life="hood-floor-btn-wear" className={f.main + ' min-h-tap'} onClick={() => { wearIt(sold.items[0]!); p.cue('stamp-new'); leaveTill() }}>{w('hood.floor.wear.now')}</button>}
        <button type="button" data-life="hood-floor-btn-bagit" className={sold.items.length === 1 && sold.items[0]!.type !== 'acc' ? 'min-h-tap' : f.main + ' min-h-tap'} onClick={leaveTill}>{w('hood.floor.bagit')}</button></div>
    </Panel>}

    {floor.view === 'terminal' && <Panel label={w('hood.floor.real.title')} real life="hood-floor-terminal" tall>
      <header className={f.head}><div><span className={f.kind} data-real>{w('hood.floor.tag.real')}</span><h2>{w('hood.floor.real.bag')}</h2></div></header>
      {!goods.length ? <p className={f.fine}>{w('hood.floor.real.none')}</p> : !floor.bags.real.length ? <p className={f.fine}>{w('hood.floor.real.empty')}</p>
        : <ul className={f.reals}>{floor.bags.real.map(k => goods.find(g => g.key === k)).filter((g): g is RealGood => !!g).map(g => <li key={g.key}><img src={g.pic} alt="" width={64} height={64} decoding="async" /><span><b>{g.title}</b><em dir="ltr">{realPrice(g.price, g.currency, lang)}</em></span>
          <button type="button" data-life="hood-floor-btn-real-buy" className={f.main + ' min-h-tap'} data-real onClick={() => p.onLeave(g.href)}>{w('hood.floor.real.buy')}</button><button type="button" data-life="hood-floor-btn-remove" className={f.x + ' min-h-tap'} aria-label={w('hood.floor.remove', {what: g.title})} onClick={() => send({t: 'drop', key: g.key})}><Cross /></button></li>)}</ul>}
      {floor.bags.real.length > 0 && <p className={f.fine}>{w('hood.floor.real.sum')}</p>}
      <div className={f.acts}><button type="button" data-life="hood-floor-btn-keep" onClick={close} className="min-h-tap">{w('hood.floor.keep')}</button></div>
    </Panel>}

    {line && <p key={line.id} className={f.say} data-busy={busy} dir={langDir(lang)} role="status" data-life="hood-floor-say"><b>{w(`hood.floor.${line.shop}.who`)}</b>{line.text}</p>}
  </div>
}

/** where he stands for the glass and for the till */
export function goal(p: ShopPlan, to: 'mirror' | 'counter'): {x: number; z: number} {
  const s = p.spots.find(q => q.use === (to === 'mirror' ? 'mirror' : 'register'))!; return {x: s.x, z: s.z}
}
const Cross = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>

function Panel({label, life, real, tall, children}: {label: string; life: string; real?: boolean; tall?: boolean; children: ReactNode}) {
  const box = useRef<HTMLElement | null>(null)
  useEffect(() => { box.current?.focus({preventScroll: true}) }, [life])
  return <section ref={box} tabIndex={-1} className={f.panel + ' z-[60]'} role="dialog" aria-label={label} data-real={!!real} data-tall={!!tall} data-life={life}>{children}</section>
}
function Lines({items, name, coins, onDrop, dropWord}: {items: Item[]; name: (i: Item) => string; coins: (n: number) => string; onDrop?: (k: string) => void; dropWord?: (what: string) => string}) {
  return <ul className={f.lines}>{items.map(i => <li key={i.key}>{i.type !== 'acc' ? <img src={i.type === 'shirt' ? i.kit.src : i.src} alt="" width={44} height={44} decoding="async" /> : <i data-acc={i.id} aria-hidden="true" />}<span>{name(i)}</span><b>{coins(i.price)}</b>{onDrop && <button type="button" className={f.x + ' min-h-tap'} aria-label={dropWord?.(name(i))} onClick={() => onDrop(i.key)}><Cross /></button>}</li>)}</ul>
}
/** a picture with its three states: on its way, here, did not come */
function Shot({src, alt, none}: {src: string; alt: string; none: string}) {
  const [s, set] = useState<'wait' | 'ok' | 'no'>('wait')
  return <figure className={f.shot} data-s={s}>{s === 'no' ? <p>{none}</p> : <img src={src} alt={alt} decoding="async" onLoad={() => set('ok')} onError={() => set('no')} />}</figure>
}
/** the page of a real product: its own pictures, what the shop says about it, and the way out to buy it */
function RealPage({w, lang, g, inBag, canBag, onClose, onBag, onBuy}: {w: W; lang: Lang; g: RealGood; inBag: boolean; canBag: boolean; onClose: () => void; onBag: () => void; onBuy: () => void}) {
  const [on, setOn] = useState(true), country = g.madeIn ? (() => { try { return new Intl.DisplayNames([lang], {type: 'region'}).of(g.madeIn!) ?? g.madeIn } catch { return g.madeIn } })() : null
  useEffect(() => { const s = () => setOn(navigator.onLine !== false); s(); window.addEventListener('online', s); window.addEventListener('offline', s); return () => { window.removeEventListener('online', s); window.removeEventListener('offline', s) } }, [])
  return <Panel label={g.title} real life="hood-floor-real" tall>
    <button type="button" data-life="hood-floor-btn-close" className={f.x + ' ' + f.corner + ' min-h-tap'} aria-label={w('hood.floor.close')} onClick={onClose}><Cross /></button>
    <div className={f.gallery} style={{'--n': g.pics.length} as CSSProperties}>{g.pics.map((u, i) => <Shot key={u} src={u} alt={i ? `${g.title} ${i + 1}` : g.title} none={w('hood.floor.pic.none')} />)}</div>
    <header className={f.head}><div><span className={f.kind} data-real>{w(g.own ? 'hood.floor.real.own' : 'hood.floor.real.house')}</span><h2>{g.title}</h2></div>
      <p className={f.price}><b dir="ltr">{realPrice(g.price, g.currency, lang)}</b>{g.was !== null && <s dir="ltr">{realPrice(g.was, g.currency, lang)}</s>}</p></header>
    <dl className={f.facts}>
      <div><dt>{w('hood.floor.real.sizes')}</dt><dd>{g.sizes.length ? <span className={f.sizes} dir="ltr">{g.sizes.map(s => <i key={s}>{s}</i>)}</span> : w('hood.floor.real.sizes.site')}</dd></div>
      {(country || g.europe) && <div><dt>{w('hood.floor.real.made')}</dt><dd>{country ?? w('hood.floor.real.eu')}</dd></div>}
    </dl>
    {g.about && <p className={f.about} lang="en" dir="ltr">{g.about}</p>}
    <p className={f.fine}>{w(on ? 'hood.floor.real.note' : 'hood.floor.offline')}</p>
    <div className={f.acts}><button type="button" data-life="hood-floor-btn-real-buy" className={f.main + ' min-h-tap'} data-real disabled={!on} onClick={onBuy}>{w('hood.floor.real.buy')}</button>
      {canBag && <button type="button" data-life="hood-floor-btn-real-in" disabled={inBag} onClick={onBag} className="min-h-tap">{w(inBag ? 'hood.floor.real.in' : 'hood.floor.real.add')}</button>}</div>
  </Panel>
}
