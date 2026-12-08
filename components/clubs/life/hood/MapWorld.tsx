'use client'
/**
 * LIFE · the game — the district drawn as an illustrated town (round 4, after the owner's two map references: an inked
 * seaside town with signposts on poles, and an oblique old town of terracotta roofs). Every house stands up off the
 * ground with its roof and its lit front, every edge is inked, the roads are dark with cream lane marks, the trees are
 * round and the ground at the top of the street is a bowl of stands under four masts. Nothing is a tile: it is all drawn
 * here, in SVG, from the level's own geometry (`lib/life/hood/map/atlas.ts`). Colours live in map.module.css.
 */
import {memo, type ReactElement} from 'react'
import {project, type Atlas, type Building, type Rect, type Tree} from '@/lib/life/hood/map/atlas'
import {relBearing, relDir} from '@/lib/life/hood/city'
import {CityLandmark, CityUnder, CityWater} from './MapCity'
import css from './map.module.css'

const P = (x: number, z: number, h = 0) => { const p = project(x, z, h); return `${p.x.toFixed(2)},${p.y.toFixed(2)}` }
const poly = (pts: string[]) => pts.join(' ')
const flatRect = (r: Rect, h = 0) => poly([P(r.x0, r.z0, h), P(r.x1, r.z0, h), P(r.x1, r.z1, h), P(r.x0, r.z1, h)])
const WALL = [css.mWall, css.mWallWarm, css.mWall, css.mWallBlue, css.mWallWarm, css.mWall]
const TILE = [css.mTile, css.mTileDark, css.mTileLight]

/** a box standing on the ground: its right side in shade, its front lit, its roof on top */
function Box({b, far}: {b: Building; far?: boolean}) {
  const {x0, x1, z0, z1, h} = b
  const wall = b.kind === 'school' ? css.mWallBlue : b.kind === 'hall' ? css.mWallBlue : b.kind === 'home' ? css.mWallWarm : WALL[b.tone % WALL.length]
  return (
    <g className={far ? css.mFar : undefined}>
      <polygon points={poly([P(x1, z1), P(x1, z0), P(x1, z0, h), P(x1, z1, h)])} className={css.mShade} />
      <polygon points={poly([P(x0, z1), P(x1, z1), P(x1, z1, h), P(x0, z1, h)])} className={wall} />
      {!far && <Windows b={b} />}
      <Roof b={b} />
    </g>
  )
}

/** the front's windows in one path, a floor every 1.7 m of drawing, one every 2.4 m along */
function Windows({b}: {b: Building}) {
  const {x0, x1, z1, h} = b, w = x1 - x0
  if (h < 2.6 || w < 2) return null
  let d = ''
  const floors = Math.max(1, Math.floor((h - 0.6) / 1.7)), n = Math.max(1, Math.floor(w / 2.4)), step = w / n
  for (let f = 0; f < floors; f++) for (let k = 0; k < n; k++) {
    const xc = x0 + step * (k + 0.5), y0 = 0.55 + f * 1.7
    if (f === 0 && (b.kind === 'home' || b.kind === 'kiosk') && k === Math.floor(n / 2)) continue
    d += `M${P(xc - 0.45, z1, y0)}L${P(xc + 0.45, z1, y0)}L${P(xc + 0.45, z1, y0 + 0.9)}L${P(xc - 0.45, z1, y0 + 0.9)}Z`
  }
  return <path d={d} className={css.mWin} />
}

