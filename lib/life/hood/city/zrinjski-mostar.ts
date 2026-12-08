/** LIFE · the city — Zrinjski: Bijeli Brijeg on the west bank of the Neretva; the Old Bridge downriver to the south-east. */
import type {CityProfile} from './types'
import {osm, pack, wiki} from './src'

export const ZRINJSKI_MOSTAR: CityProfile = {
  club: 'zrinjski-mostar', city: 'mostar', district: 'bijeli-brijeg',
  // Cim, the quarter up the west side; from it the ground lies south-east, the river and the Old Bridge beyond it
  home: {id: 'cim', at: [43.3530, 17.7830], basis: 'design', confidence: 2, sources: [wiki('Mostar'), osm]},
  grounds: [
    {id: 'bijeli-brijeg', from: 1958, at: [43.34556, 17.79528], axis: 0, shape: 'track', confidence: 3, sources: [wiki('Stadion_pod_Bijelim_Brijegom'), pack('zrinjski-mostar')],
      stands: [
        {id: 'stajanje', side: 'e', years: {from: 1994, to: 2023}, confidence: 3, sources: [wiki('Stadion_pod_Bijelim_Brijegom'), pack('zrinjski-mostar')]},
        {id: 'west-stand', side: 'w', confidence: 3, sources: [wiki('Stadion_pod_Bijelim_Brijegom')]},
      ]},
  ],
  water: [{kind: 'river', id: 'neretva', through: [43.3373, 17.8150], course: 180, width: 45, confidence: 3, sources: [wiki('Neretva'), wiki('Stari_Most')]}],
  features: [
    {kind: 'hill', id: 'hum', at: [43.3250, 17.8020], size: 1.2, confidence: 3, sources: [wiki('Hum_(Mostar)')]},
    {kind: 'hill', id: 'velez', at: [43.3300, 17.9200], size: 5, confidence: 3, sources: [wiki('Velež_(mountain)')]},
  ],
  landmarks: [
    {id: 'stari-most', hero: true, glyph: 'archBridge', at: [43.3373, 17.8150], height: 24, horizon: true, lit: true,
      looks: [{to: 1992, state: 'standing'}, {from: 1993, to: 2000, state: 'ruin'}, {from: 2001, to: 2003, state: 'rising'}, {from: 2004, state: 'standing'}], confidence: 3, sources: [wiki('Stari_Most')]},
    {id: 'koski-mehmed', glyph: 'minaret', at: [43.3384, 17.8148], height: 28, horizon: true, looks: [{state: 'standing'}], confidence: 3, sources: [wiki('Koski_Mehmed_Pasha_Mosque')]},
    {id: 'franciscan-tower', glyph: 'belltower', at: [43.3425, 17.8115], height: 107, horizon: true, lit: true, looks: [{to: 1991, state: 'standing'}, {from: 1992, to: 1999, state: 'ruin'}, {from: 2000, state: 'standing'}], confidence: 2, sources: [wiki('Church_of_St._Peter_and_Paul,_Mostar')]},
    {id: 'hum-cross', glyph: 'crossHill', at: [43.3250, 17.8020], height: 400, horizon: true, lit: true, looks: [{to: 1999, state: 'gone'}, {from: 2000, state: 'standing'}], confidence: 3, sources: [wiki('Hum_(Mostar)')]},
    {id: 'velez', glyph: 'mountain', at: [43.3300, 17.9200], height: 1969, horizon: true, looks: [{state: 'standing'}], confidence: 3, sources: [wiki('Velež_(mountain)')]},
  ],
  sound: {bed: 'river', calls: [{kind: 'bells'}]},
  streets: [{name: 'Stari Grad', where: 'the classic street\'s sign for Mostar (lib/life/rush-render/city.ts STREET.mos); the track\'s "Then the bridge" points at Stari Most'}],
}
