'use client'
/** LIFE · the game — what somebody says inside a live scene (triumph.ts), or what is told as it happens (`n`: turns.ts): the same bubble as in any conversation, with his portrait
 *  at its edge, one breath at a time. The scene waits for the last of it (HoodHost.tsx → leadRead). */
import {useEffect, useMemo, useState} from 'react'
import {langDir, screenLang} from '@/lib/life/hood/lang'
import {beatsOf, nextIn, plain, type Beat, type Voice} from '@/lib/life/hood/speech/speech'
import {Bubble, type Ink} from './Bubble'
import css from './talk.module.css'

const none = () => {}
/** a breath, and whose it is */
export type Say = Beat & {name: string | null; face: string | null; ink: Ink}
export function FilmSay({who, name, face, ink, text, as, says}: {who: string; name: string | null; face: string | null; ink: Ink; text: string; /** the voice it is staged in: then it is one breath, as written */ as?: Voice; /** the breaths of a line that is told and said by turns */ says?: readonly Say[]}) {
  const beats = useMemo<Say[]>(() => says ? [...says] : (as ? [{who, text, as}] : beatsOf(who, text)).map(b => ({...b, name, face, ink})), [who, text, as, name, face, ink, says]), [ix, setIx] = useState(0), b = beats[Math.min(ix, beats.length - 1)]
  const now = b?.text ?? '', wait = b ? nextIn(now, b, beats[ix + 1]) : 0, last = ix >= beats.length - 1
  useEffect(() => { if (last) return; const h = window.setTimeout(() => setIx(ix + 1), wait); return () => window.clearTimeout(h) }, [ix, last, wait, now])
  if (!b) return null
  return <div className={css.filmSay} data-life="hood-film-say" dir={langDir(screenLang())}>
    <p className="sr-only" aria-live="polite">{beats.map((q, i) => (q.name && q.name !== beats[i - 1]?.name ? q.name + ': ' : '') + plain(q.text ?? '')).join(' ')}</p>
    <Bubble key={ix} id={'f' + ix + b.who} text={now} voice={b.as ?? (b.who === 'n' ? 'aside' : 'talk')} ink={b.ink} name={b.name} face={b.as === 'aside' || b.as === 'thought' || b.who === 'n' ? null : b.face} root={none} tail={none} />
  </div>
}
