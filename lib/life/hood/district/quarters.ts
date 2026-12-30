/**
 * LIFE · the city — ATHENS' QUARTERS (owner, 23.12.2026: "expand the Athens map … the centre, Kypseli, Exarchia, Nea
 * Filadelfeia, and Piraeus; AEK and Olympiacos will need it anyway"). One city, one map: every quarter is a real district
 * of its own (build.ts, real scale, its own file, never loaded with another: a phone holds one quarter at a time), and all
 * of them share one origin, so they stand where they stand on the map of Athens. Ampelokipoi to Leoforos is Panathinaikos'
 * own district (public/life/city/panathinaikos.json). Between them runs the city's own transport. Pure data.
 */
export type LatLon = readonly [number, number]
export type QuarterId = 'exarchia' | 'kentro' | 'kypseli' | 'nea-filadelfeia' | 'piraeus'
export type AthensId = QuarterId | 'ampelokipoi'
export type Quarter = {
  id: QuarterId
  /** its places, in the order its walk passes them; the walk between them follows the real streets */
  walk: readonly {id: string; at: LatLon}[]
  /** the station he comes up from */ station: {id: string; line: 1 | 2 | 3; at: LatLon}
  /** its usual houses, storeys from and to, where the map gives none and no mapped neighbour tells */ storeys: readonly [number, number]
  /** its old town, a ring on the map, with its own lower houses */ old?: {ring: readonly LatLon[]; storeys: readonly [number, number]}
  /** a club's ground stands here (the real one, by the map) */ ground?: {club: 'aek-athens' | 'olympiacos'; at: LatLon; /** the years with no ground there, first and last */ gone?: readonly [number, number]}
}

export const QUARTERS: readonly Quarter[] = [
  {id: 'exarchia', storeys: [5, 7], station: {id: 'omonia', line: 1, at: [37.9841, 23.7281]}, walk: [
    {id: 'omonia', at: [37.9841, 23.7284]}, {id: 'polytechnio', at: [37.9875, 23.7302]}, {id: 'exarchia-square', at: [37.9868, 23.7347]},
    {id: 'strefi', at: [37.9880, 23.7372]}, {id: 'pedion-areos', at: [37.9915, 23.7372]}]},
  {id: 'kentro', storeys: [5, 8], old: {storeys: [2, 3], ring: [
    [37.9812, 23.7205], [37.9797, 23.7258], [37.9770, 23.7262], [37.9764, 23.7300], [37.9742, 23.7325], [37.9700, 23.7318], [37.9700, 23.7215], [37.9768, 23.7190]]}, station: {id: 'monastiraki', line: 1, at: [37.9761, 23.7256]}, walk: [
    {id: 'thiseio', at: [37.9777, 23.7200]}, {id: 'monastiraki', at: [37.9767, 23.7261]}, {id: 'syntagma', at: [37.9757, 23.7340]},
    {id: 'propylaia', at: [37.9802, 23.7331]}, {id: 'omonia', at: [37.9840, 23.7287]}]},
  {id: 'kypseli', storeys: [5, 7], station: {id: 'victoria', line: 1, at: [37.9931, 23.7303]}, walk: [
    {id: 'victoria', at: [37.9931, 23.7303]}, {id: 'agios-georgios', at: [37.9977, 23.7356]}, {id: 'fokionos-negri', at: [38.0006, 23.7348]},
    {id: 'kypseli-market', at: [38.0012, 23.7377]}, {id: 'kypseli-square', at: [38.0027, 23.7415]}, {id: 'upper-kypseli', at: [38.00466, 23.74358]}]},
  {id: 'nea-filadelfeia', storeys: [3, 5], station: {id: 'perissos', line: 1, at: [38.0328, 23.7447]}, ground: {club: 'aek-athens', at: [38.0372, 23.7416], gone: [2004, 2021]}, walk: [
    {id: 'perissos', at: [38.0328, 23.7447]}, {id: 'aek-ground', at: [38.0363, 23.7401]}, {id: 'grove', at: [38.0412, 23.7440]}]},
  {id: 'piraeus', storeys: [4, 7], station: {id: 'piraeus-station', line: 1, at: [37.9481, 23.6432]}, ground: {club: 'olympiacos', at: [37.94611, 23.66444]}, walk: [
    {id: 'piraeus-station', at: [37.9482, 23.6424]}, {id: 'port', at: [37.9443, 23.6446]}, {id: 'municipal-theatre', at: [37.9430, 23.6470]},
    {id: 'pasalimani', at: [37.9390, 23.6482]}, {id: 'lambraki', at: [37.9470, 23.6552]}, {id: 'karaiskakis', at: [37.9451, 23.6640]}]},
]
/** Panathinaikos' district on the same map, and its own station (Line 3) */
export const AMPELOKIPOI = {id: 'ampelokipoi' as const, station: {id: 'ampelokipoi-station', line: 3 as const, at: [37.9870, 23.7570] as LatLon}}

export const quarterFile = (id: QuarterId): string => `/life/city/athens/${id}.json`
