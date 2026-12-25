'use client'
/**
 * LIFE · the hood — the entry's cards (logic: `lib/life/hood/entry.ts`): WHO YOU ARE between the hook and the morning, and
 * PREVIOUSLY when a life is continued. A ticket, not a form: his name big, the stamp (age · year · town), the people, one
 * line, one button. Drawn on the UI round's card system (LgCard). No words in code.
 */
import {insertOf} from '@/lib/life/hood/keepArt'
import {enLine} from '@/lib/life/hood/saidThing'
import {KeepInsert, KeepObject} from './KeepObject'
import css from './entry.module.css'
import {CardBtn, LgCard} from './card/Card'

type W = (k: string, v?: Record<string, string>) => string
export type EntryLine = {key: string; vars?: Record<string, string>}
export type EntryView = {kind: 'who' | 'previously'; kicker: EntryLine; name: string | null; lines: EntryLine[]; /** the line he left with, already in words */ thought?: string | null; go: string}

/** WHO YOU ARE and PREVIOUSLY, on the round's card system (`card/Card.tsx`, a chapter card): the words and the order are entry.ts's */
export function EntryCard({w, view, crest, onGo}: {w: W; view: EntryView; crest: string | null; onGo: () => void}) {
  // (a var that is itself a key, a chapter's title, is said in words)
  const say = (l: EntryLine) => w(l.key, l.vars ? Object.fromEntries(Object.entries(l.vars).map(([k, v]) => [k, /^story\./.test(v) ? w(v) : v])) : undefined)
  return (
    <LgCard kind="chapter" tone="warm" label={view.name ?? say(view.kicker)} kicker={say(view.kicker)} title={view.name ?? undefined} life={`hood-entry-${view.kind}`}
      actions={<CardBtn primary onClick={onGo} life="hood-entry-go">{w(view.go)}</CardBtn>}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {crest && <img className={css.crest} src={crest} alt="" decoding="async" />}
      <ul className={css.lines}>{view.lines.map((l, i) => <li key={i} data-first={i === 0 && view.kind === 'who' ? 'true' : undefined}>{say(l)}</li>)}</ul>
      <KeepInsert small things={insertOf([], view.lines.map(l => enLine(l.key)).filter(Boolean).join(' '))} />
      {view.thought && <p className={css.thought}>{view.thought}</p>}
    </LgCard>
  )
}

/** one hint at a time, beside the thumb that does it (never over the boy or the one he walks to), gone the moment it is done (entry.ts → firstHint) */
export function FirstHint({text, step, hand, later, onLater}: {text: string; step: string; /** which thumb has the stick (HudPrefs) */ hand?: string; /** GOLD 27: "Show me later" */ later?: string; onLater?: () => void}) {
  return <p key={step} className={css.hint} role="status" aria-live="polite" data-life="hood-first-hint" data-step={step} data-hand={hand}>{text}{later && onLater && <button type="button" className={'min-h-tap ' + css.later} onClick={onLater} data-life="hood-first-later">{later}</button>}</p>
}

/** the notebook's page: the chapters he has lived, as stamped stubs (entry.ts → lifeSoFar) */
export function LifeSoFar({w, stubs, yearAt}: {w: W; /** the year he was that old: a stub is made as its own year made it */ yearAt?: (age: number) => number | null; stubs: {id: string; title: string; age: number; how: string | null; matchday: boolean; stub: boolean}[]}) {
  return (
    <section className={css.life} data-life="hood-life-so-far">
      <p className={css.kicker}>{w('story.entry.life.title')}</p>
      {stubs.length === 0 ? <p className={css.none}>{w('story.entry.life.none')}</p> : (
        <ol className={css.stubs}>{stubs.map((s, i) => {
          const how = s.how ? w(s.how) : null
          return <li key={s.id} data-ground={s.matchday ? 'true' : undefined} style={{['--tilt' as string]: `${((i * 37) % 7) - 3}deg`}}>
            {s.stub && <KeepObject art={{look: 'stub', v: 'match'}} id={s.id} size="s" year={yearAt?.(s.age)} className={css.stubArt} />}
            <b>{w(s.title)}</b><span>{w('story.entry.life.age', {age: String(s.age)})}{s.matchday ? ` · ${w('story.entry.life.ground')}` : ''}</span>
            {how && !how.startsWith('story.') && <small>{how}</small>}
          </li>
        })}</ol>
      )}
    </section>
  )
}
