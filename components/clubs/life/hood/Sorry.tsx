'use client'
/**
 * LIFE · SORRY, WE CRASHED (owner, 25.12.2026: a pleasant page that takes him back to the game quickly; the backup, never
 * the answer: the answer is look/stream.ts). It stands over the picture of the loading while the street is laid again behind
 * it, says that nothing was lost, and has one button. Pressed early, it goes the moment the street is there.
 */
import {CardBtn} from './card/Card'
import css from './hood.module.css'

type W = (k: string, extra?: Record<string, string>) => string
/** died: the phone closed the page. lost: the picture was taken and did not come back. err: the street could not be built */
export type SorryWhy = 'died' | 'lost' | 'err'

export function Sorry({w, why, name, k, going, onGo, onLeave}: {w: W; why: SorryWhy; name: string; /** how much of the street is laid, 0 to 1 */ k: number; /** he pressed already */ going: boolean; onGo: () => void; onLeave: () => void}) {
  const pc = Math.round(Math.max(0, Math.min(1, k)) * 100), laying = why === 'died' && pc < 100
  return (
    <div className={css.lgErr} data-soft="true" data-life="hood-sorry" data-why={why}>
      <section className={css.lgCard} role="alertdialog" aria-label={w('hood.sorry.title')}>
        <h2>{w('hood.sorry.title')}</h2>
        <p>{name ? w('hood.sorry.saved.name', {name}) : w('hood.sorry.saved')}</p>
        {laying && <div className={css.lgErrBar} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pc} aria-label={w('hood.boot')}><i style={{transform: `scaleX(${pc / 100})`}} /></div>}
        <div className={css.lgErrActions}>
          <CardBtn primary onClick={onGo} life="hood-sorry-go">{going && laying ? w('hood.sorry.wait') : w('hood.sorry.go')}</CardBtn>
          {why === 'err' && <CardBtn quiet onClick={onLeave} life="hood-boot-leave">{w('hood.boot.leave')}</CardBtn>}
        </div>
      </section>
    </div>
  )
}
