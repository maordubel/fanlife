/**
 * LIFE · what he bought of the FAN LIFE store's own line and what of it he has on. Pure; two flags of the save.
 * `owned:print:<ref>` is his; `wear:print` is the tee or the sweatshirt on him in place of the season's shirt (choosing a
 * season's shirt takes it off: `wardrobe.chooseShirt`), `wear:hat` the hat on his head.
 */
import {printFile, printOf, printTee, shopOutfit, type PrintDesign, type PrintGarment, type PrintRef} from '../store/prints'
import {plainWorn} from '../../kit/worn/record'
import type {KitWear} from './kitWear'

export type Flags = Readonly<Record<string, string | number | boolean>>
export const WEAR_PRINT = 'wear:print', WEAR_HAT = 'wear:hat'
/** a street top, and something on his head, of his own clothes (closet.ts): the shop's thing and they take each other's place */
export const ON_TOP = 'on:top', ON_HEAD = 'on:head'
export const printFlag = (ref: string) => `owned:print:${ref}`
export type ShopThing = {ref: PrintRef; title: string; garment: PrintGarment; src: string; worn: boolean}

const mine = (flags: Flags, k: string) => { const p = printOf(flags[k]); return p && flags[printFlag(p.ref)] ? p : null }
/** the shop's top he wears, or null: he is in the season's shirt */
export const wornPrint = (flags: Flags) => mine(flags, WEAR_PRINT)
export const wornHat = (flags: Flags) => mine(flags, WEAR_HAT)
export function ownedPrints(flags: Flags): ShopThing[] {
  const top = wornPrint(flags)?.ref, hat = wornHat(flags)?.ref
  return Object.keys(flags).flatMap(k => { const p = k.startsWith('owned:print:') && flags[k] ? printOf(k.slice(12)) : null
    return p ? [{ref: p.ref, title: p.d.title, garment: p.garment, src: printFile(p.d.id, p.garment), worn: p.ref === top || p.ref === hat}] : [] })
}
/** a tap puts it on, the same tap again takes it off */
export function togglePrint(flags: Flags, ref: string): Flags {
  const p = printOf(ref); if (!p || !flags[printFlag(ref)]) return flags
  const k = p.garment === 'bucket' ? WEAR_HAT : WEAR_PRINT; if (flags[k] === ref) { const o = {...flags}; delete o[k]; return o }
  const o = {...flags, [k]: ref}; delete (o as Record<string, unknown>)[k === WEAR_HAT ? ON_HEAD : ON_TOP]; return o
}
/** his first shirt has come: the shop's top and a street top come off, so its film shows the shirt */
export function intoShirt(flags: Flags): Flags { if (!flags[WEAR_PRINT] && !flags[ON_TOP]) return flags; const o = {...flags}; delete o[WEAR_PRINT]; delete o[ON_TOP]; return o }
/** what the body is given: the season's shirt he has on (`base`, or none) under or without the shop's things */
export function shopWear(top: {d: PrintDesign; garment: PrintGarment} | null, hat: {d: PrintDesign} | null, base: KitWear | null): KitWear | null {
  if (!top && !hat) return base
  const sweat = top?.garment === 'sweat' ? top.d : null, outfit = shopOutfit(sweat, hat?.d ?? null)
  if (!top && base) return {...base, outfit, key: `${base.key}|hat:${hat!.d.id}`}
  const d = top?.d ?? null, main = d?.base ?? '#b9b4a8', worn = d && !sweat ? printTee(d) : plainWorn({id: `print:${d?.id ?? 'plain'}:plain`, year: 0, season: '', svg: '', main, trim: main, sleeve: d?.sleeve})
  return {pattern: 'plain', main, second: worn.sleeve, sleeve: worn.sleeve, collar: worn.collar, count: 0, at: [], worn, season: '', year: 0, url: d ? printFile(d.id, top!.garment) : '', read: true, outfit, key: `print:${d?.id ?? ''}:${top?.garment ?? ''}:${hat?.d.id ?? ''}`}
}
