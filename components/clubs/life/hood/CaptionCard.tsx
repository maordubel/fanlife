'use client'
/**
 * LIFE · the hood — THE CAPTION (lib/life/hood/caption.ts): the cutting on the table, and three lines he could write
 * under it. A wrong line is crossed out on the paper and stays crossed out; nothing else happens.
 */
import {useState} from 'react'
import css from './hood.module.css'
import type {Caption} from '@/lib/life/hood/caption'

export function CaptionCard({w, cap, date, onDone}: {w: (k: string, v?: Record<string, string>) => string; cap: Caption; date: string; onDone: (firstTry: boolean) => void}) {
  const [out, setOut] = useState<number[]>([])
  return (
    <section className={css.lgScreen + ' ' + css.lgNote2} aria-label={w('hood.caption.title')} data-life="hood-caption">
      <p className={css.lgKicker}>{w('hood.caption.kicker')}</p>
      <div className={css.lgNote2Paper}>
        <small>{w('hood.caption.title')}</small>
        <span>{w('hood.caption.account', {date, n: String(cap.ours)})}</span>
        {out.length > 0 && <i>{w('hood.caption.wrong')}</i>}
      </div>
      <div className={css.lgNote2Acts} data-three="true">
        {cap.lines.map((l, i) => <button key={l} type="button" className={css.lgBtn + ' min-h-tap ' + css.lgCaptionLine} disabled={out.includes(i)} data-out={out.includes(i)} data-life={`hood-caption-${i}`} onClick={() => { if (i === cap.right) onDone(out.length === 0); else setOut(o => [...o, i]) }}>{l}</button>)}
      </div>
    </section>
  )
}
