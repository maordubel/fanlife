'use client'
/** LIFE · THE OPENING FILM's glass (rule life-opening-film): the grade, the light and the words over the film the engine is playing underneath, live (`rush-render/birthLive.ts`). The clock is the host's, which follows the music. Its last picture is the street itself. */
import {useEffect, useRef, useState} from 'react'
import {birthLight, birthSetEnd} from '@/lib/life/hood/birthFilm'
import {BirthGlass, BirthGrade, type BirthWords} from './BirthGlass'
import {Spin} from './Spin'
import css from './birth.module.css'
import hood from './hood.module.css'

export function OpeningFilm({w, words, lang, dir, skip, clock, onSkip}: {w: Parameters<typeof Spin>[0]['w']; words: BirthWords; lang: string; dir: 'rtl' | 'ltr'; skip: string; clock: () => number; onSkip: () => void}) {
  const [t, setT] = useState(0), /** the set is still on its way to the card, and he has waited long enough to ask himself */ [late, setLate] = useState(false), clockRef = useRef(clock); clockRef.current = clock
  useEffect(() => { let raf = requestAnimationFrame(function step() { raf = requestAnimationFrame(step); setT(clockRef.current()) }); return () => cancelAnimationFrame(raf) }, [])
  useEffect(() => { const id = window.setTimeout(() => setLate(true), 900); return () => window.clearTimeout(id) }, [])
  return (
    <div className={css.film} data-life="hood-opening" data-t={t.toFixed(1)}>
      {t < birthSetEnd() && <BirthGrade t={t} />}
      <i className={css.light} style={{opacity: birthLight(t)}} aria-hidden="true" />
      <BirthGlass t={t} words={words} lang={lang} dir={dir} />
      {late && t === 0 && <div className={css.wait}><Spin w={w} /></div>}
      <button type="button" className={hood.lgFilmSkip + ' min-h-tap'} onClick={onSkip}>{skip}</button>
    </div>
  )
}
