'use client'
/** LIFE · the game — the cupboard: the rail of real shirts, the shelf of what the chapters left him, the stubs of the nights he was at, the stickers. Every thing says when it came and can be lived again (`lib/life/hood/cupboard.ts`). */
import type {Cupboard as Model, Kept} from '@/lib/life/hood/cupboard'
import type {FilmId} from '@/lib/life/hood/film'
import type {WardrobeView} from '@/lib/life/hood/wardrobe'
import {Icon} from './Icons'
import css from './hood.module.css'

type W = (k: string, extra?: Record<string, string>) => string

function Tag({w, k}: {w: W; k: Kept}) {
  return <small className={css.lgCupWhen}>{k.year !== null ? w('hood.cup.when', {age: String(k.age), year: String(k.year)}) : w('hood.cup.when.age', {age: String(k.age)})}</small>
}

export function Cupboard({w, c, crest, art, links, onBuy, onFilm, onClose, onTab, ward = null, onWear, onLucky, onRetire, onAgain}: {w: W; /** his shirts: tap one to put it on (`wardrobe.ts`) */ ward?: WardrobeView | null; onWear?: (year: number) => void; onLucky?: (year: number | null) => void; onRetire?: (year: number) => void; onAgain?: (year: number) => void; c: Model; crest: string | null; /** a painted picture of a kept thing, where one exists */ art: (id: string) => string | null; links: {album: string; kits: string; archive: string}; onBuy: (year: number) => void; onFilm: (id: FilmId) => void; onClose: () => void; onTab: (to: 'map' | 'bag') => void}) {
  const things = c.shelf.filter(k => k.id !== 'shirt'), first = c.shelf.find(k => k.id === 'shirt') ?? null
  return (
    <section className={css.lgScreen + ' ' + css.lgCup} data-solid="true" aria-label={w('hood.cup.title')} data-life="hood-cupboard">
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
        {ward && ward.owned.length > 0 && (
          <section className={css.lgWard} aria-label={w('hood.ward.title')} data-life="hood-wardrobe">
            <h2>{w('hood.ward.title')}<small>{w('hood.ward.count', {n: String(ward.mine), all: String(ward.lived)})}</small></h2>
            <ul className={css.lgWardGrid}>
              {ward.owned.map(o => (
                <li key={o.year} data-worn={o.worn ? 'true' : undefined} data-lucky={o.lucky ? 'true' : undefined} data-boxed={o.retired ? 'true' : undefined}>
                  <img src={o.src} alt="" loading="lazy" decoding="async" />
                  <b>{o.season}</b><small>{w(`hood.ward.how.${o.how}`)}</small>
                  {o.record.won + o.record.drew + o.record.lost > 0 && <small>{w('hood.ward.record', {won: String(o.record.won), drew: String(o.record.drew), lost: String(o.record.lost)})}</small>}
                  {o.retired ? <><em>{w('hood.ward.boxed')}</em><button type="button" className={css.lgWardBtn + ' min-h-tap'} onClick={() => onAgain?.(o.year)}>{w('hood.ward.again')}</button></> : <>
                    <button type="button" className={css.lgWardBtn + ' min-h-tap'} aria-pressed={o.worn} disabled={o.worn} onClick={() => onWear?.(o.year)}>{w(o.worn ? 'hood.ward.worn' : 'hood.ward.put')}</button>
                    <button type="button" className={css.lgWardBtn + ' min-h-tap'} aria-pressed={o.lucky} onClick={() => onLucky?.(o.lucky ? null : o.year)}>{w(o.lucky ? 'hood.ward.lucky.off' : 'hood.ward.lucky.set')}</button>
                    {o.lucky && <em>{w('hood.ward.lucky')}</em>}
                    {ward.owned.filter(x => !x.retired).length > 1 && <button type="button" className={css.lgWardBtn + ' min-h-tap'} onClick={() => onRetire?.(o.year)}>{w('hood.ward.retire')}</button>}</>}
                </li>
              ))}
              {ward.missing.map(k => <li key={`m${k.year}`} data-missing="true"><img src={k.src} alt="" loading="lazy" decoding="async" /><b>{k.season}</b><small>{w('hood.ward.missing')}</small></li>)}
            </ul>
          </section>
        )}
        <section className={css.lgCupRail} aria-label={w('hood.cup.rail')}>
          <h2>{w('hood.cup.rail')}<small>{c.seasons > 0 ? w('hood.cup.rail.count', {n: String(c.rail.length), all: String(c.seasons)}) : ''}</small><a className="min-h-tap" href={links.kits}>{w('hood.cup.kits')}<Icon n="chevron" /></a></h2>
          {ward && ward.owned.length > 0 ? null : c.rail.length === 0 ? <p className={css.lgCupNone}>{w('hood.cup.rail.none')}</p> : (
            <ul className={css.lgCupHang}>
              {c.rail.map(h => (
                <li key={h.year} data-how={h.how}>
                  <i aria-hidden="true" /><img src={h.src} alt="" loading="lazy" decoding="async" />
                  <b>{h.season}</b><small>{w(h.how === 'first' ? 'hood.cup.first' : 'hood.cup.bought')}</small>
                  {h.how === 'first' && first && <>{first.momentKey && <span className={css.lgCupNote}>{w(first.momentKey)}</span>}{first.film && <button type="button" className={css.lgCupAgain + ' min-h-tap'} onClick={() => onFilm(first.film!)}><Icon n="chevron" />{w('hood.cup.again')}</button>}</>}
                </li>
              ))}
              {c.shop.map(k => (
                <li key={k.year} data-how="shop">
                  <i aria-hidden="true" /><img src={k.src} alt="" loading="lazy" decoding="async" />
                  <b>{k.season}</b>
                  <button type="button" className={css.lgCupBuy + ' min-h-tap'} disabled={!k.can} onClick={() => onBuy(k.year)}>{k.can ? w('hood.cup.buy', {n: String(k.price)}) : w('hood.cup.short', {n: String(k.price - c.money)})}</button>
                </li>
              ))}
            </ul>
          )}
          {c.shop.some(k => !k.can) && <p className={css.lgCupHint}>{w('hood.cup.slip.hint')}</p>}
        </section>
        <div className={css.lgCupSide}>
          <section aria-label={w('hood.cup.shelf')}>
            <h2>{w('hood.cup.shelf')}</h2>
            {things.length === 0 ? <p className={css.lgCupNone}>{w('hood.cup.shelf.none')}</p> : (
              <ul className={css.lgCupShelf}>
                {things.map(k => (
                  <li key={k.id}>
                    {art(k.id) ? <img src={art(k.id)!} alt="" loading="lazy" decoding="async" /> : <span aria-hidden="true"><Icon n={k.id === 'scarf' ? 'scarf' : 'ticket'} /></span>}
                    <div><b>{w(k.nameKey)}</b><Tag w={w} k={k} /><p>{w(k.lineKey)}</p>{k.momentKey && <p className={css.lgCupNote}>{w(k.momentKey)}</p>}
                      {k.film && <button type="button" className={css.lgCupAgain + ' min-h-tap'} onClick={() => onFilm(k.film!)}><Icon n="chevron" />{w('hood.cup.again')}</button>}</div>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section aria-label={w('hood.cup.stubs')}>
            <h2>{w('hood.cup.stubs')}<a className="min-h-tap" href={links.archive}>{w('hood.cup.archive')}<Icon n="chevron" /></a></h2>
            {c.stubs.length === 0 ? <p className={css.lgCupNone}>{w('hood.cup.stubs.none')}</p> : (
              <ul className={css.lgCupStubs}>{c.stubs.map(s => <li key={s.mission} data-clip={s.clipped ? 'true' : undefined}><small>{s.date}</small><b>{s.result}</b><span>{s.title}</span>{s.clipped && <em>{w('hood.cup.clip')}</em>}</li>)}</ul>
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
