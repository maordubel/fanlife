'use client'
/**
 * LIFE · the game — a STAGED FILM (lib/life/hood/cine): its own picture over the street, the film grammar on the glass
 * (the bars, one line at a time, the night's card only when the archive has it), skippable after its first second.
 * Captions are always on. With reduced motion the film is its stills: one held frame a shot, its line under it, a way on.
 */
import {useEffect, useRef, useState} from 'react'
import type {CineFilm} from '@/lib/life/hood/cine/types'
import type {CineDress} from '@/lib/life/hood/cine/dress'
import {CINE_SKIP_AFTER as SKIP_AFTER, CINE_STILL_HOLD as STILL_HOLD, cineLength} from '@/lib/life/hood/cine/films'
import {cuesBetween, shotStart} from '@/lib/life/hood/cine/timeline'
import type {CineView} from '@/lib/life/rush-render/cine/cine'
import css from './hood.module.css'

type W = (k: string, extra?: Record<string, string>) => string
export type CineSound = {play(cue: string): void; loop(id: string, name: string | null, level?: number): void}

export function Cine({w, film, dress, signs, club, year, heroTop = null, lite, reduced, crest = null, date, sound, onDone, qa = false}: {
  w: W; film: CineFilm; dress: CineDress; signs: {ground: string | null; end: string | null}; club: string; year: number | null
  heroTop?: import('@/lib/life/rush-render/cine/cine').CineOpts['heroTop']; lite: boolean; reduced: boolean; crest?: string | null
  /** the night's date as the street prints it (the host's formatter) */ date: (on: string | null, year: number) => string
  sound?: CineSound | null; onDone: () => void; /** the QA stand drives the clock itself (`window.__cine.seek`) */ qa?: boolean
}) {
  const ref = useRef<HTMLCanvasElement | null>(null), viewRef = useRef<CineView | null>(null)
  const [line, setLine] = useState<string | null>(null), [card, setCard] = useState(false), [skip, setSkip] = useState(false), [still, setStill] = useState(0)
  const done = useRef(onDone); done.current = onDone
  const goRef = useRef<((i: number) => void) | null>(null), timerRef = useRef(0)
  const total = cineLength(film)
  useEffect(() => {
    const canvas = ref.current; if (!canvas) return
    let alive = true, raf = 0, t = 0, last = performance.now()
    const fit = () => viewRef.current?.resize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight)
    // on a phone the street gives its memory back first (stage.ts → rest): the film's picture waits a few frames for it
    const room = window.matchMedia('(pointer: coarse)').matches ? new Promise<void>(r => window.setTimeout(r, 250)) : Promise.resolve()
    void Promise.all([import('@/lib/life/rush-render/cine/cine'), room]).then(([{createCine}]) => {
      if (!alive) return
      const v = createCine({canvas, film, lite, colours: dress.colours, ours: dress.ours, theirs: dress.theirs, kits: dress.kits, people: dress.people, signs, club, year, heroTop})
      viewRef.current = v; fit()
      const show = (f: {line: string | null; card: boolean}) => { setLine(f.line); setCard(f.card) }
      // a held frame: the bodies are posed for half a second before it is drawn (nothing is caught mid-blend)
      const hold = (at: number) => { for (let i = 0; i < 12; i++) v.frame(Math.max(0, at - 0.55 + i * 0.05), 0.05, false); return v.frame(at, 0.05) }
      if (qa) {
        const win = window as unknown as {__cine?: unknown}
        win.__cine = {length: total, shots: film.shots.map((s, i) => ({beat: s.beat, at: shotStart(film, i), dur: s.dur, still: s.still ?? 0.6})), seek: async (at: number) => { await v.ready; const f = hold(at); show(f); return {shot: f.shot, line: f.line, card: f.card, beat: film.shots[f.shot]!.beat, actors: f.actors.map(a => ({id: a.id, gest: a.gest, on: a.on, y: +a.y.toFixed(2)})), ...v.stats()} }, stats: () => v.stats(), ready: v.ready}
        void v.ready.then(() => show(hold(0)))
        return
      }
      if (reduced) {
        // the stills: each shot's own frame, held, with its line; the way on is a button (and the time)
        const at = (i: number) => shotStart(film, i) + film.shots[i]!.dur * (film.shots[i]!.still ?? 0.6)
        const go = (i: number) => { if (!alive) return; if (i >= film.shots.length) { done.current(); return } setStill(i); const f = hold(at(i)); show({line: film.shots[i]!.lines?.at(-1)?.[1] ?? f.line, card: f.card}); setSkip(true); window.clearTimeout(timerRef.current); timerRef.current = window.setTimeout(() => go(i + 1), STILL_HOLD * 1000) }
        goRef.current = go
        void v.ready.then(() => go(0))
        return
      }
      void v.ready.then(() => {
        last = performance.now()
        const tick = (now: number) => {
          if (!alive) return
          const dt = Math.min(0.1, (now - last) / 1000); last = now
          const t0 = t; t += dt
          const c = cuesBetween(film, t0 === 0 ? -1 : t0, t)
          if (sound) { for (const q of c.cue) sound.play(q); if (c.bed !== undefined) sound.loop('cine', c.bed?.name ?? null, c.bed?.level ?? 0) }
          const f = v.frame(t, dt)
          show(f); if (t >= SKIP_AFTER) setSkip(true)
          if (t >= total) { done.current(); return }
          raf = requestAnimationFrame(tick)
        }
        raf = requestAnimationFrame(tick)
      })
    }).catch(() => { if (alive) done.current() }) // a film that cannot be built never holds the life up
    window.addEventListener('resize', fit)
    return () => { alive = false; cancelAnimationFrame(raf); window.clearTimeout(timerRef.current); window.removeEventListener('resize', fit); sound?.loop('cine', null); viewRef.current?.dispose(); viewRef.current = null }
    // a film is built once; its inputs do not change while it plays
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [film])
  return (
    <div className={css.lgCine} data-life="hood-cine" data-film={film.id} data-style={film.style ?? 'film'} data-still={reduced ? 'true' : undefined} data-shot={still}>
      <canvas ref={ref} aria-hidden="true" />
      <div className={css.lgFilm}>
        <div className={css.lgBars} data-on="true" data-film="true" aria-hidden="true"><i /><i /></div>
        {film.style === 'docu' && <p className={css.lgDocuSlate} data-life="hood-cine-docu">{year !== null && <b>{year}</b>}<span>{w('cine.docu.first')}</span></p>}
        {film.remembered && <p className={css.lgFilmMemory} data-life="hood-cine-remembered">{w('cine.remembered')}</p>}
        {card && film.card && (
          <p className={css.lgFilmNight} data-life="hood-cine-card">{crest && <img src={crest} alt="" decoding="async" />}<small>{w('cine.recorded')}</small><b>{date(film.card.on, film.card.year)}</b><span>{film.card.title}</span><i aria-hidden="true" /></p>
        )}
        {line && <p key={line} className={css.lgFilmLine} aria-live="polite">{w(line)}</p>}
        {reduced && !qa && <button type="button" className={css.lgCineNext + ' min-h-tap'} onClick={() => goRef.current?.(still + 1)}>{w('cine.next')}</button>}
        {(skip || qa) && <button type="button" className={css.lgFilmSkip + ' min-h-tap'} onClick={() => done.current()}>{w('cine.skip')}</button>}
      </div>
    </div>
  )
}
