'use client'
/**
 * LIFE · the hood — THE CARD SYSTEM (round 4, docs/life/ui-critique-r4.md "Floodlit programme"). One family for
 * everything that comes up over the street, printed matter of the terrace lifted off the glass:
 *   - `LgCard kind="chapter"`  a chapter's title card / the "previously" recap: full screen, plate behind, huge type;
 *   - `LgCard kind="dialog"`   a question that waits for him (missed it, the note, a caption, a gesture): a programme
 *                               page; on a phone it stands on the thumbs' edge, at a desk in the middle;
 *   - `LgCard kind="sheet"`    a paper that stays while he plays (the kitchen table): above the thumbs;
 *   - `LgCard kind="popup"`    a small card under the masthead that goes by itself;
 *   - `CardLane`               the toasts, the place, the banner and the reward stamp, queued (cards.ts): never piled.
 * Every word comes in from the caller (words files); this file has none. Tokens only, logical properties only.
 */
import {useEffect, useRef, type CSSProperties, type ReactNode} from 'react'
import type {CardKind} from '@/lib/life/hood/cards'
import {langDir, screenLang} from '@/lib/life/hood/lang'
import {onGlass} from '@/lib/life/hood/cards'
import {KeepObject} from '../KeepObject'
import {useHoldLane, useLane, type LaneView} from './bus'
import c from './card.module.css'

export type CardProps = {
  kind: Exclude<CardKind, 'toast' | 'stamp'>
  /** the accessible name */
  label: string
  /** the small printed field over the title (a chapter number, "the note", "missed it") */
  kicker?: string
  title?: ReactNode
  /** the painted plate behind a chapter card or a dialog */
  plate?: string | null
  /** what this card is about: tints the stripe and the stamp */
  tone?: 'warm' | 'loss' | 'note' | 'win'
  /** the buttons, at the foot in the thumbs' reach */
  actions?: ReactNode
  /** a close in the corner (a sheet, a dialog that can be left) */
  onClose?: () => void
  closeLabel?: string
  /** the paper is held back (a choice was made): it leaves */
  leaving?: boolean
  /** extra hooks for the caller's tests and styles */
  life?: string
  className?: string
  /** a sheet that needs the room of a desk on a desktop (columns, a ledger): wide there, the same paper on a phone */
  wide?: boolean
  role?: 'dialog' | 'alertdialog' | 'group' | 'region'
  children?: ReactNode
  style?: CSSProperties
}

/** the one paper: every card over the street is this */
export function LgCard(p: CardProps) {
  const modal = p.kind === 'chapter' || p.kind === 'dialog'
  useHoldLane(modal)
  const box = useRef<HTMLElement | null>(null)
  useEffect(() => {
    if (!modal) return
    const el = box.current
    // focus the first thing to press (keyboard and screen reader start on the way on)
    const first = el?.querySelector<HTMLElement>('[data-card-primary="true"], button, a[href]')
    first?.focus({preventScroll: true})
    if (!p.onClose) return
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); p.onClose?.() } }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [modal]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section ref={box} data-read="" className={c.wrap + (p.className ? ' ' + p.className : '')} data-kind={p.kind} data-wide={p.wide || undefined} data-tone={p.tone ?? 'note'} data-leaving={!!p.leaving} data-plate={!!p.plate}
      role={p.role ?? (modal ? 'dialog' : 'group')} aria-modal={modal || undefined} aria-label={p.label} data-life={p.life ?? `hood-card-${p.kind}`} style={p.style}>
      {p.plate && <span className={c.plate} aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.plate} alt="" decoding="async" />
      </span>}
      {modal && <span className={c.scrim} aria-hidden="true" />}
      {p.kind === 'chapter' && <span className={c.flood} aria-hidden="true" />}
      <div className={c.paper} dir={langDir(screenLang())}>
        <i className={c.knit} aria-hidden="true" />
        <i className={c.grain} aria-hidden="true" />
        {p.onClose && <button type="button" className={c.close + ' min-h-tap'} aria-label={p.closeLabel ?? p.label} onClick={p.onClose}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>}
        {p.kicker && <p className={c.kicker}><span>{p.kicker}</span></p>}
        {p.title && <h2 className={c.title}>{p.title}</h2>}
        {p.children && <div className={c.body}>{p.children}</div>}
        {p.actions && <div className={c.acts}>{p.actions}</div>}
      </div>
    </section>
  )
}

