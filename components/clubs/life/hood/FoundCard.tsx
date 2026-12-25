'use client'
/**
 * LIFE · the hood — a sticker comes into his hand (24.12.2026). The card turns up out of the street, says who he is and
 * how the season's page stands, offers to stick him in there and then, and otherwise flies into the album on the glass by
 * itself: he never has to stop walking for it. A double says so and goes to his pocket for the swap wall.
 */
import {manShown} from '@/lib/life/hood/i18n/archive'
import {useEffect, useRef} from 'react'
import type {CardThing, StickerWing} from '@/lib/life/hood/things'
import css from './hood.module.css'
import {LifeSticker} from './LifeSticker'
import st from './stick.module.css'

type W = (k: string, v?: Record<string, string>) => string
/** how long it stays before it flies, and how long the flight takes (the host clears it a breath later) */
export const FOUND_STAY = 4300, FOUND_FLY = 640

export function FoundCard({w, card, wing, line, share, double = null, reduced, onStick}: {w: W; card: CardThing; wing: StickerWing | null | undefined; /** the season's page and its count */ line: string; /** how full that page is, 0..1 */ share: number | null; /** he already has him: how many doubles he carries now */ double?: number | null; reduced: boolean; /** open the album at his frame */ onStick?: () => void}) {
  const box = useRef<HTMLDivElement>(null), face = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const t = window.setTimeout(() => {
      const b = box.current, f = face.current, chip = [...document.querySelectorAll<HTMLElement>('[data-life="hood-album-chip"], [data-act="bag"]')].find(x => x.offsetWidth > 0)
      if (!b || !f) return
      b.dataset.fly = 'true'
      if (reduced || !chip || !f.animate) return
      const a = f.getBoundingClientRect(), z = chip.getBoundingClientRect(), dx = z.left + z.width / 2 - (a.left + a.width / 2), dy = z.top + z.height / 2 - (a.top + a.height / 2)
      f.animate([{transform: 'rotate(-5deg)', opacity: 1}, {transform: `translate(${dx * .35}px, ${dy * .35 - 26}px) rotate(9deg) scale(.8)`, opacity: 1, offset: .45}, {transform: `translate(${dx}px, ${dy}px) rotate(24deg) scale(.14)`, opacity: .2}], {duration: FOUND_FLY, easing: 'cubic-bezier(.5, 0, .75, .4)', fill: 'forwards'})
        .finished.then(() => chip.animate([{transform: 'scale(1)'}, {transform: 'scale(1.4)'}, {transform: 'scale(1)'}], {duration: 380, easing: 'cubic-bezier(.2, 1.6, .4, 1)'})).catch(() => undefined)
    }, FOUND_STAY)
    return () => window.clearTimeout(t)
  }, [reduced])
  return (
    <div ref={box} className={css.lgFound + ' z-[40] ' + st.found} role="status" data-double={double !== null || undefined} data-life="hood-card">
      <span ref={face} className={css.lgFoundCard}>
        {wing ? <LifeSticker card={card} wing={wing} big /> : card.src ? <img src={card.src} alt="" decoding="async" /> : card.kit ? <img src={card.kit} alt="" data-kit="true" decoding="async" /> : null}
        <i className={st.sweep} aria-hidden="true" />
        {double !== null && <em className={st.twice} aria-hidden="true">{w('hood.album.double.tag')}</em>}
      </span>
      <span className={css.lgFoundText}>
        <small>{double !== null ? w('hood.album.double.tag') : w('hood.card.found')}</small><b>{manShown(card.name)}</b><i>{line}</i>
        {share !== null && double === null && <span className={st.bar} style={{'--p': share} as React.CSSProperties} aria-hidden="true"><u /></span>}
        {onStick && double === null && <button type="button" className={st.go + ' min-h-tap'} onClick={onStick} data-life="hood-card-stick">{w('hood.album.stick')}</button>}
      </span>
    </div>
  )
}
