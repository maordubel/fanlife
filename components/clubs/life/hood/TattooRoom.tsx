'use client'
/**
 * LIFE · THE TATTOO ROOM (owner, 27.12.2026; rule life-tattoo-room). His own skin under the lamp, the parts of him in one row,
 * the wall of drawings under the thumb. A tap lays the stencil on him, so he sees it before a coin moves; one button starts
 * the needle, and when it stops the ink is there. What is on him already says so, and what he has not lived says that.
 */
import {useEffect, useRef, useState} from 'react'
import {INK_PARTS, type InkArt, type InkFacts, type InkPart, type InkTile} from '@/lib/life/hood/ink'
import {paintInk} from '@/lib/life/rush-render/look/inkArt'
import {Icon} from './Icons'
import d from './dressing.module.css'
import t from './tattoo.module.css'

type W = (k: string, extra?: Record<string, string>) => string
/** how long the needle works before the drawing is his */
export const NEEDLE_MS = 2000
const PART: Record<InkPart, string> = {
  foreR: 'M8 3c0 5-2 7-2 11l1 7h4l1-7c1-3 3-6 3-11', foreL: 'M16 3c0 5 2 7 2 11l-1 7h-4l-1-7c-1-3-3-6-3-11', neck: 'M8 3v6c0 3-4 3-5 6v5m13-17v6c0 3 4 3 5 6v5M8 9c2 2 6 2 8 0',
  calfR: 'M8 3c-1 4-3 6-2 10l2 6-1 2h6l-1-3c2-5 2-9 1-15', calfL: 'M16 3c1 4 3 6 2 10l-2 6 1 2h-6l1-3c-2-5-2-9-1-15',
}
function Drawing({art, facts}: {art: InkArt; facts: InkFacts}) {
  const cv = useRef<HTMLCanvasElement | null>(null)
  useEffect(() => { const g = cv.current?.getContext('2d'); if (!g) return; let gone = false; paintInk(g, art, facts, null, 200, 280)
    if (art === 'crest' && facts.crest) { const im = new Image(); im.onload = () => { if (!gone) paintInk(g, art, facts, im, 200, 280) }; im.src = facts.crest }
    return () => { gone = true } }, [art, facts])
  return <canvas ref={cv} width={200} height={280} aria-hidden="true" />
}

export function TattooRoom({w, photo, at, wall, facts, trying, still, onPart, onTry, onNeedle, onInk}: {
  w: W; /** the part, close, as it is this moment (stage.ts → heroPhoto) */ photo: string | null; at: InkPart; wall: readonly InkTile[]; facts: InkFacts; trying: InkArt | null; /** less motion */ still: boolean
  onPart: (p: InkPart) => void; onTry: (a: InkArt | null) => void; onNeedle: () => void; onInk: (a: InkArt) => void
}) {
  const [busy, setBusy] = useState(false), timer = useRef(0), seen = wall.find(x => x.id === trying) ?? null, has = wall.find(x => x.on) ?? null, shown = seen ?? has
  const done = useRef(onInk); done.current = onInk
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const start = (a: InkArt) => { if (busy) return; setBusy(true); onNeedle(); timer.current = window.setTimeout(() => { setBusy(false); done.current(a) }, NEEDLE_MS) }
  const say = !shown ? w('hood.ink.none.sub') : shown.on ? w('hood.ink.on') : !shown.lived ? w('hood.ink.lived') : shown.need ? w('hood.ink.need', {n: String(shown.need)}) : has ? w('hood.ink.cover') : w('hood.ink.stencil')
  return (
    <section className={d.room} aria-label={w('hood.ink.title')} aria-busy={busy} data-life="hood-ink" data-sale="true">
      <figure className={d.glass + ' ' + t.lamp} data-busy={busy || undefined} data-still={still || undefined}>
        {photo ? <img src={photo} alt={w('hood.ink.photo')} /> : <span aria-hidden="true" />}
        {busy && <figcaption role="status">{w('hood.ink.now')}</figcaption>}
      </figure>
      <div className={d.side}>
        <div className={d.parts} role="tablist" aria-label={w('hood.ink.parts')}>
          {INK_PARTS.map(p => <button key={p} type="button" role="tab" aria-selected={p === at} disabled={busy} className="min-h-tap" data-life={`hood-ink-${p}`} onClick={() => { if (p !== at) onPart(p) }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={PART[p]} /></svg><span>{w(`hood.ink.at.${p}`)}</span></button>)}
        </div>
        <ul className={d.rail} aria-label={w('hood.ink.wall')} key={at}>
          {wall.map(x => <li key={x.id}>
            <button type="button" className={t.sheet} disabled={busy} aria-pressed={x.id === trying || x.on && !trying} data-has={x.lived} aria-label={w(`hood.ink.d.${x.id}`)} data-life={`hood-ink-tile-${x.id}`} onClick={() => onTry(x.on || x.id === trying || !x.lived && x.id === trying ? null : x.id)}>
              <Drawing art={x.id} facts={facts} />
              {!x.on && <em>{x.lived ? <><Icon n="coin" />{x.price}</> : <Icon n="lock" />}</em>}
              {x.on && <i aria-hidden="true"><Icon n="check" /></i>}
            </button></li>)}
        </ul>
        <div className={d.tell} role="status">
          <p><b>{shown ? w(`hood.ink.d.${shown.id}`) : w('hood.ink.none')}</b><span>{say}</span></p>
          {seen && !seen.on && seen.lived && <button type="button" className={d.buy + ' min-h-tap'} data-life="hood-ink-buy" disabled={busy || seen.need > 0} onClick={() => start(seen.id)}>{w('hood.ink.buy', {n: String(seen.price)})}</button>}
        </div>
      </div>
    </section>
  )
}