/** a button on the paper: stamped primary, printed secondary; grows on hover, squashes on press, shakes when refused */
export function CardBtn({primary, quiet, onClick, children, life, disabled, out, i, deny}: {primary?: boolean; quiet?: boolean; onClick?: () => void; children: ReactNode; life?: string; disabled?: boolean; /** crossed out on the paper (a wrong line) */ out?: boolean; /** its place in the entrance */ i?: number; /** it refuses this press: shake */ deny?: boolean}) {
  return (
    <button type="button" className={c.btn + ' min-h-tap'} data-primary={!!primary} data-quiet={!!quiet} data-card-primary={primary || undefined} data-out={!!out} data-deny={!!deny} disabled={disabled}
      data-life={life} style={i !== undefined ? {'--i': i} as CSSProperties : undefined}
      onPointerDown={e => { const el = e.currentTarget; el.dataset.press = 'true'; window.setTimeout(() => { el.dataset.press = 'false' }, 110) }}
      onClick={onClick}>
      <span>{children}</span>
      {primary && <svg data-arrow="" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>}
    </button>
  )
}

const TOAST_ICON: Record<NonNullable<Extract<LaneView, {t: 'toast'}>['icon']>, string> = {
  trust: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  promise: 'M5 12l4 4 10-10',
  owner: 'M4 12h12M12 6l6 6-6 6',
  keep: 'M4 8h16v12H4zM9 8V5h6v3',
  gave: 'M3 12h12l-4-4M15 12l-4 4M19 5v14',
  money: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v10M9 9.5c0-1 1.3-1.8 3-1.8s3 .8 3 1.8-1.3 1.7-3 1.7-3 .8-3 1.8 1.3 1.8 3 1.8 3-.8 3-1.8',
  rep: 'M12 3l2.6 5.6 6 .7-4.5 4 1.2 6L12 16.4 6.7 19.3l1.2-6-4.5-4 6-.7z',
  witness: 'M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  place: 'M12 21s-6-5.4-6-10a6 6 0 0 1 12 0c0 4.6-6 10-6 10zM12 8.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
}

/** the lane: toasts, the place, the banner and the stamp, one queue (never piled up; held while a modal is up) */
export function CardLane({reduced}: {reduced?: boolean}) {
  const q = useLane()
  const list = onGlass(q, typeof performance !== 'undefined' ? performance.now() : 0)
  // the banner (a popup) heads the column, the toasts under it
  const top = list.filter(x => x.card.kind === 'toast' || x.card.kind === 'popup').sort((a, b) => b.layer - a.layer)
  const stamp = list.find(x => x.card.kind === 'stamp')
  // how deep the lane runs now: a sound written as words stands under it, never across a card (perf.module.css .cap)
  const lane = useRef<HTMLOListElement | null>(null)
  useEffect(() => {
    const el = lane.current, page = document.documentElement
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => page.style.setProperty('--lane-h', `${Math.round(el.offsetHeight)}px`)); ro.observe(el)
    return () => { ro.disconnect(); page.style.removeProperty('--lane-h') }
  }, [])
  return (
    <>
      <ol ref={lane} className={c.lane} dir={langDir(screenLang())} aria-live="polite" data-life="hood-lane" data-reduced={!!reduced}>
        {top.map(({card, phase}) => {
          const v = card.view
          if (v.t === 'banner') return <li key={card.id} className={c.banner} data-major={v.major} data-thing={v.thing ? 'true' : undefined} data-phase={phase}>{v.thing && <KeepObject art={v.thing.art} id={v.thing.id} year={v.thing.year} className={c.bannerThing} />}<b>{v.title}</b>{v.sub && <span>{v.sub}</span>}</li>
          if (v.t === 'place') return <li key={card.id} className={c.place} data-phase={phase} data-life="hood-place"><svg viewBox="0 0 24 24" aria-hidden="true"><path d={TOAST_ICON.place} /></svg><span><small>{v.kicker}</small><b>{v.title}</b></span></li>
          if (v.t === 'toast') return <li key={card.id} className={c.toast} data-tone={v.tone} data-phase={phase} data-kind={v.icon}><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d={TOAST_ICON[v.icon ?? 'rep']} /></svg></i><span>{v.text}</span></li>
          return null
        })}
      </ol>
      {stamp && stamp.card.view.t === 'stamp' && (
        <div className={c.stamp} data-kind={stamp.card.view.kind} data-phase={stamp.phase} role="status" data-life="hood-stamp" key={stamp.card.id}>
          <svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="92" /><circle cx="100" cy="100" r="80" /></svg>
          <span>{stamp.card.view.text}</span>
        </div>
      )}
    </>
  )
}
