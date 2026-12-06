'use client'
/**
 * LIFE · the game — what a choice did, on the glass (`lib/life/hood/story/indicators.ts`): small chips that rise and fade
 * ("+2 trust with Kobi", "Promise recorded", "Now Amit's"), and a mission's stamp. Read aloud politely; never in the way
 * of the thumbs; a held frame under reduced motion.
 */
import type {Indicator, Stamp} from '@/lib/life/hood/story/indicators'
import css from './hood.module.css'

type W = (k: string, extra?: Record<string, string>) => string

export function Indicators({w, items, stamp, name}: {w: W; items: readonly Indicator[]; stamp: Stamp | null; /** a person id → the name this club gives them */ name: (who: string) => string}) {
  const say = (i: Indicator) => w(i.key, Object.fromEntries(Object.entries(i.vars).map(([k, v]) => [k, k === 'who' ? name(v) : /^story\./.test(v) ? w(v) : v])))
  return (
    <>
      <ol className={css.lgInd} aria-live="polite" data-life="hood-indicators">
        {items.map(i => <li key={i.id} className={css.lgIndChip} data-tone={i.tone} data-kind={i.kind}>{say(i)}</li>)}
      </ol>
      {stamp && <div className={css.lgStamp} data-kind={stamp.kind} role="status" data-life="hood-stamp"><span>{w(stamp.key)}</span></div>}
    </>
  )
}
