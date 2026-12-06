'use client'
/**
 * LIFE · the game — MISSED IT (`lib/life/hood/story/miss.ts`): what happened, in the moment's own words, and the choice
 * after it. Two buttons of equal size: Try again (the life as it stood before the decision) and Carry on with what
 * happened (the story goes on with it). The big word only when he committed to a match moment and was not there.
 */
import {useEffect, useRef} from 'react'
import {missCard, type Fail} from '@/lib/life/hood/story/miss'
import css from './hood.module.css'

type W = (k: string, extra?: Record<string, string>) => string

export function MissedCard({w, fail, onRetry, onCarry}: {w: W; fail: Fail; onRetry: () => void; onCarry: () => void}) {
  const c = missCard(fail), first = useRef<HTMLButtonElement>(null)
  useEffect(() => { first.current?.focus() }, [])
  return (
    <section className={css.lgScreen + ' ' + css.lgMiss} role="alertdialog" aria-modal="true" aria-labelledby="lg-miss-line" aria-label={w('hood.miss.label')} data-life="hood-missed" data-kind={fail.kind}>
      <div className={css.lgMissCard} data-kind={c.big ? 'big' : 'soft'}>
        <p className={css.lgMissKicker}>{w(c.kicker)}</p>
        {c.big && <h1 className={css.lgMissBig}>{w(c.big)}</h1>}
        <p id="lg-miss-line" className={css.lgMissLine}>{w(c.line)}</p>
        <div className={css.lgMissBtns} role="group">
          <button ref={first} type="button" className={css.lgBtn + ' min-h-tap'} data-primary="true" data-life="miss-retry" onClick={onRetry}>{w(c.retry)}</button>
          <button type="button" className={css.lgBtn + ' min-h-tap'} data-life="miss-carry" onClick={onCarry}>{w(c.carry)}</button>
        </div>
      </div>
    </section>
  )
}
