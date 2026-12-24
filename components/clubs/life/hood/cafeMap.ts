import {geoConicConformal, geoPath} from 'd3-geo'
import {feature, mesh} from 'topojson-client'
import type {GeometryCollection, Topology} from 'topojson-specification'
import world from 'world-atlas/countries-110m.json'

/** Away Days' own geometry (Natural Earth, `world-atlas`) as the café's flat board: fetched only when the board is opened. */
const topo = world as unknown as Topology<{countries: GeometryCollection; land: GeometryCollection}>
export type MapView = {w: number; h: number; land: string; borders: string; at: (lat: number, lng: number) => {x: number; y: number} | null; back: (x: number, y: number) => {lat: number; lng: number} | null}
/** the corners every board of ours has to hold: the western isles, the far north's towns, the eastern sea */
const HOLD = {type: 'MultiPoint' as const, coordinates: [[-10, 38], [-8, 57], [18, 64], [40, 57], [43, 41], [35.5, 31], [10, 34]]}
export function drawMap(w: number, h: number): MapView {
  const p = geoConicConformal().rotate([-15, 0]).parallels([36, 62]).fitExtent([[14, 14], [w - 14, h - 14]], HOLD).clipExtent([[-4, -4], [w + 4, h + 4]]), g = geoPath(p).digits(1)
  return {w, h, land: g(feature(topo, topo.objects.land)) ?? '', borders: g(mesh(topo, topo.objects.countries, (a, b) => a !== b)) ?? '',
    at: (lat, lng) => { const q = p([lng, lat]); return q ? {x: q[0], y: q[1]} : null }, back: (x, y) => { const q = p.invert?.([x, y]); return q ? {lat: q[1], lng: q[0]} : null}}
}
