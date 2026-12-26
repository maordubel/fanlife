/**
 * LIFE · the hair and the beards of the people of the cast book (rule life-hair-grows, point 10).
 *
 * Forty-nine people stood in six haircuts, and a beard was a net hung on a chin. Each has his own now, read from his plate where he
 * has one (`public/life/art/face*.webp`) and from the word he is known by where he has none (castWear.ts `mark`). The three real
 * people (Shachor, Michel, Omer) are as their pictures show them. The colour is the book's.
 */
import * as THREE from 'three'
import type {Beard, Groom} from './groom'
import {castWear} from './castWear'

/** the book's colour is a flat paint's; a lock's own picture darkens it, so it is let up a little */
const ink = (c: string, by = .06) => { const k = new THREE.Color(c).convertLinearToSRGB(); return '#' + k.setRGB(k.r + (1 - k.r) * by, k.g + (1 - k.g) * by, k.b + (1 - k.b) * by).convertSRGBToLinear().getHexString() }
type Cut = Omit<Groom, 'colour' | 'line'> & {high: number; temples: number; at?: number; ear?: number; grey?: string; bare?: number}

const NEAT: Cut = {cut: 'short', high: 1.98, temples: .22, locks: 430, long: [1.7, .85, .8], lift: .5, wave: .1, sweep: .5, wide: .72, fringe: .15, sides: .3, steps: 6}
const LOOSE: Cut = {cut: 'short', high: 1.95, temples: .12, locks: 400, long: [2.9, 1.4, 1.4], lift: .7, wave: .26, sweep: .6, wide: .84, fringe: .7, sides: .3, steps: 7}
const BUZZ: Cut = {cut: 'short', high: 1.95, temples: .2, locks: 480, long: [.7, .42, .42], lift: .35, wave: .04, sweep: .1, wide: .7, fringe: .02, steps: 4}
const CURLY: Cut = {cut: 'bob', high: 1.95, temples: .15, locks: 330, long: [1.8, 1.4, 1.4], lift: 1, wave: .36, sweep: .1, wide: .92, fringe: .5}
const BOBBED: Cut = {cut: 'bob', high: 1.98, temples: .1, locks: 350, long: [2.4, 2.3, 2.1], lift: .8, wave: .3, sweep: -.3, wide: 1, fringe: .5}
const JAW: Cut = {cut: 'chin', high: 2.02, temples: .15, locks: 380, long: [3.1, 3.9, 3.4], lift: .7, wave: .3, sweep: -.3, wide: .95, fringe: 0}
const TAIL: Cut = {cut: 'pony', high: 2.02, temples: .12, locks: 360, long: [3, 6.2, 5.6], lift: .3, wave: .22, sweep: 0, wide: 1.05, fringe: 0}
const HALF: Cut = {cut: 'half', high: 2.02, temples: .15, locks: 350, long: [3.4, 7.6, 7.2], lift: .34, wave: .26, sweep: -.3, wide: .8, fringe: 1}
/** no lock at all: his hair is the shadow of it on the skin */
const SHAVED: Cut = {...BUZZ, locks: 0}

const FULL: Beard = {long: .95, cheek: .1, lip: true, locks: 900}, SHORT: Beard = {long: .55, cheek: 0, lip: true, locks: 800}, LIP: Beard = {long: .55, cheek: -9, lip: true, locks: 170}

