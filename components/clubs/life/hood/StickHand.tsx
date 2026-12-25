'use client'
/**
 * LIFE · the hood — the stickers in his hand, stuck in by his own thumb (24.12.2026). The first one lies on its backing at
 * the foot of the page: pull its corner and it folds back, pull on and it comes away and follows the thumb; near its own
 * frame the page draws it in, and it is pressed flat. "Stick it in" does the same by itself, "all of them" one after the
 * other, quicker as it finds its rhythm. Nothing here can lose a sticker: let go anywhere else and it lies down again.
 * The fold is THE ALBUM's own (`lib/album/peel.ts`); what it means is the host's (`onLand` → album.ts `outOfHand`).
 */
import {manShown} from '@/lib/life/hood/i18n/archive'
import {useCallback, useEffect, useId, useRef, useState, type CSSProperties} from 'react'
import {LET_GO, autoThumb, clip, foldCorner, points, type Fold} from '@/lib/album/peel'
import {sfx} from '@/lib/life/hood/sfx'
import type {CardThing, StickerWing} from '@/lib/life/hood/things'
import {LifeSticker} from './LifeSticker'
import st from './stick.module.css'

type W = (k: string, v?: Record<string, string>) => string
type Phase = 'rest' | 'carry' | 'fly'
const buzz = (ms: number | number[]) => { try { navigator.vibrate?.(ms) } catch { /* no buzz here */ } }

