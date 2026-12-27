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
  organiser: {...NEAT, cut: 'back', high: 2.02, temples: .24, long: [2.6, 1.5, 7.4], wave: .36, lift: .8, locks: 760, wide: .62, stubble: .16},
  'omer-hermesh': {...SHAVED, high: 2.15, temples: .55, bare: .34, stubble: .34},
  asaf: {...BUZZ, high: 1.85, temples: .06, long: [.8, .42, .42], beard: {...SHORT, long: .62}, stubble: 1},
  freddy: {...JAW, high: 2.08, temples: .3, long: [3.2, 3.3, 3.2], wave: .4, lift: 1, grey: '#5a4636', stubble: 0},
  melamed: {...JAW, high: 2.05, temples: .2, long: [3.8, 6.6, 6.2], wave: .34, lift: .6, locks: 420, grey: '#5f4430', stubble: 0},
  soko: {...CURLY, long: [2.4, 1.6, 1.7], fringe: .6},
  teacher: {...LOOSE, high: 2, grey: '#a9a49d', long: [2.5, 1.15, 1.2], lift: .95, wave: .2, sweep: .55, fringe: .55, locks: 440},
  usher: {...NEAT, high: 2.08, temples: .4, long: [1.8, .9, .9], sweep: .3, grey: '#55524f'},
  vendor: {...NEAT, long: [1.7, .7, .7], fringe: .2, stubble: 0},
  yaron: {...NEAT, high: 1.93, temples: .14, long: [1.15, .26, .26], sides: .1, sweep: .2, lift: .7, locks: 520, grey: '#6f4029'},
  yosef: {...CURLY, tight: true, high: 1.94, temples: .34, locks: 430, long: [.5, .3, .3], lift: .8, wide: 1.05, beard: {...SHORT, long: .3, locks: 0, round: true}},
  'crowd-dudu': {...CURLY, long: [2, 1.8, 2], wave: .3, grey: '#3d3631', beard: {...LIP, locks: 240, long: .7}, stubble: .35},
  liron: {...LOOSE, high: 2.05, temples: .35, long: [3, 1.7, 1.9], sweep: -.8, lift: .9, fringe: .1, grey: '#5a544e', beard: LIP, stubble: .4},
  'crowd-limor': {...JAW, long: [2.9, 3, 3], wave: .38, lift: 1, sweep: .3},
  'crowd-aliza': {...TAIL,long:[3,4,4],wave:.16,grey:'#5b3928'},
  uli: {...NEAT,high:2.06,temples:.25,long:[2.68,1.04,1.65],lift:.85,sweep:-.54,fringe:0,stubble:.18},
  veteran: {...NEAT, high: 3.2, temples: 1.1, long: [1.3, 1.1, 1.1], locks: 330, sides: .4, bare: .7, beard: LIP},
  // from the word they are known by
  'fan-azoulay': {...CURLY,high:2.16,temples:.39,lift:.63,wave:.4,long:[1.55,1.3,1.4],stubble:.16},
  'fan-erez-haifa': {...NEAT, high: 2.15, temples: .5, long: [1.6, .8, .8], stubble: .25},
  'shlomi-tattoo': {...SHAVED, high: 1.98, temples: .3, bare: .6, beard: {...FULL, long: .75}, stubble: 1},
  yevgeny: {...BUZZ, high: 2.0, temples: .3, stubble: .15},
  'neta-katamin': {...LOOSE, long: [3.4, 2.3, 2.6], fringe: 1, lift: .55, wave: .2, stubble: .2},
  'gur-katamin': {...BUZZ, crest: true, locks: 236, long: [2.3, .33, 1.22], steps: 8, lift: 2.1, sweep: 0, wide: .8, bare: .4, grey: '#7d3c1e'},
  dor: {...LOOSE, long: [2.4, 1.1, 1.1], sweep: -.6, lift: .9, stubble: .3},
  'crowd-erez': {...NEAT},
  'crowd-lior': {...CURLY, long: [2, 1.2, 1.3], wave: .34, lift: 1.05},
  'crowd-noam': {...LOOSE, grey: '#6a4428', long: [2.8, 1.8, 1.8], wave: .42, lift: .95, sweep: -.5, fringe: .9},
  metuki: {...CURLY,high:1.89,temples:.06,long:[1.96,1.35,1.64],wave:.42,lift:.86,fringe:.69},
  roma: {...LOOSE, high: 2.05, temples: .3, long: [2.8, 1.5, 1.7], sweep: .9, lift: .85, fringe: .1, stubble: .35},
  nico: {...LOOSE,long:[3.1,1.4,1.5],lift:1.12,beard:FULL,stubble:.75},
  alex: {...CURLY, high: 2.14, temples: .45, long: [2.1, 1.8, 2.1], wave: .4, grey: '#3a2f27'},
  adam: {...NEAT, high: 1.93, temples: .14, long: [.7, .26, .26], sides: .1, sweep: .2, lift: .7, locks: 520},
  coach: {...CURLY, high: 2.05, temples: .3, long: [1.3, .8, .85], lift: .7, wave: .32, fringe: .2, grey: '#77716a'},
  'ilan-broadcast': {...CURLY, high: 2.16, temples: .55, long: [1.9, 1.2, 1.4], wave: .4, fringe: .1},
  melanie: {cut: 'long', high: 2.04, temples: .16, locks: 620, long: [16.5, 13.5, 12.6], wave: 1, sweep: .3, lift: 1.25, wide: 1.02, fringe: 0, grey: '#46352a'},
  'crowd-inbal': {...LOOSE, high: 2.05, temples: .2, long: [1.7, .9, 1.1], lift: .9, wave: .5, fringe: 0, sweep: .1, locks: 460},
  'crowd-shani': {...JAW, long: [6, 4.4, 4.2], wave: .4, lift: .9, sweep: .4, grey: '#6f3a26'},
  'crowd-maya': {...BOBBED,grey:'#a55431',long:[1.9,1.62,1.8],wave:.38,lift:.9},
  lina: {...TAIL, wave:.09, long:[3,8.2,8]},
  tamar: {...TAIL,grey:'#863f28',wave:.34,long:[3,4.4,5]},
  michal: {...JAW, wave: .08, long: [6.8, 4.8, 4.6], lift: .45, sweep: .4, locks: 420, grey: '#4d453f'},
  // the players
  'pl-winger': {...CURLY, long: [2.3, .5, .7], lift: 1.15, fringe: .6},
  'pl-keeper': {...NEAT, high: 1.93, temples: .14, long: [1.05, .26, .26], sides: .1, sweep: .2, lift: .7, locks: 520, grey: '#6a3c26'},
  'pl-stopper': {...NEAT, high: 1.98, temples: .28, long: [2, .9, 1.9], lift: .5, sweep: .1, fringe: 0},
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