/** a hip roof of tiles, a flat roof with what the decade put on it, a slate school roof, the hall's long roof */
function Roof({b}: {b: Building}) {
  const {x0, x1, z0, z1, h} = b, w = x1 - x0, dz = z1 - z0
  if (b.roof === 'tile') {
    const t = TILE[b.tone % TILE.length]!, rise = Math.min(2.2, Math.min(w, dz) * 0.32)
    if (w >= dz) { const zm = (z0 + z1) / 2, d = Math.min(dz / 2, w / 2) * 0.55, L = P(x0 + d, zm, h + rise), Rr = P(x1 - d, zm, h + rise)
      return <g className={t}><polygon points={poly([P(x0, z0, h), P(x1, z0, h), Rr, L])} className={css.mRoofBack} /><polygon points={poly([P(x0, z0, h), P(x0, z1, h), L])} className={css.mRoofSide} /><polygon points={poly([P(x1, z0, h), P(x1, z1, h), Rr])} className={css.mRoofSide} /><polygon points={poly([P(x0, z1, h), P(x1, z1, h), Rr, L])} className={css.mRoofFront} /><polyline points={poly([L, Rr])} className={css.mRidge} /></g> }
    const xm = (x0 + x1) / 2, d = Math.min(w / 2, dz / 2) * 0.55, F = P(xm, z1 - d, h + rise), B = P(xm, z0 + d, h + rise)
    return <g className={t}><polygon points={poly([P(x0, z0, h), P(x1, z0, h), B])} className={css.mRoofBack} /><polygon points={poly([P(x0, z0, h), P(x0, z1, h), F, B])} className={css.mRoofSide} /><polygon points={poly([P(x1, z0, h), P(x1, z1, h), F, B])} className={css.mRoofBack} /><polygon points={poly([P(x0, z1, h), P(x1, z1, h), F])} className={css.mRoofFront} /><polyline points={poly([B, F])} className={css.mRidge} /></g>
  }
  if (b.roof === 'green' || b.roof === 'slate') {
    // a long pitched roof along the building's length, gable ends
    const rise = b.roof === 'green' ? 3 : 1.6, alongX = w >= dz, m = alongX ? (z0 + z1) / 2 : (x0 + x1) / 2
    const r1 = alongX ? P(x0, m, h + rise) : P(m, z0, h + rise), r2 = alongX ? P(x1, m, h + rise) : P(m, z1, h + rise)
    const cls = b.roof === 'green' ? css.mHallRoof : css.mSlate
    return alongX
      ? <g className={cls}><polygon points={poly([P(x0, z0, h), P(x1, z0, h), r2, r1])} className={css.mRoofBack} /><polygon points={poly([P(x1, z0, h), P(x1, z1, h), r2])} className={css.mRoofSide} /><polygon points={poly([P(x0, z1, h), P(x1, z1, h), r2, r1])} className={css.mRoofFront} /><polyline points={poly([r1, r2])} className={css.mRidge} /></g>
      : <g className={cls}><polygon points={poly([P(x0, z0, h), P(x0, z1, h), r2, r1])} className={css.mRoofBack} /><polygon points={poly([P(x1, z0, h), P(x1, z1, h), r2, r1])} className={css.mRoofFront} /><polygon points={poly([P(x0, z1, h), P(x1, z1, h), r2])} className={css.mRoofSide} /><polyline points={poly([r1, r2])} className={css.mRidge} /></g>
  }
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2
  return (
    <g>
      <polygon points={flatRect(b, h)} className={css.mFlat} />
      <polygon points={flatRect({x0: x0 + 0.5, x1: x1 - 0.5, z0: z0 + 0.5, z1: z1 - 0.5}, h)} className={css.mParapet} />
      {b.top === 'tank' && <g><ellipse cx={project(cx, cz, h + 1.1).x} cy={project(cx, cz, h + 1.1).y} rx={0.9} ry={0.45} className={css.mTank} /><polygon points={poly([P(cx - 0.9, cz, h), P(cx + 0.9, cz, h), P(cx + 0.9, cz, h + 1.1), P(cx - 0.9, cz, h + 1.1)])} className={css.mTank} /></g>}
      {b.top === 'dish' && <ellipse cx={project(cx + 1, cz, h + 0.7).x} cy={project(cx + 1, cz, h + 0.7).y} rx={0.8} ry={0.55} className={css.mDish} />}
      {b.top === 'aerial' && <path d={`M${P(cx, cz, h)}L${P(cx, cz, h + 2.4)}M${P(cx - 1, cz, h + 2)}L${P(cx + 1, cz, h + 2)}M${P(cx - 0.7, cz, h + 1.4)}L${P(cx + 0.7, cz, h + 1.4)}`} className={css.mAerial} />}
    </g>
  )
}

