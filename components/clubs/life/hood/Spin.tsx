'use client'
/** LIFE · the game — the loading mark: a ball's panel seam turning. One small mark for every wait with nothing to do (a mission opening, the street, a film, a kit). */
import css from './hood.module.css'

type W = (k: string, extra?: Record<string, string>) => string

export function Spin({w, size = 'md'}: {w: W; size?: 'sm' | 'md'}) {
  return (
    <span className={css.lgSpin} data-size={size} role="status" aria-label={w('hood.loading')} data-life="hood-spin">
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <circle className={css.lgSpinBall} cx="20" cy="20" r="17" />
        <g className={css.lgSpinSeam}>
          <path className={css.lgSpinPanel} d="M20 12.5l7.1 5.2-2.7 8.3h-8.8l-2.7-8.3z" />
          <path className={css.lgSpinLine} d="M20 12.5V3.5M27.1 17.7l8.5-2.8M24.4 26l5.3 7.2M15.6 26l-5.3 7.2M12.9 17.7l-8.5-2.8" />
        </g>
      </svg>
    </span>
  )
}
