'use client'
/** LIFE · U11 People & work — a sheet: People / Work / Promises, tabs on a phone, three columns on a desktop (lib/life/hood/people.ts). */
import {useState} from 'react'
import type {PeopleWork as PW} from '@/lib/life/hood/people'
import {LgCard} from './card/Card'
import css from './hood.module.css'

type W = (k: string, extra?: Record<string, string>) => string
const TABS = ['people', 'work', 'promises'] as const

export function PeopleWork({w, view, who, met, onClose}: {w: W; view: PW; /** a person's name as this life calls them */ who: (id: string) => string; /** a cast-book person's name on this club, or his role */ met: (id: string) => string; onClose: () => void}) {
  const [tab, setTab] = useState<typeof TABS[number]>('people')
  const col = (k: typeof TABS[number]) => (
    <section key={k} className={css.lgPwCol} data-on={tab === k} role="tabpanel" id={`lg-pw-${k}`} aria-labelledby={`lg-pw-tab-${k}`} data-life={`hood-pw-${k}`}>
      <h3 className={css.lgKicker}>{w(`hood.pw.${k}`)}</h3>
      {k === 'people' && (view.people.length || view.met.length ? <ul className={css.lgPwList}>{view.people.map(p => <li key={p.who}><b>{who(p.who)}</b><small data-tone={p.trust > 0 ? 'up' : 'down'}>{w(p.trust > 0 ? 'hood.pw.trust.up' : 'hood.pw.trust.down', {n: String(Math.abs(p.trust))})}</small></li>)}{view.met.map(m => <li key={m.id}><span className={css.lgPwWho}><b>{met(m.id)}</b><em>{w(`hood.cb.${m.id}.want`)}</em></span><small data-tone={m.aff + m.trust >= 0 ? 'up' : 'down'}>{w('hood.cb.aff', {n: String(m.aff)})} · {w('hood.cb.trust', {n: String(m.trust)})}</small></li>)}</ul> : <p className={css.lgNote}>{w('hood.pw.people.none')}</p>)}
      {k === 'work' && (view.work.length ? <ul className={css.lgPwList}>{view.work.map(j => <li key={j.id}><b>{w(j.titleKey)}</b><small>{w(j.times ? 'hood.pw.work.line' : 'hood.pw.work.new', {who: who(j.giver), n: String(j.times)})}</small></li>)}</ul> : <p className={css.lgNote}>{w('hood.pw.work.none')}</p>)}
      {k === 'promises' && (view.promises.length ? <ul className={css.lgPwList}>{view.promises.map(p => <li key={p.id}><b>{w(p.key)}</b><small data-tone={p.state === 'kept' ? 'up' : p.state === 'broken' ? 'down' : 'box'}>{w(`hood.pw.promise.${p.state}`)}</small></li>)}</ul> : <p className={css.lgNote}>{w('hood.pw.promises.none')}</p>)}
    </section>
  )
  return (
    <LgCard kind="sheet" wide className="z-[60]" label={w('hood.pw.title')} kicker={w('hood.brand')} title={w('hood.pw.title')} onClose={onClose} closeLabel={w('hood.pw.close')} life="hood-people-work">
      <div className={css.lgPwTabs} role="tablist" aria-label={w('hood.pw.title')}>
        {TABS.map(k => <button key={k} type="button" role="tab" id={`lg-pw-tab-${k}`} aria-controls={`lg-pw-${k}`} aria-selected={tab === k} className="min-h-tap" onClick={() => setTab(k)}>{w(`hood.pw.${k}`)}</button>)}
      </div>
      <div className={css.lgPwCols}>{TABS.map(col)}</div>
    </LgCard>
  )
}
