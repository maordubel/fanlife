'use client'
/**
 * LIFE · the game — MISSED IT (`lib/life/hood/story/miss.ts`): what happened, in the moment's own words, and the choice
 * after it. Two buttons of equal size: Try again (the life as it stood before the decision) and Carry on with what
 * happened (the story goes on with it). The big word only when he committed to a match moment and was not there.
 * Round 4: a dialog of the card system (card/Card.tsx), on the thumbs' edge on a phone.
 */
import {missCard, type Fail} from '@/lib/life/hood/story/miss'
import {thingOnCard} from '@/lib/life/hood/saidThing'
import {CardBtn, LgCard} from './card/Card'
import {KeepInsert} from './KeepObject'
import c from './card/card.module.css'

type W = (k: string, extra?: Record<string, string>) => string

export function MissedCard({w, fail, onRetry, onCarry}: {w: W; fail: Fail; onRetry: () => void; onCarry: () => void}) {
  const m = missCard(fail), thing = thingOnCard(null, m.line)
  return (
    <LgCard kind="dialog" role="alertdialog" tone={m.big ? 'loss' : 'note'} label={w('hood.miss.label')} kicker={w(m.kicker)} life="hood-missed"
      title={m.big ? <span className={c.missBig}>{w(m.big)}</span> : undefined}
      actions={<div className={c.two}><CardBtn primary life="miss-retry" onClick={onRetry} i={0}>{w(m.retry)}</CardBtn><CardBtn life="miss-carry" onClick={onCarry} i={1}>{w(m.carry)}</CardBtn></div>}>
      <p id="lg-miss-line" className={m.big ? undefined : c.lead}>{w(m.line)}</p>
      {thing && <KeepInsert things={[thing]} small />}
    </LgCard>
  )
}
