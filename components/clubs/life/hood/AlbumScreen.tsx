'use client'
/**
 * LIFE · the hood — the album, open on the glass (logic: `lib/life/hood/album.ts`).
 * A page to a season: the season's shirt at its head, a numbered frame for every man who wore it that year, the ones he
 * has found pasted in, the ones still out as empty frames. The page says how many are missing and where stickers are
 * to be had this week. Phone: one page at a time, turned with two buttons. Desktop: the seasons down the side, the page
 * beside them. No words in code: every string is a key.
 */
import {useEffect, useState} from 'react'
import {sfx} from '@/lib/life/hood/sfx'
import css from './hood.module.css'
import {Icon} from './Icons'
import type {AlbumPage} from '@/lib/life/hood/album'
import type {StickerWing} from '@/lib/life/hood/things'
import {LifeSticker} from './LifeSticker'
import {useHoldLane} from './card/bus'

type W = (k: string, v?: Record<string, string>) => string

export function AlbumScreen({w, pages, wing, crest, fresh, where, onSeen, onClose}: {w: W; pages: AlbumPage[]; /** THE ALBUM's wing: a pasted sticker wears its face */ wing?: StickerWing; crest: string | null; /** stickers pasted since the album was last open: they go in with a press */ fresh: readonly string[]; /** where a sticker is to be had this week, a line each */ where: string[]; onSeen: () => void; onClose: () => void}) {
  useHoldLane()
  const nowIx = Math.max(0, pages.findIndex(p => p.now))
  // it opens on the page a new sticker went into, else on the season he is living
  const freshIx = fresh.length ? pages.findIndex(p => p.now && p.slots.some(s => fresh.includes(s.card.id))) : -1
  const [ix, setIx] = useState(freshIx >= 0 ? freshIx : nowIx)
  const page = pages[Math.min(ix, pages.length - 1)]
  useEffect(() => { const t = window.setTimeout(onSeen, 1800); return () => window.clearTimeout(t) }, [onSeen])
  if (!page) return null
  const left = page.all - page.got, label = (p: AlbumPage) => p.year === null ? w('hood.album.all') : p.season
  return (
    <section className={css.lgScreen + ' ' + css.lgAlbum} data-solid="true" aria-label={w('hood.album.title')} data-life="hood-album">
      <div className={css.lgBar}>
        <span className={css.lgBrandMark}>{w('hood.album.title')}</span>
        <button type="button" className={css.lgIconBtn} aria-label={w('hood.close')} onClick={onClose}><Icon n="close" /></button>
      </div>
      <div className={css.lgAlbumBody}>
        {pages.length > 1 && (
          <nav className={css.lgAlbumSeasons} aria-label={w('hood.album.seasons')}>
            {pages.map((p, i) => (
              <button key={p.year ?? 'all'} type="button" className={css.lgAlbumSeason + ' min-h-tap'} aria-current={i === ix} data-whole={p.whole} data-now={p.now} onClick={() => { if (i !== ix) sfx('album-page'); setIx(i) }}>
                <b>{label(p)}</b><span>{w('hood.album.count', {n: String(p.got), all: String(p.all)})}</span>
              </button>
            ))}
          </nav>
        )}
        <article className={css.lgAlbumPage} data-whole={page.whole} key={page.year ?? 'all'}>
          <header className={css.lgAlbumHead}>
            {page.kit ? <img className={css.lgAlbumKit} src={page.kit.src} alt="" decoding="async" /> : crest ? <img className={css.lgAlbumKit} src={crest} alt="" decoding="async" /> : null}
            <div className={css.lgAlbumTitle}>
              <p className={css.lgKicker}>{page.now ? w('hood.album.now') : w('hood.album.then')}</p>
              <h1 className={css.lgH1}>{label(page)}</h1>
              <p className={css.lgAlbumLeft} aria-live="polite">{page.whole ? w('hood.album.whole') : w(left === 1 ? 'hood.album.left.one' : 'hood.album.left', {n: String(left), all: String(page.all)})}</p>
            </div>
            {page.whole && <span className={css.lgAlbumStamp} aria-hidden="true">{w('hood.album.stamp')}</span>}
          </header>
          <div className={css.lgAlbumBar} role="progressbar" aria-valuemin={0} aria-valuemax={page.all} aria-valuenow={page.got}><i style={{inlineSize: `${page.all ? (page.got / page.all) * 100 : 0}%`}} /></div>
          <ol className={css.lgAlbumGrid}>
            {page.slots.map(s => (
              <li key={s.card.id} className={css.lgAlbumSlot} data-got={s.got} data-fresh={s.got && fresh.includes(s.card.id)}>
                <span className={css.lgAlbumNo}>{w('hood.album.no', {n: String(s.no)})}</span>
                {s.got ? (
                  <>
                    <span className={css.lgAlbumFace} data-face={wing ? 'album' : undefined}>{wing ? <LifeSticker card={s.card} wing={wing} /> : s.card.src ? <img src={s.card.src} alt="" loading="lazy" decoding="async" /> : s.card.kit ? <img src={s.card.kit} alt="" data-kit="true" loading="lazy" decoding="async" /> : page.kit ? <img src={page.kit.src} alt="" data-kit="true" loading="lazy" decoding="async" /> : null}</span>
                    <b>{s.card.name}</b><small>{w('hood.card.years', {from: String(s.card.from), to: String(s.card.to)})}</small>
                  </>
                ) : (
                  <>
                    <span className={css.lgAlbumFace} aria-hidden="true"><svg viewBox="0 0 40 48"><circle cx="20" cy="15" r="8" /><path d="M5 46c1-12 7-18 15-18s14 6 15 18z" /></svg></span>
                    <b>{w('hood.album.missing')}</b><small>{s.card.code || w('hood.album.out')}</small>
                  </>
                )}
              </li>
            ))}
          </ol>
          {pages.length > 1 && (
            <div className={css.lgAlbumTurn}>
              <button type="button" className={css.lgIconBtn} aria-label={w('hood.album.prev')} disabled={ix <= 0} onClick={() => { sfx('album-page'); setIx(i => Math.max(0, i - 1)) }}><Icon n="chevron" /></button>
              <span>{w('hood.album.page', {n: String(ix + 1), all: String(pages.length)})}</span>
              <button type="button" className={css.lgIconBtn} aria-label={w('hood.album.next')} disabled={ix >= pages.length - 1} onClick={() => { sfx('album-page'); setIx(i => Math.min(pages.length - 1, i + 1)) }}><Icon n="chevron" /></button>
            </div>
          )}
        </article>
        {where.length > 0 && (
          <aside className={css.lgAlbumWhere}>
            <p className={css.lgKicker}>{w('hood.album.where')}</p>
            <ul>{where.map(l => <li key={l}>{l}</li>)}</ul>
          </aside>
        )}
      </div>
    </section>
  )
}
