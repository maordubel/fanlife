'use client'
/**
 * LIFE · the district map — the club's ground, standing up off the paper round its grass (owner, 23.12.2026: the stadium
 * is the supporter's temple). Drawn from `lib/life/hood/map/cityArt.ts → groundArt`: its mapped outline and pitch, and what
 * stood there that year. Far out it is held at a size a thumb can find. Colours are map tokens and the club's accent.
 */
import {memo} from 'react'
import type {Band, GroundArt} from '@/lib/life/hood/map/cityArt'
import css from './map.module.css'

const ROOF = [css.tRoofTile, css.tRoofWarm, css.tRoofFlat, css.tRoofBlock]
/** the town's houses, far to near */
export const Houses = memo(function Houses({bands}: {bands: readonly Band[]}) {
  return <g className={css.town} data-close={!!bands[0]?.close}>{bands.map((b, i) => <g key={i}>
    <path d={b.shadow} className={css.tShadow} /><path d={b.lit} className={css.tLit} /><path d={b.shade} className={css.tShade} />
    {b.close && <path d={b.close.windows} className={css.tWindow} />}
    {b.roofs.map((r, k) => r && <path key={k} d={r} className={ROOF[k]} />)}
    {b.close && <><path d={b.close.slopeDark} className={css.tSlopeDark} /><path d={b.close.slopeLit} className={css.tSlopeLit} /><path d={b.close.ridge} className={css.tRidge} /><path d={b.close.parapet} className={css.tParapet} /><path d={b.close.panel} className={css.tPanel} /><path d={b.close.tank} className={css.tTankCase} /><path d={b.close.tank} className={css.tTank} /></>}
  </g>)}</g>
})
export const Trees = memo(function Trees({dots}: {dots: readonly {r: number; base: string; top: string}[]}) {
  return <g className={css.tTrees}>{dots.map(t => <path key={'b' + t.r} d={t.base} strokeWidth={t.r * 2} className={css.tTree} />)}{dots.map(t => <path key={'t' + t.r} d={t.top} strokeWidth={t.r * 1.1} className={css.tTreeHi} />)}</g>
})

export const MapGround = memo(function MapGround({g, accent, numbers, tonight = false, k = 1, tag = 1}: {g: GroundArt; accent: string; /** the numbers over its two gates (CLUB_GATES) */ numbers: {family?: string; ultras?: string} | null; /** there is a match on */ tonight?: boolean; /** the gates' numbers held to a sign's size when he is close */ tag?: number; /** drawn this much larger than the ground (far out) */ k?: number}) {
  const lamp = (m: GroundArt['masts'][number], i: number) => <g key={i}>
    <line x1={m.x0} y1={m.y0} x2={m.x1} y2={m.y1} className={css.gMast} />
    {tonight && <circle cx={m.x1} cy={m.y1} r={9} className={css.gGlow} />}
    <rect x={m.x1 - 4.2} y={m.y1 - 2.4} width={8.4} height={4.8} rx={0.8} className={css.gLamp} data-on={tonight} />
  </g>
  return (
    <g className={css.ground} data-life="map-ground" pointerEvents="none" transform={k === 1 ? undefined : `translate(${g.c.x} ${g.c.y}) scale(${k}) translate(${-g.c.x} ${-g.c.y})`} style={{'--club': accent} as React.CSSProperties}>
      <path d={g.plaza} className={css.gPlaza} />
      <path d={g.shadow} className={css.tShadow} />
      {g.masts.slice(0, 2).map(lamp)}
      {g.board && <path d={g.board} className={css.gBoard} />}
      <path d={g.rim} className={css.gRimBack} />
      {g.far.map((d, i) => <path key={i} d={d} className={i === 3 ? css.gRowClub : i % 2 ? css.gRowDark : css.gRow} />)}
      <path d={g.apron} className={css.gApron} />
      <path d={g.pitch} className={css.gGrass} /><path d={g.stripes} className={css.gStripe} /><path d={g.lines} className={css.gLines} /><path d={g.goals} className={css.gGoals} />
      {g.near.map((d, i) => <path key={i} d={d} className={i === 3 ? css.gRowClub : i % 2 ? css.gRowDark : css.gRow} />)}
      {tonight && [...g.far, ...g.near].map((d, i) => <path key={'p' + i} d={d} className={css.gFolk} data-ours={i % 2 === 0} />)}
      <path d={g.aisles} className={css.gAisles} />
      <path d={g.wall} className={css.gWall} /><path d={g.wallShade} className={css.gWallShade} /><path d={g.piers} className={css.gPiers} /><path d={g.band} className={css.gBand} />
      <path d={g.rim} className={css.gRim} />
      {g.roof && <path d={g.roof} className={css.gRoof} />}{g.roofEdge && <path d={g.roofEdge} className={css.gRoofEdge} />}
      {g.trusses.map((d, i) => <g key={i}><path d={d} className={css.gTrussCase} /><path d={d} className={css.gTruss} /></g>)}
      {g.masts.slice(2).map((m, i) => lamp(m, i + 2))}
      {numbers && g.gates.map(q => { const n = numbers[q.stand]; return n ? <g key={q.stand} transform={`translate(${q.x} ${q.y}) scale(${tag})`}><path d="M-5 0V-7.5A5 5 0 0 1 5 -7.5V0Z" className={css.gGate} /><text y={-3.4} textAnchor="middle" className={css.gGateNo}>{n}</text></g> : null })}
    </g>
  )
})
