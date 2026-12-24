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
import type {HomePlan} from './places/home'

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

/* ───────────── DUBEL in the flat ───────────── */
export type DogMode = 'lie' | 'trot' | 'sit'
export type DogState = {x: number; z: number; face: number; mode: DogMode; /** seconds since he last saw the hero in the flat */ alone: number; /** the gait's phase (legs, tail) */ ph: number}
/** his bed on the living-room floor, by the sofa; TUL's place on the sofa itself */
export const dogBed = (p: HomePlan) => ({x: p.rooms.living.x0 + 1.8, z: p.door.z - 1.5})
export const catSpot = (p: HomePlan) => ({x: p.rooms.living.x0 + 0.6, z: p.door.z - 0.4, y: p.y + 0.62})
export const newDog = (p: HomePlan): DogState => ({...dogBed(p), face: Math.PI / 2, mode: 'lie', alone: 99, ph: 0})
const inside = (p: HomePlan, x: number, z: number) => Object.values(p.rooms).some(r => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1)
const blocked = (p: HomePlan, x: number, z: number) => p.things.some(t => t.h > 0.3 && x > t.x0 - 0.2 && x < t.x1 + 0.2 && z > t.z0 - 0.2 && z < t.z1 + 0.2)
/** one step: he gets up when the hero comes in, trots to him, sits at his feet; after half a minute alone he goes back to bed.
 *  `view` (the lens's yaw): he sits on the lens's side of the hero's feet, a step in front of him, so the picture has him
 *  (a phone's narrow frame lost a dog sitting at his side). */
export function dogStep(s: DogState, p: HomePlan, hero: {x: number; z: number; view?: number} | null, dt: number): DogState {
  const here = !!hero && inside(p, hero.x, hero.z)
  const alone = here ? 0 : s.alone + dt
  let goal: {x: number; z: number} | null = here ? hero! : alone > 30 ? dogBed(p) : null, stop = here ? 1.1 : 0.05
  if (here && hero!.view !== undefined) { const fx = hero!.x + Math.sin(hero!.view) * 0.95, fz = hero!.z + Math.cos(hero!.view) * 0.95
    if (inside(p, fx, fz) && !blocked(p, fx, fz)) { goal = {x: fx, z: fz}; stop = 0.06 } }
  if (!goal) return {...s, alone, mode: s.mode === 'trot' ? 'sit' : s.mode, ph: s.ph + dt * 0.3}
  const dx = goal.x - s.x, dz = goal.z - s.z, d = Math.hypot(dx, dz)
  // sitting, he looks up at the hero
  if (d <= stop + 0.03) return {...s, alone, mode: here ? 'sit' : 'lie', ph: s.ph + dt * 0.3, face: here ? Math.atan2(hero!.x - s.x, hero!.z - s.z) : s.face}
  const v = Math.min(here ? 2.4 : 1.2, d * 2), step = Math.min(d - stop, v * dt)
  const nx = s.x + (dx / d) * step, nz = s.z + (dz / d) * step
  // furniture: slide along whichever axis is open, else wait a moment (he is a dog; he finds his way round)
  const [x, z] = !blocked(p, nx, nz) && inside(p, nx, nz) ? [nx, nz] : !blocked(p, nx, s.z) && inside(p, nx, s.z) ? [nx, s.z] : !blocked(p, s.x, nz) && inside(p, s.x, nz) ? [s.x, nz] : [s.x, s.z]
  const want = Math.atan2(dx, dz), turn = Math.atan2(Math.sin(want - s.face), Math.cos(want - s.face))
  return {x, z, face: s.face + turn * Math.min(1, dt * 8), mode: 'trot', alone, ph: s.ph + dt * (v / 0.9)}
}
/** within reach to stroke him (the hero's use: hood.pet.use) */
export const nearDog = (s: DogState, x: number, z: number) => Math.hypot(s.x - x, s.z - z) < 1.5
