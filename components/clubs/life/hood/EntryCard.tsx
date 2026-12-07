'use client'
/**
 * LIFE · the hood — the entry's cards (logic: `lib/life/hood/entry.ts`): WHO YOU ARE between the hook and the morning, and
 * PREVIOUSLY when a life is continued. A ticket, not a form: his name big, the stamp (age · year · town), the people, one
 * line, one button. Kept small and on its own so the UI round's card system can take it over (r4 brief). No words in code.
 */
import css from './entry.module.css'

type W = (k: string, v?: Record<string, string>) => string
export type EntryLine = {key: string; vars?: Record<string, string>}
export type EntryView = {kind: 'who' | 'previously'; kicker: EntryLine; name: string | null; lines: EntryLine[]; /** the line he left with, already in words */ thought?: string | null; go: string}

export function EntryCard({w, view, crest, onGo}: {w: W; view: EntryView; crest: string | null; onGo: () => void}) {
  // (a var that is itself a key, a chapter's title, is said in words)
  const say = (l: EntryLine) => w(l.key, l.vars ? Object.fromEntries(Object.entries(l.vars).map(([k, v]) => [k, /^story\./.test(v) ? w(v) : v])) : undefined)
  return (
    <section className={css.entry} data-kind={view.kind} role="dialog" aria-modal="true" aria-label={view.name ?? say(view.kicker)} data-life={`hood-entry-${view.kind}`}>
      <div className={css.stub}>
        <p className={css.kicker}>{say(view.kicker)}</p>
        {view.name && <h2 className={css.name}>{view.name}</h2>}
        <ul className={css.lines}>{view.lines.map((l, i) => <li key={i} data-first={i === 0 && view.kind === 'who' ? 'true' : undefined}>{say(l)}</li>)}</ul>
        {view.thought && <p className={css.thought}>{view.thought}</p>}
        {crest && <img className={css.crest} src={crest} alt="" decoding="async" />}
        <i className={css.tear} aria-hidden="true" />
        <button type="button" className={css.go + ' min-h-tap'} onClick={onGo} autoFocus>{w(view.go)}</button>
      </div>
    </section>
  )
}

/** one hint at a time, at the foot of the picture, gone the moment it is done (entry.ts → firstHint) */
export function FirstHint({text, step}: {text: string; step: string}) {
  return <p key={step} className={css.hint} role="status" aria-live="polite" data-life="hood-first-hint" data-step={step}>{text}</p>
}

/** the notebook's page: the chapters he has lived, as stamped stubs (entry.ts → lifeSoFar) */
export function LifeSoFar({w, stubs}: {w: W; stubs: {id: string; title: string; age: number; how: string | null; matchday: boolean}[]}) {
  return (
    <section className={css.life} data-life="hood-life-so-far">
      <p className={css.kicker}>{w('story.entry.life.title')}</p>
      {stubs.length === 0 ? <p className={css.none}>{w('story.entry.life.none')}</p> : (
        <ol className={css.stubs}>{stubs.map((s, i) => {
          const how = s.how ? w(s.how) : null
          return <li key={s.id} data-ground={s.matchday ? 'true' : undefined} style={{['--tilt' as string]: `${((i * 37) % 7) - 3}deg`}}>
            <b>{w(s.title)}</b><span>{w('story.entry.life.age', {age: String(s.age)})}{s.matchday ? ` · ${w('story.entry.life.ground')}` : ''}</span>
            {how && !how.startsWith('story.') && <small>{how}</small>}
          </li>
        })}</ol>
      )}
    </section>
  )
}
