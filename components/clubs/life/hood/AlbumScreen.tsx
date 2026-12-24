'use client'
/**
 * LIFE · the hood — the album, open on the glass (logic: `lib/life/hood/album.ts`).
 * A page to a season: the season's shirt at its head, a numbered frame for every man who wore it that year, the ones he
 * has found pasted in, the ones still out as empty frames. The page says how many are missing and where stickers are
 * to be had this week. Phone: one page at a time, turned with two buttons. Desktop: the seasons down the side, the page
 * beside them. No words in code: every string is a key.
 */
import {langDir, screenLang} from '@/lib/life/hood/lang'
import {useEffect, useRef, useState} from 'react'
import {sfx} from '@/lib/life/hood/sfx'
import {siteAlbum} from '@/lib/life/hood/cloud'
import css from './hood.module.css'
import {Icon} from './Icons'
import type {AlbumPage} from '@/lib/life/hood/album'
import type {StickerWing} from '@/lib/life/hood/things'
import {LifeSticker} from './LifeSticker'
import {useHoldLane} from './card/bus'
import sc from './screens.module.css'

/** how many slots one spread of the page shows: few and big (a phone sees 3 × 3) */
const SPREAD = 9

type W = (k: string, v?: Record<string, string>) => string

export function AlbumScreen({w, pages, wing, crest, fresh, where, onSeen, onClose}: {w: W; pages: AlbumPage[]; /** THE ALBUM's wing: a pasted sticker wears its face */ wing?: StickerWing; crest: string | null; /** stickers pasted since the album was last open: they go in with a press */ fresh: readonly string[]; /** where a sticker is to be had this week, a line each */ where: string[]; onSeen: () => void; onClose: () => void}) {
  useHoldLane()
  const nowIx = Math.max(0, pages.findIndex(p => p.now))
  // it opens on the page a new sticker went into, else on the season he is living
  const freshIx = fresh.length ? pages.findIndex(p => p.now && p.slots.some(s => fresh.includes(s.card.id))) : -1
  const [ix, setIx] = useState(freshIx >= 0 ? freshIx : nowIx)
  const page = pages[Math.min(ix, pages.length - 1)]
  // the spread of the page: the one with a fresh sticker, else the first with a gap, else the first
  const firstSpread = (pg: AlbumPage | undefined) => { if (!pg) return 0; const f = pg.slots.findIndex(s => s.got && fresh.includes(s.card.id)); const g = pg.slots.findIndex(s => !s.got); return Math.floor(Math.max(0, f >= 0 ? f : g >= 0 ? g : 0) / SPREAD) }
  const [sp, setSp] = useState(() => firstSpread(page))
  useEffect(() => { const t = window.setTimeout(onSeen, 1800); return () => window.clearTimeout(t) }, [onSeen])
  // the men his real album holds as well (THE ALBUM on the site): read once, and nothing is said when it cannot be read
  const [also, setAlso] = useState<ReadonlySet<string>>(() => new Set())
  useEffect(() => { let on = true; void siteAlbum().then(s => { if (on && s.size) setAlso(s) }); return () => { on = false } }, [])
  const swipe = useRef<number | null>(null)
  if (!page) return null
  const spreads = Math.max(1, Math.ceil(page.slots.length / SPREAD)), at = Math.min(sp, spreads - 1)
  const turn = (d: 1 | -1) => {
    if (at + d >= 0 && at + d < spreads) { sfx('album-page'); setSp(at + d); return }
    const ni = ix + d
    if (ni < 0 || ni >= pages.length) return
    sfx('album-page'); setIx(ni); setSp(d > 0 ? 0 : Math.max(0, Math.ceil(pages[ni]!.slots.length / SPREAD) - 1))
  }
  const canPrev = at > 0 || ix > 0, canNext = at < spreads - 1 || ix < pages.length - 1
  const left = page.all - page.got, label = (p: AlbumPage) => p.year === null ? w('hood.album.all') : p.season
  const slots = page.slots.slice(at * SPREAD, at * SPREAD + SPREAD)
  return (
    <section className={css.lgScreen + ' ' + css.lgAlbum} dir={langDir(screenLang())} data-solid="true" aria-label={w('hood.album.title')} data-life="hood-album">
      <div className={css.lgBar}>
        <span className={css.lgBrandMark}>{w('hood.album.title')}</span>
        <button type="button" className={css.lgIconBtn} aria-label={w('hood.close')} onClick={onClose}><Icon n="close" /></button>
      </div>
      <div className={css.lgAlbumBody}>
        {pages.length > 1 && (
          <nav className={css.lgAlbumSeasons} aria-label={w('hood.album.seasons')}>
            {pages.map((p, i) => (
              <button key={p.year ?? 'all'} type="button" className={css.lgAlbumSeason + ' min-h-tap'} aria-current={i === ix} data-whole={p.whole} data-now={p.now} onClick={() => { if (i !== ix) sfx('album-page'); setIx(i); setSp(0) }}>
                <b>{label(p)}</b><span>{w('hood.album.count', {n: String(p.got), all: String(p.all)})}</span>
              </button>
            ))}
          </nav>
        )}
        <article className={sc.album} data-whole={page.whole} key={`${page.year ?? 'all'}-${at}`}
          onPointerDown={e => { swipe.current = e.clientX }} onPointerUp={e => { const x = swipe.current; swipe.current = null; if (x !== null && Math.abs(e.clientX - x) > 50) turn(e.clientX < x ? 1 : -1) }} onPointerCancel={() => { swipe.current = null }}>
          <i className={sc.grain} aria-hidden="true" />
          <header className={sc.albHead}>
            {page.kit ? <img className={sc.albKit} src={page.kit.src} alt="" decoding="async" /> : crest ? <img className={sc.albKit} src={crest} alt="" decoding="async" /> : null}
            <div className={sc.albTitle}>
              <p>{page.now ? w('hood.album.now') : w('hood.album.then')}</p>
              <h1>{label(page)}</h1>
              <span aria-live="polite">{page.whole ? w('hood.album.whole') : w(left === 1 ? 'hood.album.left.one' : 'hood.album.left', {n: String(left), all: String(page.all)})}</span>
            </div>
            <b className={sc.albCount}>{page.got}<small>/{page.all}</small></b>
            {page.whole && <span className={sc.albStamp} aria-hidden="true">{w('hood.album.stamp')}</span>}
          </header>
          <ol className={sc.albGrid}>
            {slots.map((s, i) => (
              <li key={s.card.id} className={sc.albSlot} data-got={s.got} data-fresh={s.got && fresh.includes(s.card.id)} style={{'--i': i} as React.CSSProperties}>
                {s.got ? (
                  <>
                    <span className={sc.albFace} data-face={wing ? 'album' : undefined}>{wing ? <LifeSticker card={s.card} wing={wing} /> : s.card.src ? <img src={s.card.src} alt="" loading="lazy" decoding="async" /> : s.card.kit ? <img src={s.card.kit} alt="" data-kit="true" loading="lazy" decoding="async" /> : page.kit ? <img src={page.kit.src} alt="" data-kit="true" loading="lazy" decoding="async" /> : null}<i className={sc.shine} aria-hidden="true" />{also.has(s.card.id) && <em className={sc.albAlso} title={w('hood.album.also')}><Icon n="check" /><span className="sr-only">{w('hood.album.also')}</span></em>}</span>
                    <b>{s.card.name}</b>
                  </>
                ) : (
                  <>
                    <span className={sc.albNo}>{s.no}</span>
                    <svg className={sc.albGhost} viewBox="0 0 40 48" aria-hidden="true"><circle cx="20" cy="15" r="8" /><path d="M5 46c1-12 7-18 15-18s14 6 15 18z" /></svg>
                    <small>{s.card.code || w('hood.album.out')}</small>
                  </>
                )}
              </li>
            ))}
          </ol>
          <footer className={sc.albTurn}>
            <button type="button" className={sc.albArrow + ' min-h-tap'} aria-label={w('hood.album.prev')} disabled={!canPrev} onClick={() => turn(-1)}><Icon n="back" /></button>
            <span aria-hidden="true">{Array.from({length: spreads}, (_, k) => <i key={k} data-on={k === at} />)}</span>
            <small>{w('hood.album.page', {n: String(ix + 1), all: String(pages.length)})}</small>
            <button type="button" className={sc.albArrow + ' min-h-tap'} aria-label={w('hood.album.next')} disabled={!canNext} onClick={() => turn(1)}><Icon n="chevron" /></button>
          </footer>
        </article>
        {where.length > 0 && (
          <aside className={sc.albWhere}>
            <p className={css.lgKicker}>{w('hood.album.where')}</p>
            <ul>{where.map(l => <li key={l}>{l}</li>)}</ul>
            <p className={sc.albSite}>{w('hood.album.site')}</p>
          </aside>
        )}
      </div>
    </section>
  )
}
