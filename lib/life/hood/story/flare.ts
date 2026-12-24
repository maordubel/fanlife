import {FLARE_AGE} from '../acts3d/frisk'
import type {Fail} from './miss'

/**
 * THE FLARE (owner, 23.12.2026; `acts3d/frisk.ts`): his mate asks a grown man, on a matchday that ends in the end, at a
 * club and in a year whose terraces burned them (`cine/films.ts → flaresAllowed`). Never his father, never a boy. Caught,
 * he misses the match: the MISSED IT card, and the choice after it.
 */
export const FLARE_WAYS: readonly string[] = ['away-abroad', 'pao-first-look/front-place', 'hta-sixteen-years/stand-with-him', 'crowd-sings-late', 'f17-almost']
export const FLARE_DONE = 'act:gate-flare:in', FLARE_OUT = 'act:gate-flare:out'
export const asksFlare = (o: {id: string; way: string; giver: string; age: number; allowed: boolean; done: boolean}): boolean =>
  o.allowed && !o.done && o.giver === 'mate' && o.age >= FLARE_AGE && o.age <= 60 && FLARE_WAYS.some(w => w === o.id || w === `${o.id}/${o.way}`)
export const FLARE_FAIL: Fail = {kind: 'missed-moment', words: 'story.miss.flare', hint: 'story.miss.flare.hint'}
