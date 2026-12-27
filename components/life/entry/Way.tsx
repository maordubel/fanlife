'use client'
/**
 * LIFE · the way to the light, the picture alone: the street that goes down to the ground at dusk, its floodlights and the
 * club's cloth in the club's colour. One picture from the entry screen (`/life`) through the door of the game to its
 * loading and title (components/clubs/life/hood/Walk.tsx), so the player never leaves it. Light: no word and no icon here.
 */
import type {CSSProperties} from 'react'
import {WALK_LIGHTS, walkSrc, type WalkEra} from '@/lib/life/hood/walk'
import css from '@/components/clubs/life/hood/Walk.module.css'

/** the picture with the club's own things in the club's colour */
function Pic({src, className, on = true, style}: {src: {pic: string; club: string}; className?: string; on?: boolean; style?: CSSProperties}) {
  return <div className={css.pic + ' ' + className} data-on={on} style={{...style, '--pic': `url(${src.pic})`, '--mine': `url(${src.club})`} as CSSProperties}><i /></div>
}

export function Way({era, lit}: {era: WalkEra; /** how many of the four floodlights are on */ lit: number}) {
  return <>
    {(['p', 'l'] as const).map(sh => { const src = walkSrc(era, sh); return (
      <div key={sh} className={css.box} data-shape={sh} aria-hidden="true">
        <div className={css.push}>
          <Pic src={src} className={css.dark} />
          {WALK_LIGHTS[`${era}-${sh}`].map(([x, y], i) => <Pic key={i} src={src} className={css.lamp} on={lit > i} style={{'--x': `${x}%`, '--y': `${y}%`} as CSSProperties} />)}
          <Pic src={src} className={css.all} on={lit > 3} />
        </div>
      </div>) })}
    <i className={css.foot} aria-hidden="true" />
  </>
}
