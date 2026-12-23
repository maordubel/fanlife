'use client'
/** LIFE · the game — a conversation: name plate, typed-on text low on the picture, tap to go on, A / B choices, always leavable. */
import {useCallback, useEffect, useRef, useState} from 'react'
import {actionFor} from '@/lib/life/hood/district/actions'
import {ObjectAction} from './ObjectAction'
import {OPEN} from '@/lib/life/hood/accept'
import {MINOR_CHOICE, type TalkNode} from '@/lib/life/hood/talk'
import {Icon} from './Icons'
import css from './hood.module.css'
import {useHoldLane} from './card/bus'

type W = (k: string, extra?: Record<string, string>) => string
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F']


/** the line, typed on (instantly when motion is reduced); returns the shown text and whether it has finished */
function useTyped(text: string, instant: boolean): {shown: string; done: boolean; finish: () => void} {
  const [n, setN] = useState(instant ? text.length : 0)
  useEffect(() => {
    if (instant) { setN(text.length); return }
    setN(0)
    const t = window.setInterval(() => setN(c => { if (c >= text.length) { window.clearInterval(t); return c } return c + 1 }), OPEN.typeMs)
    return () => window.clearInterval(t)
  }, [text, instant])
  return {shown: text.slice(0, n), done: n >= text.length, finish: () => setN(text.length)}
}

export function Talk({auto=false, portrait, face, node, name, w, reduced, onGo, onChoose, onLeave, onTyping}: {auto?: boolean; portrait: string; /** a painted face for a generic person (THE WORKER's universal portraits) */ face?: string | null; node: TalkNode; name: string; w: W; reduced: boolean; onGo: () => void; onChoose: (i: number) => void; onLeave: () => void; /** the words are being typed (the speaker's lips move in the picture) */ onTyping?: (typing: boolean) => void}) {
  useHoldLane()
  const line = w(node.line)
  const {shown, done, finish} = useTyped(line, reduced)
  const typing = useRef(onTyping); typing.current = onTyping
  useEffect(() => { typing.current?.(!done); return () => typing.current?.(false) }, [done])
  const choices = node.choices ?? []
  const action=auto?actionFor(choices):null
  const st = useRef({done, choices: choices.length, onGo, onChoose, finish})
  st.current = {done, choices: choices.length, onGo, onChoose, finish}
  // Keep the entire cast and every decision. Let uninterrupted speech play like subtitles, in every town (owner,
  // 18.12.2026: "not a game full of boring speech bubbles"): a line with no choice reads and moves on by itself; a tap only hurries it
  useEffect(() => {
    if (!done || reduced || choices.length) return
    let id: number | undefined
    const schedule = () => {
      window.clearTimeout(id)
      if (document.hidden) return
      const pause = /[.…!?;·]$/.test(line.trim()) ? 320 : 0
      id = window.setTimeout(() => {
        if (!document.hidden && st.current.done && !st.current.choices) st.current.onGo()
      }, Math.max(1650, line.length * 52) + pause)
    }
    schedule()
    document.addEventListener('visibilitychange', schedule)
    return () => { window.clearTimeout(id); document.removeEventListener('visibilitychange', schedule) }
  }, [node.id, node.line, line, done, reduced, choices.length, portrait])
  const tap = useCallback(() => { const s = st.current; if (!s.done) s.finish(); else if (!s.choices) s.onGo() }, [])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const s = st.current, t = e.target as HTMLElement | null
      if (e.isComposing || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || t?.isContentEditable || t?.closest('input,textarea,select')) return
      if (e.repeat) { if (e.code === 'Enter' || e.code === 'Space') e.preventDefault(); return }
      const idx = e.code === 'KeyA' ? 0 : e.code === 'KeyB' ? 1 : e.code === 'KeyC' ? 2 : e.code === 'KeyD' ? 3 : /^Digit[1-6]$/.test(e.code) ? Number(e.code.slice(5)) - 1 : -1
      if (idx >= 0 && s.done && idx < s.choices) { e.preventDefault(); e.stopPropagation(); s.onChoose(idx); return }
      if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyE') {
        if (t && t.tagName === 'BUTTON') return
        e.preventDefault(); e.stopPropagation(); if (!s.done) s.finish(); else if (!s.choices) s.onGo()
      }
    }
    window.addEventListener('keydown', key, true)
    return () => window.removeEventListener('keydown', key, true)
  }, [])
  return (
    <div className={css.lgTalk + ' z-[60]'} data-city={auto} key={node.id} role="dialog" aria-label={name} data-life="hood-talk" data-face={!!face}>
      <div className={css.lgTalkBox} onClick={tap} data-face={!!face}>
        <span className={css.lgPortrait2} data-who={portrait} data-face={!!face} aria-hidden="true"><i />{face ? <img src={face} alt="" decoding="async" /> : <b>{name.charAt(0)}</b>}</span>
        <span className={css.lgPlate}>{name}</span>
        <button type="button" className={css.lgIconBtn + ' min-h-tap ' + css.lgLeave} aria-label={w('hood.talk.leave')} onClick={e => { e.stopPropagation(); onLeave() }}><Icon n="close" /></button>
        <p className={css.lgTalkText} aria-live="polite" aria-label={line}><span aria-hidden="true">{shown}</span>{!done && <span className={css.lgCaret} aria-hidden="true">▌</span>}</p>
        {done && !choices.length && <p className={css.lgTapHint}>{w('hood.talk.tap')}</p>}
      </div>
      {done && action ? <ObjectAction action={action} choices={choices} label={w} pick={onChoose}/> : done && choices.length > 0 && (
        <div className={css.lgChoices} role="group" aria-label={w('hood.talk.choose')}>
          {/* a game's answers (owner, 18.12.2026): the real answers are EQUAL cards, side by side when there are two, so
              the dress never tells him which is right; the press lights the one he chose in the club's colour. The ways
              out ("Something else?", "Not now.") sit small, side by side, at the foot */}
          {(() => { const role = choices.map(c => (MINOR_CHOICE.test(c.key) ? 'minor' : 'pick'))
            const btn = (i: number) => { const c = choices[i]!, r = role[i]!; return <button key={c.key} type="button" className={css.lgChoice} data-role={r} onClick={() => onChoose(i)}>
              <i aria-hidden="true">{r === 'minor' ? <Icon n={/other|more|else/.test(c.key) ? 'talk' : 'back'} /> : auto ? '›' : LETTERS[i]}</i><span>{w(c.key)}</span>{r !== 'minor' && !auto && <b aria-hidden="true"><Icon n="chevron" /></b>}</button> }
            const picks = role.flatMap((r, i) => (r === 'pick' ? [i] : [])), minors = role.flatMap((r, i) => (r === 'minor' ? [i] : []))
            return <>{picks.length > 0 && <div className={css.lgChoicePicks} data-n={picks.length}>{picks.map(btn)}</div>}{minors.length > 0 && <div className={css.lgChoiceRow}>{minors.map(btn)}</div>}</> })()}
        </div>
      )}
    </div>
  )
}
