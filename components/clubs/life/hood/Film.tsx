'use client'
/** LIFE · the game — a film moment on the glass: the frame closed, one short line, the insert (the club's real shirt, or the night as recorded), and a way out. The picture itself is the street (`View.film`). */
import {langDir, lineDir, screenLang} from '@/lib/life/hood/lang'
import type {Art} from '@/lib/life/hood/keepArt'
import type {Voice} from '@/lib/life/hood/speech/speech'
import {useHoldLane} from './card/bus'
import {FilmSay, type Say} from './FilmSay'
import {KeepObject} from './KeepObject'
import type {FilmFx, FilmInsert} from '@/lib/life/hood/film'
import {saidOnly} from '@/lib/life/hood/triumph'
import css from './hood.module.css'

type W = (k: string, extra?: Record<string, string>) => string
export type FilmGlass = {/** the player may touch the picture now (firstTime.ts → TOUCHES) */ touch?: boolean; /** how the shot is cut and graded (film.ts → FilmFx) */ fx?: FilmFx | null; shot: number; caption: string | null; insert: FilmInsert; /** GOLD 27: the one thing to look at, when the film hands him the look ("Look toward the stand.") */ prompt?: string | null; /** the thing is in the picture itself (the shirt held up): the glass says only its season, not a second picture of it */ inPicture?: boolean}

