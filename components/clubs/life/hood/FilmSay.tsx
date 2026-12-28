'use client'
/** LIFE · the game — what somebody says inside a live scene (triumph.ts), or what is told as it happens (`n`: turns.ts): the same bubble as in any conversation, with his portrait
 *  at its edge, one breath at a time. The scene waits for the last of it (HoodHost.tsx → leadRead). */
import {useEffect, useMemo, useState} from 'react'
import {langDir, screenLang} from '@/lib/life/hood/lang'
import {beatsOf, nextIn, plain, type Beat, type Voice} from '@/lib/life/hood/speech/speech'
import {Bubble, type Ink} from './Bubble'
import css from './talk.module.css'

const none = () => {}
export function FilmSay({who, name, face, ink, text, as}: {who: string; name: string | null; face: string | null; ink: Ink; text: string; /** the voice it is staged in: then it is one breath, as written */ as?: Voice}) {
  const beats = useMemo<Beat[]>(() => (as ? [{who, text, as}] : beatsOf(who, text)), [who, text, as]), [ix, setIx] = useState(0), b = beats[Math.min(ix, beats.length - 1)]
  useEffect(() => { if (!b || ix >= beats.length - 1) return
    const h = window.setTimeout(() => setIx(ix + 1), nextIn(b.text ?? '', b, beats[ix + 1])); return () => window.clearTimeout(h) }, [b, ix, beats])
  if (!b) return null
  return <div className={css.filmSay} data-life="hood-film-say" dir={langDir(screenLang())}>
    <p className="sr-only" aria-live="polite">{(name ? name + ': ' : '') + beats.map(q => plain(q.text ?? '')).join(' ')}</p>
    <Bubble key={ix} id={'f' + ix + who} text={b.text ?? ''} voice={b.as ?? (who === 'n' ? 'aside' : 'talk')} ink={ink} name={name} face={b.as === 'aside' || b.as === 'thought' || who === 'n' ? null : face} root={none} tail={none} />
  </div>
}
