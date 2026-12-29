'use client'
/** LIFE · THE OPENING FILM on the glass: the club's name and the year, tilted and heavy; the lines of a family; black between them (`lib/life/hood/birthFilm.ts` says when). The pictures are `rush-render/birth.ts`, filmed once a club (`scripts/life/film/opening`). */
import {birthDark, birthStart, birthTitles, type BirthShot, type BirthTitle} from '@/lib/life/hood/birthFilm'
import css from './birth.module.css'

export type BirthWords = Readonly<Record<BirthTitle['k'], string>>
/** the light, the grain and the black of the picture: laid on it as it is filmed, never in the game */
export function BirthGrade({t}: {t: number}) {
  const warm = (['pram', 'scarf', 'walk', 'walk-near', 'ground'] as BirthShot[]).some(s => t >= birthStart(s)) && t < birthStart('stand') ? 'day' : t >= birthStart('stand') && t < birthStart('table') ? 'night' : 'gold'
  return <div className={css.glass}><i className={css.grade} data-grade={warm} aria-hidden="true" /><i className={css.grain} aria-hidden="true" /><i className={css.dark} style={{opacity: birthDark(t)}} aria-hidden="true" /></div>
}
/** the words, live over the film: his language, his name, his family's */
export function BirthGlass({t, words, lang, dir}: {t: number; words: BirthWords; /** (Greek capitals carry no accent: the browser drops them only when it is told the language) */ lang: string; dir: 'rtl' | 'ltr'}) {
  return (
    <div className={css.glass} lang={lang} dir={dir} data-life="birth-glass">
      {birthTitles(t).map(x => { const inK = Math.min(1, (t - x.from) / 0.35), outK = Math.min(1, (x.to - t) / 0.3)
        return <p key={x.k} className={css.title} data-as={x.as} data-k={x.k} style={{opacity: Math.min(inK, outK), ['--in' as string]: 1 - inK, ['--n' as string]: words[x.k].length}} aria-live="polite">{words[x.k]}</p> })}
    </div>
  )
}
