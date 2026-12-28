'use client'
/**
 * LIFE · the hood — THE KITCHEN TABLE (story/heist.ts; the owner's screenplay, "the big nights"). Not a menu: the
 * paper Dad pushed across, three things written on it in his hand — the money, who comes, how we get there. Each line
 * is crossed through when it is done, with how it was done written after it; an open one carries the ways it can be
 * done today; the one the night waits for is marked first, with why it comes first on this night, the two errands as if there is time. At the foot, the night
 * it adds up to so far. Round 4: a sheet of the card system (card/Card.tsx): above
 * the thumbs on a phone with the street behind it, a card at the side at a desk. Every word is a key of the story words.
 */
import type {TableView} from '@/lib/life/hood/story/heist'
import {LgCard} from './card/Card'
import {thingOnCard} from '@/lib/life/hood/saidThing'
import {KeepObject} from './KeepObject'
import c from './card/card.module.css'

type W = (k: string, v?: Record<string, string>) => string

export function TableCard({w, view, onPick, onClose}: {w: W; view: TableView; onPick: (effect: string) => void; onClose: () => void}) {
  return (
    <LgCard kind="sheet" label={w('story.heist.table.title')} kicker={w('story.heist.table.title')} onClose={onClose} closeLabel={w('story.heist.table.close')} life="hood-table">
      <ol className={c.list}>
        {view.items.map(it => (
          <li key={it.need} data-state={it.state} data-lead={it.lead ? 'true' : undefined}>
            {(t => t && <KeepObject art={t.art} id={t.id} size="s" className={c.listThing} />)(thingOnCard(null, it.way ? `story.heist.a.${it.way}` : null, `story.heist.q.${it.need}`, ...it.ways.map(x => `story.heist.a.${x.id}`)))}
            <span className={c.q}>{w(`story.heist.q.${it.need}`)}</span>
            {it.state !== 'done' && <small>{w(it.lead ? 'story.heist.table.must' : 'story.heist.table.extra')}</small>}
            {it.lead && it.state !== 'done' && <small data-life="hood-table-why">{(t => t && <KeepObject art={t.art} id={t.id} size="s" className={c.listThing} />)(thingOnCard(null, view.why))}{w(view.why)}</small>}
            {it.state === 'done' && <em>{it.way ? w(`story.heist.a.${it.way}`) : w('story.heist.table.done')}</em>}
            {it.state === 'doing' && <em>{w('story.heist.table.doing')}</em>}
            {it.state === 'open' && it.ways.length > 0 && (
              <span className={c.ways}>{it.ways.map(x => <button key={x.id} type="button" className="min-h-tap" onClick={() => onPick(x.effect)}>{w(`story.heist.a.${x.id}`)}</button>)}</span>
            )}
          </li>
        ))}
      </ol>
      <p className={c.foot}><b>{w('story.heist.table.as-it-stands')}</b> {w(`story.heist.was.${view.version}`)}</p>
    </LgCard>
  )
}