function TreeMark({t}: {t: Tree}) {
  const base = project(t.x, t.z), top = project(t.x, t.z, 1.1 + t.r * 0.7)
  return (
    <g>
      <ellipse cx={base.x + t.r * 0.35} cy={base.y} rx={t.r * 0.95} ry={t.r * 0.42} className={css.mShadow} />
      <line x1={base.x} y1={base.y} x2={top.x} y2={top.y} className={css.mTrunk} />
      <circle cx={top.x} cy={top.y} r={t.r} className={[css.mTree, css.mTreeDark, css.mTreeLight][t.v]} />
      <circle cx={top.x - t.r * 0.55} cy={top.y + t.r * 0.25} r={t.r * 0.62} className={[css.mTree, css.mTreeDark, css.mTreeLight][t.v]} />
      <circle cx={top.x - t.r * 0.3} cy={top.y - t.r * 0.35} r={t.r * 0.42} className={css.mTreeHi} />
    </g>
  )
}

/** the ground: its four stands round the pitch (or a running track between them), its masts, and the gate on the street.
 *  With a city profile the pitch lies the way the real one does (its long axis turned from the street's line), and a track
 *  ground gets its track; without one it lies across the street, as round 4 drew it. */
function Ground({a, accent}: {a: Atlas; accent: string}) {
  const {bowl: g} = a.ground, c = a.city, era = c?.ground ?? null
  const C = {x: (g.x0 + g.x1) / 2, z: (g.z0 + g.z1) / 2}
  const u0 = era && era.axis !== null && c ? relDir(relBearing(era.axis, c.approach)) : {x: 1, z: 0}
  const u = u0, v = {x: -u.z, z: u.x}
  const track = era?.shape === 'track', d = 7, L0 = track ? 30 : 27, W0 = track ? 18 : 16
  const hz = Math.abs(u.z) * (L0 + d) + Math.abs(v.z) * (W0 + d), k = Math.min(1, ((g.z1 - g.z0) / 2) / hz), L = L0 * k, W = W0 * k, D = d * k
  const at = (lx: number, lz: number) => ({x: C.x + u.x * lx + v.x * lz, z: C.z + u.z * lx + v.z * lz})
  const quad = (x0: number, x1: number, z0: number, z1: number) => [at(x0, z0), at(x1, z0), at(x1, z1), at(x0, z1)]
  const up = (pts: {x: number; z: number}[], h: number) => poly(pts.map(p => P(p.x, p.z, h)))
  /** a stand: its outer face (the one turned to the viewer), its rows on top */
  const stand = (pts: {x: number; z: number}[], h: number, key: string) => {
    const cz = pts.reduce((s, p) => s + p.z, 0) / 4, faces = pts.map((p, i) => [p, pts[(i + 1) % 4]!] as const).filter(([p, q]) => (p.z + q.z) / 2 > cz + 0.5)
    return <g key={key}>{faces.map(([p, q], i) => <polygon key={i} points={poly([P(p.x, p.z), P(q.x, q.z), P(q.x, q.z, h), P(p.x, p.z, h)])} className={css.mStandFace} />)}<polygon points={up(pts, h)} className={css.mSeats} style={{fill: accent}} /></g>
  }
  const stands = [
    {key: 'a', pts: quad(-L - D, L + D, -W - D, -W), h: 7, n: {x: -v.x, z: -v.z}},
    {key: 'b', pts: quad(-L - D, L + D, W, W + D), h: 5, n: v},
    {key: 'c', pts: quad(-L - D, -L, -W, W), h: 5.5, n: {x: -u.x, z: -u.z}},
    {key: 'd', pts: quad(L, L + D, -W, W), h: 5.5, n: u},
  ]
  const masts = [at(-L - D, -W - D), at(L + D, -W - D), at(-L - D, W + D), at(L + D, W + D)].sort((p, q) => p.z - q.z)
  const mast = (m: {x: number; z: number}, i: number) => { const b0 = project(m.x, m.z), t0 = project(m.x, m.z, 16); return <g key={i}><line x1={b0.x} y1={b0.y} x2={t0.x} y2={t0.y} className={css.mMast} /><rect x={t0.x - 2.2} y={t0.y - 1.4} width={4.4} height={2.8} rx={0.4} className={css.mFlood} /></g> }
  const pitchPts = quad(-L * (track ? 0.78 : 1), L * (track ? 0.78 : 1), -W * (track ? 0.72 : 1), W * (track ? 0.72 : 1))
  const sorted = [...stands].sort((p, q) => (p.pts.reduce((s, x) => s + x.z, 0)) - (q.pts.reduce((s, x) => s + x.z, 0)))
  const back = sorted.slice(0, 2), front = sorted.slice(2)
  return (
    <g>
      {masts.slice(0, 2).map(mast)}
      {back.map(st => stand(st.pts, st.h, st.key))}
      <polygon points={up(quad(-L, L, -W, W), 0)} className={track ? css.mTrack : css.mPitch} />
      <polygon points={up(pitchPts, 0)} className={css.mPitch} />
      <path d={`M${P(at(0, -W * 0.7).x, at(0, -W * 0.7).z)}L${P(at(0, W * 0.7).x, at(0, W * 0.7).z)}`} className={css.mLines} />
      {front.map(st => stand(st.pts, st.h, st.key))}
      <polygon points={poly([P(-3, g.z1), P(3, g.z1), P(3, g.z1, 3.2), P(-3, g.z1, 3.2)])} className={css.mGate} style={{fill: accent}} />
      {masts.slice(2).map((m, i) => mast(m, i + 2))}
    </g>
  )
}

