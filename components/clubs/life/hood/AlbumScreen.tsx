'use client'
/**
 * LIFE · the hood — the album, open on the glass (logic: `lib/life/hood/album.ts`).
 * A page to a season: the season's shirt at its head, a numbered frame for every man who wore it that year, the ones he
 * found and stuck in, the ones still out as empty frames. What he has found and not stuck yet is in his hand at the foot of
 * the page (StickHand): he sticks it in himself, and the sticker that finishes a season stops the album for its team picture
 * (PageWhole). The page says how many are missing and where stickers are to be had this week. Phone: one page at a time, turned with two buttons. Desktop: the seasons down the side, the page
 * beside them. No words in code: every string is a key.
 */
import {langDir, screenLang} from '@/lib/life/hood/lang'
import {useCallback, useEffect, useMemo, useRef, useState} from 'react'
import {sfx} from '@/lib/life/hood/sfx'
import {siteAlbum} from '@/lib/life/hood/cloud'
import css from './hood.module.css'
import {Icon} from './Icons'
import {isScarce} from '@/lib/life/hood/packets'
import {finishes, pageOfCard, stuckOn, type AlbumPage} from '@/lib/life/hood/album'
import type {StickerWing} from '@/lib/life/hood/things'
import {LifeSticker} from './LifeSticker'
import {PageWhole} from './PageWhole'
import {StickHand} from './StickHand'
import {useHoldLane} from './card/bus'
import {ScreenHead, type KitTab} from './ScreenHead'
import {manShown} from '@/lib/life/hood/i18n/archive'
import sc from './screens.module.css'

/** how many slots one spread of the page shows: few and big (a phone sees 3 × 3) */
const SPREAD = 9

type W = (k: string, v?: Record<string, string>) => string

