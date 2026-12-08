/** LIFE · the city — Celtic: Celtic Park in Parkhead, Glasgow's east end; the Clyde to the south, the city and its cranes west. */
import type {CityProfile} from './types'
import {osm, pack, wiki} from './src'

export const CELTIC: CityProfile = {
  club: 'celtic', city: 'glasgow', district: 'parkhead',
  // Parkhead Cross, the district's own crossroads; from it the ground lies south-west, the city beyond it
  home: {id: 'parkhead-cross', at: [55.8526, -4.1990], basis: 'design', confidence: 2, sources: [wiki('Parkhead'), osm]},
  grounds: [
    {id: 'celtic-park', at: [55.84972, -4.20556], axis: 90, shape: 'box', confidence: 3, sources: [wiki('Celtic_Park'), pack('celtic')],
      stands: [
        {id: 'jungle', side: 'n', years: {from: 1966, to: 1993}, confidence: 3, sources: [wiki('Celtic_Park')]},
        {id: 'north-stand', side: 'n', years: {from: 1995}, confidence: 3, sources: [wiki('Celtic_Park')]},
        {id: 'main-stand', side: 's', confidence: 3, sources: [wiki('Celtic_Park')]},
        {id: 'lisbon-lions', side: 'e', years: {from: 1996}, confidence: 3, sources: [wiki('Celtic_Park')]},
        {id: 'jock-stein', side: 'w', years: {from: 1998}, confidence: 3, sources: [wiki('Celtic_Park')]},
      ]},
  ],
  water: [{kind: 'river', id: 'clyde', through: [55.8425, -4.2100], course: 270, width: 70, confidence: 3, sources: [wiki('River_Clyde'), osm]}],
  features: [
    {kind: 'park', id: 'glasgow-green', at: [55.8505, -4.2380], size: 0.8, confidence: 3, sources: [wiki('Glasgow_Green')]},
    {kind: 'port', id: 'clyde-quays', at: [55.8590, -4.2860], confidence: 2, sources: [wiki('Finnieston_Crane')]},
  ],
  landmarks: [
    {id: 'barras', glyph: 'market', at: [55.8553, -4.2365], height: 18, horizon: true, lit: true, looks: [{state: 'standing'}], confidence: 3, sources: [wiki('The_Barras')]},
    {id: 'necropolis', glyph: 'necropolis', at: [55.8625, -4.2330], height: 60, horizon: true, looks: [{state: 'standing'}], confidence: 3, sources: [wiki('Glasgow_Necropolis')]},
    {id: 'finnieston-crane', hero: true, glyph: 'hammerhead', at: [55.8597, -4.2863], height: 53, horizon: true, lit: true, looks: [{state: 'standing'}], confidence: 3, sources: [wiki('Finnieston_Crane')]},
    {id: 'govan-cranes', glyph: 'cranes', at: [55.8640, -4.3150], height: 60, horizon: true, looks: [{state: 'standing'}], confidence: 2, sources: [wiki('Govan'), wiki('BAE_Systems_Surface_Ships')]},
    {id: 'peoples-palace', glyph: 'palace', at: [55.8512, -4.2368], height: 20, horizon: false, looks: [{from: 1898, state: 'standing'}], confidence: 3, sources: [wiki("People's_Palace,_Glasgow")]},
  ],
  sound: {bed: null, calls: [{kind: 'gulls'}, {kind: 'bells'}]},
  streets: [],
}
