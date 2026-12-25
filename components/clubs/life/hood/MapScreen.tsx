'use client'
/**
 * LIFE · the game — the district map (round 4): the neighbourhood as an illustrated town (`MapWorld`, built by
 * `lib/life/hood/map/atlas.ts` from the level itself), pinch and pan and wheel with a little inertia, the places named on
 * signposts (fat-finger buttons, 48 px and up), who has a job for him, where his memories were made, where he is and which
 * way he faces, and his way to the next thing drawn along the streets. A tap on a place opens its card. A phone gets the
 * map edge to edge with a bottom card; a desk gets the map with a side panel (places, the key, the card).
 * Setting a waypoint only points the HUD arrow; nothing ever walks for him.
 */
import {useCallback, useEffect, useMemo, useRef, useState} from 'react'
import {noRideMarks} from '@/lib/life/hood/riding'
import {standsIn} from '@/lib/life/hood/district/build'
import {clockText} from '@/lib/life/hood/shell'
import {cumOf, shelterOf} from '@/lib/life/hood/district/bus'
import {thingOnCard} from '@/lib/life/hood/saidThing'
import {KeepObject} from './KeepObject'
import {clue, deadline, rides, type Ride} from '@/lib/life/hood/journey'
import {districtModel, routeTo, type Target} from '@/lib/life/hood/district'
import {atlas, eraKey, keepPlaces, project, TILT} from '@/lib/life/hood/map/atlas'
import {langDir, type Lang} from '@/lib/life/hood/lang'
import {stopNames} from '@/lib/life/hood/i18n/archive'
import STREETS_HE from '@/lib/life/hood/map/street-names.he.json'
import {groundArt, houseBands, groundView, nameOn, rimName, treeDots} from '@/lib/life/hood/map/cityArt'
import {CLUB_GATES} from '@/lib/life/hood/cinema/gate'
import {loadWide, type WideCity} from '@/lib/life/hood/district/wide'
import type {HoodRun} from '@/lib/life/hood/run'
import type {PlaceId} from '@/lib/life/hood/types'
import {Icon} from './Icons'
import {MapMark} from './MapMark'
import {Houses, MapGround, Trees} from './MapGround'
import {MapWorld, standSpots} from './MapWorld'
import {LandmarkArt, LandmarkParts} from './MapCity'
import {drawing} from '@/lib/life/hood/city/glyphs'
import type {Glyph} from '@/lib/life/hood/city/types'
import type {BeatTarget} from '@/lib/life/hood/city/beats'
import css from './map.module.css'

type W = (k: string, extra?: Record<string, string>) => string
type View = {cx: number; cy: number; s: number}
const MAX_S = 14
/** the full city's tile, map units (metres across, metres × TILT down) */
const WIDE_TILE = 400

/** a person to mark on the map: who gives the next mission (filled) or a small job (hollow) */
export type MapGiver = {id: string; x: number; z: number; kind: 'main' | 'side'; label: string; letter: string}
/** the town's painted aerial (kept for the host's signature; the illustrated map draws its own town) */
export type MapAerial = {href: string; world: {x: number; y: number; w: number; h: number} | null}

type Spot = {id: string; place: PlaceId | null; key: string; descKey: string; x: number; z: number; job: boolean; kind: 'place' | 'landmark' | 'city'; keeps: string[]; km?: number}

/** the little drawing on a place's card, in the map's own hand */
function PlaceArt({id}: {id: string}) {
  return (
    <svg viewBox="0 0 120 64" className={css.art} aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <rect width="120" height="64" className={css.artSky} /><rect y="44" width="120" height="20" className={css.artGround} />
      {id === 'home' && <g className={css.artInk}><polygon points="30,44 30,22 60,22 60,44" className={css.artWallWarm} /><polygon points="60,44 60,22 74,16 74,38" className={css.artShade} /><polygon points="26,23 45,8 64,23" className={css.artTile} /><rect x="38" y="32" width="9" height="12" className={css.artAccent} /><rect x="33" y="27" width="4" height="4" className={css.artWin} /><rect x="51" y="27" width="4" height="4" className={css.artWin} /></g>}
      {id === 'kiosk' && <g className={css.artInk}><rect x="40" y="26" width="40" height="18" className={css.artWall} />{[0, 1, 2, 3, 4].map(i => <rect key={i} x={36 + i * 9.6} y="20" width="9.6" height="7" className={i % 2 ? css.artWall : css.artAccent} />)}<rect x="46" y="31" width="28" height="8" className={css.artWin} /></g>}
      {id === 'corner' && <g className={css.artInk}><rect x="18" y="16" width="30" height="28" className={css.artWall} /><polygon points="48,44 48,16 58,12 58,40" className={css.artShade} /><line x1="84" y1="12" x2="84" y2="44" className={css.artPole} /><circle cx="84" cy="12" r="4" className={css.artWin} /></g>}
      {id === 'school' && <g className={css.artInk}><rect x="20" y="20" width="70" height="24" className={css.artWallBlue} /><polygon points="16,21 55,10 94,21" className={css.artSlate} />{[0, 1, 2, 3, 4].map(i => <rect key={i} x={27 + i * 12} y="27" width="6" height="7" className={css.artWin} />)}<line x1="100" y1="10" x2="100" y2="44" className={css.artPole} /><rect x="100" y="10" width="10" height="6" className={css.artAccent} /></g>}
      {id === 'pitch' && <g className={css.artInk}><polygon points="10,58 30,40 110,40 96,58" className={css.artPitch} /><path d="M60 40 L56 58" className={css.artLine} /><rect x="22" y="36" width="10" height="6" className={css.artLineBox} /></g>}
      {id === 'ground' && <g className={css.artInk}><polygon points="8,44 8,22 112,22 112,44" className={css.artShade} /><polygon points="8,22 22,14 98,14 112,22" className={css.artAccent} /><polygon points="22,44 30,30 90,30 98,44" className={css.artPitch} /><line x1="10" y1="2" x2="10" y2="22" className={css.artPole} /><line x1="110" y1="2" x2="110" y2="22" className={css.artPole} /><rect x="6" y="0" width="8" height="5" className={css.artWin} /><rect x="106" y="0" width="8" height="5" className={css.artWin} /></g>}
      {id === 'hall' && <g className={css.artInk}><rect x="14" y="22" width="92" height="22" className={css.artWallBlue} /><polygon points="10,23 60,8 110,23" className={css.artSlate} /><rect x="52" y="30" width="16" height="14" className={css.artAccent} /></g>}
      {id.startsWith('bus') && <g className={css.artInk}><polygon points="30,44 30,24 90,24 90,44" className={css.artShade} /><polygon points="26,24 94,24 90,18 30,18" className={css.artWall} /><line x1="34" y1="38" x2="86" y2="38" className={css.artPole} /></g>}
      {id === 'phone' && <g className={css.artInk}><rect x="52" y="14" width="16" height="30" className={css.artPhone} /><rect x="55" y="18" width="10" height="16" className={css.artWin} /></g>}
    </svg>
  )
}

