'use client'
/** LIFE · the game — the cupboard: the rail of real shirts, the shelf of what the chapters left him, the stubs of the nights he was at, the stickers. Every thing says when it came and can be lived again (`lib/life/hood/cupboard.ts`). */
import {langDir, screenLang} from '@/lib/life/hood/lang'
import type {Cupboard as Model, Kept} from '@/lib/life/hood/cupboard'
import type {FilmId} from '@/lib/life/hood/film'
import type {KioskWindow, WardrobeView} from '@/lib/life/hood/wardrobe'
import type {Art} from '@/lib/life/hood/keepArt'
import type {ShopThing} from '@/lib/life/hood/shopWear'
import {Icon} from './Icons'
import {KeepObject} from './KeepObject'
import css from './hood.module.css'
import {useHoldLane} from './card/bus'
import sc from './screens.module.css'

/** a wire hanger, drawn: every shirt hangs on one, an empty one waits for the next */
const Hanger = () => <svg className={sc.hanger} viewBox="0 0 60 30" aria-hidden="true"><path d="M30 9a4.5 4.5 0 1 1 4.5-4.5M30 9v4L4 27h52L30 13" /></svg>

type W = (k: string, extra?: Record<string, string>) => string

function Tag({w, k}: {w: W; k: Kept}) {
  if (k.age === null) return null
  return <small className={css.lgCupWhen}>{k.year !== null ? w('hood.cup.when', {age: String(k.age), year: String(k.year)}) : w('hood.cup.when.age', {age: String(k.age)})}</small>
}

