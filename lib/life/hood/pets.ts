/**
 * LIFE · the family's animals (owner, 19.12.2026): "from childhood our hero has a dog and a cat at home, cute and lovely,
 * to give the story a little depth; later in life he can adopt up to three dogs and up to five cats himself."
 *
 *   · DUBEL: the family dog he grows up with. A pit bull and boxer mix, brown and white, cropped ears.
 *   · TUL: the family cat.
 * Both live in the family flat from the first day. From 21 (the age he may leave home: story/grownup.ts) he can adopt
 * at the quiet square: a dog from the volunteers' bench, a cat from the square's colony by the fountain. Never more than
 * ADOPT_MAX of each; the adopted ones are his and live with him.
 * Pure: data, flags and the dog's few rules for where he is in the flat. Nothing here changes a result or a chapter.
 */

export type PetKind = 'dog' | 'cat'
export type Coat = {base: string; patch: string; nose: string; eyes: string}
export type Pet = {id: string; kind: PetKind; /** the name words key (hood.pet.<id>.name); the family's two have their own */ name: string; coat: Coat; ears: 'cropped' | 'natural'; size: number; family: boolean}

/** DUBEL: brown with a white chest, blaze and socks; ears cropped upright (owner's description) */
export const DUBEL: Pet = {id: 'dubel', kind: 'dog', name: 'hood.pet.dubel.name', coat: {base: '#8a5634', patch: '#f2ece3', nose: '#1c1612', eyes: '#3a2414'}, ears: 'cropped', size: 1, family: true}
/** TUL: a soft grey tabby with white paws and bib */
export const TUL: Pet = {id: 'tul', kind: 'cat', name: 'hood.pet.tul.name', coat: {base: '#8d8a86', patch: '#f4f1ec', nose: '#c98b86', eyes: '#7fa64a'}, ears: 'natural', size: 1, family: true}
export const FAMILY_PETS: readonly Pet[] = [DUBEL, TUL]

export const ADOPT_MAX: Readonly<Record<PetKind, number>> = {dog: 3, cat: 5}
export const ADOPT_AGE = 21
export const adoptFlag = (kind: PetKind, n: number) => `pet:${kind}:${n}`
/** the coats an adopted animal may have (one each, in order: the n-th adopted dog wears DOG_COATS[n]) */
const DOG_COATS: readonly Coat[] = [
  {base: '#2b2622', patch: '#e9e1d4', nose: '#121010', eyes: '#3a2414'},
  {base: '#c9a26b', patch: '#f3ead9', nose: '#2a1d16', eyes: '#4a2e18'},
  {base: '#6e6a66', patch: '#ece7df', nose: '#1a1818', eyes: '#3d3020'},
]
const CAT_COATS: readonly Coat[] = [
  {base: '#d98a3d', patch: '#f6efe4', nose: '#d48a84', eyes: '#b0743a'},
  {base: '#1e1c1b', patch: '#1e1c1b', nose: '#3a2c2c', eyes: '#6f9a4a'},
  {base: '#efe9df', patch: '#9c8f80', nose: '#e0a2a0', eyes: '#6f9fc4'},
  {base: '#5a4a3c', patch: '#d8c6ae', nose: '#a97a72', eyes: '#8a9a4a'},
  {base: '#b9b2a8', patch: '#f4f1ec', nose: '#d09590', eyes: '#7aa24a'},
]

type Flags = Readonly<Record<string, string | number | boolean>>
export const adoptedCount = (flags: Flags, kind: PetKind): number => { let n = 0; while (n < ADOPT_MAX[kind] && flags[adoptFlag(kind, n)]) n++; return n }
export const canAdopt = (flags: Flags, kind: PetKind, age: number): boolean => age >= ADOPT_AGE && adoptedCount(flags, kind) < ADOPT_MAX[kind]
/** he adopts one more: the flag holds the day it came home; returns the flags unchanged at the cap or too young */
export function adopt(flags: Flags, kind: PetKind, age: number, week: number): Flags {
  if (!canAdopt(flags, kind, age)) return flags
  return {...flags, [adoptFlag(kind, adoptedCount(flags, kind))]: week}
}
/** the old one from the shelter who knew his step (acts3d/shelter.ts): which of his dogs he is, from one */
export const MAX_SLOT = 'shelter:max:slot'
export const bringMax = (flags: Flags, age: number, week: number): Flags => { const n = adoptedCount(flags, 'dog'), f = adopt(flags, 'dog', age, week); return f === flags ? flags : {...f, [MAX_SLOT]: n + 1} }
/** the animals he has adopted, in order */
export function adoptedPets(flags: Flags): Pet[] {
  const out: Pet[] = []
  for (const kind of ['dog', 'cat'] as const) for (let n = 0; n < adoptedCount(flags, kind); n++)
    out.push({id: `${kind}-${n}`, kind, name: kind === 'dog' && flags[MAX_SLOT] === n + 1 ? 'hood.pet.max.name' : `hood.pet.${kind}.${n}.name`, coat: (kind === 'dog' ? DOG_COATS : CAT_COATS)[n]!, ears: 'natural', size: kind === 'dog' ? 0.92 : 1, family: false})
  return out
}

/* what the two of them do in the flat all day is petMind.ts */
export {atDoor, catSpot, dogBed} from './petMind'