export function AlbumScreen({w, pages, wing, crest, hand, where, onKiosk, reduced = false, onStick, onClose, onTab}: {w: W; onTab: (to: KitTab) => void; /** envelopes wait at the kiosk: the way there, on the street's own arrow */ onKiosk?: () => void; pages: AlbumPage[]; /** THE ALBUM's wing: a pasted sticker wears its face */ wing?: StickerWing; crest: string | null; /** found and not stuck in yet, the oldest first (album.ts → handOf) */ hand: readonly string[]; reduced?: boolean; /** where a sticker is to be had this week, a line each */ where: string[]; /** this one is in the album now */ onStick: (id: string) => void; onClose: () => void}) {
  useHoldLane()
  const nowIx = Math.max(0, pages.findIndex(p => p.now))
  // it opens where the next sticker in his hand belongs, else on the season he is living
  const inHand = useMemo(() => { const by = new Map(pages.flatMap(p => p.slots.map(s => [s.card.id, s.card] as const))); return hand.flatMap(id => by.get(id) ?? []) }, [pages, hand]), next = inHand[0] ?? null
  const spreadOf = (pg: AlbumPage | undefined, id: string | null) => { if (!pg) return 0; const f = id ? pg.slots.findIndex(s => s.card.id === id) : -1, g = pg.slots.findIndex(s => !s.got); return Math.floor(Math.max(0, f >= 0 ? f : g) / SPREAD) }
  const pageIx = (id: string) => { const p = pageOfCard(pages, id); return p ? pages.indexOf(p) : -1 }
  const [ix, setIx] = useState(() => { const i = next ? pageIx(next.id) : -1; return i >= 0 ? i : nowIx })
  const page = pages[Math.min(ix, pages.length - 1)]
  const [sp, setSp] = useState(() => spreadOf(page, next?.id ?? null))
  const [run, setRun] = useState(0), [just, setJust] = useState<string | null>(null), [whole, setWhole] = useState<AlbumPage | null>(null), sheet = useRef<HTMLElement>(null)
  const seek = () => { if (!next) return; const here = page?.slots.some(s => s.card.id === next.id) ? ix : pageIx(next.id); if (here < 0) return; if (here !== ix) sfx('album-page'); setIx(here); setSp(spreadOf(pages[here], next.id)) }
  const nextId = next?.id ?? null
  const frame = useCallback(() => nextId ? sheet.current?.querySelector<HTMLElement>(`[data-card="${CSS.escape(nextId)}"]`) ?? null : null, [nextId])
  // the one after it lies on another page: the album turns to it by itself, unless he is looking at a page he has just finished
  const seekRef = useRef(seek); seekRef.current = seek
  useEffect(() => { if (!nextId || whole) return; const t = window.setTimeout(() => { if (!frame()) seekRef.current() }, 700); return () => window.clearTimeout(t) }, [nextId, whole, frame])
  const land = () => {
    if (!next) return
    const done = finishes(pages, hand, next.id)
    setJust(next.id); onStick(next.id); setRun(r => r ? r + 1 : 0)
    if (done.length) window.setTimeout(() => setWhole(done.find(p => p === page) ?? done[0]!), reduced ? 0 : 620)
  }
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
  const stuck = stuckOn(page, hand), left = page.all - page.got, full = page.whole && stuck === page.all, label = (p: AlbumPage) => p.year === null ? w('hood.album.all') : p.season
  const slots = page.slots.slice(at * SPREAD, at * SPREAD + SPREAD)
  return (
    <section className={css.lgScreen + ' ' + css.lgAlbum} dir={langDir(screenLang())} data-solid="true" aria-label={w('hood.album.title')} data-life="hood-album">
      <ScreenHead w={w} title={w('hood.album.title')} at="album" onTab={onTab} onClose={onClose} />
      <div className={css.lgAlbumBody}>
        {pages.length > 1 && (
          <nav className={css.lgAlbumSeasons} aria-label={w('hood.album.seasons')}>
            {pages.map((p, i) => (
              <button key={p.year ?? 'all'} type="button" className={css.lgAlbumSeason + ' min-h-tap'} aria-current={i === ix} data-whole={p.whole && stuckOn(p, hand) === p.all} data-now={p.now} onClick={() => { if (i !== ix) sfx('album-page'); setIx(i); setSp(0) }}>
                <b>{label(p)}</b><span>{w('hood.album.count', {n: String(stuckOn(p, hand)), all: String(p.all)})}</span>
              </button>
            ))}
          </nav>
        )}
        <article ref={sheet} data-guide="page" className={sc.album} data-whole={full} key={`${page.year ?? 'all'}-${at}`}
          onPointerDown={e => { swipe.current = e.clientX }} onPointerUp={e => { const x = swipe.current; swipe.current = null; if (x !== null && Math.abs(e.clientX - x) > 50) turn(e.clientX < x ? 1 : -1) }} onPointerCancel={() => { swipe.current = null }}>
          <i className={sc.grain} aria-hidden="true" />
          <header className={sc.albHead}>
            {page.kit ? <img className={sc.albKit} src={page.kit.src} alt="" decoding="async" /> : crest ? <img className={sc.albKit} src={crest} alt="" decoding="async" /> : null}
            <div className={sc.albTitle}>
              <p>{page.now ? w('hood.album.now') : w('hood.album.then')}</p>
              <h1>{label(page)}</h1>
              <span aria-live="polite">{full ? w('hood.album.whole') : left === 0 ? w('hood.album.last.sub') : w(left === 1 ? 'hood.album.left.one' : 'hood.album.left', {n: String(left), all: String(page.all)})}</span>
            </div>
            <b className={sc.albCount}>{stuck}<small>/{page.all}</small></b>
            {full && <span className={sc.albStamp} aria-hidden="true">{w('hood.album.stamp')}</span>}
          </header>
          <ol className={sc.albGrid}>
            {slots.map((s, i) => { const waits = s.got && hand.includes(s.card.id), on = s.got && !waits; return (
              <li key={s.card.id} className={sc.albSlot} data-card={s.card.id} data-got={on} data-waits={waits || undefined} data-next={s.card.id === nextId || undefined} data-fresh={on && just === s.card.id} style={{'--i': i} as React.CSSProperties}>
                {on ? (
                  <>
                    <span className={sc.albFace} data-face={wing ? 'album' : undefined}>{wing ? <LifeSticker card={s.card} wing={wing} /> : s.card.src ? <img src={s.card.src} alt="" loading="lazy" decoding="async" /> : s.card.kit ? <img src={s.card.kit} alt="" data-kit="true" loading="lazy" decoding="async" /> : page.kit ? <img src={page.kit.src} alt="" data-kit="true" loading="lazy" decoding="async" /> : null}<i className={sc.shine} aria-hidden="true" />{also.has(s.card.id) && <em className={sc.albAlso} title={w('hood.album.also')}><Icon n="check" /><span className="sr-only">{w('hood.album.also')}</span></em>}</span>
                    <b>{manShown(s.card.name)}</b>
                  </>
                ) : (
                  <>
                    <span className={sc.albNo}>{s.no}</span>
                    {waits ? <span className={sc.albShade} aria-hidden="true"><LifeSticker card={s.card} wing={wing} /></span> : <svg className={sc.albGhost} viewBox="0 0 40 48" aria-hidden="true"><circle cx="20" cy="15" r="8" /><path d="M5 46c1-12 7-18 15-18s14 6 15 18z" /></svg>}
                    {/* as in a printed album: the frame already carries the man's name */}
                    {!waits && <small dir="auto">{manShown(s.card.name)}</small>}
                    {!waits && isScarce(s.card.id) && <i className={sc.albRare} role="img" aria-label={w('hood.pack.scarce')} />}
                  </>
                )}
              </li>
            ) })}
          </ol>
          <footer className={sc.albTurn}>
            <button type="button" className={sc.albArrow + ' min-h-tap'} aria-label={w('hood.album.prev')} disabled={!canPrev} onClick={() => turn(-1)}><Icon n="back" /></button>
            <span aria-hidden="true">{Array.from({length: spreads}, (_, k) => <i key={k} data-on={k === at} />)}</span>
            <small>{w('hood.album.page', {n: String(ix + 1), all: String(pages.length)})}</small>
            <button type="button" className={sc.albArrow + ' min-h-tap'} aria-label={w('hood.album.next')} disabled={!canNext} onClick={() => turn(1)}><Icon n="chevron" /></button>
          </footer>
        </article>
        {next && <StickHand key={next.id} w={w} cards={inHand} wing={wing} frame={frame} run={run > 0 && !whole} pace={Math.max(.25, 1 - Math.max(0, run - 1) * .14)} reduced={reduced} onSeek={seek} onLand={land} onAll={() => setRun(1)}
          line={(() => { const here = page.slots.find(s => s.card.id === next.id), pg = here ? page : pageOfCard(pages, next.id), no = (here ?? pg?.slots.find(s => s.card.id === next.id))?.no; return `${w('hood.album.hand.frame', {no: String(no ?? ''), season: pg ? label(pg) : ''})}. ${w('hood.album.stick.pull')}` })()} />}
        {where.length > 0 && (
          <aside className={sc.albWhere}>
            <p className={css.lgKicker}>{w('hood.album.where')}</p>
            <ul>{where.map(l => <li key={l}>{l}</li>)}</ul>
            {onKiosk && <button type="button" className={sc.albWay + ' min-h-tap'} onClick={onKiosk} data-life="hood-album-kiosk">{w('hood.pack.way')}</button>}
            <p className={sc.albSite}>{w('hood.album.site')}</p>
          </aside>
        )}
      </div>
      {whole && <PageWhole w={w} page={whole} label={label(whole)} wing={wing} reduced={reduced} onClose={() => { setWhole(null); setJust(null) }} />}
    </section>
  )
}