/** where the ground's named stands stand on the drawing: the stand whose face is turned most toward the real side */
export function standSpots(a: Atlas): {id: string; x: number; z: number}[] {
  const c = a.city, era = c?.ground; if (!c || !era) return []
  const g = a.ground.bowl, C = {x: (g.x0 + g.x1) / 2, z: (g.z0 + g.z1) / 2}, SIDE = {n: 0, e: 90, s: 180, w: 270} as const
  return era.stands.flatMap(st => { if (!st.side || (st.years && ((st.years.from ?? -1e9) > a.year || (st.years.to ?? 1e9) < a.year))) return []
    const dir = relDir(relBearing(SIDE[st.side], c.approach)); return [{id: st.id, x: C.x + dir.x * 22, z: C.z + dir.z * 17}] })
}

function Pitch({r}: {r: Rect}) {
  const w = r.x1 - r.x0, n = 8
  return (
    <g>
      <polygon points={flatRect(r)} className={css.mPitch} />
      {Array.from({length: n}, (_, i) => i % 2 ? <polygon key={i} points={flatRect({x0: r.x0 + w * i / n, x1: r.x0 + w * (i + 1) / n, z0: r.z0, z1: r.z1})} className={css.mStripe} /> : null)}
      <path d={`M${P(r.x0 + 0.6, r.z0 + 0.6)}L${P(r.x1 - 0.6, r.z0 + 0.6)}L${P(r.x1 - 0.6, r.z1 - 0.6)}L${P(r.x0 + 0.6, r.z1 - 0.6)}ZM${P((r.x0 + r.x1) / 2, r.z0 + 0.6)}L${P((r.x0 + r.x1) / 2, r.z1 - 0.6)}`} className={css.mLines} />
    </g>
  )
}

