'use client'
/**
 * LIFE · the hood — ATHENS ON ONE PLAN (rule life-athens-map): from the port of Piraeus to the grove of Nea Filadelfeia,
 * north up. The quarters are named where they stand, with the railway that joins them (only lines already running that
 * year). A quarter opened comes near and is drawn street by street from its own file; only that one is held in memory.
 * Drag to move, wheel or two fingers to come nearer.
 */
import {useEffect, useMemo, useRef, useState} from 'react'
import {metroIn, loadAthens, loadQuarter, PLAN, planPath, quarterArt, type AthensRaw, type Box, type PlanQuarter, type QuarterArt} from '@/lib/life/hood/map/athens'
import type {AthensId} from '@/lib/life/hood/district/quarters'
import css from './citymap.module.css'

type W = (k: string, v?: Record<string, string>) => string
const WIDTH: Record<string, number> = {motorway: 34, trunk: 32, primary: 26, secondary: 20, tertiary: 12}

/** where each name stands from its station: the three of the middle to the west, one under the other, Ampelokipoi to the east */
const SIDE: Partial<Record<AthensId, readonly [number, number]>> = {kypseli: [-86, -22], exarchia: [-86, -4], kentro: [-76, 20], ampelokipoi: [0, -24]}

export function AthensPlan({w, year, sel, onSelect}: {w: W; year: number; sel: AthensId | null; onSelect: (id: AthensId) => void}) {
  const [raw, setRaw] = useState<AthensRaw | null>(null), [failed, setFailed] = useState(false)
  const [open, setOpen] = useState<{id: AthensId; art: QuarterArt} | null>(null)
  const box = useRef<SVGSVGElement | null>(null), [dim, setDim] = useState({w: 390, h: 420})
  // the middle of the view in the plan's metres, and pixels to a metre
  const [v, setV] = useState<{x: number; y: number; s: number} | null>(null)
  const ptrs = useRef(new Map<number, {x: number; y: number}>()), moved = useRef(false)
  useEffect(() => { let on = true; void loadAthens().then(m => { if (!on) return; if (m) setRaw(m); else setFailed(true) }); return () => { on = false } }, [])
  useEffect(() => {
    const el = box.current; if (!el) return
    const f = () => setDim({w: el.clientWidth || 390, h: el.clientHeight || 420}); f()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(f) : null; ro?.observe(el); return () => ro?.disconnect()
  }, [])
  const fit = (b: Box, pad: number) => ({x: b.x + b.w / 2, y: b.y + b.h / 2, s: Math.min(dim.w / (b.w + pad), dim.h / (b.h + pad))})
  // the whole city first: the box of the quarters themselves, not of the paper
  const all = useMemo(() => { const p = PLAN.map(q => q.station.at), x = p.map(q => q.x), y = p.map(q => q.z); return {x: Math.min(...x), y: Math.min(...y), w: Math.max(...x) - Math.min(...x), h: Math.max(...y) - Math.min(...y)} }, [])
  const near0 = fit(all, 2600), whole = raw ? {...near0, s: Math.max(near0.s, dim.w / (raw.bounds.x1 - raw.bounds.x0), dim.h / (raw.bounds.z1 - raw.bounds.z0))} : near0
  useEffect(() => {
    if (!sel) { setOpen(null); setV(null); return }
    const q = PLAN.find(p => p.id === sel); if (!q) return
    let on = true
    void loadQuarter(q).then(d => { if (!on || !d) return; const art = quarterArt(d, q.shift); setOpen({id: sel, art}); setV(fit(art.box, 160)) })
    return () => { on = false }
  }, [sel])  // eslint-disable-line react-hooks/exhaustive-deps
  const art = useMemo(() => raw && <g pointerEvents="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={planPath(raw.water, true)} fill="var(--life-map-sea)" />
    <path d={planPath(raw.green, true)} fill="var(--life-map-meadow)" />
    <g fill="none" stroke="var(--life-map-far-road)">{raw.roads.map((r, i) => <path key={i} d={planPath(r)} strokeWidth={WIDTH[raw.classes[i]!] ?? 12} />)}</g>
  </g>, [raw])
  const near = useMemo(() => open && <g pointerEvents="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={open.art.green} fill="var(--life-map-meadow)" />
    <g fill="none">
      {open.art.roads.map(([width, d]) => <path key={'p' + width} d={d} stroke="var(--life-map-pave)" strokeWidth={width + 4} />)}
      <path d={open.art.walks} stroke="var(--life-map-lane)" strokeWidth={5} />
      {open.art.roads.map(([width, d]) => <path key={width} d={d} stroke="var(--life-map-asphalt)" strokeWidth={width} />)}
      <path d={open.art.coast} stroke="var(--life-map-sea-deep)" strokeWidth={5} />
    </g>
    <path d={open.art.houses} fill="var(--life-map-wall-warm)" stroke="var(--life-map-wall-shade)" strokeWidth={0.6} />
    {open.art.ground && <path d={open.art.ground} fill="var(--life-map-pitch)" stroke="var(--life-map-ink)" strokeWidth={3} />}
  </g>, [open])
  // the view stays on the paper: the plan's edge is never in the picture
  const hold = (c: number, half: number, lo: number, hi: number) => half * 2 >= hi - lo ? (lo + hi) / 2 : Math.max(lo + half, Math.min(hi - half, c))
  const free = v ?? whole, b = raw?.bounds, cur = b ? {s: free.s, x: hold(free.x, dim.w / 2 / free.s, b.x0, b.x1), y: hold(free.y, dim.h / 2 / free.s, b.z0, b.z1)} : free
  const metro = useMemo(() => raw ? metroIn(raw, year).map(m => ({...m, d: planPath(m.track)})) : [], [raw, year])
  const S = (p: {x: number; z: number}) => ({x: dim.w / 2 + (p.x - cur.x) * cur.s, y: dim.h / 2 + (p.z - cur.y) * cur.s})
  const zoom = (k: number, px = dim.w / 2, py = dim.h / 2) => setV(o => { const a = o ?? whole, s = Math.max(whole.s, Math.min(2.4, a.s * k)), wx = a.x + (px - dim.w / 2) / a.s, wy = a.y + (py - dim.h / 2) / a.s; return {x: wx - (px - dim.w / 2) / s, y: wy - (py - dim.h / 2) / s, s} })
  const zoomRef = useRef(zoom); zoomRef.current = zoom
  useEffect(() => { const el = box.current; if (!el) return; const f = (e: WheelEvent) => { e.preventDefault(); const r = el.getBoundingClientRect(); zoomRef.current(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top) }; el.addEventListener('wheel', f, {passive: false}); return () => el.removeEventListener('wheel', f) }, [])
  const move = (e: React.PointerEvent) => {
    const p = ptrs.current.get(e.pointerId); if (!p) return
    const dx = e.clientX - p.x, dy = e.clientY - p.y, other = [...ptrs.current].find(([id]) => id !== e.pointerId)?.[1]
    if (other) { const r = box.current!.getBoundingClientRect(), a = Math.hypot(p.x - other.x, p.y - other.y), b = Math.hypot(e.clientX - other.x, e.clientY - other.y); if (a > 0) zoom(b / a, (e.clientX + other.x) / 2 - r.left, (e.clientY + other.y) / 2 - r.top) }
    else if (moved.current || Math.hypot(dx, dy) > 5) setV(o => { const a = o ? {...o, x: cur.x, y: cur.y} : cur; return {...a, x: a.x - dx / a.s, y: a.y - dy / a.s} })
    else return
    moved.current = true; p.x = e.clientX; p.y = e.clientY
  }
  const lift = (e: React.PointerEvent) => { ptrs.current.delete(e.pointerId) }
  // the names: each beside its own station, on the first free side; none lies on another
  const signs: {q: PlanQuarter; p: {x: number; y: number}; x: number; y: number}[] = []
  for (const q of [...PLAN].sort((a, b) => Number(b.id === sel) - Number(a.id === sel) || a.station.at.z - b.station.at.z)) {
    const p = S(q.station.at); if (p.x < -20 || p.y < -20 || p.x > dim.w + 20 || p.y > dim.h + 20) continue
    const at = ([...(q.id !== sel && SIDE[q.id] ? [SIDE[q.id]!] : []), [0, -20], [0, 24], [-70, 0], [70, 0], [-70, -34], [70, -34], [-70, 38], [70, 38], [0, -66], [0, 70], [-130, 0], [130, 0], [-130, 46], [130, 46]] as (readonly [number, number])[]).map(([a, b]) => ({x: Math.max(62, Math.min(dim.w - 62, p.x + a)), y: Math.max(16, Math.min(dim.h - 28, p.y + b))}))
      .find(c => !signs.some(o => Math.abs(o.x - c.x) < 116 && Math.abs(o.y - c.y) < 45))
    if (at) signs.push({q, p, ...at})
  }
  return (
    <div className={css.plan} dir="ltr">
      <svg ref={box} className={css.planSvg} viewBox={`0 0 ${dim.w} ${dim.h}`} role="group" aria-label={w('city.town.athens')} data-life="athens-plan" data-ready={!!raw} data-open={open?.id ?? ''}
        onPointerDown={e => { moved.current = false; ptrs.current.set(e.pointerId, {x: e.clientX, y: e.clientY}) }} onPointerMove={move} onPointerUp={lift} onPointerCancel={lift} onPointerLeave={lift}>
        <rect width={dim.w} height={dim.h} fill="var(--life-map-paper)" />
        <g transform={`translate(${dim.w / 2 - cur.x * cur.s} ${dim.h / 2 - cur.y * cur.s}) scale(${cur.s})`}>
          {art}{near}
          {raw && <g fill="none" pointerEvents="none" strokeLinecap="round">{metro.map(m => <path key={m.line} d={m.d} className={css.line} data-line={m.line} strokeWidth={3 / cur.s} />)}</g>}
        </g>
        {metro.map(m => m.stops.map(([x, z], i) => { const p = S({x, z}); return <circle key={m.line + '-' + i} cx={p.x} cy={p.y} r={2.6} className={css.stop} data-line={m.line} /> }))}
        {signs.map(({q, p, x, y}) => <g key={q.id} className={css.quarterPin} aria-hidden="true"><line x1={p.x} y1={p.y} x2={x} y2={y} /><circle cx={p.x} cy={p.y} r={5} /></g>)}
        {signs.map(({q, x, y}) => { const name = w(`city.quarter.${q.id}`)
          return <g key={q.id} className={css.quarter} data-on={q.id === sel} role="button" tabIndex={0} aria-label={name} aria-pressed={q.id === sel} onClick={() => { if (!moved.current) onSelect(q.id) }} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(q.id) } }}>
            <rect x={x - 60} y={y - 22} width={120} height={44} fill="transparent" />
            <rect x={x - 57} y={y - 11} width={114} height={22} rx={5} className={css.quarterSign} /><text x={x} y={y + 4}>{name}</text>
          </g>
        })}
      </svg>
      {!raw && <p className={css.planWait} role="status" dir="auto">{w(failed ? 'city.athens.failed' : 'city.athens.wait')}</p>}
      <div className={css.planTools}>
        <button type="button" className="min-h-tap" aria-label={w('hood.map.zoomin')} onClick={() => zoom(1.5)}>+</button>
        <button type="button" className="min-h-tap" aria-label={w('hood.map.zoomout')} onClick={() => zoom(1 / 1.5)}>−</button>
      </div>
      <a className={css.osm} href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">{w('hood.map.osm.wide')}</a>
    </div>
  )
}