const HAIR: Readonly<Record<string, Cut & {beard?: Beard; stubble?: number}>> = {
  // from their plates; a beard and stubble that are in his own face's picture (faces.ts `cast-…`) are not grown a second time
  shachor: {...CURLY, locks: 380, long: [2.1, 2, 2.2], lift: 1.1, beard: {...LIP, locks: 240, long: .7}, stubble: .4},
  organiser: {...NEAT, high: 1.86, long: [1.8, .8, 3.6], sweep: .1, lift: .7, locks: 480, stubble: .3},
  'omer-hermesh': {...SHAVED, high: 2.15, temples: .55, bare: .34, stubble: .75},
  asaf: {...BUZZ, high: 1.85, temples: .06, long: [.8, .42, .42], beard: {...SHORT, long: .62}, stubble: 1},
  freddy: {...JAW, high: 2.08, temples: .3, long: [3.2, 3.3, 3.2], wave: .4, lift: 1, grey: '#5a4636', stubble: 0},
  melamed: {...JAW, high: 2.05, temples: .2, long: [3.8, 6.6, 6.2], wave: .34, lift: .6, locks: 420, grey: '#5f4430', stubble: 0},
  soko: {...CURLY, long: [2.4, 1.6, 1.7], fringe: .6},
  teacher: {...BOBBED, long: [2.2, 1.9, 1.7], wave: .22, sweep: -.5},
  usher: {...NEAT, high: 2.08, temples: .4, long: [1.8, .9, .9], sweep: .3, grey: '#55524f'},
  vendor: {...NEAT, long: [1.7, .7, .7], fringe: .2, stubble: 0},
  yaron: {...CURLY, high: 1.85, long: [2.5, 1.7, 1.6], fringe: 1.1},
  yosef: {...NEAT, high: 1.95, temples: .12, long: [1.35, .2, .2], sides: .1, sweep: .2, beard: {...SHORT, long: .4}, stubble: 1},
  'crowd-dudu': {...CURLY, long: [2, 1.8, 2], wave: .3, grey: '#3d3631', beard: {...LIP, locks: 240, long: .7}, stubble: .35},
  liron: {...LOOSE, high: 2.05, temples: .35, long: [3, 1.7, 1.9], sweep: -.8, lift: .9, fringe: .1, grey: '#5a544e', beard: LIP, stubble: .4},
  'crowd-limor': {...JAW, long: [2.9, 3, 3], wave: .38, lift: 1, sweep: .3},
  'crowd-aliza': {...JAW, long: [2.9, 2.9, 3], wave: .36, lift: .9, sweep: -.2, grey: '#5d4537'},
  uli: {...LOOSE, high: 2.1, temples: .45, long: [2.7, 1.5, 1.7], sweep: -.6, fringe: .1, grey: '#76706a', stubble: .3},
  veteran: {...NEAT, high: 3.2, temples: 1.1, long: [1.3, 1.1, 1.1], locks: 330, sides: .4, bare: .7, beard: LIP},
  // from the word they are known by
  'fan-azoulay': {...NEAT, high: 2.2, temples: .55, long: [1.3, .9, .9], stubble: .6},
  'fan-erez-haifa': {...NEAT, high: 2.15, temples: .5, long: [1.6, .8, .8], stubble: .25},
  'shlomi-tattoo': {...SHAVED, high: 1.98, temples: .3, bare: .6, beard: {...FULL, long: .75}, stubble: 1},
  yevgeny: {...BUZZ, high: 2.0, temples: .3, stubble: .15},
  'neta-katamin': {...LOOSE, long: [3.4, 2.3, 2.6], fringe: 1, lift: .55, wave: .2, stubble: .2},
  'gur-katamin': {...CURLY, long: [1.7, 1.2, 1.2], fringe: .3, stubble: .75},
  dor: {...LOOSE, long: [2.4, 1.1, 1.1], sweep: -.6, lift: .9, stubble: .3},
  'crowd-erez': {...NEAT, stubble: .5},
  'crowd-lior': {...NEAT, long: [2.2, .6, .6], sweep: -.7, lift: .9, sides: .12, stubble: .15},
  'crowd-noam': {...LOOSE, high: 1.85, long: [3.1, 1.7, 1.6], sweep: -.5, fringe: 1},
  metuki: {...NEAT, high: 2.3, temples: .6, long: [1.6, .9, .9], sweep: -.3, beard: {...FULL, long: .95}, stubble: .5},
  roma: {...LOOSE, high: 2.05, temples: .3, long: [2.8, 1.5, 1.7], sweep: .9, lift: .85, fringe: .1, stubble: .35},
  nico: {...LOOSE, long: [2.5, 1.3, 1.4], lift: .9, beard: {...SHORT, long: .42, locks: 640}, stubble: .75},
  alex: {...NEAT, high: 2.12, temples: .5, sweep: .8, long: [2.1, .9, .9], stubble: .2},
  adam: {...NEAT, long: [2.2, .75, .7], sweep: 1, lift: .4},
  coach: {...NEAT, high: 2.1, temples: .4, long: [1.4, .8, .8], beard: LIP, stubble: .3},
  'ilan-broadcast': {...LOOSE, high: 2.05, temples: .3, long: [2.6, 1.5, 1.6], sweep: -.7, fringe: .1, stubble: .3},
  melanie: {...TAIL, cut: 'up', locks: 440, wide: .74, long: [3, 5, 5]},
  'crowd-inbal': {...TAIL, wave: .34},
  'crowd-shani': {...HALF, wave: .2},
  'crowd-maya': {...BOBBED, long: [2.2, 2.4, 2.2], wave: .42, lift: 1, fringe: .5},
  lina: {...JAW, wave: .14, lift: .4, long: [3.2, 4, 3.8]},
  tamar: {...HALF, wave: .36},
  michal: {...JAW, wave: .2, long: [3, 3.4, 3], lift: .5, sweep: .3},
  // the players
  'pl-winger': {...CURLY, long: [2.1, .9, .9], fringe: .4},
  'pl-keeper': {...LOOSE, long: [2.6, 1.6, 2.6], sweep: -.5, fringe: .3, stubble: .25},
  'pl-stopper': {...NEAT, high: 2.05, temples: .35, long: [1.6, 1, 1.6], beard: {...LIP, locks: 200}, stubble: .5},
  'bb-guard': {...BUZZ, beard: SHORT, stubble: 1},
  'bb-centre': {...SHAVED, high: 1.9, temples: .1},
  'bb-forward': {...CURLY, long: [1.1, .5, .5], lift: .8, wave: .3, fringe: .1, beard: {...SHORT, long: .45}, stubble: 1},
  'bb-shooter': {...TAIL, wave: .1, long: [3, 8.2, 8]},
}

/** his own haircut, or none for someone of the book who is one of the story's family (they have their looks) */
export function castGroom(id: string): Groom | null {
  const h = HAIR[id], w = castWear(id); if (!h || !w) return null
  const {high, temples, at, ear, grey, bare, stubble, ...g} = h, colour = ink(grey ?? w.hair ?? '#2a2018', grey ? 0 : .06), skin = '#' + new THREE.Color(colour).multiplyScalar(!g.locks ? .3 : grey || new THREE.Color(colour).g > .15 ? .62 : .42).getHexString()
  return {...g, colour, line: {colour: skin, high, temples, thick: 1, stubble: stubble ?? 0, locks: g.locks ? .3 : .06, side: at ?? (g.cut === 'short' ? .1 : -.05), ear: ear ?? 1, bare, deep: true}}
}
