'use client'
/** LIFE · the district map — the hall standing up off the paper beside the ground (`lib/life/hood/map/hallArt.ts`). Map tokens and the club's accent only. */
import {memo} from 'react'
import type {HallArt} from '@/lib/life/hood/map/hallArt'
import css from './map.module.css'

const PAINT: Record<HallArt['walls'][number]['is'], string> = {green: css.hGreen!, greenDark: css.hGreenDark!, white: css.gWall!, shade: css.gWallShade!, pane: css.hPane!, red: css.hRed!, sign: css.hSign!, frame: css.hFrame!, bill: css.hBill!, slate: css.gRoof!}
const Ball = ({x, y, r}: {x: number; y: number; r: number}) => <><circle cx={x} cy={y} r={r} className={css.hBall} strokeWidth={r * .13} /><path strokeWidth={r * .1} d={`M${x - r} ${y}H${x + r}M${x} ${y - r}V${y + r}M${x - r * .72} ${y - r * .7}Q${x} ${y} ${x - r * .72} ${y + r * .7}M${x + r * .72} ${y - r * .7}Q${x} ${y} ${x + r * .72} ${y + r * .7}`} className={css.hSeam} /></>
export const MapHall = memo(function MapHall({g, k, accent}: {g: HallArt; k: number; accent: string}) {
  return <g className={css.hall} data-life="map-hall" pointerEvents="none" transform={k === 1 ? undefined : `translate(${g.c.x} ${g.c.y}) scale(${k}) translate(${-g.c.x} ${-g.c.y})`} style={{'--club': accent} as React.CSSProperties}>
    <path d={g.shadow} className={css.tShadow} />
    <path d={g.roof[0]} className={css.hRoof} /><path d={g.roof[1]} className={css.hRoofLit} /><path d={g.ribs} className={css.hRibs} />
    {g.walls.map((w, i) => <path key={i} d={w.d} className={PAINT[w.is]} />)}
    <path d={g.outline} className={css.hRim} /><path d={g.ridge} className={css.hRidge} />
    <ellipse cx={g.mark.x + 1.4} cy={g.mark.y + 1.6} rx={g.mark.r} ry={g.mark.r} className={css.tShadow} />
    <Ball {...g.mark} /><Ball {...g.ball} />
    <path d={`M${g.ball.x + g.ball.r + 1} ${g.ball.y - 1.2}h5.4M${g.ball.x + g.ball.r + 1} ${g.ball.y + 1.2}h3.6`} className={css.hWords} />
  </g>
})
