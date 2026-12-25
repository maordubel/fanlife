'use client'
/** LIFE · the district map — the places he knows, standing up off the paper (`lib/life/hood/map/placeArt.ts`). Map tokens and the club's accent only. */
import {memo} from 'react'
import type {PlaceArt} from '@/lib/life/hood/map/placeArt'
import css from './map.module.css'

const ink = (t: string) => t === 'none' ? 'none' : t === 'club' ? 'var(--club)' : `var(--life-map-${t})`
export const MapPlaces = memo(function MapPlaces({list, k, accent}: {list: readonly PlaceArt[]; k: number; accent: string}) {
  return <g className={css.places} data-life="map-places" pointerEvents="none" style={{'--club': accent} as React.CSSProperties}>{list.map(g =>
    <g key={g.id} data-place={g.id} transform={k === 1 ? undefined : `translate(${g.c.x} ${g.c.y}) scale(${k}) translate(${-g.c.x} ${-g.c.y})`}>
      <path d={g.shadow} className={css.tShadow} />{g.pieces.map((p, i) => <path key={i} d={p.d} fill={ink(p.f)} style={p.s ? {stroke: ink(p.s), strokeWidth: p.w} : undefined} />)}
    </g>)}</g>
})
