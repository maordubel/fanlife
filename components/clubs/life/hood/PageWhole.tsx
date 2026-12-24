'use client'
/**
 * LIFE · the hood — a season made whole (24.12.2026): the men of the page rise into one team picture under their shirt,
 * the paper goes up, the stamp comes down. It is the reason for the hunt, so it takes the whole glass once and then never
 * again for that page. One press goes back to the album.
 */
import {useEffect, useRef, useState} from 'react'
import {Confetti} from '@/components/album/Confetti'
import type {AlbumPage} from '@/lib/life/hood/album'
import {sfx} from '@/lib/life/hood/sfx'
import type {StickerWing} from '@/lib/life/hood/things'
import {LifeSticker} from './LifeSticker'
import st from './stick.module.css'

type W = (k: string, v?: Record<string, string>) => string

/** a team picture stands in rows, the back one the widest: how many men in each, front row last */
export function teamRows(n: number, across: number): number[] {
  const rows = Math.max(1, Math.ceil(n / across)), out: number[] = []
  let left = n
  for (let r = rows; r > 0; r--) { const k = Math.ceil(left / r); out.push(k); left -= k }
  return out
}

export function PageWhole({w, page, label, wing, reduced, onClose}: {w: W; page: AlbumPage; label: string; wing: StickerWing | null | undefined; reduced: boolean; onClose: () => void}) {
  const go = useRef<HTMLButtonElement>(null)
  // a phone stands its team in more, shorter rows: the faces stay big enough to be somebody
  const [wide] = useState(() => typeof window !== 'undefined' && window.innerWidth > window.innerHeight * .9)
  useEffect(() => { sfx('crowd-roar'); const t = window.setTimeout(() => sfx('stamp-new'), reduced ? 0 : 900); go.current?.focus({preventScroll: true}); return () => window.clearTimeout(t) }, [reduced])
  const men = page.slots, rows = teamRows(men.length, wide ? (men.length > 21 ? 9 : men.length > 12 ? 7 : 6) : men.length > 16 ? 5 : 4)
  let at = 0
  return (
    <div className={st.whole + ' z-[60]'} role="dialog" aria-modal="true" aria-label={`${w('hood.album.pagewhole')} · ${label}`} data-life="hood-album-whole">
      <i className={st.rays} aria-hidden="true" />
      <div className={st.wholeHead}>
        {page.kit && <img src={page.kit.src} alt="" decoding="async" />}
        <p>{w('hood.album.pagewhole')}</p><h2>{label}</h2><span>{w('hood.album.whole.men', {n: String(page.all)})}</span>
      </div>
      <div className={st.team} data-rows={rows.length} style={{'--across': Math.max(...rows), '--rows': rows.length} as React.CSSProperties} aria-hidden="true">
        {rows.map((n, r) => { const row = men.slice(at, at + n); at += n
          return <div key={r} className={st.row} style={{'--r': r} as React.CSSProperties}>{row.map((s, i) => <span key={s.card.id} style={{'--i': r * 3 + i, '--t': `${(i - (n - 1) / 2) * 1.6}deg`} as React.CSSProperties}><LifeSticker card={s.card} wing={wing} /></span>)}</div> })}
        <b className={st.stamp}>{w('hood.album.stamp')}</b>
        <span className={st.burst}><Confetti size={3.4} seed={`life-${page.year ?? 'all'}`} /></span>
      </div>
      <p className={st.site}>{w('hood.album.site')}</p>
      <button ref={go} type="button" className={st.go + ' min-h-tap'} onClick={onClose}>{w('hood.album.whole.go')}</button>
    </div>
  )
}
