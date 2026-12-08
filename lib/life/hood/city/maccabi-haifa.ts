/** LIFE · the city — Maccabi Haifa: Kiryat Eliezer by the bay until 2014, then Sammy Ofer on the southern edge; the Carmel above. */
import type {CityProfile} from './types'
import {osm, wiki} from './src'

export const MACCABI_HAIFA: CityProfile = {
  club: 'maccabi-haifa', city: 'haifa', district: 'kiryat-eliezer',
  // Hadar HaCarmel, on the mountain's slope over the downtown; the ground lies below it toward the sea
  home: {id: 'hadar', at: [32.8100, 34.9980], basis: 'design', confidence: 2, sources: [wiki('Hadar_HaCarmel'), osm]},
  grounds: [
    {id: 'kiryat-eliezer', to: 2013, at: [32.8180, 34.9810], axis: null, shape: 'track', stands: [], confidence: 1, sources: [wiki('Kiryat_Eliezer_Stadium'), osm]},
    {id: 'sammy-ofer', from: 2014, at: [32.7830, 34.9655], axis: null, shape: 'box', stands: [], confidence: 2, sources: [wiki('Sammy_Ofer_Stadium'), osm]},
  ],
  water: [{kind: 'sea', id: 'mediterranean', toward: 300, shore: 0.6, confidence: 2, sources: [wiki('Haifa'), osm]}],
  features: [
    {kind: 'port', id: 'haifa-port', at: [32.8200, 35.0000], confidence: 3, sources: [wiki('Port_of_Haifa')]},
    {kind: 'hill', id: 'carmel', at: [32.7950, 34.9900], size: 3, confidence: 3, sources: [wiki('Mount_Carmel')]},
  ],
  landmarks: [
    {id: 'bahai-shrine', hero: true, glyph: 'shrine', at: [32.8143, 34.9871], height: 40, horizon: true, lit: true, looks: [{from: 1953, state: 'standing'}], confidence: 3, sources: [wiki('Shrine_of_the_Báb')]},
    {id: 'stella-maris', glyph: 'lighthouse', at: [32.8270, 34.9705], height: 30, horizon: true, lit: true, looks: [{state: 'standing'}], confidence: 3, sources: [wiki('Stella_Maris_Monastery')]},
    {id: 'haifa-cranes', glyph: 'cranes', at: [32.8200, 35.0050], height: 60, horizon: true, lit: true, looks: [{state: 'standing'}], confidence: 2, sources: [wiki('Port_of_Haifa')]},
    {id: 'carmel', glyph: 'mountain', at: [32.7500, 35.0200], height: 525, horizon: true, looks: [{state: 'standing'}], confidence: 3, sources: [wiki('Mount_Carmel')]},
    {id: 'sail-tower', glyph: 'tower', at: [32.8215, 34.9945], height: 137, horizon: true, lit: true, looks: [{to: 2001, state: 'gone'}, {from: 2002, state: 'standing'}], confidence: 3, sources: [wiki('Sail_Tower')]},
  ],
  sound: {bed: 'sea', calls: [{kind: 'horn'}, {kind: 'gulls'}]},
  streets: [],
}
