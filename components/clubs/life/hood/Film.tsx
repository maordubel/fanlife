'use client'
/** LIFE · the game — a film moment on the glass: the frame closed, one short line, the insert (the club's real shirt, or the night as recorded), and a way out. The picture itself is the street (`View.film`). */
import type {FilmInsert} from '@/lib/life/hood/film'
import css from './hood.module.css'

type W = (k: string, extra?: Record<string, string>) => string
export type FilmGlass = {shot: number; caption: string | null; insert: FilmInsert; /** the thing is in the picture itself (the shirt held up): the glass says only its season, not a second picture of it */ inPicture?: boolean}

export function Film({w, glass, shirt, crest, night, goal, onSkip}: {w: W; /** the goal's own line, the title of the goal film (said whole, never cut) */ goal?: string | null; glass: FilmGlass; /** the season's home shirt from the kit archive */ shirt: {src: string; season: string} | null; crest: string | null; /** the night as the archive records it */ night: {date: string; line: string} | null; onSkip: () => void}) {
  return (
    <div className={css.lgFilm} data-life="hood-film" data-shot={glass.shot}>
      <div className={css.lgBars} data-on="true" data-film="true" aria-hidden="true"><i /><i /></div>
      {glass.insert === 'shirt' && shirt && (
        <div key={`s${glass.shot}`} className={css.lgFilmShirt} data-line={glass.inPicture ? 'true' : undefined}>
          {!glass.inPicture && <span className={css.lgFilmGlow} aria-hidden="true" />}
          {!glass.inPicture && <img src={shirt.src} alt="" decoding="async" />}
          <p>{crest && <img src={crest} alt="" decoding="async" />}<b>{w('hood.film.shirt', {season: shirt.season})}</b></p>
        </div>
      )}
      {glass.insert === 'night' && night && (
        // the night as the archive has it, as the thing a supporter keeps of a night: the stub (nothing on it is invented)
        <p key={`n${glass.shot}`} className={css.lgFilmNight} data-life="hood-film-stub">{crest && <img src={crest} alt="" decoding="async" />}<small>{w('hood.film.recorded')}</small><b>{night.date}</b>{night.line && <span>{night.line}</span>}<i aria-hidden="true" /></p>
      )}
      {goal && <p className={css.lgFilmGoal} role="status" data-life="hood-film-goal">{goal}</p>}
      {glass.caption && <p key={`c${glass.shot}`} className={css.lgFilmLine} aria-live="polite">{w(glass.caption)}</p>}
      <button type="button" className={css.lgFilmSkip + ' min-h-tap'} onClick={onSkip}>{w('hood.film.skip')}</button>
    </div>
  )
}
