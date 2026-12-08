/** LIFE · the city — Fenerbahçe: Şükrü Saracoğlu in Kadıköy, on the Asian shore; the old city's domes across the water. */
import type {CityProfile} from './types'
import {osm, wiki} from './src'

export const FENERBAHCE: CityProfile = {
  club: 'fenerbahce', city: 'istanbul', district: 'kadikoy',
  // Göztepe, east-south-east; from it the ground lies west-north-west, the water and the old city beyond it
  home: {id: 'goztepe', at: [40.9780, 29.0620], basis: 'design', confidence: 2, sources: [wiki('Göztepe,_Kadıköy'), osm]},
  grounds: [
    {id: 'fenerbahce-stadium', to: 1997, at: [40.9876, 29.0369], axis: null, shape: 'box', stands: [], confidence: 2, sources: [wiki('Şükrü_Saracoğlu_Stadium')]},
    {id: 'sukru-saracoglu', from: 1998, at: [40.9876, 29.0369], axis: null, shape: 'box', stands: [], confidence: 3, sources: [wiki('Şükrü_Saracoğlu_Stadium')]},
  ],
  water: [{kind: 'sea', id: 'marmara', toward: 265, shore: 1.2, confidence: 2, sources: [wiki('Kadıköy'), osm]}],
  features: [{kind: 'port', id: 'kadikoy-pier', at: [40.9925, 29.0220], confidence: 3, sources: [wiki('Kadıköy')]}],
  landmarks: [
    {id: 'historic-peninsula', hero: true, glyph: 'mosque', at: [41.0054, 28.9768], height: 64, horizon: true, lit: true, looks: [{state: 'standing'}], confidence: 3, sources: [wiki('Sultan_Ahmed_Mosque'), wiki('Hagia_Sophia')]},
    {id: 'haydarpasa', glyph: 'palace', at: [40.9966, 29.0190], height: 30, horizon: true, looks: [{state: 'standing'}], confidence: 3, sources: [wiki('Haydarpaşa_railway_station')]},
    {id: 'maidens-tower', glyph: 'lighthouse', at: [41.0211, 29.0041], height: 23, horizon: true, lit: true, looks: [{state: 'standing'}], confidence: 3, sources: [wiki("Maiden's_Tower")]},
    {id: 'bosphorus-bridge', glyph: 'suspension', at: [41.0455, 29.0340], height: 165, horizon: true, lit: true, looks: [{to: 1970, state: 'gone'}, {from: 1971, to: 1972, state: 'rising'}, {from: 1973, state: 'standing'}], confidence: 3, sources: [wiki('Bosphorus_Bridge')]},
    {id: 'kadikoy-ferries', glyph: 'ferry', at: [40.9925, 29.0220], height: 20, horizon: true, lit: true, looks: [{state: 'standing'}], confidence: 3, sources: [wiki('Kadıköy')]},
  ],
  sound: {bed: 'sea', calls: [{kind: 'horn'}, {kind: 'gulls'}, {kind: 'tram', from: 2003}]},
  streets: [],
}
