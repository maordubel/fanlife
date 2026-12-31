/** LIFE · the city — Olympiacos: Karaiskakis at Neo Faliro, on the bay, with Piraeus' port and its cranes to the west. */
import type {CityProfile} from './types'
import {osm, pack, wiki} from './src'

export const OLYMPIACOS: CityProfile = {
  club: 'olympiacos', city: 'piraeus', district: 'neo-faliro',
  // the refugee streets of Neo Faliro west of the ground (Madytou, Lampsakou, Aidiniou): a childhood is a few streets (nearHome.ts), and Nikaia, where he first lived, is over two kilometres up the hill
  home: {id: 'neo-faliro', at: [37.94528, 23.65880], basis: 'design', confidence: 2, sources: [wiki('Neo_Faliro'), osm]},
  grounds: [
    {id: 'neo-faliro-velodrome', to: 1963, at: [37.94611, 23.66444], axis: null, shape: 'track', stands: [], confidence: 3, sources: [wiki('Karaiskakis_Stadium')]},
    // two grounds on one site: the open one of 1964, east to west with a track round the grass, and the covered one of 2004, turned the other way (docs/life/athens-rivals-reference.md)
    {id: 'karaiskakis', from: 1964, to: 2003, at: [37.94611, 23.66444], axis: 90, shape: 'track', confidence: 2, sources: [wiki('Karaiskakis_Stadium'), pack('olympiacos')],
      stands: [{id: 'gate-7', side: null, confidence: 3, sources: [wiki('Karaiskakis_Stadium'), pack('olympiacos')]}]},
    {id: 'karaiskakis', from: 2004, at: [37.94644, 23.66443], axis: 168, shape: 'box', confidence: 3, sources: [wiki('Karaiskakis_Stadium'), osm, pack('olympiacos')],
      stands: [{id: 'gate-7', side: null, confidence: 3, sources: [wiki('Karaiskakis_Stadium'), pack('olympiacos')]}]},
  ],
  water: [
    {kind: 'sea', id: 'faliro-bay', toward: 185, shore: 0.4, confidence: 2, sources: [wiki('Phaleron_Bay'), osm]},
    {kind: 'river', id: 'kifisos', through: [37.9440, 23.6735], course: 200, width: 40, confidence: 2, sources: [wiki('Cephissus_(Attica)'), osm]},
  ],
  features: [
    {kind: 'port', id: 'piraeus-port', at: [37.9420, 23.6380], confidence: 3, sources: [wiki('Port_of_Piraeus')]},
    {kind: 'hill', id: 'kastella', at: [37.9380, 23.6510], size: 0.6, confidence: 2, sources: [wiki('Kastella'), osm]},
  ],
  landmarks: [
    {id: 'piraeus-ferries', glyph: 'ferry', at: [37.9420, 23.6380], height: 30, horizon: true, lit: true, looks: [{state: 'standing'}], confidence: 3, sources: [wiki('Port_of_Piraeus')]},
    {id: 'piraeus-cranes', glyph: 'cranes', at: [37.9520, 23.5900], height: 70, horizon: true, lit: true, looks: [{state: 'standing'}], confidence: 2, sources: [wiki('Port_of_Piraeus'), osm]},
    {id: 'peace-friendship', glyph: 'dome', at: [37.9425, 23.6620], height: 30, horizon: true, looks: [{to: 1983, state: 'gone'}, {from: 1984, to: 1984, state: 'rising'}, {from: 1985, state: 'standing'}], confidence: 3, sources: [wiki('Peace_and_Friendship_Stadium')]},
    {id: 'acropolis', glyph: 'acropolis', at: [37.9715, 23.7257], height: 150, horizon: true, lit: true, looks: [{state: 'standing'}], confidence: 3, sources: [wiki('Acropolis_of_Athens')]},
    {id: 'profitis-ilias-kastella', glyph: 'chapelHill', at: [37.9380, 23.6510], height: 85, horizon: true, looks: [{state: 'standing'}], confidence: 2, sources: [wiki('Kastella')]},
  ],
  sound: {bed: 'sea', calls: [{kind: 'horn'}, {kind: 'gulls'}, {kind: 'tram', from: 2004}]},
  streets: [],
}
