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
import {glassWords, type GlassView} from '@/lib/life/hood/playGlass'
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

export const PlayGlass = forwardRef<HTMLDivElement, Props>(function PlayGlass({w, view, onPress, onHold, onPick, onLeave}, ref) {
  const k = glassWords(view), picks = view.trip ? (view.trip.way === null ? view.trip.ways.length : SEATS.length) : 0
  // a choice is also a number key, and Escape leaves it (a walk is never left: it ends where they arrive)
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (picks && /^Digit[1-9]$/.test(e.code)) { const i = Number(e.code.slice(5)) - 1; if (i < picks) { e.preventDefault(); onPick(i) } }
      if (e.code === 'Escape' && view.skill !== 'pace') { e.preventDefault(); onLeave() }
    }
    window.addEventListener('keydown', down)
    return () => window.removeEventListener('keydown', down)
  }, [picks, view.skill, onPick, onLeave])
  const hold = view.skill === 'hold'
  return (
    <div ref={ref} className={css.lgPlay} role="group" aria-label={w(k.title)} data-life="hood-play" data-skill={view.skill} data-state={view.state} data-ok="true">
      <div className={css.lgPlayHead}>
        <b>{w(k.title)}</b>
        <span aria-live="polite">{w(k.hint)}</span>
        {k.status && <em aria-live="polite">{w(k.status.key, k.status.vars)}</em>}
      </div>
      {(hold || view.skill === 'pace') && <div className={css.lgPlayMeter} data-kind={view.skill} aria-hidden="true"><span /><i /><u /></div>}
      {k.picks.length > 0 && <div className={css.lgPlayPicks}>
        {k.picks.map((p, i) => <button key={p} type="button" className={css.lgBtn + ' min-h-tap'} data-life={`hood-play-pick-${i}`} onClick={() => onPick(i)}>{w(p)}</button>)}
      </div>}
      <div className={css.lgPlayActs}>
        {k.btn && (hold
          ? <button type="button" className={css.lgBtn + ' min-h-tap ' + css.lgPlayBtn} data-life="hood-play-hold"
              onPointerDown={e => { e.currentTarget.setPointerCapture?.(e.pointerId); onHold(true) }} onPointerUp={() => onHold(false)} onPointerCancel={() => onHold(false)} onLostPointerCapture={() => onHold(false)}
              onKeyDown={e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); onHold(true) } }} onKeyUp={e => { if (e.key === ' ' || e.key === 'Enter') onHold(false) }} onBlur={() => onHold(false)} onContextMenu={e => e.preventDefault()}>{w(k.btn)}</button>
          : <button type="button" className={css.lgBtn + ' min-h-tap ' + css.lgPlayBtn} data-life="hood-play-press" disabled={!view.canPress} onClick={onPress}>{w(k.btn)}</button>)}
        {view.skill !== 'pace' && <button type="button" className={'min-h-tap ' + css.lgPlayLeave} data-life="hood-play-leave" onClick={onLeave}>{w('hood.play.leave')}</button>}
      </div>
    </div>
  )
})