/** the main street's lanes and zebras, the side streets' centre lines */
function Roads({a}: {a: Atlas}) {
  const [main, ...sides] = a.roads
  return (
    <g>
      {a.walks.map((r, i) => <polygon key={`w${i}`} points={flatRect(r)} className={css.mPave} />)}
      {a.roads.map((r, i) => <polygon key={`r${i}`} points={flatRect(r)} className={css.mRoad} />)}
      {main && <line x1={0} y1={main.z0 * 0.82} x2={0} y2={main.z1 * 0.82} className={css.mLane} />}
      {sides.map((r, i) => <line key={i} x1={project(r.x0, 0).x} y1={project(0, (r.z0 + r.z1) / 2).y} x2={project(r.x1, 0).x} y2={project(0, (r.z0 + r.z1) / 2).y} className={css.mLane} />)}
      {a.crossings.flatMap(c => [c + a.sideW / 2 + 1.6, c - a.sideW / 2 - 1.6]).map((z, k) => <path key={k} d={Array.from({length: 7}, (_, i) => { const x = -a.half + 0.9 + i * 2; return `M${P(x, z - 1.2)}L${P(x + 1, z - 1.2)}L${P(x + 1, z + 1.2)}L${P(x, z + 1.2)}Z` }).join('')} className={css.mZebra} />)}
    </g>
  )
}

/** a car parked at the kerb: a squarer one before the mid nineties, a rounder one after */
function CarMark({c, boxy}: {c: Atlas['cars'][number]; boxy: boolean}) {
  const L = 2.1, W = 0.95, r = c.along === 'z' ? {x0: c.x - W, x1: c.x + W, z0: c.z - L, z1: c.z + L} : {x0: c.x - L, x1: c.x + L, z0: c.z - W, z1: c.z + W}
  const body = [css.mCar0, css.mCar1, css.mCar2, css.mCar3, css.mCar4, css.mCar5][c.v]
  return <g className={body} data-boxy={boxy}><polygon points={poly([P(r.x0, r.z1), P(r.x1, r.z1), P(r.x1, r.z1, 1.1), P(r.x0, r.z1, 1.1)])} className={css.mCarSide} /><polygon points={flatRect(r, 1.1)} className={css.mCarTop} /><polygon points={flatRect(c.along === 'z' ? {...r, x0: r.x0 + 0.25, x1: r.x1 - 0.25, z0: c.z - 0.6, z1: c.z + 0.9} : {...r, z0: r.z0 + 0.25, z1: r.z1 - 0.25, x0: c.x - 0.6, x1: c.x + 0.9}, 1.12)} className={css.mCarGlass} /></g>
}

