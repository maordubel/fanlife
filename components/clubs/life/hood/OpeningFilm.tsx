'use client'
/** LIFE · THE OPENING FILM on the phone (rule life-opening-film): the club's own clip, filmed in our engine (`scripts/life/film/opening`), and the words live over it. Its last picture is the street itself, under this: the clip clears into it and the player goes on in the same frame. The film's clock is the host's, which follows the music; the picture follows the clock. */
import {useEffect, useRef, useState} from 'react'
import {birthClip, birthClipEnd, birthLight} from '@/lib/life/hood/birthFilm'
import {BirthGlass, type BirthWords} from './BirthGlass'
import css from './birth.module.css'
import hood from './hood.module.css'

/** what the host waits for before the first second: 'wait' while the clip loads, 'failed' opens the life without it */
export type OpeningState = 'wait' | 'ready' | 'failed'
export function OpeningFilm({club, words, lang, dir, skip, clock, onState, onSkip}: {club: string; words: BirthWords; lang: string; dir: 'rtl' | 'ltr'; skip: string; clock: () => number; onState: (s: OpeningState) => void; onSkip: () => void}) {
  const video = useRef<HTMLVideoElement>(null), [t, setT] = useState(0)
  const clockRef = useRef(clock); clockRef.current = clock
  // one clip for the whole film: a phone turned over in the middle keeps the one it has
  const [clip] = useState(() => birthClip(club, window.innerWidth < window.innerHeight * 0.9))
  useEffect(() => {
    const v = video.current; if (!v) return
    let raf = 0
    const step = () => {
      raf = requestAnimationFrame(step)
      const at = clockRef.current()
      setT(at)
      if (at > birthClipEnd() + 0.3) { v.pause(); return }
      if (at <= 0 || v.readyState < 2 || v.ended) return
      if (v.paused) void v.play().catch(() => { /* refused: the picture is led by the clock below */ })
      const off = v.currentTime - at
      if (Math.abs(off) > (v.paused ? 0.08 : 0.4)) { if (!v.seeking) v.currentTime = Math.min(at, Math.max(0, v.duration - 0.05)) }
      else { const rate = Math.abs(off) < 0.05 ? 1 : off > 0 ? 0.94 : 1.06; if (v.playbackRate !== rate) v.playbackRate = rate }
    }
    raf = requestAnimationFrame(step)
    // the decoder goes back to the game with the film
    return () => { cancelAnimationFrame(raf); v.pause(); v.removeAttribute('src'); v.load() }
  }, [])
  return (
    <div className={css.film} data-life="hood-opening">
      <div className={css.clip} style={{opacity: Math.max(0, Math.min(1, 1 - (t - birthClipEnd()) / 0.25))}}><video ref={video} src={clip.src} muted playsInline preload="auto" disableRemotePlayback aria-hidden="true" tabIndex={-1} onCanPlayThrough={() => onState('ready')} onError={() => onState('failed')} /></div>
      <i className={css.light} style={{opacity: birthLight(t)}} aria-hidden="true" />
      <BirthGlass t={t} words={words} lang={lang} dir={dir} />
      <button type="button" className={hood.lgFilmSkip + ' min-h-tap'} onClick={onSkip}>{skip}</button>
    </div>
  )
}
