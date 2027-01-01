'use client'
/**
 * LIFE · the hood — U32 THE CITY MAP (GOLD 20_SCREENS: "sourced landmarks, fictional district boundary"; District /
 * Travel / Close). The real city round the ground, drawn from its profile (`lib/life/hood/city`): the ground of the
 * year, the landmarks standing that year (a ruin as a ruin, a tower rising as a scaffold), the water, and the family's
 * district as a dashed ring, because the street itself is the story's. Every node is a button; its card says what it is
 * that year. Phone: the map on top, the card and the actions under the thumb. Desktop: the map and a side panel.
 */
import {langDir, screenLang} from '@/lib/life/hood/lang'
import {useEffect, useMemo, useState} from 'react'
import {cityOf, groundAt, landmarkState, type CityProfile, type LatLon} from '@/lib/life/hood/city'
import {PLAN} from '@/lib/life/hood/map/athens'
import type {AthensId} from '@/lib/life/hood/district/quarters'
import {loadAthens, type AthensRaw} from '@/lib/life/hood/map/athens'
import {ownStop, stopById, stopsIn} from '@/lib/life/hood/quarter/metro'
import {athensCity} from '@/lib/life/hood/district/pilot'
import {AthensPlan} from './AthensPlan'
import css from './citymap.module.css'

type W = (k: string, v?: Record<string, string>) => string
type Node = {id: string; kind: 'home' | 'ground' | 'landmark' | 'feature'; at: LatLon; name: string; line: string}

/** metres east and north of `o`, near enough for a city */
const km = (o: LatLon, p: LatLon) => ({x: (p[1] - o[1]) * 111.32 * Math.cos((o[0] * Math.PI) / 180), y: (p[0] - o[0]) * 110.57})

export function cityNodes(p: CityProfile, year: number, w: W): Node[] {
  const g = groundAt(p, year)
  const out: Node[] = [
    {id: 'home', kind: 'home', at: p.home.at, name: w(`city.place.${p.home.id}`), line: w('hood.city.home')},
    {id: 'ground', kind: 'ground', at: g.at, name: w(`city.ground.${g.id}`), line: w('hood.city.ground', {district: w(`city.place.${p.district}`)})},
  ]
  for (const l of p.landmarks) { const st = landmarkState(l, year); if (st === 'gone') continue; out.push({id: l.id, kind: 'landmark', at: l.at, name: w(`city.lm.${l.id}`), line: w(`city.lm.${l.id}.${st}`)}) }
  for (const f of p.features) out.push({id: f.id, kind: 'feature', at: f.at, name: w(`city.feat.${f.id}`), line: w(`hood.city.feature.${f.kind}`)})
  // a hill the profile names both as a feature and as a landmark is one place: the landmark, which knows its years
  return out.filter((n, i) => out.findIndex(o => o.id === n.id) === i)
}

