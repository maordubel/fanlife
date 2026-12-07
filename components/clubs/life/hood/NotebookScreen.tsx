'use client'
/**
 * LIFE · the hood — the notebook (logic: `lib/life/hood/notebook.ts`). Three short lists: who he has heard about, what he
 * has taken on, where he has been. A line he taps is a line he chose: "Look for him" puts that person on the glass,
 * "Mark the way" puts a place on it. Nothing here starts a mission. No words in code.
 */
import type React from 'react'
import css from './hood.module.css'
import {Icon} from './Icons'
import type {Notebook} from '@/lib/life/hood/notebook'
import {DREAMS, type DreamId, type DreamView} from '@/lib/life/hood/dream'

type W = (k: string, v?: Record<string, string>) => string

export function NotebookScreen({w, book, who, place, looking, waypoint, onLook, onWay, onClose, dream, onDream, children}: {/** a page under the lists (the entry round: the life so far) */ children?: React.ReactNode; w: W; book: Notebook; /** his dream (dream.ts): `can` from thirteen, `view` once he has written one */ dream?: {can: boolean; view: DreamView | null}; onDream?: (id: DreamId | null) => void; who: (id: string) => string; place: (id: string) => string; /** the person he chose to look for */ looking: string | null; waypoint: string | null; onLook: (who: string | null) => void; onWay: (place: string | null) => void; onClose: () => void}) {
  return (
    <section className={css.lgScreen + ' ' + css.lgNotebook} data-solid="true" aria-label={w('hood.note.title')} data-life="hood-notebook">
      <div className={css.lgBar}>
        <span className={css.lgBrandMark}>{w('hood.note.title')}</span>
        <button type="button" className={css.lgIconBtn} aria-label={w('hood.close')} onClick={onClose}><Icon n="close" /></button>
      </div>
      <div className={css.lgNoteBody}>
        {dream && onDream && <section className={css.lgNoteList + ' ' + css.lgDream} data-life="hood-dream">
          <p className={css.lgKicker}>{w('hood.dream.title')}</p>
          {!dream.can ? <p className={css.lgNoteNone}>{w('hood.dream.young')}</p>
            : dream.view ? <div className={css.lgDreamOn}>
                <b>{w(`hood.dream.${dream.view.id}`)}</b><small>{w(`hood.dream.${dream.view.id}.line`)}</small>
                <p className={css.lgDreamCount}><span>{w(`hood.dream.${dream.view.id}.count`)}</span><strong>{dream.view.next === null ? String(dream.view.n) : w('hood.dream.next', {n: String(dream.view.n), next: String(dream.view.next)})}</strong></p>
                <ol className={css.lgDreamMarks}>{dream.view.marks.map((m, i) => <li key={m} data-on={i < dream.view!.reached}><i aria-hidden="true">{m}</i><span>{w(`hood.dream.${dream.view!.id}.${i + 1}`)}</span></li>)}</ol>
                <button type="button" className={css.lgNoteBtn + ' min-h-tap'} data-life="hood-dream-change" onClick={() => onDream(null)}>{w('hood.dream.change')}</button>
              </div>
            : <><p className={css.lgNoteNone}>{w('hood.dream.none')}</p>
                {DREAMS.map(d => <button key={d} type="button" className={css.lgDreamPick + ' min-h-tap'} data-life={`hood-dream-${d}`} onClick={() => onDream(d)}><b>{w(`hood.dream.${d}`)}</b><small>{w(`hood.dream.${d}.line`)}</small></button>)}</>}
        </section>}
        <section className={css.lgNoteList}>
          <p className={css.lgKicker}>{w('hood.note.promised')}</p>
          {book.promised ? <div className={css.lgNoteRow} data-on="true"><span><b>{book.promised.title}</b><small>{book.promised.step}</small></span></div> : <p className={css.lgNoteNone}>{w('hood.note.promised.none')}</p>}
        </section>
        <section className={css.lgNoteList}>
          <p className={css.lgKicker}>{w('hood.note.heard')}</p>
          {book.heard.length === 0 && <p className={css.lgNoteNone}>{w(book.promised ? 'hood.note.heard.busy' : 'hood.note.heard.none')}</p>}
          {book.heard.map(h => (
            <div key={h.id} className={css.lgNoteRow} data-on={looking === h.who}>
              <span><b>{who(h.who)}</b><small>{w(h.matchday ? 'hood.note.heard.matchday' : 'hood.note.heard.at', {place: place(h.place)})}</small></span>
              <button type="button" className={css.lgNoteBtn + ' min-h-tap'} aria-pressed={looking === h.who} onClick={() => onLook(looking === h.who ? null : h.who)}>{w(looking === h.who ? 'hood.note.looking' : 'hood.note.look')}</button>
            </div>
          ))}
        </section>
        <section className={css.lgNoteList}>
          <p className={css.lgKicker}>{w('hood.note.places')}</p>
          {book.places.length === 0 && <p className={css.lgNoteNone}>{w('hood.note.places.none')}</p>}
          {book.places.map(id => (
            <div key={id} className={css.lgNoteRow} data-on={waypoint === id}>
              <span><b>{place(id)}</b></span>
              <button type="button" className={css.lgNoteBtn + ' min-h-tap'} aria-pressed={waypoint === id} onClick={() => onWay(waypoint === id ? null : id)}>{w(waypoint === id ? 'hood.note.marked' : 'hood.note.mark')}</button>
            </div>
          ))}
        </section>
        {children}
      </div>
    </section>
  )
}
