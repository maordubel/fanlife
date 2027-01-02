'use client'
/** LIFE · a rendered clip over the resting street (rule life-rendered-clips): the picture, what is said, and a way out. The street under it is not drawn while it plays. */
import {useEffect, useRef, useState} from 'react'
import {CLIPS, clipLine, type ClipId} from '@/lib/life/hood/clips'
import css from './hood.module.css'

/** a clip that neither plays nor fails for this long is left behind (seconds) */
const STUCK = 3

export function ClipFilm({id, src, sound, say, skip, onEnd, onSkip}: {id: ClipId; /** the file, already here */ src: string; sound: boolean; say: (key: string) => string; skip: string; onEnd: () => void; onSkip: () => void}) {
  const ref = useRef<HTMLVideoElement>(null), end = useRef(onEnd), [line, setLine] = useState<string | null>(null); end.current = onEnd
  useEffect(() => {
    const v = ref.current; if (!v) return
    let raf = 0, at = -1, since = performance.now(), over = false
    const done = () => { if (!over) { over = true; end.current() } }
    v.muted = !sound
    // (a phone that refuses a sound nobody tapped for: the picture and the words still play)
    v.play().catch(() => { v.muted = true; return v.play() }).catch(done)
    const step = () => {
      raf = requestAnimationFrame(step)
      const now = performance.now(), t = v.currentTime
      if (t !== at || document.hidden) { at = t; since = now } else if (now - since > STUCK * 1000) done()
      setLine(clipLine(id, t))
    }
    raf = requestAnimationFrame(step); v.addEventListener('ended', done); v.addEventListener('error', done)
    const back = () => { if (!document.hidden && !over) void v.play().catch(done) }
    document.addEventListener('visibilitychange', back)
    return () => { over = true; cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', back); v.removeEventListener('ended', done); v.removeEventListener('error', done); v.pause() }
  }, [id, sound])
  return (
    <div className={css.lgFilm + ' ' + css.lgClip} data-life="hood-clip" data-clip={id}>
      <video ref={ref} src={src} playsInline disablePictureInPicture preload="auto" aria-label={CLIPS[id].lines.map(l => say(l.key)).join(' ')} />
      {line && <p key={line} className={css.lgFilmLine} aria-live="polite">{say(line)}</p>}
      <button type="button" className={css.lgFilmSkip + ' min-h-tap'} onClick={onSkip}>{skip}</button>
    </div>
  )
}
