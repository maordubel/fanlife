'use client'
/**
 * LIFE · the hood — Pause → Help (GOLD 27): the twelve topics, a search over names and aliases, and every challenge's card
 * (What do I do? · How on this device? · Can I leave or retry?, the scoring behind More). Opening it spends nothing.
 * Logic and words: `lib/life/hood/help/`.
 */
import {langDir, screenLang} from '@/lib/life/hood/lang'
import {useMemo, useState} from 'react'
import css from './hood.module.css'
import st from './help.module.css'
import {actCard, cardReady, LINES, searchHelp, TOPICS, type Topic} from '@/lib/life/hood/help/guide'
import {ACTS} from '@/lib/life/hood/story/script/types'

type W = (k: string) => string
export function HelpGuide({w, onBack}: {w: W; onBack: () => void}) {
  const [q, setQ] = useState(''), [open, setOpen] = useState<Topic | null>(null), [more, setMore] = useState<string | null>(null)
  const touch = typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches
  const found = useMemo(() => searchHelp(q, w), [q, w])
  const card = (c: ReturnType<typeof actCard>) => (
    <article key={c.id} className={st.card} data-life={`hood-help-card-${c.id}`}>
      <h3>{c.title}</h3>
      <dl>
        <dt>{w('hood.guide.q.what')}</dt><dd>{c.what}</dd>
        <dt>{w('hood.guide.q.how')}</dt><dd>{c.how} {c.keys}</dd>
        <dt>{w('hood.guide.q.leave')}</dt><dd>{c.leave}</dd>
      </dl>
      <button type="button" className={'min-h-tap ' + st.more} aria-expanded={more === c.id} onClick={() => setMore(m => (m === c.id ? null : c.id))}>{w('hood.guide.more')}</button>
      {more === c.id && <ul className={st.lines}>{c.more.map((l, i) => <li key={i}>{l}</li>)}</ul>}
    </article>
  )
  const cards = (ids: readonly string[]) => ids.map(id => actCard(id, w, touch)).filter(cardReady).map(c => card(c))
  return (
    <section className={css.lgScreen + ' ' + css.lgPanelPage} dir={langDir(screenLang())} data-solid="true" aria-label={w('hood.help.title')} data-life="hood-help">
      <div className={css.lgBar}><button type="button" className={css.lgIconBtn} aria-label={w('hood.back')} onClick={open ? () => setOpen(null) : onBack}>
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button><span className={css.lgBrandMark}>{w('hood.brand')}</span><span style={{inlineSize: 44}} /></div>
      <h1 className={css.lgH1}>{open ? w(`hood.guide.${open}.title`) : w('hood.help.title')}</h1>
      {!open && <>
        <label className={st.search}><span className="sr-only">{w('hood.guide.search')}</span>
          <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={w('hood.guide.search')} data-life="hood-help-search" className="min-h-tap" /></label>
        {found.topics.length === 0 && found.acts.length === 0 && <p className={st.none}>{w('hood.guide.none')}</p>}
        <ul className={st.topics} aria-label={w('hood.guide.topics')}>
          {found.topics.map(t => <li key={t}><button type="button" className={'min-h-tap ' + st.topic} onClick={() => setOpen(t)} data-life={`hood-help-${t}`}>{w(`hood.guide.${t}.title`)}</button></li>)}
        </ul>
        {found.acts.length > 0 && <div className={st.cards}>{cards(found.acts)}</div>}
      </>}
      {open && <div className={st.page} data-life={`hood-help-page-${open}`}>
        <ul className={st.lines}>{Array.from({length: LINES[open]}, (_, i) => <li key={i}>{w(`hood.guide.${open}.${i + 1}`)}</li>)}</ul>
        {open === 'challenges' && <div className={st.cards}>{cards(ACTS)}</div>}
        <button type="button" className={'min-h-tap ' + st.more} onClick={() => setOpen(null)}>{w('hood.guide.back')}</button>
      </div>}
    </section>
  )
}