export function StickHand({w, cards, wing, frame, line, run, pace, reduced, onSeek, onLand, onAll}: {
  w: W; /** what he holds, the next one first */ cards: readonly CardThing[]; wing: StickerWing | null | undefined
  /** this sticker's frame when its page is the one on show */ frame: () => HTMLElement | null
  /** where it goes, said under it */ line: string; /** the whole hand is going in by itself */ run: boolean; /** 1 a child's pace, less is quicker */ pace: number
  reduced: boolean; /** turn to its page */ onSeek: () => void; onLand: () => void; onAll: () => void
}) {
  const card = cards[0]!, sheet = useRef<HTMLDivElement>(null), gid = useId().replace(/:/g, '')
  const [phase, setPhase] = useState<Phase>('rest'), [fold, setFold] = useState<Fold | null>(null)
  const ph = useRef<Phase>('rest'), raf = useRef(0), t0 = useRef(0), pull = useRef<{x: number; y: number} | null>(null), near = useRef<HTMLElement | null>(null)
  const go = (p: Phase) => { ph.current = p; setPhase(p) }
  const size = () => [sheet.current?.offsetWidth ?? 0, sheet.current?.offsetHeight ?? 0] as const
  const mark = (el: HTMLElement | null) => { if (near.current === el) return; if (near.current) delete near.current.dataset.near; near.current = el; if (el) { el.dataset.near = 'true'; buzz(6) } }
  useEffect(() => () => { cancelAnimationFrame(raf.current); window.clearTimeout(t0.current); if (near.current) delete near.current.dataset.near }, [])

  /** where the frame lies from where the sheet rests, and how much bigger or smaller it is */
  const toFrame = useCallback(() => {
    const s = sheet.current, f = frame()
    if (!s || !f) return null
    const was = s.style.transform, tr = s.style.transition
    s.style.transition = 'none'; s.style.transform = 'none'
    const a = s.getBoundingClientRect(), b = f.getBoundingClientRect()
    s.style.transform = was; void s.offsetWidth; s.style.transition = tr
    return {x: b.left + b.width / 2 - (a.left + a.width / 2), y: b.top + b.height / 2 - (a.top + a.height / 2), k: b.width / a.width, reach: Math.max(b.width, 90)}
  }, [frame])
  const home = useCallback(() => { const s = sheet.current; if (s) { s.style.transition = 'transform .28s cubic-bezier(.2,1.3,.4,1)'; s.style.transform = '' } mark(null); go('rest'); setFold(null) }, [])
  const press = useCallback((ms: number) => {
    const s = sheet.current, f = toFrame()
    if (!s || !f) { home(); return }
    go('fly'); setFold(null)
    s.style.transition = `transform ${ms}ms cubic-bezier(.3,.1,.25,1)`; s.style.transform = `translate(${f.x}px, ${f.y}px) scale(${f.k})`
    t0.current = window.setTimeout(() => { sfx('sticker'); buzz(22); mark(null); onLand() }, ms)
  }, [toFrame, home, onLand])

  /** the album's own hands: turn to the page if need be, peel along an arc, carry it over, press */
  const auto = useCallback(() => {
    if (ph.current !== 'rest') return
    if (!frame()) { onSeek(); t0.current = window.setTimeout(() => autoRef.current(), reduced ? 60 : 420); return }
    frame()?.scrollIntoView({block: 'nearest', behavior: reduced ? 'auto' : 'smooth'})
    if (reduced) { onLand(); return }
    const [cw, ch] = size(), ms = 110 + 360 * pace, from = performance.now()
    ph.current = 'carry'
    const step = (t: number) => {
      const k = Math.min(1, (t - from) / ms), f = foldCorner(cw, ch, autoThumb(cw, ch, k * k * (3 - 2 * k)))
      setFold(f)
      if (k < 1 && (!f || f.k < LET_GO)) raf.current = requestAnimationFrame(step)
      else { sfx('flick'); press(120 + 300 * pace) }
    }
    raf.current = requestAnimationFrame(step)
  }, [frame, onSeek, onLand, pace, press, reduced])
  const autoRef = useRef(auto); autoRef.current = auto
  useEffect(() => { if (!run) return; const t = window.setTimeout(() => autoRef.current(), 60 + 140 * pace); return () => window.clearTimeout(t) }, [run, pace])

  return (
    <div className={st.hand} data-phase={phase} data-life="hood-album-hand">
      <div className={st.tray}>
        {cards.slice(1, 3).map((c, k) => <span key={c.id} className={st.under} style={{'--k': k + 1} as CSSProperties} aria-hidden="true"><LifeSticker card={c} wing={wing} /></span>)}
        <span className={st.backing} aria-hidden="true" />
        <div ref={sheet} className={st.sheet} data-phase={phase} data-idle={phase === 'rest' && !fold && !run || undefined}
          onPointerDown={e => { if (run || ph.current !== 'rest') return; e.stopPropagation(); cancelAnimationFrame(raf.current); pull.current = {x: e.clientX, y: e.clientY}; e.currentTarget.setPointerCapture?.(e.pointerId); const s = sheet.current; if (s) s.style.transition = 'none' }}
          onPointerMove={e => {
            const p = pull.current, s = sheet.current
            if (!p || !s || ph.current === 'fly') return
            const dx = e.clientX - p.x, dy = e.clientY - p.y
            if (ph.current === 'rest') {
              // either way he pulls, the corner comes with the thumb; past the middle the gum gives
              const [cw, ch] = size(), f = foldCorner(cw, ch, [cw - Math.min(cw * .98, Math.hypot(dx, dy) * .8), ch - Math.min(ch, Math.hypot(dx, dy) * .95)])
              setFold(f)
              if (f && f.k >= LET_GO) { sfx('flick'); buzz(8); setFold(null); go('carry') }
              return
            }
            const f = toFrame()
            let x = dx, y = dy, k = 1.06, close: HTMLElement | null = null
            if (f) { const d = Math.hypot(dx - f.x, dy - f.y); if (d < f.reach) { const q = Math.pow(1 - d / f.reach, .8) * .75; x += (f.x - dx) * q; y += (f.y - dy) * q; k += (f.k - k) * q; close = frame() } }
            mark(close); s.style.transform = `translate(${x}px, ${y}px) scale(${k}) rotate(${Math.max(-8, Math.min(8, dx * .03))}deg)`
          }}
          onPointerUp={e => { e.stopPropagation(); if (!pull.current) return; pull.current = null; if (ph.current === 'carry' && near.current) press(170); else home() }}
          onPointerCancel={() => { pull.current = null; home() }} onDragStart={e => e.preventDefault()}>
          <div className={st.face} style={fold ? {clipPath: clip(fold.keep)} : undefined}><LifeSticker card={card} wing={wing} big /></div>
          {fold && <svg className={st.fold} aria-hidden="true"><defs><linearGradient id={gid} gradientUnits="userSpaceOnUse" x1={fold.mid[0]} y1={fold.mid[1]} x2={fold.tip[0]} y2={fold.tip[1]}><stop offset="0" className={st.gumA} /><stop offset=".2" className={st.gumB} /><stop offset=".6" className={st.gumC} /><stop offset="1" className={st.gumA} /></linearGradient></defs><polygon points={points(fold.flap)} fill={`url(#${gid})`} /></svg>}
          {phase === 'rest' && !fold && !run && <i className={st.corner} aria-hidden="true" />}
        </div>
      </div>
      <div className={st.say}>
        <small>{w('hood.album.hand', {n: String(cards.length)})}</small>
        <b>{manShown(card.name)}</b>
        <p>{line}</p>
        <div className={st.acts}>
          <button type="button" className={st.go + ' min-h-tap'} disabled={run || phase !== 'rest'} onClick={auto} data-life="hood-album-stick">{w('hood.album.stick')}</button>
          {cards.length > 1 && <button type="button" className={st.quiet + ' min-h-tap'} disabled={run} onClick={onAll} data-life="hood-album-stick-all">{w('hood.album.stick.all')}</button>}
        </div>
      </div>
    </div>
  )
}
