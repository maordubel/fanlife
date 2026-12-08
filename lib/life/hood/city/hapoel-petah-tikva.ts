/** LIFE · the city — Hapoel Petah Tikva: the old municipal ground in the town, then HaMoshava (2011) in the new industrial area. */
import type {CityProfile} from './types'
import {osm, pack, wiki} from './src'

export const HAPOEL_PETAH_TIKVA: CityProfile = {
  club: 'hapoel-petah-tikva', city: 'petah-tikva', district: 'petah-tikva-centre',
  // the old moshava's centre; the Yarkon to the north, Tel Aviv's towers on the western sky
  home: {id: 'moshava-centre', at: [32.0870, 34.8860], basis: 'design', confidence: 1, sources: [wiki('Petah_Tikva'), osm]},
  grounds: [
    {id: 'pt-municipal', to: 2010, at: [32.0905, 34.8805], axis: null, shape: 'box', stands: [], confidence: 1, sources: [pack('hapoel-petah-tikva'), osm]},
    {id: 'hamoshava', from: 2011, at: [32.1040, 34.8640], axis: null, shape: 'box', stands: [], confidence: 1, sources: [wiki('HaMoshava_Stadium'), pack('hapoel-petah-tikva'), osm]},
  ],
  water: [{kind: 'river', id: 'yarkon', through: [32.1080, 34.8700], course: 270, width: 20, confidence: 2, sources: [wiki('Yarkon_River'), osm]}],
  features: [{kind: 'park', id: 'yarkon-sources', at: [32.1050, 34.9300], size: 1.2, confidence: 2, sources: [wiki('Yarkon_National_Park')]}],
  landmarks: [
    {id: 'pt-groves', glyph: 'groves', at: [32.0800, 34.9050], height: 6, horizon: false, looks: [{to: 1989, state: 'standing'}, {from: 1990, state: 'gone'}], confidence: 2, sources: [wiki('Petah_Tikva')]},
    {id: 'shalom-tower', glyph: 'tower', at: [32.0656, 34.7716], height: 142, horizon: true, lit: true, looks: [{to: 1963, state: 'gone'}, {from: 1964, to: 1964, state: 'rising'}, {from: 1965, state: 'standing'}], confidence: 3, sources: [wiki('Shalom_Meir_Tower')]},
    {id: 'azrieli', hero: true, glyph: 'towers', at: [32.0744, 34.7919], height: 187, horizon: true, lit: true, looks: [{to: 1995, state: 'gone'}, {from: 1996, to: 1998, state: 'rising'}, {from: 1999, state: 'standing'}], confidence: 3, sources: [wiki('Azrieli_Center')]},
    {id: 'tel-afek', glyph: 'fortress', at: [32.1050, 34.9300], height: 20, horizon: false, looks: [{state: 'standing'}], confidence: 3, sources: [wiki('Tel_Afek')]},
  ],
  sound: {bed: null, calls: []},
  streets: [],
}
