'use client'
/**
 * LIFE · the hood — THE KITCHEN TABLE (story/heist.ts; the owner's screenplay, "the big nights"). Not a menu: the
 * table top at home, the paper Dad pushed across, three things written on it in his hand — the money, who comes, how we
 * get there. Each line is crossed through when it is done, with how it was done written after it; an open one carries
 * the ways it can be done today. At the foot, the night it adds up to so far. On a phone a sheet above his thumbs with
 * the street behind it; at a desk a card at the side. Every word is a key of the story words.
 */
import type {TableView} from '@/lib/life/hood/story/heist'
import css from './hood.module.css'

type W = (k: string, v?: Record<string, string>) => string

export function TableCard({w, view, onPick, onClose}: {w: W; view: TableView; onPick: (effect: string) => void; onClose: () => void}) {
  return (
    <section className={css.lgTable} role="group" aria-label={w('story.heist.table.title')} data-life="hood-table">
      <div className={css.lgTablePaper}>
        <p className={css.lgTableKicker}>{w('story.heist.table.title')}</p>
        <ol className={css.lgTableList}>
          {view.items.map(it => (
            <li key={it.need} data-state={it.state}>
              <span className={css.lgTableQ}>{w(`story.heist.q.${it.need}`)}</span>
              {it.state === 'done' && <em>{it.way ? w(`story.heist.a.${it.way}`) : w('story.heist.table.done')}</em>}
              {it.state === 'doing' && <em>{w('story.heist.table.doing')}</em>}
              {it.state === 'open' && it.ways.length > 0 && (
                <span className={css.lgTableWays}>{it.ways.map(x => <button key={x.id} type="button" className="min-h-tap" onClick={() => onPick(x.effect)}>{w(`story.heist.a.${x.id}`)}</button>)}</span>
              )}
            </li>
          ))}
        </ol>
        <p className={css.lgTableFoot}><b>{w('story.heist.table.as-it-stands')}</b> {w(`story.heist.was.${view.version}`)}</p>
      </div>
      <button type="button" className={css.lgTableClose + ' min-h-tap'} onClick={onClose}>{w('story.heist.table.close')}</button>
    </section>
  )
}
