'use client'
/**
 * LIFE · the hood — THE NOTE (lib/life/hood/note.ts): tonight on the front, the first night in pencil on the back.
 * He turns it over himself; then one gesture. A card of paper on the glass: no window of answers.
 */
import {useState} from 'react'
import css from './hood.module.css'
import type {Note, NoteHow} from '@/lib/life/hood/note'

export function NoteCard({w, note, date, onDone}: {w: (k: string, v?: Record<string, string>) => string; note: Note; date: (iso: string) => string; onDone: (how: NoteHow) => void}) {
  const [over, setOver] = useState(false), s = note.sum
  return (
    <section className={css.lgScreen + ' ' + css.lgNote2} aria-label={w('hood.note2.kicker')} data-life="hood-note" data-over={over}>
      <p className={css.lgKicker}>{w('hood.note2.kicker')}</p>
      <div className={css.lgNote2Paper} data-over={over}>
        {!over ? <>
          <small>{w('hood.note2.tonight')}{note.front.date ? ` · ${date(note.front.date)}` : ''}</small>
          <b>{note.front.line}</b>
        </> : <>
          <small>{w('hood.note2.first')}{note.back.date ? ` · ${date(note.back.date)}` : ''}</small>
          <i>{note.back.line}</i>
          <span>{w('hood.note2.sum', {a: s.a, an: String(s.an), b: s.b, bn: String(s.bn)})}</span>
          <span>{w('hood.note2.away', {a: s.a, an: String(note.away.a), b: s.b, bn: String(note.away.b)})}</span>
        </>}
      </div>
      {!over
        ? <><p className={css.lgNote2Say}>{w('hood.note2.dad')}</p><button type="button" className={css.lgBtn + ' min-h-tap'} data-primary="true" data-life="hood-note-turn" onClick={() => setOver(true)}>{w('hood.note2.turn')}</button></>
        : <div className={css.lgNote2Acts}>
            <button type="button" className={css.lgBtn + ' min-h-tap'} data-primary="true" data-life="hood-note-write" onClick={() => onDone('written')}>{w('hood.note2.write')}</button>
            <button type="button" className={css.lgBtn + ' min-h-tap'} data-life="hood-note-fold" onClick={() => onDone('folded')}>{w('hood.note2.fold')}</button>
          </div>}
    </section>
  )
}
