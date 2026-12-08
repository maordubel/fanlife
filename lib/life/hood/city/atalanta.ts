/** LIFE · the city — Atalanta: the stadium below Bergamo's upper town; the Venetian walls and the Campanone on the hill. */
import type {CityProfile} from './types'
import {osm, wiki} from './src'

export const ATALANTA: CityProfile = {
  club: 'atalanta', city: 'bergamo', district: 'borgo-santa-caterina',
  // Valtesse, north-east of the ground; from it the ground lies south-west, the upper town on its hill beyond it
  home: {id: 'valtesse', at: [45.7150, 9.6900], basis: 'design', confidence: 2, sources: [wiki('Bergamo'), osm]},
  grounds: [
    {id: 'atleti-azzurri', to: 2018, at: [45.7089, 9.6809], axis: null, shape: 'box', stands: [{id: 'curva-nord', side: 'n', confidence: 2, sources: [wiki('Gewiss_Stadium')]}], confidence: 3, sources: [wiki('Gewiss_Stadium')]},
    {id: 'gewiss', from: 2019, at: [45.7089, 9.6809], axis: null, shape: 'box', stands: [{id: 'curva-nord', side: 'n', confidence: 2, sources: [wiki('Gewiss_Stadium')]}], confidence: 3, sources: [wiki('Gewiss_Stadium')]},
  ],
  water: [],
  features: [
    {kind: 'hill', id: 'citta-alta-hill', at: [45.7037, 9.6625], size: 1, confidence: 3, sources: [wiki('Città_Alta')]},
    {kind: 'hill', id: 'orobie', at: [45.8000, 9.7000], size: 8, confidence: 2, sources: [wiki('Bergamo_Alps')]},
  ],
  landmarks: [
    {id: 'citta-alta', hero: true, glyph: 'walledTown', at: [45.7037, 9.6625], height: 120, horizon: true, lit: true, looks: [{state: 'standing'}], confidence: 3, sources: [wiki('Città_Alta'), wiki('Venetian_Works_of_Defence_between_the_16th_and_17th_Centuries')]},
    {id: 'campanone', glyph: 'belltower', at: [45.7036, 9.6623], height: 52, horizon: true, lit: true, looks: [{state: 'standing'}], confidence: 3, sources: [wiki('Bergamo')]},
    {id: 'orobie', glyph: 'mountain', at: [45.8000, 9.7000], height: 1200, horizon: true, looks: [{state: 'standing'}], confidence: 2, sources: [wiki('Bergamo_Alps')]},
  ],
  sound: {bed: null, calls: [{kind: 'bells'}]},
  streets: [],
}
