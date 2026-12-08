/** LIFE · the city — Al Ahly: Cairo International Stadium in Nasr City; the Citadel, the Nile, the Cairo Tower and the pyramids west. */
import type {CityProfile} from './types'
import {osm, wiki} from './src'

export const AL_AHLY: CityProfile = {
  club: 'al-ahly', city: 'cairo', district: 'nasr-city',
  // Heliopolis, north-east; from it the ground lies south-west, the old city and the river beyond it
  home: {id: 'heliopolis', at: [30.0910, 31.3220], basis: 'design', confidence: 2, sources: [wiki('Heliopolis_(Cairo_suburb)'), osm]},
  grounds: [{id: 'cairo-international', from: 1960, at: [30.0690, 31.3121], axis: null, shape: 'track', stands: [], confidence: 3, sources: [wiki('Cairo_International_Stadium')]}],
  water: [{kind: 'river', id: 'nile', through: [30.0460, 31.2300], course: 0, width: 400, confidence: 3, sources: [wiki('Nile'), osm]}],
  features: [{kind: 'hill', id: 'mokattam', at: [30.0200, 31.2900], size: 4, confidence: 3, sources: [wiki('Mokattam')]}],
  landmarks: [
    {id: 'cairo-citadel', hero: true, glyph: 'mosque', at: [30.0287, 31.2599], height: 80, horizon: true, lit: true, looks: [{state: 'standing'}], confidence: 3, sources: [wiki('Cairo_Citadel'), wiki('Mosque_of_Muhammad_Ali')]},
    {id: 'cairo-tower', glyph: 'tvtower', at: [30.0459, 31.2243], height: 187, horizon: true, lit: true, looks: [{to: 1960, state: 'gone'}, {from: 1961, state: 'standing'}], confidence: 3, sources: [wiki('Cairo_Tower')]},
    {id: 'giza-pyramids', glyph: 'pyramids', at: [29.9792, 31.1342], height: 139, horizon: true, looks: [{state: 'standing'}], confidence: 3, sources: [wiki('Giza_pyramid_complex')]},
    {id: 'mokattam', glyph: 'mountain', at: [30.0200, 31.2900], height: 200, horizon: true, looks: [{state: 'standing'}], confidence: 3, sources: [wiki('Mokattam')]},
  ],
  sound: {bed: null, calls: [{kind: 'tram', to: 2014}]},
  streets: [],
}
