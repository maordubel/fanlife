/** LIFE · the city — AEK: Nea Filadelfeia (Nikos Goumas, then the Olympic Stadium years, then Agia Sophia on the old site). */
import type {CityProfile} from './types'
import {osm, pack, wiki} from './src'

export const AEK_ATHENS: CityProfile = {
  club: 'aek-athens', city: 'athens', district: 'nea-filadelfeia',
  // the refugee streets of Nea Filadelfeia east of the ground, by Lykourgou (a childhood is walked: nearHome.ts); from them the ground lies west, and Athens and the Acropolis to the south
  home: {id: 'nea-filadelfeia-north', at: [38.03640, 23.74600], basis: 'design', confidence: 2, sources: [wiki('Nea_Filadelfeia'), osm]},
  grounds: [
    {id: 'nikos-goumas', to: 2003, at: [38.0372, 23.7416], axis: 17, shape: 'box', confidence: 3, sources: [wiki('Nikos_Goumas_Stadium')],
      stands: [{id: 'gate-21', side: null, confidence: 2, sources: [wiki('Original_21'), pack('aek-athens')]}]},
    {id: 'oaka', from: 2004, to: 2021, at: [38.0362, 23.7876], axis: null, shape: 'track', stands: [], confidence: 3, sources: [wiki('Olympic_Stadium_(Athens)'), wiki('AEK_Athens_F.C.')]},
    {id: 'agia-sophia', from: 2022, at: [38.0372, 23.7416], axis: 17, shape: 'box', confidence: 3, sources: [wiki('Agia_Sophia_Stadium'), pack('aek-athens')],
      stands: [{id: 'gate-21', side: null, confidence: 2, sources: [wiki('Original_21'), pack('aek-athens')]}]},
  ],
  water: [{kind: 'river', id: 'kifisos', through: [38.0400, 23.7260], course: 200, width: 30, confidence: 2, sources: [wiki('Cephissus_(Attica)'), osm]}],
  features: [
    {kind: 'park', id: 'alsos-nf', at: [38.0390, 23.7310], size: 0.6, confidence: 2, sources: [wiki('Nea_Filadelfeia'), osm]},
    {kind: 'hill', id: 'tourkovounia', at: [38.0100, 23.7600], size: 1.5, confidence: 2, sources: [wiki('Tourkovounia')]},
  ],
  landmarks: [
    {id: 'acropolis', glyph: 'acropolis', at: [37.9715, 23.7257], height: 150, horizon: true, lit: true, looks: [{state: 'standing'}], confidence: 3, sources: [wiki('Acropolis_of_Athens')]},
    {id: 'lycabettus', glyph: 'chapelHill', at: [37.9819, 23.7433], height: 277, horizon: true, lit: true, looks: [{state: 'standing'}], confidence: 3, sources: [wiki('Mount_Lycabettus')]},
    {id: 'parnitha', glyph: 'mountain', at: [38.1700, 23.7200], height: 1413, horizon: true, looks: [{state: 'standing'}], confidence: 3, sources: [wiki('Mount_Parnitha')]},
    {id: 'oaka-roof', glyph: 'archRoof', at: [38.0362, 23.7876], height: 70, horizon: true, lit: true, looks: [{to: 2003, state: 'gone'}, {from: 2004, state: 'standing'}], confidence: 3, sources: [wiki('Olympic_Stadium_(Athens)')]},
  ],
  sound: {bed: null, calls: [{kind: 'bells'}]},
  streets: [],
}
