'use client'
/** LIFE · the game — the kiosk's slip: three sourced questions about the club, pocket money for each right one (`lib/life/hood/slip.ts`). */
import {langDir, screenLang} from '@/lib/life/hood/lang'
import {useState} from 'react'
import {SLIP_PAY, slipPay, type SlipQuestion} from '@/lib/life/hood/slip'
import {Icon} from './Icons'
import css from './hood.module.css'
import {Strip} from './ScreenHead'
import {useHoldLane} from './card/bus'

type W = (k: string, extra?: Record<string, string>) => string

export function Slip({w, slip, triviaHref, onPaid, onClose}: {w: W; slip: SlipQuestion[]; triviaHref: string; /** called once, when the last answer is in */ onPaid: (pay: number) => void; onClose: () => void}) {
  useHoldLane()
  const [picks, setPicks] = useState<number[]>([]), [ix, setIx] = useState(0)
  const done = ix >= slip.length, at = Math.min(ix, slip.length - 1), answered = picks.length > at, q = slip[at]!
  const over = picks.length === slip.length
  const sum = slipPay(slip, picks)
  const pick = (i: number) => {
    if (answered) return
    const next = [...picks, i]
    setPicks(next)
    if (next.length === slip.length) onPaid(slipPay(slip, next).pay)
  }
  return (
    <section className={css.lgScreen + ' ' + css.lgSlip} dir={langDir(screenLang())} data-solid="true" aria-label={w('hood.slip.title')} data-life="hood-slip">
      <div className={css.lgBar}><span className={css.lgBrandMark}>{w('hood.brand')}</span><button type="button" className={css.lgIconBtn} aria-label={w('hood.close')} onClick={onClose}><Icon n="close" /></button></div>
      <div className={css.lgSlipPaper}>
        <p className={css.lgKicker}>{w('hood.slip.kicker')}</p>
        <Strip>{w('hood.slip.title')}</Strip>
        {done ? (
          <div className={css.lgSlipEnd}>
            <b>{w('hood.slip.done', {right: String(sum.right), all: String(slip.length)})}</b>
            <p>{sum.pay > 0 ? w('hood.slip.pocket', {n: String(sum.pay)}) : w('hood.slip.nothing')}</p>
            <button type="button" className={css.lgBtn} data-primary="true" onClick={onClose}>{w('hood.slip.close')}<Icon n="chevron" /></button>
            <a className={css.lgSlipDeep + ' min-h-tap'} href={triviaHref}>{w('hood.slip.deeper')}<Icon n="chevron" /></a>
          </div>
        ) : (
          <>
            <p className={css.lgSlipCount}>{w('hood.slip.q', {n: String(at + 1), all: String(slip.length)})}<i aria-hidden="true">{slip.map((_, i) => <span key={i} data-on={i < picks.length ? (picks[i] === slip[i]!.right ? 'right' : 'wrong') : i === at ? 'now' : 'no'} />)}</i></p>
            <h2 className={css.lgSlipQ}>{q.prompt}</h2>
            <div className={css.lgSlipOpts} role="group">
              {q.options.map((o, i) => <button key={o} type="button" className={css.lgSlipOpt + ' min-h-tap'} disabled={answered} data-state={answered ? (i === q.right ? 'right' : picks[at] === i ? 'wrong' : 'off') : 'open'} onClick={() => pick(i)}>{o}</button>)}
            </div>
            {answered && (
              <div className={css.lgSlipSay} aria-live="polite">
                <b>{picks[at] === q.right ? w('hood.slip.right', {n: String(SLIP_PAY)}) : w('hood.slip.wrong', {answer: q.options[q.right]!})}</b>
                {q.explain && <p>{q.explain}</p>}
                <button type="button" className={css.lgBtn} data-primary="true" onClick={() => setIx(at + 1)}>{over ? w('hood.slip.count') : w('hood.slip.next')}<Icon n="chevron" /></button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  )
}
