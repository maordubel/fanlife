/** LIFE · the city — Hapoel Tel Aviv: Bloomfield in eastern Jaffa (on the Basa ground's land), the sea to the west. */
import type {CityProfile} from './types'
import {osm, pack, wiki} from './src'

export const HAPOEL_TEL_AVIV: CityProfile = {
  club: 'hapoel-tel-aviv', city: 'tel-aviv', district: 'jaffa',
  // owner, 17.12.2026: home is between Ussishkin and Bloomfield, in the blocks between Bograshov and Shalom Aleichem; from
  // it the walk goes down to the sea and south along the promenade to Jaffa and the ground
  home: {id: 'bograshov', at: [32.0779, 34.7706], basis: 'design', confidence: 2, sources: [wiki('Bograshov_Street'), osm]},
  grounds: [
    {id: 'basa', to: 1961, at: [32.0525, 34.7614], axis: null, shape: 'box', stands: [], confidence: 3, sources: [wiki('Bloomfield_Stadium')]},
    {id: 'bloomfield', from: 1962, at: [32.0525, 34.7614], axis: null, shape: 'box', confidence: 3, sources: [wiki('Bloomfield_Stadium'), pack('hapoel-tel-aviv')],
      stands: [{id: 'gate-5', side: null, confidence: 3, sources: [wiki('Bloomfield_Stadium'), pack('hapoel-tel-aviv')]}]},
  ],
  water: [{kind: 'sea', id: 'mediterranean', toward: 270, shore: 0.95, confidence: 2, sources: [wiki('Jaffa'), osm]}],
  features: [
    {kind: 'port', id: 'jaffa-port', at: [32.0533, 34.7505], confidence: 3, sources: [wiki('Port_of_Jaffa')]},
    {kind: 'hill', id: 'old-jaffa', at: [32.0540, 34.7525], size: 0.4, confidence: 3, sources: [wiki('Old_Jaffa')]},
    {kind: 'park', id: 'charles-clore', at: [32.0610, 34.7590], size: 0.5, confidence: 2, sources: [wiki('Charles_Clore_Park')]},
  ],
  landmarks: [
    {id: 'jaffa-clock', glyph: 'clock', at: [32.0550, 34.7563], height: 25, horizon: true, lit: true, looks: [{from: 1903, state: 'standing'}], confidence: 3, sources: [wiki('Jaffa_Clock_Tower')]},
    {id: 'st-peter-jaffa', glyph: 'belltower', at: [32.0537, 34.7522], height: 30, horizon: true, looks: [{from: 1894, state: 'standing'}], confidence: 3, sources: [wiki("St._Peter's_Church,_Jaffa")]},
    {id: 'tlv-promenade', glyph: 'promenade', at: [32.0700, 34.7650], height: 4, horizon: false, looks: [{from: 1939, state: 'standing'}], confidence: 2, sources: [wiki('Tel_Aviv_Promenade')]},
    {id: 'shalom-tower', glyph: 'tower', at: [32.0656, 34.7716], height: 142, horizon: true, lit: true, looks: [{to: 1963, state: 'gone'}, {from: 1964, to: 1964, state: 'rising'}, {from: 1965, state: 'standing'}], confidence: 3, sources: [wiki('Shalom_Meir_Tower')]},
    {id: 'azrieli', glyph: 'towers', at: [32.0744, 34.7919], height: 187, horizon: true, lit: true, looks: [{to: 1995, state: 'gone'}, {from: 1996, to: 1998, state: 'rising'}, {from: 1999, state: 'standing'}], confidence: 3, sources: [wiki('Azrieli_Center')]},
  ],
  sound: {bed: 'sea', calls: [{kind: 'gulls'}, {kind: 'tram', from: 2023}]},
  streets: [{name: 'Dizengoff Street', where: 'the classic street\'s sign (lib/life/rush-render/city.ts STREET.tlv); the hood\'s story names no street'}],
}
