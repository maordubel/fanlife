/** LIFE · the city — Partizan: the stadium in Humska, between Topčider and the old town; Kalemegdan over the rivers to the north. */
import type {CityProfile} from './types'
import {osm, wiki} from './src'

export const PARTIZAN_BELGRADE: CityProfile = {
  club: 'partizan-belgrade', city: 'belgrade', district: 'savski-venac',
  // Banjica, the blocks to the south; from them the ground lies north-north-west, the fortress over the rivers beyond it
  home: {id: 'banjica', at: [44.7650, 20.4750], basis: 'design', confidence: 2, sources: [wiki('Banjica'), osm]},
  grounds: [
    {id: 'partizan-stadium', from: 1949, at: [44.7880, 20.4590], axis: 0, shape: 'track', confidence: 2, sources: [wiki('Partizan_Stadium'), wiki('FK_Partizan')],
      stands: [{id: 'jug', side: 's', confidence: 2, sources: [wiki('Grobari'), wiki('Partizan_Stadium')]}]},
  ],
  water: [
    {kind: 'river', id: 'sava', through: [44.8020, 20.4350], course: 30, width: 250, confidence: 3, sources: [wiki('Sava'), osm]},
    {kind: 'river', id: 'danube', through: [44.8320, 20.4450], course: 100, width: 500, confidence: 3, sources: [wiki('Danube'), osm]},
  ],
  features: [
    {kind: 'park', id: 'topcider', at: [44.7790, 20.4440], size: 0.8, confidence: 3, sources: [wiki('Topčider')]},
    {kind: 'hill', id: 'avala', at: [44.6955, 20.5155], size: 3, confidence: 3, sources: [wiki('Avala')]},
  ],
  landmarks: [
    {id: 'kalemegdan', hero: true, glyph: 'fortress', at: [44.8230, 20.4500], height: 60, horizon: true, lit: true, looks: [{state: 'standing'}], confidence: 3, sources: [wiki('Belgrade_Fortress')]},
    {id: 'avala-tower', glyph: 'tvtower', at: [44.6955, 20.5155], height: 205, horizon: true, lit: true,
      looks: [{to: 1964, state: 'gone'}, {from: 1965, to: 1998, state: 'standing'}, {from: 1999, to: 2005, state: 'ruin'}, {from: 2006, to: 2009, state: 'rising'}, {from: 2010, state: 'standing'}], confidence: 3, sources: [wiki('Avala_Tower')]},
    {id: 'st-sava', glyph: 'dome', at: [44.7981, 20.4686], height: 79, horizon: true, lit: true, looks: [{to: 2003, state: 'rising'}, {from: 2004, state: 'standing'}], confidence: 3, sources: [wiki('Church_of_Saint_Sava')]},
    {id: 'avala-hill', glyph: 'mountain', at: [44.6900, 20.5150], height: 511, horizon: true, looks: [{state: 'standing'}], confidence: 3, sources: [wiki('Avala')]},
  ],
  sound: {bed: null, calls: [{kind: 'tram'}, {kind: 'bells'}, {kind: 'horn'}]},
  streets: [],
}
