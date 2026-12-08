/** LIFE · the city — St. Pauli: the Millerntor on the Heiligengeistfeld; the flak bunker beside it, the harbour below. */
import type {CityProfile} from './types'
import {osm, pack, wiki} from './src'

export const ST_PAULI: CityProfile = {
  club: 'st-pauli', city: 'hamburg', district: 'st-pauli',
  // the Karolinenviertel, north of the field; from it the ground lies south, the harbour and the Elbe beyond it
  home: {id: 'karolinenviertel', at: [53.5605, 9.9660], basis: 'design', confidence: 2, sources: [wiki('Karolinenviertel'), osm]},
  grounds: [
    {id: 'wilhelm-koch', to: 1998, at: [53.554583, 9.967667], axis: 0, shape: 'box', stands: [], confidence: 2, sources: [wiki('Millerntor-Stadion'), pack('st-pauli')]},
    {id: 'millerntor', from: 1999, at: [53.554583, 9.967667], axis: 0, shape: 'box', confidence: 3, sources: [wiki('Millerntor-Stadion'), pack('st-pauli')],
      stands: [
        {id: 'sudkurve', side: 's', confidence: 3, sources: [wiki('Millerntor-Stadion')]},
        {id: 'nordkurve', side: 'n', confidence: 3, sources: [wiki('Millerntor-Stadion')]},
        {id: 'gegengerade', side: null, years: {from: 2013}, confidence: 2, sources: [wiki('Millerntor-Stadion'), pack('st-pauli')]},
      ]},
  ],
  water: [{kind: 'river', id: 'elbe', through: [53.5435, 9.9700], course: 280, width: 400, confidence: 3, sources: [wiki('Elbe'), wiki('Port_of_Hamburg')]}],
  features: [
    {kind: 'port', id: 'hamburg-harbour', at: [53.5440, 9.9690], confidence: 3, sources: [wiki('Port_of_Hamburg'), wiki('St._Pauli_Piers')]},
    {kind: 'park', id: 'heiligengeistfeld', at: [53.5560, 9.9710], size: 0.4, confidence: 3, sources: [wiki('Heiligengeistfeld')]},
  ],
  landmarks: [
    {id: 'feldstrasse-bunker', glyph: 'bunker', at: [53.5565, 9.9705], height: 39, horizon: true, looks: [{from: 1942, state: 'standing'}], confidence: 3, sources: [wiki('Flak_tower'), wiki('Heiligengeistfeld')]},
    {id: 'reeperbahn', glyph: 'palace', at: [53.5497, 9.9600], height: 12, horizon: false, lit: true, looks: [{state: 'standing'}], confidence: 3, sources: [wiki('Reeperbahn')]},
    {id: 'harbour-cranes', hero: true, glyph: 'cranes', at: [53.5390, 9.9690], height: 60, horizon: true, lit: true, looks: [{state: 'standing'}], confidence: 2, sources: [wiki('Port_of_Hamburg'), wiki('Blohm+Voss')]},
    {id: 'michel', glyph: 'spire', at: [53.5482, 9.9786], height: 132, horizon: true, lit: true, looks: [{state: 'standing'}], confidence: 3, sources: [wiki("St._Michael's_Church,_Hamburg")]},
    {id: 'elbphilharmonie', glyph: 'concertHall', at: [53.5413, 9.9841], height: 110, horizon: true, lit: true, looks: [{to: 2006, state: 'gone'}, {from: 2007, to: 2016, state: 'rising'}, {from: 2017, state: 'standing'}], confidence: 3, sources: [wiki('Elbphilharmonie')]},
  ],
  sound: {bed: 'river', calls: [{kind: 'horn'}, {kind: 'gulls'}, {kind: 'bells'}]},
  streets: [],
}
