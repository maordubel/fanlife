'use client'
/**
 * LIFE · the hood — THE BUS, chosen and seen (owner, 19.12.2026: "improve the bus ride visually, understand the ride,
 * choose where to get off"). At a stop: every stop of the map, the one nearest his errand first and starred;
 * one tap boards for that stop. On the ride: the way as a strip, the bus moving along it to the stop he chose. No words
 * in code; logical properties.
 */
import {langDir, screenLang} from '@/lib/life/hood/lang'
import tc from './travel.module.css'
import bs from './bus.module.css'

type W = (k: string, v?: Record<string, string>) => string
export type BusStopView = {i: number; name: string; /** the places he knows that this stop is the nearest to */ by: string[]; /** metres from where he stands */ m: number}

/** the stops of the whole map (owner, 24.12.2026): his errand's first, then those beside a place he knows, then the rest, near ones first */
export const sorted = (stops: readonly BusStopView[], here: number, best: number | null): BusStopView[] => {
  const rank = (s: BusStopView) => s.i === best ? 0 : s.by.length ? 1 : 2
  return stops.filter(s => s.i !== here).sort((a, b) => rank(a) - rank(b) || a.m - b.m)
}

export function BusSheet({w, here, best, stops, onPick, onCancel}: {w: W; here: number; best: number | null; stops: BusStopView[]; onPick: (j: number) => void; onCancel: () => void}) {
  const at = stops.find(s => s.i === here)
  return (
    <section className={tc.sheet + ' ' + bs.sheet + ' z-[64]'} dir={langDir(screenLang())} role="dialog" aria-modal="true" aria-label={w('hood.bus.pick')} data-life="hood-bus-pick">
      <p className={tc.kicker}>{w('hood.bus.here')}: <bdi>{at?.name}</bdi></p>
      <h2 className={tc.title}>{w('hood.bus.pick')}</h2>
      <ol className={bs.stops}>
        {sorted(stops, here, best).map(s => <li key={s.i}><button type="button" className={bs.stop + ' min-h-tap'} data-best={s.i === best} data-life={`hood-bus-stop-${s.i}`} onClick={() => onPick(s.i)}>
          <i aria-hidden="true" /><span><bdi>{s.name}</bdi>{s.i === best && <b className={bs.star}>{w('hood.bus.best')}</b>}{s.by.some(p => p !== s.name) && <em className={bs.by}>{s.by.filter(p => p !== s.name).join(' · ')}</em>}</span><small>{w('hood.map.scale', {m: String(s.m)})}</small>
        </button></li>)}
      </ol>
      <button type="button" className={bs.cancel + ' min-h-tap'} onClick={onCancel} data-life="hood-bus-cancel">{w('hood.bus.walk')}</button>
    </section>
  )
}

/** on the ride: the stops it passes as dots on one line, the bus at k between where he got on and where he gets off */
export function BusStrip({w, to, k, dots, onPause, icon}: {w: W; icon: React.ReactNode; to: string; k: number; dots: {i: number; k: number}[]; /** the ride waits for him (district/bus.ts → rideClock) */ onPause: () => void}) {
  return (
    <div className={bs.strip} role="status" aria-label={w('hood.bus.to', {stop: to})} data-life="hood-bus-strip">
      <p className={bs.stripTo}><small>{w('hood.bus.next')}</small><b>{to}</b></p>
      <button type="button" className={bs.hold + ' min-h-tap'} aria-label={w('hood.hud.pause')} onClick={onPause} data-life="hood-bus-pause">{icon}</button>
      <div className={bs.track} style={{'--k': String(Math.max(0, Math.min(1, k)))} as React.CSSProperties}>
        {dots.map(s => <i key={s.i} className={bs.dot} data-end={s.k === 1} data-passed={s.k <= k} style={{insetInlineStart: `${s.k * 100}%`}} />)}
        <span className={bs.bus} aria-hidden="true" />
      </div>
    </div>
  )
}
