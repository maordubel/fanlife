'use client'
/**
 * LIFE · the hood — THE BUS, chosen and seen (owner, 19.12.2026: "improve the bus ride visually, understand the ride,
 * choose where to get off"). At a stop: the line's stops in order, where he stands, the one nearest his errand starred;
 * one tap boards for that stop. On the ride: the line as a strip, the bus moving along it to the stop he chose. No words
 * in code; logical properties.
 */
import {langDir, screenLang} from '@/lib/life/hood/lang'
import tc from './travel.module.css'
import bs from './bus.module.css'

type W = (k: string, v?: Record<string, string>) => string
export type BusStopView = {i: number; name: string; n: number; d: number}

export function BusSheet({w, here, best, stops, onPick, onCancel}: {w: W; here: number; best: number | null; stops: BusStopView[]; onPick: (j: number) => void; onCancel: () => void}) {
  return (
    <section className={tc.sheet + ' ' + bs.sheet + ' z-[64]'} dir={langDir(screenLang())} role="dialog" aria-modal="true" aria-label={w('hood.bus.pick')} data-life="hood-bus-pick">
      <p className={tc.kicker}>{w('hood.bus.line')}</p>
      <h2 className={tc.title}>{w('hood.bus.pick')}</h2>
      <ol className={bs.stops}>
        {stops.map(s => s.i === here
          ? <li key={s.i} className={bs.here} aria-current="location"><i aria-hidden="true" /><span>{s.name}</span><small>{w('hood.bus.here')}</small></li>
          : <li key={s.i}><button type="button" className={bs.stop + ' min-h-tap'} data-best={s.i === best} data-life={`hood-bus-stop-${s.i}`} onClick={() => onPick(s.i)}>
              <i aria-hidden="true" /><span>{s.name}{s.i === best && <b className={bs.star}>{w('hood.bus.best')}</b>}</span><small>{w(s.n === 1 ? 'hood.bus.one' : 'hood.bus.n', {n: String(s.n)})}</small>
            </button></li>)}
      </ol>
      <button type="button" className={bs.cancel + ' min-h-tap'} onClick={onCancel} data-life="hood-bus-cancel">{w('hood.bus.walk')}</button>
    </section>
  )
}

/** on the ride: the stops as dots on one line, the bus at k between where he got on and where he gets off */
export function BusStrip({w, from, to, k, stops}: {w: W; from: number; to: number; k: number; stops: BusStopView[]}) {
  const lo = Math.min(from, to), hi = Math.max(from, to), span = stops.filter(s => s.i >= lo && s.i <= hi)
  const a = stops.find(s => s.i === from)?.d ?? 0, dest = stops.find(s => s.i === to), b = dest?.d ?? 1
  const at = (s: BusStopView) => Math.max(0, Math.min(1, (s.d - a) / ((b - a) || 1)))
  return (
    <div className={bs.strip} role="status" aria-label={w('hood.bus.to', {stop: dest?.name ?? ''})} data-life="hood-bus-strip">
      <p className={bs.stripTo}><small>{w('hood.bus.next')}</small><b>{dest?.name}</b></p>
      <div className={bs.track} style={{'--k': String(Math.max(0, Math.min(1, k)))} as React.CSSProperties}>
        {span.map(s => <i key={s.i} className={bs.dot} data-end={s.i === to} data-passed={at(s) <= k} style={{insetInlineStart: `${at(s) * 100}%`}} />)}
        <span className={bs.bus} aria-hidden="true" />
      </div>
    </div>
  )
}
