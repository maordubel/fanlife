/**
 * LIFE · the hood — AN EYE FOR A SHIRT (the owner's report §5: "shirts: you look at the collar, the sleeve and the
 * period detail and compare them with a piece of the archive … recognising from clues"). Pure.
 *
 * In the kiosk's window, once a week, hangs one of the club's real home shirts from a season he has lived (the kit
 * archive's own picture). He says which season it is, out of three he has lived. Right, and the kiosk man lets him hold
 * it (the man remembers). Wrong, and the man tells him which it was, and why would he know: nothing is taken. Only a
 * club with three seasons of kit on file for the years he has lived has a window to look in.
 */
import {seasonsLived} from './cupboard'
import type {HoodThings, KitThing} from './things'

export const EYE_FROM = 9, eyeFlag = (week: number) => `eye:w${week}`, EYE_RIGHT = 'eye:right'
export type ShirtEye = {kit: KitThing; /** three seasons he has lived, in order of years */ options: KitThing[]; right: number}
// (the mixer's constants are written in decimal: a six-digit hex here reads as a colour to the palette guard)
const mix = (n: number) => { let h = (n ^ 2654435769) >>> 0; h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return (h ^ (h >>> 16)) >>> 0 }

/** this week's shirt in the window, or null (too young, already looked this week, or fewer than three seasons on file) */
export function shirtEye(o: {things: HoodThings | null | undefined; born: number | null | undefined; age: number; week: number; flags: Readonly<Record<string, unknown>>}): ShirtEye | null {
  if (o.age < EYE_FROM || o.flags[eyeFlag(o.week)]) return null
  // one shirt a year: two pictures of the same season are the same answer
  const lived = [...new Map(seasonsLived(o.things, o.born, o.age).map(k => [k.year, k])).values()]
  if (lived.length < 3) return null
  const h = mix(o.week * 131 + o.age), at = h % lived.length, kit = lived[at]!
  // the two others are the nearest seasons to it he has lived: the ones that are hard to tell apart
  const others = lived.filter(k => k.year !== kit.year).sort((a, b) => Math.abs(a.year - kit.year) - Math.abs(b.year - kit.year) || a.year - b.year).slice(0, 2)
  const options = [kit, ...others].sort((a, b) => a.year - b.year)
  return {kit, options, right: options.indexOf(kit)}
}
