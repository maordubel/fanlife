'use client'
/**
 * LIFE · the hood — THE CAPTION (lib/life/hood/caption.ts): the cutting on the table, and three lines he could write
 * under it. A wrong line is crossed out on the paper and stays crossed out (and shakes once); nothing else happens.
 * Round 4: a dialog of the card system (card/Card.tsx).
 */
import {useState} from 'react'
import type {Caption} from '@/lib/life/hood/caption'
import {CardBtn, LgCard} from './card/Card'
import c from './card/card.module.css'

export function CaptionCard({w, cap, date, onDone}: {w: (k: string, v?: Record<string, string>) => string; cap: Caption; date: string; onDone: (firstTry: boolean) => void}) {
  const [out, setOut] = useState<number[]>([])
  return (
    <LgCard kind="dialog" label={w('hood.caption.title')} kicker={w('hood.caption.kicker')} title={w('hood.caption.title')} life="hood-caption"
      actions={cap.lines.map((l, i) => <CardBtn key={l} out={out.includes(i)} deny={out[out.length - 1] === i} disabled={out.includes(i)} life={`hood-caption-${i}`} i={i} onClick={() => { if (i === cap.right) onDone(out.length === 0); else setOut(o => [...o, i]) }}>{l}</CardBtn>)}>
      <p className={c.cutting}>{w('hood.caption.account', {date, n: String(cap.ours)})}</p>
      {out.length > 0 && <p className={c.wrong} role="status">{w('hood.caption.wrong')}</p>}
    </LgCard>
  )
}
