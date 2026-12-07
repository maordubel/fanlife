'use client'
/**
 * LIFE · the hood — THE NOTE (lib/life/hood/note.ts): tonight on the front, the first night in pencil on the back.
 * He turns it over himself; then one gesture. Round 4: the card system's paper (card/Card.tsx), turned over in place.
 */
import {useState} from 'react'
import type {Note, NoteHow} from '@/lib/life/hood/note'
import {CardBtn, LgCard} from './card/Card'
import c from './card/card.module.css'

export function NoteCard({w, note, date, onDone}: {w: (k: string, v?: Record<string, string>) => string; note: Note; date: (iso: string) => string; onDone: (how: NoteHow) => void}) {
  const [over, setOver] = useState(false), s = note.sum
  return (
    <LgCard kind="dialog" tone="warm" label={w('hood.note2.kicker')} kicker={w('hood.note2.kicker')} life="hood-note"
      actions={!over
        ? <CardBtn primary life="hood-note-turn" onClick={() => setOver(true)}>{w('hood.note2.turn')}</CardBtn>
        : <><CardBtn primary life="hood-note-write" onClick={() => onDone('written')} i={0}>{w('hood.note2.write')}</CardBtn><CardBtn life="hood-note-fold" onClick={() => onDone('folded')} i={1}>{w('hood.note2.fold')}</CardBtn></>}>
      <div className={c.face} data-over={over} key={String(over)}>
        {!over ? <>
          <small>{w('hood.note2.tonight')}{note.front.date ? ` · ${date(note.front.date)}` : ''}</small>
          <b>{note.front.line}</b>
          <p className={c.say}>{w('hood.note2.dad')}</p>
        </> : <>
          <small>{w('hood.note2.first')}{note.back.date ? ` · ${date(note.back.date)}` : ''}</small>
          <i>{note.back.line}</i>
          <span>{w('hood.note2.sum', {a: s.a, an: String(s.an), b: s.b, bn: String(s.bn)})}</span>
          <span>{w('hood.note2.away', {a: s.a, an: String(note.away.a), b: s.b, bn: String(note.away.b)})}</span>
        </>}
      </div>
    </LgCard>
  )
}