export function CityMap({w, club, year, canTravel, onDistrict, onTravel, onClose, onMetro, busy = false}: {w: W; club: string; year: number; /** down to the metro, to another quarter of the city (quarter/QuarterWalk.tsx) */ onMetro?: (stop: string, from: string) => void; /** in the middle of something: the train waits */ busy?: boolean; /** the away list is up (trip.ts): Travel opens U37 */ canTravel: boolean; onDistrict: () => void; onTravel: () => void; onClose: () => void}) {
  const p = cityOf(club), own = ownStop(club)
  // (on the plan of Athens the family's place is Home: its quarter already stands there by name)
  const nodes = useMemo(() => (p ? cityNodes(p, year, w).map(n => n.id === 'home' && athensCity(club) ? {...n, name: w('hood.place.home')} : n) : []), [p, year, w, club])
  const [sel, setSel] = useState<string>('ground')
  const [quarter, setQuarter] = useState<AthensId | null>(null), [mark, setMark] = useState<string | null>(null), [ask, setAsk] = useState(0)
  const choose = (q: AthensId | null, m: string | null) => { setQuarter(q); setMark(m); setAsk(n => n + 1) }
  // the quarter's own station of that year: Omonia before Line 2, for the centre Thissio and Monastiraki before Syntagma
  const [lines, setLines] = useState<AthensRaw | null>(null), wants = !!onMetro && athensCity(club)
  useEffect(() => { let on = true; if (wants) void loadAthens().then(m => { if (on && m) setLines(m) }); return () => { on = false } }, [wants])
  const open = wants && lines && quarter && quarter !== 'ampelokipoi' && quarter !== stopById(own)?.quarter && !mark ? stopsIn(lines, year, own).filter(s => s.quarter === quarter) : [], stop = open.find(s => s.id === 'syntagma') ?? open.find(s => s.id === 'monastiraki') ?? open[0]
  if (!p) return null
  // Athens is drawn whole, quarter by quarter (rule life-athens-map); the other clubs of the city join after the pilots
  const athens = athensCity(club)
  const o = p.home.at, pts = nodes.map(n => ({n, ...km(o, n.at)}))
  // the frame takes in the shore too, so a city by the sea shows its sea
  const g0 = km(o, groundAt(p, year).at), shores = p.water.flatMap(wa => wa.kind === 'sea' ? [{x: g0.x + Math.sin(wa.toward * Math.PI / 180) * (wa.shore + 0.5), y: g0.y + Math.cos(wa.toward * Math.PI / 180) * (wa.shore + 0.5)}] : [])
  // framed on his places, not on his house: what he can press fills the plan
  const all = [...pts, ...shores], xs = all.map(q => q.x), ys = all.map(q => q.y), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2
  const span = Math.max(1.2, Math.max(...xs) - cx, Math.max(...ys) - cy) * 1.22
  const V = 100, X = (x: number) => V / 2 + ((x - cx) / span) * (V / 2), Y = (y: number) => V / 2 - ((y - cy) / span) * (V / 2)
  const ring = (0.7 / span) * (V / 2), cur = nodes.find(n => n.id === (mark ?? sel)) ?? nodes[0]!
  // a name is written only where it has room (the chosen one, home and the ground first); the list below names them all
  const boxes: {x0: number; x1: number; y0: number; y1: number}[] = [], names = new Map<string, {x: number; y: number}>()
  for (const {n, x, y} of [...pts].sort((a, b) => +(b.n.id === sel) - +(a.n.id === sel))) {
    const hw = n.name.length * 0.95, px = Math.min(V - hw - 1, Math.max(hw + 1, X(x)))
    for (const dy of [7, -4.6]) { const y1 = Y(y) + dy, bx = {x0: px - hw, x1: px + hw, y0: y1 - 3.4, y1: y1 + 0.8}
      if (boxes.some(q => q.x0 < bx.x1 && q.x1 > bx.x0 && q.y0 < bx.y1 && q.y1 > bx.y0)) continue
      boxes.push(bx); names.set(n.id, {x: px, y: y1}); break }
  }
  return (
    <section className={css.city} dir={langDir(screenLang())} aria-label={w('hood.city.title')} data-life="hood-city-map">
      <header className={css.head}><h1>{w(`city.town.${p.city}`)}</h1><small>{w('hood.city.kicker', {year: String(year)})}</small></header>
      <div className={athens ? css.body + ' ' + css.whole : css.body}>
        {athens ? <AthensPlan w={w} year={year} sel={quarter} onSelect={id => choose(id, null)} marks={nodes} mark={mark} onMark={id => choose(quarter, id)} ask={ask} /> : <svg className={css.svg} viewBox={`0 0 ${V} ${V}`} role="group" aria-label={w('hood.city.title')}>
          <rect x="0" y="0" width={V} height={V} className={css.ground} />
          {p.water.map(wa => wa.kind === 'sea'
            ? <path key={wa.id} className={css.sea} d={seaPath(wa.toward, km(o, groundAt(p, year).at), wa.shore, X, Y, V)} />
            : null)}
          <circle cx={X(0)} cy={Y(0)} r={ring} className={css.district} />
          <text x={X(0)} y={Y(0) - ring - 1.5} className={css.districtLabel}>{w('hood.city.district')}</text>
          {pts.map(({n, x, y}) => (
            <g key={n.id} className={css.node} data-kind={n.kind} data-on={n.id === sel} role="button" tabIndex={0} aria-label={n.name} aria-pressed={n.id === sel}
              onClick={() => setSel(n.id)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSel(n.id) } }}>
              <circle cx={X(x)} cy={Y(y)} r={n.kind === 'ground' ? 3.4 : n.kind === 'home' ? 2.6 : 2.2} />
              {names.has(n.id) && <text x={names.get(n.id)!.x} y={names.get(n.id)!.y}>{n.name}</text>}
              <circle cx={X(x)} cy={Y(y)} r={6.6} className={css.hit} />
            </g>
          ))}
        </svg>}
        <aside className={css.panel}>
          <div className={css.card} aria-live="polite">{athens && !mark ? <><b>{w(quarter ? `city.quarter.${quarter}` : 'city.town.athens')}</b><p>{w(quarter ? `city.quarter.${quarter}.line` : 'city.athens.line')}</p></> : <><b>{cur.name}</b><p>{cur.line}</p></>}</div>
          <ul className={athens ? css.list + ' ' + css.chips : css.list}>{athens && <li><button type="button" className="min-h-tap" aria-pressed={!mark && !quarter} onClick={() => choose(null, null)}>{w('city.athens.whole')}</button></li>}{athens && PLAN.map(q => <li key={q.id}><button type="button" className="min-h-tap" aria-pressed={!mark && q.id === quarter} onClick={() => choose(q.id, null)}>{w(`city.quarter.${q.id}`)}</button></li>)}{nodes.map(n => <li key={n.id}><button type="button" className="min-h-tap" data-kind={n.kind} aria-pressed={n.id === (athens ? mark : sel)} onClick={() => athens ? choose(quarter, n.id) : setSel(n.id)}>{n.name}</button></li>)}</ul>
          {stop && busy ? <p className={css.note}>{w('city.athens.go.busy')}</p> : !stop && !canTravel && <p className={css.note}>{w('hood.city.travel.none')}</p>}
          {stop && <button type="button" className={css.btn + ' ' + css.main + ' ' + css.metro + ' min-h-tap'} data-life="city-metro" data-stop={stop.id} disabled={busy} onClick={() => onMetro?.(stop.id, own)}>{w('city.athens.go')}<small>{w(`city.stop.${stop.id}`)}</small></button>}
          <div className={css.acts}>
            <button type="button" className={css.btn + ' min-h-tap'} data-life="hood-city-district" onClick={onDistrict}>{w('hood.city.btn.district')}</button>
            <button type="button" className={css.btn + ' ' + (stop ? '' : css.main) + ' min-h-tap'} data-life="hood-city-travel" disabled={!canTravel} onClick={onTravel}>{w('hood.city.btn.travel')}</button>
            <button type="button" className={css.btn + ' min-h-tap'} data-life="hood-city-close" onClick={onClose}>{w('hood.close')}</button>
          </div>
        </aside>
      </div>
    </section>
  )
}

/** the sea as a half-plane past the shore, on the side the profile says the open water lies */
function seaPath(toward: number, g: {x: number; y: number}, shore: number, X: (x: number) => number, Y: (y: number) => number, V: number): string {
  const r = (toward * Math.PI) / 180, dx = Math.sin(r), dy = Math.cos(r)
  const c = {x: g.x + dx * shore, y: g.y + dy * shore}, far = 1e3, px = -dy, py = dx
  const a = {x: c.x + px * far, y: c.y + py * far}, b = {x: c.x - px * far, y: c.y - py * far}
  const a2 = {x: a.x + dx * far, y: a.y + dy * far}, b2 = {x: b.x + dx * far, y: b.y + dy * far}
  const cl = (v: number) => Math.max(-V, Math.min(2 * V, v))
  return `M${cl(X(a.x))},${cl(Y(a.y))} L${cl(X(a2.x))},${cl(Y(a2.y))} L${cl(X(b2.x))},${cl(Y(b2.y))} L${cl(X(b.x))},${cl(Y(b.y))} Z`
}
