/** LIFE · the city — Panathinaikos: Leoforos on Alexandras Avenue in Ampelokipoi, east of Lycabettus, the Acropolis beyond it. */
import type {CityProfile} from './types'
import {osm, pack, wiki} from './src'

export const PANATHINAIKOS: CityProfile = {
  club: 'panathinaikos', city: 'athens', district: 'ampelokipoi',
  // Ampelokipoi's own streets east of the ground; from them the ground lies west, Lycabettus and the Acropolis behind it
  home: {id: 'ampelokipoi', at: [37.9873, 23.7610], basis: 'design', confidence: 2, sources: [wiki('Ampelokipoi,_Athens'), osm]},
  grounds: [
    {id: 'leoforos', at: [37.98722, 23.75417], axis: null, shape: 'box', confidence: 3, sources: [wiki('Leoforos_Alexandras_Stadium'), pack('panathinaikos')],
      stands: [{id: 'gate-13', side: null, confidence: 3, sources: [wiki('Leoforos_Alexandras_Stadium'), pack('panathinaikos')]}]},
  ],
  water: [],
  features: [
    {kind: 'hill', id: 'lycabettus', at: [37.9819, 23.7433], size: 0.8, confidence: 3, sources: [wiki('Mount_Lycabettus')]},
    {kind: 'hill', id: 'hymettus', at: [37.9600, 23.8100], size: 3, confidence: 3, sources: [wiki('Hymettus')]},
    {kind: 'park', id: 'pedion-areos', at: [37.9950, 23.7330], size: 0.7, confidence: 3, sources: [wiki('Pedion_tou_Areos')]},
  ],
  landmarks: [
    {id: 'lycabettus', glyph: 'chapelHill', at: [37.9819, 23.7433], height: 277, horizon: true, lit: true, looks: [{state: 'standing'}], confidence: 3, sources: [wiki('Mount_Lycabettus')]},
    {id: 'acropolis', hero: true, glyph: 'acropolis', at: [37.9715, 23.7257], height: 150, horizon: true, lit: true, looks: [{state: 'standing'}], confidence: 3, sources: [wiki('Acropolis_of_Athens')]},
    {id: 'athens-tower', glyph: 'tower', at: [37.9895, 23.7617], height: 103, horizon: true, lit: true, looks: [{to: 1969, state: 'gone'}, {from: 1970, to: 1970, state: 'rising'}, {from: 1971, state: 'standing'}], confidence: 3, sources: [wiki('Athens_Tower_Complex')]},
    {id: 'hymettus', glyph: 'mountain', at: [37.9600, 23.8100], height: 1026, horizon: true, looks: [{state: 'standing'}], confidence: 3, sources: [wiki('Hymettus')]},
  ],
  sound: {bed: null, calls: [{kind: 'bells'}]},
  streets: [{name: 'Ermou Street', where: 'the classic street\'s sign for Athens (lib/life/rush-render/city.ts STREET.ath); the hood\'s story names no street'}],
}
