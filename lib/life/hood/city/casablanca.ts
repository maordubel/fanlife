/** LIFE · the city — Casablanca (Raja and Wydad share it): Stade Mohammed V in Maârif; the ocean, the port and the Hassan II Mosque. */
import type {CityProfile, CityHome} from './types'
import {osm, wiki} from './src'

const base = (club: string, home: CityHome): CityProfile => ({
  club, city: 'casablanca', district: 'maarif', home,
  grounds: [{id: 'mohammed-v', at: [33.5826, -7.6470], axis: null, shape: 'track', stands: [], confidence: 2, sources: [wiki('Stade_Mohammed_V'), osm]}],
  water: [{kind: 'sea', id: 'atlantic', toward: 340, shore: 2.6, confidence: 2, sources: [wiki('Casablanca'), osm]}],
  features: [{kind: 'port', id: 'casablanca-port', at: [33.6050, -7.6100], confidence: 3, sources: [wiki('Port_of_Casablanca')]}],
  landmarks: [
    {id: 'hassan-ii', hero: true, glyph: 'mosque', at: [33.6083, -7.6328], height: 210, horizon: true, lit: true, looks: [{to: 1985, state: 'gone'}, {from: 1986, to: 1992, state: 'rising'}, {from: 1993, state: 'standing'}], confidence: 3, sources: [wiki('Hassan_II_Mosque')]},
    {id: 'el-hank', glyph: 'lighthouse', at: [33.6110, -7.6550], height: 51, horizon: true, lit: true, looks: [{from: 1916, state: 'standing'}], confidence: 3, sources: [wiki('El_Hank_Lighthouse')]},
    {id: 'twin-center', glyph: 'towers', at: [33.5866, -7.6338], height: 115, horizon: true, lit: true, looks: [{to: 1996, state: 'gone'}, {from: 1997, to: 1998, state: 'rising'}, {from: 1999, state: 'standing'}], confidence: 3, sources: [wiki('Casablanca_Twin_Center')]},
    {id: 'casablanca-cranes', glyph: 'cranes', at: [33.6060, -7.6050], height: 55, horizon: true, looks: [{state: 'standing'}], confidence: 2, sources: [wiki('Port_of_Casablanca')]},
  ],
  sound: {bed: 'sea', calls: [{kind: 'gulls'}, {kind: 'horn'}, {kind: 'tram', from: 2012}]},
  streets: [],
})
// Derb Sultan, Raja's old quarter east of the centre; from it the ground lies west, toward the ocean
export const RAJA_CASABLANCA = base('raja-casablanca', {id: 'derb-sultan', at: [33.5800, -7.6050], basis: 'design', confidence: 2, sources: [wiki('Raja_CA'), osm]})
// the old medina by the port; from it the ground lies south-west
export const WYDAD_CASABLANCA = base('wydad-casablanca', {id: 'old-medina', at: [33.6010, -7.6170], basis: 'design', confidence: 1, sources: [wiki('Casablanca'), osm]})
