/**
 * LIFE · CINE — the colours of a film (pure): the supporters' palette of each side and the two kits of the night.
 * Ours: the club's own colours through the colour policy (a banned colour never reaches a shirt); our kit is the kit
 * archive's shirt of that season when the host has it, else the club's skin. Theirs: plain charcoal or cream, never a
 * rival's colour (the archive keeps our kit, not theirs, so theirs is a change kit with nothing to say).
 */
import {readKit, type KitLook, type KitPattern} from '../kitWear'

export type CineDress = {colours: {p: string; s: string}; ours: string[]; theirs: string[]; kits: [KitLook, KitLook]}
const lum = (hex: string) => { const n = parseInt(hex.slice(1), 16); return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255 }

export function cineDress(skin: {p: string; s: string; pattern?: KitPattern}, banned: (hex: string) => boolean, ourKit: KitLook | null): CineDress {
  const ok = (l: string[]) => { const a = l.filter(c => !banned(c)); return a.length ? a : ['#3a3f4f', '#e8e4dc'] }
  const ours = ok([skin.p, skin.p, skin.p, skin.s, '#2a2d36', '#e8e4dc', '#3a3630'])
  const theirs = ok(['#2a2c31', '#3a3d44', '#e4e1da', '#55585f'])
  // (the skin's own pattern, in five even bands, when the archive's shirt is not to hand)
  const bands = skin.pattern === 'stripes' || skin.pattern === 'hoops' || skin.pattern === 'pinstripes' ? Array.from({length: 5}, (_, i) => ({from: i / 5 + 0.05, to: i / 5 + 0.15})) : []
  const kit = ourKit ?? (bands.length ? {...readKit('', {main: skin.p, second: skin.s}), pattern: skin.pattern!, count: bands.length, at: bands} : readKit('', {main: skin.p, second: skin.s}))
  const light = lum(kit.main) > 0.55
  const change: KitLook = {pattern: 'plain', main: light ? '#2a2c31' : '#ecebe6', second: light ? '#ecebe6' : '#2a2c31', sleeve: light ? '#2a2c31' : '#ecebe6', collar: light ? '#ecebe6' : '#2a2c31', count: 0, at: []}
  return {colours: {p: skin.p, s: skin.s}, ours, theirs, kits: [kit, change]}
}
