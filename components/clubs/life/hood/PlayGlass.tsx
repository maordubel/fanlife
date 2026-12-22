'use client'
/**
 * LIFE · the hood — THE PLAY GLASS (lib/life/hood/playGlass.ts; rule life-play-ways): the small glass a mission way is
 * PLAYED on. Never a wall: on a phone it is a strip above his thumbs with the street behind it, at a desk a card on the
 * side. The walk beside somebody shows the gap and the hand; the steady hand shows the sheet and where level is; three
 * at the wall, the dial and the count use the street's own skill bar (the host moves it) and only say where he is up to;
 * the away list is two choices. The host writes what moves every frame straight onto the element (`--m`, `--p`,
 * `data-ok`), so nothing here re-renders while he plays. Every word is a key of `lib/life/hood/words.ts`.
 */
import {forwardRef, useEffect} from 'react'
import css from './hood.module.css'
import {glassWords, type GlassView, glassKey} from '@/lib/life/hood/playGlass'
import {SEATS} from '@/lib/life/hood/trip'

type Props = {
  w: (k: string, v?: Record<string, string>) => string
  view: GlassView
  /** the one press (the hand, the shot, the dial, the lift) */
  onPress: () => void
  /** thumb down / up (the steady hand) */
  onHold: (down: boolean) => void
  onPick: (i: number) => void
  onLeave: () => void
}

/** a big hand round a small one */
const HandIcon = () => <svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M8 8l9 12c-3 5-2 12 3 15 5 4 12 3 16-2l3-9c1-3-3-5-5-2l-3 4" /><path d="M17 20l10-3c3-1 5 3 2 5l-6 3" /><path d="M40 42l-7-8" /><path d="M23 25l6 5M21 29l5 4" /></svg>

export const PlayGlass = forwardRef<HTMLDivElement, Props>(function PlayGlass({w, view, onPress, onHold, onPick, onLeave}, ref) {
  const k = glassWords(view), picks = view.trip ? (view.trip.way === null ? view.trip.ways.length : SEATS.length) : 0
  // a choice is also a number key. Escape is the game's pause, never the glass's way out: leaving is the button below
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const k = glassKey(e.code, picks); if (k) { e.preventDefault(); onPick(k.pick) }
    }
    window.addEventListener('keydown', down)
    return () => window.removeEventListener('keydown', down)
  }, [picks, onPick])
  // Dad's hand in the crowd is held like the steady hand is (press.ts): the button is the hand itself
  const hand = view.press, hold = view.skill === 'hold' || hand
  return (
    <div ref={ref} className={css.lgPlay} role="group" aria-label={w(k.title)} data-life="hood-play" data-skill={view.skill} data-state={view.state} data-press={hand ? 'true' : undefined} data-grip={view.grip ? 'true' : 'false'} data-ok="true">
      {hand && <div className={css.lgCrush} aria-hidden="true" />}
      <div className={css.lgPlayHead}>
        <b>{w(k.title)}</b>
        <span aria-live="polite">{w(k.hint)}</span>
        {k.status && <em aria-live="polite">{w(k.status.key, k.status.vars)}</em>}
      </div>
      {(hold || view.skill === 'pace') && <div className={css.lgPlayMeter} data-kind={hand ? 'press' : view.skill} aria-hidden="true"><span /><i /><u /></div>}
      {k.picks.length > 0 && <div className={css.lgPlayPicks}>
        {k.picks.map((p, i) => <button key={p} type="button" className={css.lgBtn + ' min-h-tap'} data-life={`hood-play-pick-${i}`} onClick={() => onPick(i)}>{w(p)}</button>)}
      </div>}
      <div className={css.lgPlayActs}>
        {k.btn && (hold
          ? <button type="button" className={hand ? css.lgHand : css.lgBtn + ' min-h-tap ' + css.lgPlayBtn} data-life="hood-play-hold" disabled={hand && !view.canPress} aria-label={hand ? w(k.btn) : undefined}
              onPointerDown={e => { e.currentTarget.setPointerCapture?.(e.pointerId); onHold(true) }} onPointerUp={() => onHold(false)} onPointerCancel={() => onHold(false)} onLostPointerCapture={() => onHold(false)}
              onKeyDown={e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); onHold(true) } }} onKeyUp={e => { if (e.key === ' ' || e.key === 'Enter') onHold(false) }} onBlur={() => onHold(false)} onContextMenu={e => e.preventDefault()}>{hand ? <HandIcon /> : w(k.btn)}</button>
          : <button type="button" className={css.lgBtn + ' min-h-tap ' + css.lgPlayBtn} data-life="hood-play-press" disabled={!view.canPress} onClick={onPress}>{w(k.btn)}</button>)}
        {view.skill !== 'pace' && <button type="button" className={'min-h-tap ' + css.lgPlayLeave} data-life="hood-play-leave" onClick={onLeave}>{w('hood.play.leave')}</button>}
      </div>
    </div>
  )
})