export function Cupboard({rounds, w, c, crest, links, onBuy, onFilm, onClose, onTab, shop = [], onShop, ward = null, kiosk = null, onWear, onLucky, onRetire, onAgain, realShop = null, onRealShop, canGive, onGive, given = [], memories = []}: {rounds?: import('react').ReactNode; /** the FAN LIFE store's own line, his (shopWear.ts): a tap puts it on or takes it off */ shop?: readonly ShopThing[]; onShop?: (ref: string) => void; w: W; /** U17 · the aftermaths he chose to remember */ memories?: readonly {id: string; title: string}[]; /** U07 · Given to: what he gave away and to whom (give.ts) */ given?: readonly {thing: string; nameKey: string; look: Art | null; year: number | null; to: string}[]; /** the real shop's door, from eighteen only (`realShop.ts`) */ realShop?: string | null; onRealShop?: () => void; /** U28: a kept thing he may give away (give.ts) */ canGive?: (id: string) => boolean; onGive?: (id: string) => void; /** his shirts: tap one to put it on (`wardrobe.ts`) */ ward?: WardrobeView | null; /** the shirt in the kiosk's window, only when he came from the kiosk counter */ kiosk?: KioskWindow | null; onWear?: (year: number) => void; onLucky?: (year: number | null) => void; onRetire?: (year: number) => void; onAgain?: (year: number) => void; c: Model; crest: string | null; links: {album: string; kits: string; archive: string}; onBuy: (year: number) => void; onFilm: (id: FilmId) => void; onClose: () => void; onTab: (to: 'map' | 'bag') => void}) {
  useHoldLane()
  const things = c.shelf.filter(k => k.id !== 'shirt'), first = c.shelf.find(k => k.id === 'shirt') ?? null
  return (
    <section className={css.lgScreen + ' ' + css.lgCup} dir={langDir(screenLang())} data-solid="true" aria-label={w('hood.cup.title')} data-life="hood-cupboard">
      <div className={css.lgBar}>
        <span className={css.lgBrandMark}>{w('hood.brand')}</span>
        <div className={css.lgTabs}><button type="button" className={css.lgTab} onClick={() => onTab('map')}>{w('hood.tab.map')}</button><button type="button" className={css.lgTab} onClick={() => onTab('bag')}>{w('hood.tab.bag')}</button><button type="button" className={css.lgTab} aria-current="true">{w('hood.cup.tab')}</button></div>
        <button type="button" className={css.lgIconBtn} aria-label={w('hood.close')} onClick={onClose}><Icon n="close" /></button>
      </div>
      <header className={css.lgCupHead}>
        <div><p className={css.lgKicker}>{w('hood.cup.kicker')}</p><h1 className={css.lgH1}>{w('hood.cup.title')}</h1></div>
        <p className={css.lgCupPride}>{crest && <img src={crest} alt="" decoding="async" />}<b>{String(c.total)}</b><span>{w('hood.cup.pride')}</span><em>{w('hood.cup.money', {n: String(c.money)})}</em></p>
      </header>
      <div className={css.lgCupBody}>
        {rounds}
        {c.dads && (
          <section className={css.lgWard} aria-label={w('hood.cup.dads')} data-life="hood-dads-rail">
            <h2>{w('hood.cup.dads')}{c.dads.gaveOne && <small>{w('hood.cup.dads.gave')}</small>}</h2>
            {c.dads.shirts.length === 0 && <p className={css.lgCupNone}>{w('hood.cup.dads.none')}</p>}
            <ul className={css.lgWardGrid}>{c.dads.shirts.map(k => <li key={k.year}><img src={k.src} alt="" loading="lazy" decoding="async" /><b>{k.season}</b></li>)}</ul>
          </section>
        )}
        {ward && (
          <section className={css.lgWard + ' ' + sc.cupboard} aria-label={w('hood.ward.title')} data-life="hood-wardrobe">
            <i className={sc.doorL} aria-hidden="true" /><i className={sc.doorR} aria-hidden="true" />
            <h2>{w('hood.ward.title')}<small>{ward.lived > 0 ? w('hood.ward.count', {n: String(ward.mine), all: String(ward.lived)}) : ''}</small><a className="min-h-tap" href={links.kits}>{w('hood.ward.kits')}<Icon n="chevron" /></a></h2>
            <i className={sc.bar} aria-hidden="true" />
            <ul className={sc.rail}>
              {ward.owned.length + shop.length === 0 && [0, 1, 2].map(n => <li key={`h${n}`} className={sc.ghost} aria-hidden="true"><Hanger /></li>)}
              {ward.owned.map(o => (
                <li key={o.year} data-worn={o.worn ? 'true' : undefined} data-lucky={o.lucky ? 'true' : undefined} data-boxed={o.retired ? 'true' : undefined}>
                  <Hanger /><img src={o.src} alt="" loading="lazy" decoding="async" />
                  <b>{o.season}</b><small>{w(`hood.ward.how.${o.how}`)}</small>
                  {o.record.won + o.record.drew + o.record.lost > 0 && <small>{w('hood.ward.record', {won: String(o.record.won), drew: String(o.record.drew), lost: String(o.record.lost)})}</small>}
                  {o.retired ? <><em>{w('hood.ward.boxed')}</em><button type="button" className={css.lgBtn + ' min-h-tap'} data-size="s" onClick={() => onAgain?.(o.year)}>{w('hood.ward.again')}</button></> : <>
                    <button type="button" className={css.lgBtn + ' min-h-tap'} data-size="s" aria-pressed={o.worn} disabled={o.worn} onClick={() => onWear?.(o.year)}>{w(o.worn ? 'hood.ward.worn' : 'hood.ward.put')}</button>
                    <button type="button" className={css.lgBtn + ' min-h-tap'} data-size="s" aria-pressed={o.lucky} onClick={() => onLucky?.(o.lucky ? null : o.year)}>{w(o.lucky ? 'hood.ward.lucky.off' : 'hood.ward.lucky.set')}</button>
                    {o.lucky && <em>{w('hood.ward.lucky')}</em>}
                    {ward.owned.filter(x => !x.retired).length > 1 && <button type="button" className={css.lgBtn + ' min-h-tap'} data-size="s" onClick={() => onRetire?.(o.year)}>{w('hood.ward.retire')}</button>}</>}
                </li>
              ))}
              {shop.map(o => (
                <li key={o.ref} data-worn={o.worn ? 'true' : undefined} data-life="hood-ward-print">
                  <Hanger /><img src={o.src} alt="" loading="lazy" decoding="async" />
                  <b>{w(`hood.shop.item.print.${o.garment}`, {design: o.title})}</b><small>{w('hood.ward.shop')}</small>
                  <button type="button" className={css.lgBtn + ' min-h-tap'} data-size="s" aria-pressed={o.worn} onClick={() => onShop?.(o.ref)}>{w(o.worn ? 'hood.ward.off' : 'hood.ward.put')}</button>
                </li>
              ))}
              {ward.missing.map(k => { const inWindow = kiosk?.kit.year === k.year
                return <li key={`m${k.year}`} data-missing={inWindow ? undefined : 'true'} data-window={inWindow ? 'true' : undefined}><Hanger /><img src={k.src} alt="" loading="lazy" decoding="async" /><b>{k.season}</b><small>{w(inWindow ? 'hood.ward.window' : 'hood.ward.missing')}</small>
                  {inWindow && kiosk && <button type="button" className={css.lgBtn + ' min-h-tap'} data-size="s" disabled={!kiosk.can} onClick={() => onBuy(k.year)}>{kiosk.can ? w('hood.ward.buy', {n: String(kiosk.price)}) : w('hood.ward.window.short', {n: String(kiosk.price - c.money)})}</button>}</li> })}
            </ul>
            {ward.owned.length + shop.length === 0 && <p className={sc.invite}>{w('hood.cup.rail.none')}</p>}
            {kiosk && !kiosk.can && <p className={css.lgCupHint}>{w('hood.cup.slip.hint')}</p>}
            {realShop && onRealShop && <p className={css.lgCupHint}><button type="button" className={css.lgBtn + ' min-h-tap'} data-size="s" data-life="hood-real-shop" onClick={onRealShop}>{w('hood.shop.real')}<Icon n="chevron" /></button></p>}
          </section>
        )}
        <div className={css.lgCupSide}>
          <section aria-label={w('hood.cup.shelf')} className={sc.shelf} data-empty={things.length === 0}>
            <h2>{w('hood.cup.shelf')}</h2>
            {things.length === 0 ? <div className={sc.shelfEmpty}><span aria-hidden="true"><Icon n="scarf" /></span><span aria-hidden="true"><Icon n="ticket" /></span><span aria-hidden="true"><Icon n="pass" /></span><p className={sc.invite}>{w('hood.cup.shelf.none')}</p></div> : (
              <ul className={css.lgCupShelf}>
                {things.map(k => (
                  <li key={k.id}>
                    <span aria-hidden="true" className={css.lgShelfThing}>{k.look && <KeepObject art={k.look} id={k.id} year={k.year} />}</span>
                    <div><b>{w(k.nameKey)}</b>{k.mended && <em className={css.lgCupNote}>{w('hood.cup.mended')}</em>}<Tag w={w} k={k} />{k.lineKey && <p>{w(k.lineKey)}</p>}{k.momentKey && <p className={css.lgCupNote}>{w(k.momentKey)}</p>}
                      {k.film && <button type="button" className={css.lgBtn + ' min-h-tap'} data-size="s" onClick={() => onFilm(k.film!)}><Icon n="chevron" />{w('hood.cup.again')}</button>}
                      {canGive?.(k.id) && onGive && <button type="button" className={css.lgBtn + ' min-h-tap'} data-size="s" data-life="hood-give" onClick={() => onGive(k.id)}>{w('hood.give.btn')}</button>}</div>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section aria-label={w('hood.cup.given')} data-life="hood-given">
            <h2>{w('hood.cup.given')}</h2>
            {given.length === 0 ? <p className={css.lgCupNone}>{w('hood.cup.given.none')}</p>
              : <ul className={css.lgCupShelf}>{given.map(g => <li key={g.thing}><span aria-hidden="true" className={css.lgShelfThing}>{g.look && <KeepObject art={g.look} id={g.thing} year={g.year} />}</span><div><b>{w(g.nameKey)}</b><p>{w('hood.cup.given.to', {who: g.to})}</p></div></li>)}</ul>}
          </section>
          <section aria-label={w('hood.cup.stubs')}>
            <h2>{w('hood.cup.stubs')}<a className="min-h-tap" href={links.archive}>{w('hood.cup.archive')}<Icon n="chevron" /></a></h2>
            {memories.length > 0 && <ul className={css.lgCupShelf} data-life="hood-memories">{memories.map(m => <li key={m.id}><div><b>{m.title}</b><p>{w('hood.cup.memory')}</p></div></li>)}</ul>}
            {c.stubs.length === 0 && memories.length === 0 ? <p className={css.lgCupNone}>{w('hood.cup.stubs.none')}</p> : c.stubs.length === 0 ? null : (
              <ul className={css.lgCupStubs}>{c.stubs.map(s => <li key={s.mission} data-clip={s.clipped ? 'true' : undefined}><small>{s.date}</small><b>{s.result}</b><span>{s.title}</span>{s.how && <em>{w(`story.heist.stub.${s.how}`)}</em>}{s.clipped && <em>{w('hood.cup.clip')}</em>}</li>)}</ul>
            )}
          </section>
          {c.stickers.all > 0 && (
            <section aria-label={w('hood.bag.cards', {n: String(c.stickers.n), all: String(c.stickers.all)})}>
              <h2>{w('hood.bag.cards', {n: String(c.stickers.n), all: String(c.stickers.all)})}<a className="min-h-tap" href={links.album}>{w('hood.bag.album')}<Icon n="chevron" /></a></h2>
              <div className={css.lgCupMeter} aria-hidden="true"><i style={{inlineSize: `${Math.round(c.stickers.n / c.stickers.all * 100)}%`}} /></div>
            </section>
          )}
        </div>
      </div>
    </section>
  )
}