export function MapScreen({travel, w, run, waypoint, wayLabel, onWaypoint, onClose, onTab, onCity, accent, mapKey, reduced, givers = [], clock, year = null, keeps = [], target = null, objective = '', club = null, beat = null, tonight = false, onAccent = 'var(--lg-on-accent)', lang = 'en'}: {/** the player's language: a Tel Aviv street is called by its Hebrew name in Hebrew */ lang?: string; /** the text on the club's colour */ onAccent?: string; /** there is a match at the ground today */ tonight?: boolean; w: W; run: HoodRun; waypoint: PlaceId | null; wayLabel: string; onWaypoint: (id: PlaceId | null) => void; onClose: () => void; onTab: () => void; /** U32: the city map */ onCity?: () => void; accent: string; mapKey: number; reduced: boolean; givers?: MapGiver[]; aerial?: MapAerial | null; /** the street's own clock (daylight.ts), so the map tells the same hour as the HUD */ clock?: string
  /** the club, whose real city is drawn round the district (lib/life/hood/city) */ club?: string | null
  /** the city place the story points at now (city/beats.ts) */ beat?: BeatTarget | null
  /** the street's year (the life's age), so the map shows the decade */ year?: number | null; /** the memories he keeps (the Box) */ keeps?: readonly string[]; /** what the HUD arrow points at, and its words */ target?: Target | null; objective?: string; travel?: {known:(id:string)=>boolean; mode: Ride; change:(m:Ride)=>void; price:(id:PlaceId)=>number|null; cash:number; taxi:(id:PlaceId)=>void; race:(id:PlaceId)=>void}}) {
  const level = run.level
  const streetName = (n: string) => (lang === 'he' && (STREETS_HE as Record<string, string>)[n]) || n
  // on the map's paper a light accent (a club whose accent is cream) would vanish: him, his way and the buttons take the
  // signboards' navy instead, and the light accent becomes the route's dash over an inked casing
  const light = (() => { const m = /^#?([0-9a-f]{6})$/i.exec(accent.trim()); if (!m) return false; const n = parseInt(m[1]!, 16); return (0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255 > 0.62 })()
  const mark = light ? 'var(--life-map-sign)' : accent
  const model = useMemo(() => districtModel(level, run), [level, run, mapKey])  // eslint-disable-line react-hooks/exhaustive-deps
  const district = level.hood?.city?.district
  const busStops = useMemo(()=>{
    const bus=district?.bus
    if(!bus) return []
    const cum=cumOf(bus.line)
    const names=stopNames(bus.stops,year,w)
    return bus.stops.map((stop,i)=>({...shelterOf(bus,cum,i),name:stop.name?names[i]:null}))
  },[district,year,w])
  const A = useMemo(() => {
    const a = atlas(level, year, club)
    return district ? {...a, districtTown: a.city?.city, city: null, landmarks: [], bounds: level.bounds, page: level.bounds} : {...a, districtTown: undefined}
  }, [level, year, club, district])
  // the whole real city round the district (rule life-full-city): fetched when the map opens, never waited for
  const [wide, setWide] = useState<WideCity | null>(null)
  useEffect(() => { if (!district) return; let on = true; void loadWide(district.club).then(c => { if (on) setWide(c) }); return () => { on = false } }, [district])
  const wideArt = useMemo(() => {
    if (!wide) return null
    const d = (list: readonly Float32Array[], close: boolean) => {
      let out = ''
      for (const p of list) {
        let px = Math.round(p[0]!), py = Math.round(p[1]! * TILT); out += 'M' + px + ' ' + py
        for (let i = 2; i < p.length; i += 2) { const x = Math.round(p[i]!), y = Math.round(p[i + 1]! * TILT); if (x !== px || y !== py) { out += 'l' + (x - px) + ' ' + (y - py); px = x; py = y } }
        if (close) out += 'z'
      }
      return out
    }
    // roads and buildings in square tiles of the map, so a close view draws only the tiles it sees (a long road, wider
    // than a tile, is always drawn); one path per tile and layer, the strings made once
    const T = WIDE_TILE, key = (x: number, y: number) => (Math.floor(x / T) + 2048) * 4096 + Math.floor(y / T) + 2048
    const roads = new Map<number, Map<number, Float32Array[]>>(), blds = new Map<number, Float32Array[]>(), long = new Map<number, Float32Array[]>()
    const box = (p: Float32Array) => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < p.length; i += 2) { const x = p[i]!, y = p[i + 1]! * TILT; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y } return {x0, x1, y0, y1} }
    for (const r of wide.roads) {
      const b = box(r.p)
      if (b.x1 - b.x0 > T || b.y1 - b.y0 > T) { const l = long.get(r.width); if (l) l.push(r.p); else long.set(r.width, [r.p]); continue }
      const k = key((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2), m = roads.get(k) ?? new Map<number, Float32Array[]>(); roads.set(k, m)
      const l = m.get(r.width); if (l) l.push(r.p); else m.set(r.width, [r.p])
    }
    for (const bl of wide.buildings) { const k = key(bl.p[0]!, bl.p[1]! * TILT), l = blds.get(k); if (l) l.push(bl.p); else blds.set(k, [bl.p]) }
    const tiles = new Map<number, {roads: [number, string][]; buildings: string}>()
    for (const k of new Set([...roads.keys(), ...blds.keys()])) tiles.set(k, {roads: Array.from(roads.get(k) ?? [], ([width, list]) => [width, d(list, false)] as [number, string]), buildings: d(blds.get(k) ?? [], true)})
    return {
      base: <>
        <path d={d(wide.green, true)} fill="var(--life-map-meadow)" />
        <path d={d(wide.sand, true)} fill="var(--life-map-paper-deep)" />
        <path d={d(wide.water, true)} fill="var(--life-map-sea)" />
        <g fill="none">{Array.from(long, ([width, list]) => <path key={width} d={d(list, false)} stroke="var(--life-map-far-road)" strokeWidth={width} />)}</g>
      </>,
      tiles,
    }
  }, [wide])
  const streets = useMemo(() => {
    if (!district) return null
    const path = (points: readonly {x: number; z: number}[]) => points.map((p, i) => {
      const q = project(p.x, p.z)
      return (i ? 'L' : 'M') + q.x.toFixed(1) + ' ' + q.y.toFixed(1)
    }).join('')
    const lines = district.streets.map(s => ({s, d: path(s.p)}))
    const groups = new Map<number, string>()
    for (const {s, d} of lines) if (s.road) groups.set(s.road, (groups.get(s.road) ?? '') + d)
    // the sea past the shore (each mapped coastline has the sea on its right): the line pushed far out to that side
    const sea = (district.coast ?? []).filter(c => c.length > 1).map(c => {
      // one push for the whole stretch (as look/district.ts): a wavy shore never folds the water back over the land
      let nx = 0, nz = 0; for (let i = 1; i < c.length; i++) { nx += -(c[i]!.z - c[i - 1]!.z); nz += c[i]!.x - c[i - 1]!.x }
      const L = Math.hypot(nx, nz) || 1, out = c.map(p => ({x: p.x + nx / L * 3000, z: p.z + nz / L * 3000}))
      return path([...c, ...out.reverse()]) + 'Z'
    }).join('')
    // the shore: wet sand, then two lines of foam out on the water
    const waves = (district.coast ?? []).filter(c => c.length > 1).map(c => {
      let nx = 0, nz = 0; for (let i = 1; i < c.length; i++) { nx += -(c[i]!.z - c[i - 1]!.z); nz += c[i]!.x - c[i - 1]!.x }
      const L = Math.hypot(nx, nz) || 1; return [0, 7, 17, 31].map(o => path(c.map(p => ({x: p.x + nx / L * o, z: p.z + nz / L * o}))))
    })
    const lane = lines.filter(l => l.s.road >= 7).map(l => l.d).join('')
    return <g strokeLinejoin="round" strokeLinecap="round" pointerEvents="none">
      {sea && <path d={sea} fill="var(--life-map-sea)" />}
      {waves.map((o, i) => <g key={i} fill="none">{o.map((d, k) => <path key={k} d={d} className={css.shore} data-k={k} />)}</g>)}
      <path d={district.green.filter(g => g.kind !== 'beach').map(g => path(g.p) + 'Z').join('')} fill="var(--life-map-meadow)" />
      <path d={district.green.filter(g => g.kind === 'beach').map(g => path(g.p) + 'Z').join('')} fill="var(--life-map-paper-deep)" />
      <g fill="none">
        {lines.map(({s, d}, i) => <path key={i} d={d} stroke="var(--life-map-pave)" strokeWidth={s.road + s.walk * 2} />)}
        {Array.from(groups, ([width, d]) => <path key={width} d={d} stroke="var(--life-map-asphalt)" strokeWidth={width} />)}
        <path d={lane} className={css.lane} />
      </g>
      {level.hood!.city!.lots.map((l, i) => <rect key={i} x={l.x0} y={project(l.x0, l.z0).y} width={l.x1 - l.x0} height={(l.z1 - l.z0) * 0.82} fill="var(--life-map-pave)" />)}
      <Trees dots={treeDots(district.trees ?? [])} />
    </g>
  }, [district, level])
  // (the houses he walks between: the street is dressed for one year, and the map shows the same ones)
  const built = useMemo(() => district?.buildings.filter(b => level.hood?.year == null || standsIn(b, level.hood.year)) ?? [], [district, level])
  const far = useMemo(() => houseBands(built), [built])
  const stadium = useMemo(() => district ? groundArt(district, year) : null, [district, year])
  const C = A.city
  const kept = useMemo(() => keepPlaces(keeps), [keeps])
  const spots: Spot[] = useMemo(() => [
    ...model.places.map(p => ({id: p.id, place: p.id, key: p.key, descKey: p.descKey, x: p.x, z: p.y, job: p.job, kind: 'place' as const, keeps: kept[p.id] ?? []})),
    ...A.landmarks.map(l => ({id: l.id, place: null, key: l.key, descKey: `${l.key}.desc`, x: l.x, z: l.z, job: false, kind: 'landmark' as const, keeps: []})),
    // the real city's landmarks, each at its real compass relation to the ground (a card, never a waypoint: it is not walked)
    ...(A.city?.landmarks ?? []).map(l => ({id: `city:${l.id}`, place: null, key: `city.lm.${l.id}`, descKey: `city.lm.${l.id}.${l.state === 'ruin' ? 'ruin' : l.state === 'rising' ? 'rising' : 'standing'}`, x: l.x, z: l.z, job: false, kind: 'city' as const, keeps: [], km: l.km})),
  ], [model, A, kept])
  const stands = useMemo(() => standSpots(A), [A])
  const [sel, setSel] = useState<string | null>(waypoint)
  const box = useRef<HTMLDivElement | null>(null)
  const [dim, setDim] = useState({w: 390, h: 844})
  const dimRef = useRef(dim)
  // the page in map space
  // the page the view may travel: the district's, or the whole real city once it has come
  const page = useMemo(() => wide ? {x0: Math.min(A.page.x0, wide.bounds.x0), x1: Math.max(A.page.x1, wide.bounds.x1), z0: Math.min(A.page.z0, wide.bounds.z0), z1: Math.max(A.page.z1, wide.bounds.z1)} : A.page, [A, wide])
  const pb = useMemo(() => { const a = project(page.x0, page.z0), c = project(page.x1, page.z1); return {x0: a.x, y0: a.y, x1: c.x, y1: c.y} }, [page])
  const me0 = project(run.sim.x, run.sim.z)
  const vr = useRef<View>({cx: me0.x, cy: me0.y - 18, s: 4.2})
  const [view, setViewState] = useState<View>(vr.current)
  const inertia = useRef({vx: 0, vy: 0, raf: 0})
  const ptrs = useRef(new Map<number, {x: number; y: number}>())
  const gest = useRef<{x0: number; y0: number; t0: number; moved: boolean; pinch: number}>({x0: 0, y0: 0, t0: 0, moved: false, pinch: 0})
  /** the map's own width (the view stops at the desk's side panel) */
  const mapW = dim.w
  const [desk, setDesk] = useState(false)

  const fitS = useCallback((r: {x0: number; x1: number; z0: number; z1: number}) => Math.min(dimRef.current.w / (r.x1 - r.x0 + 50), dimRef.current.h / ((r.z1 - r.z0) * 0.82 + 60)), [])
  const limits = useCallback(() => { const r = wide ? page : A.city ? A.page : A.bounds; return {minS: Math.max(wide ? 0.02 : level.hood?.city ? 0.045 : A.city ? 0.4 : 0.9, fitS(r)), maxS: MAX_S} }, [A, level, wide, page, fitS])
  const setView = useCallback((v: View) => {
    const {minS, maxS} = limits()
    const s = Math.max(minS, Math.min(maxS, v.s))
    const cx = Math.max(pb.x0 + 10, Math.min(pb.x1 - 10, v.cx)), cy = Math.max(pb.y0 + 10, Math.min(pb.y1 - 10, v.cy))
    vr.current = {cx, cy, s}; setViewState(vr.current)
  }, [limits, pb])
  useEffect(() => {
    const el = box.current; if (!el) return
    const f = () => { const d = {w: el.clientWidth || 390, h: el.clientHeight || 844}; dimRef.current = d; setDim(d); setDesk((el.parentElement?.clientWidth ?? d.w) >= 900); setView(vr.current) }
    f(); const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(f) : null; ro?.observe(el)
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      const r = el.getBoundingClientRect(), v = vr.current, k = Math.exp(-e.deltaY * 0.0015), s2 = v.s * k, mw = dimRef.current.w
      const wx = v.cx + (e.clientX - r.left - mw / 2) / v.s, wy = v.cy + (e.clientY - r.top - dimRef.current.h / 2) / v.s
      setView({s: s2, cx: wx - (e.clientX - r.left - mw / 2) / s2, cy: wy - (e.clientY - r.top - dimRef.current.h / 2) / s2})
    }
    el.addEventListener('wheel', wheel, {passive: false})
    return () => { ro?.disconnect(); el.removeEventListener('wheel', wheel); cancelAnimationFrame(inertia.current.raf) }
  }, [setView])

  const toScreen = (x: number, z: number, h = 0) => { const p = project(x, z, h); return {x: mapW / 2 + (p.x - view.cx) * view.s, y: dim.h / 2 + (p.y - view.cy) * view.s} }

  const onDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return
    cancelAnimationFrame(inertia.current.raf)
    ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
    ptrs.current.set(e.pointerId, {x: e.clientX, y: e.clientY})
    if (ptrs.current.size === 1) gest.current = {x0: e.clientX, y0: e.clientY, t0: performance.now(), moved: false, pinch: 0}
    else { const [a, c] = [...ptrs.current.values()]; gest.current.pinch = Math.hypot(a!.x - c!.x, a!.y - c!.y); gest.current.moved = true }
  }
  const onMove = (e: React.PointerEvent) => {
    const p = ptrs.current.get(e.pointerId); if (!p) return
    const dx = e.clientX - p.x, dy = e.clientY - p.y
    p.x = e.clientX; p.y = e.clientY
    const v = vr.current
    if (ptrs.current.size >= 2) {
      const [a, c] = [...ptrs.current.values()], d = Math.hypot(a!.x - c!.x, a!.y - c!.y)
      if (gest.current.pinch > 0) {
        // the pinch zooms about the point between the fingers
        const r = box.current!.getBoundingClientRect(), mx = (a!.x + c!.x) / 2 - r.left - mapW / 2, my = (a!.y + c!.y) / 2 - r.top - dim.h / 2, s2 = v.s * (d / gest.current.pinch)
        const wx = v.cx + mx / v.s, wy = v.cy + my / v.s
        setView({s: s2, cx: wx - mx / s2 - dx / 2 / s2, cy: wy - my / s2 - dy / 2 / s2})
      }
      gest.current.pinch = d; return
    }
    if (!gest.current.moved && Math.hypot(e.clientX - gest.current.x0, e.clientY - gest.current.y0) < 6) return
    gest.current.moved = true
    inertia.current.vx = dx / v.s * 0.6 + inertia.current.vx * 0.4; inertia.current.vy = dy / v.s * 0.6 + inertia.current.vy * 0.4
    setView({...v, cx: v.cx - dx / v.s, cy: v.cy - dy / v.s})
  }
  const onUp = (e: React.PointerEvent) => {
    if (!ptrs.current.has(e.pointerId)) return
    ptrs.current.delete(e.pointerId)
    const g = gest.current
    if (ptrs.current.size > 0) return
    if (!g.moved && performance.now() - g.t0 < 500) {
      // a tap: the nearest place within a thumb's reach of where it landed
      const r = box.current!.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top
      let best: string | null = null, bd = 44
      for (const s of spots) { const q = toScreen(s.x, s.z), d = Math.hypot(q.x - px, q.y - py); if (d < bd) { bd = d; best = s.id } }
      setSel(best)
      return
    }
    if (reduced) return
    const run0 = inertia.current
    const tick = () => { run0.vx *= 0.93; run0.vy *= 0.93; if (Math.hypot(run0.vx, run0.vy) < 0.02) return; const v = vr.current; setView({...v, cx: v.cx - run0.vx, cy: v.cy - run0.vy}); run0.raf = requestAnimationFrame(tick) }
    run0.raf = requestAnimationFrame(tick)
  }
  const zoomBy = (k: number) => { const v = vr.current; setView({...v, s: v.s * k}) }
  const focus = (id: string) => { setSel(id); const p = spots.find(q => q.id === id); if (id === 'ground' && stadium) { const gs = groundView(stadium.size, mapW, desk ? dim.h : dim.h * 0.62); setView({cx: stadium.c.x, cy: stadium.c.y + (desk ? 0 : dim.h * 0.16 / gs), s: gs}) } else if (p) { const q = project(p.x, p.z); setView({cx: q.x, cy: q.y + (desk ? 0 : 14), s: Math.max(vr.current.s, 5)}) } }
  // the places: the playable district framed (the whole city is a pinch further out)
  const fit = () => { const r = A.city ? A.page : A.bounds, a = project((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2); setView({cx: a.x, cy: a.y, s: wide ? fitS(r) : 0}) }

  const spot = spots.find(p => p.id === sel) ?? null
  const dist = spot ? Math.round(Math.hypot(spot.x - run.sim.x, spot.z - run.sim.z)) : 0
  const isWay = !!spot?.place && waypoint === spot.place
  // the way he is going: his waypoint first, else what the HUD points at (the step, the one who gives the next mission)
  const wp = waypoint ? model.places.find(p => p.id === waypoint) ?? null : null
  const goal = wp ? {x: wp.x, z: wp.y} : target ? {x: target.x, z: target.z} : null
  const route = goal ? routeTo(level, {x: run.sim.x, z: run.sim.z}, goal) : null
  const routeM = route ? Math.round(route.slice(1).reduce((s, p, i) => s + Math.hypot(p.x - route[i]!.x, p.z - route[i]!.z), 0)) : 0
  const me = toScreen(run.sim.x, run.sim.z)
  const hd = run.sim.heading, heading = Math.atan2(Math.sin(hd), -Math.cos(hd) * 0.82) * 180 / Math.PI
  const near = view.s >= 3.2
  // close up, only the houses round the view are drawn, and drawn whole: windows, tiled slopes, what stands on a roof
  const CELL = 60, lookX = Math.round(view.cx / CELL), lookY = Math.round(view.cy / CELL), reachX = Math.ceil(mapW / 2 / Math.max(view.s, 2.2) / CELL + 1) * CELL, reachY = Math.ceil(dim.h / 2 / Math.max(view.s, 2.2) / CELL + 1) * CELL, closeUp = view.s >= 2.2
  const houses = useMemo(() => closeUp ? houseBands(built, 28, (c, half) => { const q = project(c.x, c.z), more = Math.max(0, half - 24); return Math.abs(q.x - lookX * CELL) > reachX + more || Math.abs(q.y - lookY * CELL) > reachY + 12 + more }, true) : far, [built, far, closeUp, lookX, lookY, reachX, reachY])
  const barM = [100, 50, 20, 10].find(m => m * view.s <= mapW * 0.26) ?? 10
  const tf = `translate(${mapW / 2 - view.cx * view.s} ${dim.h / 2 - view.cy * view.s}) scale(${view.s})`
  /** the ground's name stands over its far rim, so the grass, the stands and the gates are seen whole */
  const groundK = stadium ? Math.max(1, Math.round(84 / (stadium.size * view.s) * 4) / 4) : 1
  const onPitch = () => ({x: mapW / 2 + (stadium!.c.x - view.cx) * view.s, y: rimName(dim.h / 2 + (stadium!.c.y - view.cy) * view.s, stadium!.size * 0.62 * groundK * view.s)})
  const goalS = goal ? toScreen(goal.x, goal.z) : null
  const totalKeeps = Object.values(kept).reduce((s, l) => s + (l?.length ?? 0), 0)

  const hidden = (p: Spot) => !!travel && !!p.place && !travel.known(p.place)
  const address = travel && spot?.place ? district?.rooms.find(r=>r.id===spot.place!.replace(/_/g,'-')) : null
  const price = spot?.place && travel ? travel.price(spot.place) : null
  const card = spot && (
    <div className={css.cardIn} dir={langDir(lang as Lang)} data-bare={(spot.id === 'ground' && !!stadium) || undefined}>
      {spot.kind === 'city' ? <svg viewBox="0 0 120 64" className={css.art} aria-hidden="true" preserveAspectRatio="xMidYMid meet"><rect width="120" height="64" className={css.artSky} /><rect y="56" width="120" height="8" className={css.artGround} />{(() => { const l = C?.landmarks.find(q => `city:${q.id}` === spot.id); return l ? <LandmarkArt l={l} /> : null })()}</svg> : spot.id === 'ground' && stadium ? null : <PlaceArt id={spot.id} />}
      <div className={css.cardText}>
        <span className={css.flag} data-job={spot.job}>{spot.job ? w('hood.map.job') : spot.kind === 'city' ? w('city.map.landmark') : w('hood.map.landmark')}</span>
        {hidden(spot) && (t => t && <KeepObject art={t.art} id={t.id} size="s" />)(thingOnCard(null, `hood.clue.${spot.id}`))}
        <h2>{hidden(spot) ? clue(spot.id) : spot.id === 'ground' && C ? w(`city.ground.${C.ground.id}`) : w(spot.key)}</h2>
        <p>{address?.street && <><b><bdi>{streetName(address.street)}</bdi></b>{' · '}</>}{hidden(spot) ? w('hood.map.reveal') : w(spot.descKey)}</p>
        {travel && spot.place && <div style={{display:'flex',gap:4,flexWrap:'wrap'}}>
          <select aria-label={w('hood.map.mode')} style={{minHeight:44,color:'var(--life-map-ink)',background:'var(--life-map-paper)'}} value={travel.mode} onChange={e=>travel.change(e.target.value as Ride)}>
            {rides(year).map(m=><option key={m} value={m}>{w(`hood.ride.${m}`)}</option>)}
          </select>
          {price !== null && <button type="button" className={css.btn} disabled={price>travel.cash} onClick={()=>travel.taxi(spot.place!)}>{w('hood.map.taxi', {price: String(price), cash: String(travel.cash)})}</button>}
          {dist>=45 && hidden(spot) && <button type="button" className={css.btn} onClick={()=>travel.race(spot.place!)}>{w('hood.map.race', {n: String(deadline(dist))})}</button>}
        </div>}
        {!hidden(spot) && spot.id === 'ground' && C && C.ground.stands.length > 0 && <p>{w('city.map.stands')}: {C.ground.stands.filter(st => !st.years || ((st.years.from ?? -1e9) <= A.year && (st.years.to ?? 1e9) >= A.year)).map(st => w(`city.stand.${st.id}`)).join(', ')}</p>}
        {spot.kind === 'city' && beat?.landmark && spot.id === `city:${beat.landmark}` && <p><b>{w('city.map.beat')}</b> · {w(beat.line)}</p>}
        {spot.keeps.length > 0 && <div className={css.keeps}><b>{w('hood.map.keeps')}</b><ul>{spot.keeps.map(k => <li key={k}>{w(`story.keep.${k}`)}</li>)}</ul></div>}
        <p className={css.dist}>{isWay ? w('hood.map.set.done', {place: hidden(spot) ? clue(spot.id) : w(spot.key)}) : spot.kind === 'city' ? w('city.map.far', {km: (spot.km ?? 0).toFixed(1)}) : w('hood.map.dist', {m: String(dist)})}</p>
        {spot.place && <button type="button" className={'min-h-tap ' + css.btn} data-primary={!isWay} onClick={() => onWaypoint(isWay ? null : spot.place)}>{isWay ? w('hood.map.clear') : w('hood.map.set')}<Icon n="pin" /></button>}
      </div>
      <button type="button" className={css.iconBtn + ' ' + css.cardX} aria-label={w('hood.close')} onClick={() => setSel(null)}><Icon n="close" /></button>
    </div>
  )

  return (
    <section style={{'--m-accent': mark, '--m-on-accent': light ? 'var(--life-scene-cream)' : onAccent} as React.CSSProperties} className={css.map} aria-label={w('hood.map.title')} data-life="hood-map" data-reduced={reduced} data-desk={desk}>
      <div ref={box} className={css.view} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={e => { ptrs.current.delete(e.pointerId) }}>
        <svg className={css.svg} width={mapW} height={dim.h} viewBox={`0 0 ${mapW} ${dim.h}`} role="img" aria-label={w('hood.map.aria')}>
          <g transform={tf}>
            {wideArt && (() => {
              // the tiles in view (and one round them): the whole city when zoomed out, a few when close
              const hx = mapW / 2 / view.s, hy = dim.h / 2 / view.s, T = WIDE_TILE
              const i0 = Math.floor((view.cx - hx) / T) - 1, i1 = Math.floor((view.cx + hx) / T) + 1, j0 = Math.floor((view.cy - hy) / T) - 1, j1 = Math.floor((view.cy + hy) / T) + 1
              const seen: {k: number; t: {roads: [number, string][]; buildings: string}}[] = []
              for (const [k, t] of wideArt.tiles) { const i = Math.floor(k / 4096) - 2048, j = (k % 4096) - 2048; if (i >= i0 && i <= i1 && j >= j0 && j <= j1) seen.push({k, t}) }
              return <g className={css.wide} pointerEvents="none" strokeLinejoin="round" strokeLinecap="round">
                {wideArt.base}
                <g fill="none">{seen.flatMap(({k, t}) => t.roads.map(([width, dd]) => <path key={k + ':' + width} d={dd} stroke="var(--life-map-far-road)" strokeWidth={width} />))}</g>
                {seen.map(({k, t}) => t.buildings && <path key={k} d={t.buildings} fill="var(--life-map-far-wall)" />)}
              </g>
            })()}
            {streets ?? <MapWorld a={A} accent={accent} />}
            {streets && <Houses bands={houses} />}
            {stadium && <MapGround g={stadium} accent={accent} numbers={CLUB_GATES[district!.club] ?? null} tonight={tonight} tag={Math.min(1, Math.ceil(5 / view.s * 8) / 8)} k={groundK} />}
            {route && route.length > 1 && (() => { const pts = route.map(p => { const q = project(p.x, p.z); return `${q.x},${q.y}` }).join(' '); return <g><polyline points={pts} className={css.routeCase} data-light={light} /><polyline points={pts} className={css.route} data-light={light} style={{stroke: light ? accent : mark}} /></g> })()}
          </g>
          {goalS && <g transform={`translate(${goalS.x} ${goalS.y})`} aria-hidden="true"><line x1={0} y1={0} x2={0} y2={-30} className={css.flagPole} /><path d="M0 -30 L18 -24 L0 -18 Z" style={{fill: mark}} className={css.flagCloth} /><ellipse rx={7} ry={3} className={css.flagBase} /></g>}
          {(district?.marks ?? []).map(m => { const s = toScreen(m.at.x, m.at.z), d = drawing(m.glyph as Glyph, 'standing'); if (!d || s.x < -60 || s.x > mapW + 60 || s.y < -20 || s.y > dim.h + 90) return null
            const k = Math.min(Math.max(view.s, 46 / d.h), 96 / d.h, 84 / d.w); return <g key={m.id} transform={`translate(${s.x} ${s.y}) scale(${k} ${-k})`} className={css.cInk} pointerEvents="none"><LandmarkParts parts={d.parts} /></g> })}
          {givers.map(g => {
            const s = toScreen(g.x, g.z, 2.2)
            if (s.x < -30 || s.x > mapW + 30 || s.y < -40 || s.y > dim.h + 30) return null
            return (
              <g key={`${g.kind}-${g.id}`} transform={`translate(${s.x} ${s.y - 14})`} className={css.giver} data-kind={g.kind} role="img" aria-label={g.label}>
                {g.kind === 'main' && !reduced && <circle r={20} className={css.giverPulse} style={{stroke: mark}} />}
                <path d="M-13 -12 h26 a4 4 0 0 1 4 4 v12 a4 4 0 0 1 -4 4 h-9 l-4 6 l-4 -6 h-9 a4 4 0 0 1 -4 -4 v-12 a4 4 0 0 1 4 -4z" className={css.giverBubble} style={g.kind === 'main' ? {fill: mark} : undefined} />
                <text y={3.6} textAnchor="middle" className={css.giverText} data-kind={g.kind}>{g.kind === 'main' ? '!' : '…'}</text>
              </g>
            )
          })}
          {district && view.s >= 1.2 && (() => {
            const labels: {x: number; y: number; name: string; turn: number}[] = [], signs = [...(travel ? busStops : []).map(b => toScreen(b.x, b.z)), ...spots.filter(p => p.kind !== 'landmark').map(p => p.id === 'ground' && stadium ? onPitch() : toScreen(p.x, p.z))]
            const open = (x: number, y: number) => !(x < 84 && y < 214) && x > 48 && x < mapW - 62 && y > 104 && y < dim.h - 110 && Math.hypot(me.x - x, me.y - y) > 64 && !signs.some(q => Math.abs(q.x - x) < 70 && y > q.y - 62 && y < q.y + 18)
            for (const street of [...district.streets].sort((p, q) => q.road - p.road)) {
              if (!street.name || /^\d+$/.test(street.name) || street.road < 4 || labels.some(q => q.name === streetName(street.name!))) continue
              const name = streetName(street.name), n = nameOn(street.p, v => { const q = toScreen(v.x, v.z); return open(q.x, q.y) }); if (!n || n.long * view.s < name.length * 5.6) continue
              const {x, y} = toScreen(n.at.x, n.at.z)
              if (!labels.some(q => Math.abs(q.x - x) < 96 && Math.abs(q.y - y) < 40)) labels.push({x, y, name, turn: n.turn})
              if (labels.length >= 14) break
            }
            return <g pointerEvents="none">{labels.map(q => <text key={q.name} transform={`translate(${q.x} ${q.y}) rotate(${q.turn})`} y={4.4} textAnchor="middle" className={css.streetName}>{q.name}</text>)}</g>
          })()}
          {/* where he may not ride, while he rides (hood/riding.ts): a bicycle, crossed out */}
          {travel && travel.mode !== 'walk' && level.hood && noRideMarks(level.hood).map((p, i) => { const q = toScreen(p.x, p.z); if (q.x < 0 || q.y < 0 || q.x > mapW || q.y > dim.h) return null
            return <g key={'no' + i} transform={`translate(${q.x} ${q.y})`} pointerEvents="none" role="img" aria-label={w('hood.ride.map')}>
              <circle r={11} fill="var(--life-map-paper)" stroke="var(--life-map-ink)" strokeWidth={1.8} />
              <g fill="none" stroke="var(--life-map-ink)" strokeWidth={1.4} strokeLinecap="round"><circle cx={-4} cy={2} r={2.8} /><circle cx={4} cy={2} r={2.8} /><path d="M-4 2L-1.5 -3h3.5L4 2M-1.5 -3L0 2l2-5" /><path d="M-7.5 -7.5L7.5 7.5" strokeWidth={2} /></g>
            </g> })}
          {travel && busStops.map((stop,i)=>{
            const q=toScreen(stop.x,stop.z)
            if(q.x<0||q.y<0||q.x>mapW||q.y>dim.h) return null
            return <g key={'bus'+i} transform={`translate(${q.x} ${q.y})${near ? '' : ' scale(.6)'}`} pointerEvents="none">
              {/* the stop is a drawn bus, not a word: the word is wider than its sign in every language but English */}
              <rect x={-11} y={-11} width={22} height={22} rx={5} fill="var(--life-map-sign)" stroke="var(--life-map-paper)" strokeWidth={1.5} />
              <g fill="none" stroke="var(--life-map-paper)" strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round" aria-label={w('hood.map.pin.bus')}><rect x={-6} y={-6.5} width={12} height={10.5} rx={2} /><path d="M-6 -.5h12M-3.5 6.5V4.2M3.5 6.5V4.2" /></g>
              {near && stop.name && <text y={-13} textAnchor="middle" fill="var(--life-map-ink)" stroke="var(--life-map-paper)" strokeWidth={3} paintOrder="stroke" fontSize={11}>{stop.name}</text>}
            </g>
          })}
          {C && <g className={css.cLabels} aria-hidden="true">
            {beat?.landmark && (() => { const l = C.landmarks.find(q => q.id === beat.landmark); if (!l) return null; const q = toScreen(l.x, l.z); return <line x1={me.x} y1={me.y} x2={q.x} y2={q.y} className={css.cSight} style={{stroke: mark}} /> })()}
            {C.labels.map((l, i) => { const q = toScreen(l.x, l.z); if (q.x < -120 || q.x > mapW + 120 || q.y < -20 || q.y > dim.h + 20) return null; return <text key={i} x={q.x} y={q.y} textAnchor="middle" className={css.cLabel} data-kind={l.kind}>{w(l.key)}</text> })}
            {near && stands.map(st => { const q = toScreen(st.x, st.z, 8); return <text key={st.id} x={q.x} y={q.y} textAnchor="middle" className={css.cLabel} data-kind="stand">{w(`city.stand.${st.id}`)}</text> })}
          </g>}
          <g transform={`translate(${me.x} ${me.y})`} aria-hidden="true" className={css.me}>
            {district && <g><rect x={-23} y={-44} width={46} height={20} rx={6} fill="var(--life-map-ink)" /><text x={0} y={-30} textAnchor="middle" fontSize={12} fontWeight={800} fill="var(--life-map-paper)">{w('hood.map.pin.you')}</text></g>}
            {!reduced && <circle r={24} className={css.mePulse} style={{stroke: mark}} />}
            <ellipse rx={13} ry={6} cy={3} className={css.meShadow} />
            <circle r={12} className={css.meDisc} style={{stroke: mark}} />
            <g transform={`rotate(${heading})`}><path d="M0 -20 L8 -8 L-8 -8 Z" style={{fill: mark}} className={css.meCone} /></g>
            <circle r={5.5} style={{fill: mark}} />
          </g>
        </svg>
        {/* the signposts: one per place, a fat-finger button (lettered badges when the map is zoomed far out) */}
        <div className={css.posts}>
          {(() => { const placed: {x: number; y: number}[] = []; return [...spots].sort((a, b) => Number(hidden(a)) - Number(hidden(b))).map(p => {
            const over = p.id === 'ground' && !!stadium, s = over ? onPitch() : toScreen(p.x, p.z), on = sel === p.id, way = !!p.place && waypoint === p.place
            if (s.x < -80 || s.x > mapW + 80 || s.y < -20 || s.y > dim.h + 120) return null
            // (far out, the signs never pile up: a place not found yet steps back from one already standing there)
            if (!on && !way && placed.some(q => Math.abs(q.x - s.x) < (near ? 60 : 38) && Math.abs(q.y - s.y) < (near ? 44 : 38)) && (hidden(p) || !near)) return null
            placed.push(s)
            const small = p.kind === 'landmark'
            if (small && !near) return null
            const bt = p.kind === 'city' && !!beat?.landmark && p.id === `city:${beat.landmark}`
            return (
              <button key={p.id} type="button" className={css.post} data-on={on} data-way={way} data-kind={p.kind} data-over={over || undefined} data-near={near} data-beat={bt || undefined} style={{transform: `translate(${s.x}px, ${s.y}px)`}} aria-pressed={on} aria-label={w('hood.map.open.place', {place: hidden(p) ? clue(p.id) : w(p.key)})} onClick={() => focus(p.id)}>
                <span className={css.board} data-place={(p.kind !== 'city' && !over) || undefined} data-hidden={hidden(p) || undefined} style={on || way ? {background: mark} : undefined}>
                  {/* the ground is its own picture: over it stands its name alone */}
                  {p.kind !== 'city' && !over && <MapMark id={p.id} club={accent} size={hidden(p) && !on ? 26 : near || on || way ? 36 : 32} />}
                  {hidden(p) ? (on ? clue(p.id) : <i className={css.hiddenBadge} aria-hidden="true">?</i>) : p.kind === 'city' ? w(p.key) : p.id === 'ground' && C && (near || on || way) ? w(`city.ground.${C.ground.id}`) : (near || on || way || over) ? w(p.key) : null}
                  {p.keeps.length > 0 && <i className={css.keepBadge} aria-hidden="true">{p.keeps.length}</i>}
                  {p.job && <i className={css.jobBadge} style={{background: mark}} aria-hidden="true" />}
                </span>
                <span className={css.tail} data-hidden={hidden(p) || undefined} style={on || way ? {color: mark} : undefined} aria-hidden="true" />
              </button>
            )
          }) })()}
        </div>
        <div className={css.compass} aria-hidden="true"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" className={css.compassRing} /><g transform={`rotate(${district ? -district.turn : C ? C.north : 0} 20 20)`}><path d="M20 6l5 14h-10z" style={{fill: mark}} /><path d="M20 34l-5-14h10z" className={css.compassS} /></g></svg><b>{w('hood.map.north')}</b></div>
        <div className={css.scale} aria-hidden="true"><i style={{inlineSize: barM * view.s}} /><span>{w('hood.map.scale', {m: String(barM)})}</span></div>
        {district && <a className={css.osm} href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">{w(wide ? 'hood.map.osm.wide' : 'hood.map.osm')}</a>}
      </div>

      {/* the masthead: back, the title in its cartouche with the decade under it, the tabs */}
      <header className={css.top}>
        <button type="button" className={'min-h-tap ' + css.iconBtn} aria-label={w('hood.back')} onClick={onClose}><Icon n="back" /></button>
        <div className={css.cartouche}><h1>{A.districtTown ? w(`city.town.${A.districtTown}`) : w('hood.map.title')}</h1><small>{C ? `${w(`city.town.${C.city}`)} · ${w(eraKey(A.year))}` : w(eraKey(A.year))}</small></div>
        <div className={css.tabs}><button type="button" className={css.tab} aria-current="true">{w('hood.pause.map')}</button><button type="button" className={css.tab} onClick={onTab}>{w('hood.pause.bag')}</button>{onCity && <button type="button" className={css.tab} data-life="hood-map-city" onClick={onCity}>{w('hood.map.city')}</button>}</div>
      </header>

      <div className={css.tools}>
        <button type="button" className={'min-h-tap ' + css.iconBtn} aria-label={w('hood.map.zoomin')} onClick={() => zoomBy(1.5)}><span aria-hidden="true">+</span></button>
        <button type="button" className={'min-h-tap ' + css.iconBtn} aria-label={w('hood.map.zoomout')} onClick={() => zoomBy(1 / 1.5)}><span aria-hidden="true">−</span></button>
        <button type="button" className={'min-h-tap ' + css.iconBtn} aria-label={w('hood.map.centre')} onClick={() => setView({cx: me0.x, cy: me0.y - 10, s: Math.max(vr.current.s, 4.2)})}><Icon n="pin" /></button>
        <button type="button" className={'min-h-tap ' + css.iconBtn} aria-label={w('hood.map.places')} onClick={fit}><Icon n="map" /></button>
      </div>

      {/* now: what he is on his way to, and how far along the streets */}
      <div className={css.now} dir={desk ? undefined : langDir(lang as Lang)} data-lifted={!!spot && !desk}>
        <span className={css.nowDot} style={{background: mark}} aria-hidden="true" />
        <div><small>{w('hood.map.now')} · {clock ?? clockText(run.sim.t)}</small><b>{goal ? (wp ? wayLabel : objective) : w('hood.map.free')}</b>{goal && routeM >= 10 && <span>{w('hood.map.route.m', {m: String(routeM)})}</span>}{beat && C && <span className={css.beatLine}>{w(beat.line)}</span>}</div>
      </div>

      {desk ? (
        <aside className={css.panel} aria-label={w('hood.map.places')}>
          <div className={css.deskCard} data-open={!!spot} aria-live="polite">{card}</div>
          <h2 className={css.panelH}>{w('hood.map.places')}</h2>
          <ul className={css.list}>
            {spots.filter(p => p.kind === 'place').map(p => <li key={p.id}><button type="button" className={'min-h-tap ' + css.row} aria-pressed={sel === p.id} data-way={!!p.place && waypoint === p.place} onClick={() => focus(p.id)}>
              <span className={css.rowPin} style={sel === p.id ? {background: mark} : undefined}>{hidden(p) ? '?' : w(`hood.pin.${p.id}`)}</span>
              <span className={css.rowName}>{hidden(p) ? clue(p.id) : w(p.key)}{p.job && <i className={css.rowJob} style={{background: mark}}>{w('hood.map.job')}</i>}{p.keeps.length > 0 && <i className={css.rowKeep}>{p.keeps.length === 1 ? w('hood.map.keeps.one') : w('hood.map.keeps.n', {n: String(p.keeps.length)})}</i>}</span>
              <span className={css.rowDist}>{w('hood.map.scale', {m: String(Math.round(Math.hypot(p.x - run.sim.x, p.z - run.sim.z)))})}</span>
            </button></li>)}
          </ul>
          {C && <><h2 className={css.panelH}>{w(`city.town.${C.city}`)}</h2>
          <ul className={css.list}>{spots.filter(p => p.kind === 'city').map(p => <li key={p.id}><button type="button" className={'min-h-tap ' + css.row} aria-pressed={sel === p.id} onClick={() => focus(p.id)}><span className={css.rowPin}>·</span><span className={css.rowName}>{w(p.key)}</span><span className={css.rowDist}>{w('city.map.far', {km: (p.km ?? 0).toFixed(1)})}</span></button></li>)}</ul></>}
          <h2 className={css.panelH}>{w('hood.map.landmarks')}</h2>
          <ul className={css.list}>{spots.filter(p => p.kind === 'landmark').map(p => <li key={p.id}><button type="button" className={'min-h-tap ' + css.row} aria-pressed={sel === p.id} onClick={() => focus(p.id)}><span className={css.rowPin}>·</span><span className={css.rowName}>{w(p.key)}</span><span className={css.rowDist}>{w('hood.map.scale', {m: String(Math.round(Math.hypot(p.x - run.sim.x, p.z - run.sim.z)))})}</span></button></li>)}</ul>
          <div className={css.key}>
            <h2 className={css.panelH}>{w('hood.map.key')}</h2>
            <p><i className={css.keyMe} style={{background: mark}} />{w('hood.map.key.you')}</p>
            <p><i className={css.keyGiver} style={{background: mark}} />{w('hood.map.key.giver')}</p>
            <p><i className={css.keyKeep} />{w('hood.map.key.keep')}{totalKeeps ? ` · ${totalKeeps}` : ''}</p>
            <p><i className={css.keyRoute} style={{borderColor: mark}} />{w('hood.map.key.route')}</p>
          </div>
        </aside>
      ) : (
        <div className={css.sheet} data-open={!!spot} aria-live="polite">{card}</div>
      )}
    </section>
  )
}