export const MapWorld = memo(function MapWorld({a, accent, beat = null}: {a: Atlas; accent: string; /** the landmark the story points at now */ beat?: string | null}) {
  const pg = a.page, tw = a.town, b = a.bounds
  const items: {z: number; el: ReactElement}[] = []
  a.buildings.forEach((bl, i) => items.push({z: bl.z1, el: <Box key={`b${i}`} b={bl} far={bl.kind === 'far'} />}))
  a.trees.forEach((t, i) => items.push({z: t.z, el: <TreeMark key={`t${i}`} t={t} />}))
  a.cars.forEach((c, i) => items.push({z: c.z + 2, el: <CarMark key={`c${i}`} c={c} boxy={a.kit.car === 'car-boxy'} />}))
  for (const l of a.landmarks) {
    if (l.kind === 'bus') { const r = {x0: l.x - 0.8, x1: l.x + 0.8, z0: l.z - 1.7, z1: l.z + 1.7}; items.push({z: r.z1, el: <g key={l.id} className={a.kit.shelter === 'shelter-glass' ? css.mShelterGlass : css.mShelter}><polygon points={poly([P(r.x0, r.z1), P(r.x1, r.z1), P(r.x1, r.z1, 2.4), P(r.x0, r.z1, 2.4)])} className={css.mShelterBack} /><polygon points={flatRect(r, 2.4)} className={css.mShelterRoof} /></g>}) }
    if (l.kind === 'phone') { const r = {x0: l.x - 0.5, x1: l.x + 0.5, z0: l.z - 0.5, z1: l.z + 0.5}; items.push({z: r.z1, el: <g key={l.id}><polygon points={poly([P(r.x1, r.z1), P(r.x1, r.z0), P(r.x1, r.z0, 2.5), P(r.x1, r.z1, 2.5)])} className={css.mShade} /><polygon points={poly([P(r.x0, r.z1), P(r.x1, r.z1), P(r.x1, r.z1, 2.5), P(r.x0, r.z1, 2.5)])} className={css.mPhone} /><polygon points={flatRect(r, 2.5)} className={css.mPhone} /></g>}) }
  }
  for (const l of a.city?.landmarks ?? []) items.push({z: l.z, el: <CityLandmark key={`l-${l.id}`} l={l} beat={l.id === beat} />})
  items.sort((p, q) => p.z - q.z)
  const kiosk = a.buildings.find(q => q.kind === 'kiosk')
  const home = a.buildings.find(q => q.kind === 'home')
  return (
    <g className={css.mInk}>
      <defs>
        <pattern id="lgMapHatch" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><line x1="0" y1="0" x2="0" y2="3" className={css.mHatch} /></pattern>
      </defs>
      {/* the paper, the town's green, and the district inked round */}
      <rect x={pg.x0 - 400} y={pg.z0 * 0.82 - 400} width={pg.x1 - pg.x0 + 800} height={(pg.z1 - pg.z0) * 0.82 + 800} className={css.mPaper} />
      <CityUnder a={a} />
      <rect x={tw.x0} y={tw.z0 * 0.82} width={tw.x1 - tw.x0} height={(tw.z1 - tw.z0) * 0.82} rx={14} className={css.mGrass} />
      <rect x={tw.x0} y={tw.z0 * 0.82} width={tw.x1 - tw.x0} height={(tw.z1 - tw.z0) * 0.82} rx={14} fill="url(#lgMapHatch)" />
      <rect x={b.x0 - 4} y={b.z0 * 0.82 - 4} width={b.x1 - b.x0 + 8} height={(b.z1 - b.z0) * 0.82 + 8} rx={10} className={css.mDistrict} />
      {a.green.map((g, i) => <polygon key={i} points={flatRect(g)} className={css.mMeadow} />)}
      <CityWater a={a} />
      <Roads a={a} />
      {a.yard && <g><polygon points={flatRect(a.yard)} className={css.mYard} /><path d={`M${P(a.yard.x0 + 3, a.yard.z0 + 3)}L${P(a.yard.x1 - 3, a.yard.z0 + 3)}L${P(a.yard.x1 - 3, a.yard.z1 - 3)}L${P(a.yard.x0 + 3, a.yard.z1 - 3)}Z`} className={css.mLines} /></g>}
      {a.court && <g><polygon points={flatRect(a.court)} className={css.mCourt} /><path d={`M${P(a.court.x0 + 2, a.court.z0 + 2)}L${P(a.court.x1 - 2, a.court.z0 + 2)}L${P(a.court.x1 - 2, a.court.z1 - 2)}L${P(a.court.x0 + 2, a.court.z1 - 2)}ZM${P((a.court.x0 + a.court.x1) / 2, a.court.z0 + 2)}L${P((a.court.x0 + a.court.x1) / 2, a.court.z1 - 2)}`} className={css.mLines} /></g>}
      <Pitch r={a.pitch} />
      <Ground a={a} accent={accent} />
      {items.map(x => x.el)}
      {/* the kiosk's awning and the front door of home, in the club's colour */}
      {kiosk && <path d={Array.from({length: 4}, (_, i) => { const x = kiosk.x0 + (kiosk.x1 - kiosk.x0) * i / 4, x2 = kiosk.x0 + (kiosk.x1 - kiosk.x0) * (i + 1) / 4; return i % 2 ? '' : `M${P(x, kiosk.z1 + 0.9, kiosk.h - 0.4)}L${P(x2, kiosk.z1 + 0.9, kiosk.h - 0.4)}L${P(x2, kiosk.z1, kiosk.h)}L${P(x, kiosk.z1, kiosk.h)}Z` }).join('')} style={{fill: accent}} className={css.mAwning} />}
      {home && (() => { const zc = (home.z0 + home.z1) / 2; return <polygon points={poly([P(home.x1, zc - 0.7), P(home.x1, zc + 0.7), P(home.x1, zc + 0.7, 2.2), P(home.x1, zc - 0.7, 2.2)])} style={{fill: accent}} className={css.mDoor} /> })()}
    </g>
  )
})