export function Film({w, live = null, paper = false, oneLine = false, glass, shirt, still = false, crest, night, goal, title = null, narr = null, narrKey = null, narrThing, onTouch, onSkip}: {w: W; /** a live scene inside the play (triumph.ts): the same picture, no frame closed round it, his words in a bubble, a tap anywhere goes on */ live?: {who: string; name: string | null; face: string | null; ink: 'side' | 'other' | 'hero'; /** a staged line: the voice it is written in */ as?: Voice; /** a line with more than one voice in it, breath by breath (family-says.ts) */ says?: readonly Say[]} | null; /** a paper film is under it (paper/Paper.tsx): no bars, no lines of its own, only the way out */ paper?: boolean; /** a short bridge: while the narrator is being read the film's own line waits (one thing to read at a time) */ oneLine?: boolean; /** the player's own touch, while a shot asks for it */ onTouch?: () => void; /** the narrator's line over the whole film (story/narrator.ts), already in words */ narr?: string | null; narrKey?: string | null; /** what that line names, drawn beside it */ narrThing?: {id: string; art: Art; year?: number | null}; /** a bridge's title, already in words: a year, an age, the town, never a result */ title?: string | null; /** reduced motion: the moment is one still card with a way on */ still?: boolean; /** the goal's own line, the title of the goal film (said whole, never cut) */ goal?: string | null; glass: FilmGlass; /** the season's home shirt from the kit archive */ shirt: {src: string; season: string} | null; crest: string | null; /** the night as the archive records it */ night: {date: string; line: string} | null; onSkip: () => void}) {
  // (nothing small is laid over a scene of his own: it waits for the end of it)
  useHoldLane(!!live)
  return (
    <div className={css.lgFilm} data-life="hood-film" data-shot={glass.shot}>
      {/* THE CUT: the grade over the picture, a burnt frame at the cut, the whip, the freeze and its stamped name, the chapter card */}
      {glass.fx?.grade && <div className={css.lgGrade} data-grade={glass.fx.grade} aria-hidden="true"><i /></div>}
      {glass.fx?.freeze && <div key={`z${glass.shot}`} className={css.lgFreeze} data-life="hood-film-freeze" aria-hidden="true" />}
      {glass.fx?.flash && <div key={`x${glass.shot}`} className={css.lgFlash} aria-hidden="true" />}
      {glass.fx?.whip && <div key={`w${glass.shot}`} className={css.lgWhip} data-dir={glass.fx.whip} aria-hidden="true" />}
      {!paper && !live && <div className={css.lgBars} data-on="true" data-film="true" aria-hidden="true"><i /><i /></div>}
      {glass.fx?.freeze && <p key={`zn${glass.shot}`} className={css.lgStamp} data-life="hood-film-name" aria-live="polite">{w(glass.fx.freeze)}</p>}
      {glass.fx?.chapter && <p key={`ch${glass.shot}`} className={css.lgChapter} data-life="hood-film-chapter" aria-live="polite">{w(glass.fx.chapter).split(' · ').map((l, i) => <span key={i} data-n={i}>{l}</span>)}</p>}
      {glass.insert === 'shirt' && shirt && (
        <div key={`s${glass.shot}`} className={css.lgFilmShirt} data-line={glass.inPicture ? 'true' : undefined} data-still={still ? 'true' : undefined}>
          {!glass.inPicture && <span className={css.lgFilmGlow} aria-hidden="true" />}
          {/* the real season shirt unfolds: three panes, each the SVG shown through its own third (CSS only) */}
          {!glass.inPicture && <span className={css.lgFold} aria-hidden="true">{[0, 1, 2].map(i => <i key={i} style={{backgroundImage: `url("${shirt.src}")`}} data-pane={i} />)}</span>}
          <p>{crest && <img src={crest} alt="" decoding="async" />}<b>{w('hood.film.shirt', {season: shirt.season})}</b></p>
        </div>
      )}
      {glass.insert === 'night' && night && (
        // the night as the archive has it, as the thing a supporter keeps of a night: the stub (nothing on it is invented)
        <p key={`n${glass.shot}`} className={css.lgFilmNight} data-life="hood-film-stub">{crest && <img src={crest} alt="" decoding="async" />}<small>{w('hood.film.recorded')}</small><b>{night.date}</b>{night.line && <span>{night.line}</span>}<i aria-hidden="true" /></p>
      )}
      {glass.insert === 'dial' && <div key={`d${glass.shot}`} className={css.lgDial} data-life="hood-film-dial" aria-hidden="true"><span><i /></span></div>}
      {/* (who it was and what it makes it: only once the ball is in, and gone when the night's stub says it) */}
      {goal && glass.shot > 0 && glass.insert !== 'night' && <p dir={lineDir(goal)} className={css.lgFilmGoal} role="status" data-life="hood-film-goal">{goal}</p>}
      {/* what is read under the picture stands in one column: the narrator, the film's line, the title. Two lines of one never lie on the next */}
      <div className={css.lgFilmText}>
        {narr && !glass.fx?.freeze && <p className={css.lgNarr} data-life="hood-narr" data-key={narrKey ?? undefined} data-thing={narrThing ? 'true' : undefined} dir={langDir(screenLang())} aria-live="polite">{narrThing && <KeepObject art={narrThing.art} id={narrThing.id} year={narrThing.year} size="s" />}<span>{narr}</span></p>}
        {glass.caption && live && <FilmSay key={`v${live.says ? glass.caption : glass.shot}`} {...live} text={saidOnly(w(glass.caption))} />}
        {glass.caption && !live && !(oneLine && narr) && <p key={`c${glass.shot}`} className={css.lgFilmLine} aria-live="polite">{w(glass.caption)}</p>}
        {glass.prompt && <p key={`p${glass.shot}`} className={css.lgFilmLine} data-prompt="true" role="status" data-life="hood-film-prompt">{w(glass.prompt)}</p>}
        {glass.insert === 'title' && title && !paper && <p key={`t${glass.shot}`} className={css.lgBridgeTitle} data-life="hood-film-title" aria-live="polite">{title}</p>}
      </div>
      {glass.touch && <button type="button" className={css.lgFilmTouch} data-life="hood-film-touch" aria-label={glass.prompt ? w(glass.prompt) : undefined} onPointerDown={onTouch} onClick={e => { /* a key or a screen reader; a finger was heard as it came down */ if (e.detail === 0) onTouch?.() }}><i aria-hidden="true" /></button>}
      {live && !still ? <button type="button" className={css.lgFilmTouch + ' min-h-tap'} data-life="hood-film-on" aria-label={w('hood.film.skip')} onClick={onSkip} /> : <button type="button" className={css.lgFilmSkip + ' min-h-tap'} onClick={onSkip}>{w(still ? 'hood.film.go' : 'hood.film.skip')}</button>}
    </div>
  )
}
