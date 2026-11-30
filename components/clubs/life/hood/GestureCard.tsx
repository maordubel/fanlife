'use client'
/**
 * LIFE · the hood — A GESTURE (lib/life/hood/gesture.ts): one picture, one line somebody says, three things his hands
 * can do. Each is drawn as the thing itself (the cloth's end, the coat, the rail, the knot), never as an answer.
 */
import css from './hood.module.css'
import type {GestureView} from '@/lib/life/hood/gesture'

const GLYPH: Record<GestureView['picks'][number]['icon'], string> = {
  // the banner's end lifted · a coat on its collar · a cloth laid over a rail · a knot · a hand holding an end · a scarf handed on
  cloth: 'M3 15c4-5 8 3 12-2s5-3 6-2v6c-2-1-3 0-6 2s-8-3-12 2z',
  coat: 'M9 3l3 2 3-2 4 4-2 3v11H7V10L5 7z',
  rail: 'M2 9h20M5 9v11M19 9v11M8 9c1 5 7 5 8 0',
  knot: 'M4 6c6 0 6 12 12 12M4 18c6 0 6-12 12-12M16 6l4-2M16 18l4 2',
  hold: 'M4 18c3-6 6-6 9-3M13 15c2-3 5-3 7 0M4 8h9',
  give: 'M3 9h10l4 3-4 3H3zM17 12h4',
  // a dial · a chair · a folded paper
  dial: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 12l4-4',
  sit: 'M7 3v10h9v8M7 13v8M5 13h13',
  paper: 'M5 4h11l3 3v13H5zM8 9h8M8 13h8M8 17h5',
}

export function GestureCard({w, view, plate, onPick}: {w: (k: string, v?: Record<string, string>) => string; view: GestureView; plate?: string | null; onPick: (id: string) => void}) {
  return (
    <section className={css.lgScreen + ' ' + css.lgGesture} aria-label={w(view.titleKey)} data-life="hood-gesture" data-gesture={view.id}>
      {plate && <span className={css.lgStoryPlate} aria-hidden="true">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={plate} alt="" decoding="async" /></span>}
      {plate && <span className={css.lgStoryShade} aria-hidden="true" />}
      <div className={css.lgGestureIn}>
        <p className={css.lgKicker + ' ' + css.lgIn}>{w(view.kickerKey)}</p>
        <h1 className={css.lgStoryTitle + ' ' + css.lgIn} style={{'--i': 1} as React.CSSProperties}>{w(view.titleKey)}</h1>
        <p className={css.lgGestureSay + ' ' + css.lgIn} style={{'--i': 2} as React.CSSProperties}>{w(view.sayKey, view.sayArgs)}</p>
        <div className={css.lgGesturePicks}>
          {view.picks.map((p, i) => (
            <button key={p.id} type="button" className={css.lgGesturePick + ' min-h-tap ' + css.lgIn} style={{'--i': 3 + i} as React.CSSProperties} data-life={`hood-gesture-${p.id}`} onClick={() => onPick(p.id)}>
              <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={GLYPH[p.icon]} /></svg>
              <span>{w(p.key, p.args)}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
