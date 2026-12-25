/**
 * LIFE · the hood: what he took up (owner, 25.12.2026: the people of this world smoke and drink, as they did, and from sixteen
 * the hero may too, as part of his rebellion and with a weight on his way). Pure.
 *
 *   smokes     he smokes now: `habit:smoke`, set by a choice of his own and cleared by the day he stops
 *   lungsOf    what is left of his chest for running: a smoker tires sooner and gets his breath back later; it heals when he stops
 *
 * Nothing here is ever a prize: no choice that lights a cigarette or opens a bottle gives him pace, money or a door, and every
 * one of them is answered later by somebody who noticed (drama/rebel.ts, checkins.ts). Before sixteen it is never offered.
 */
import {HIS_CHOICE_FROM} from '../../products'

type Lived = {flags: Readonly<Record<string, unknown>>; age: number}
export const SMOKE = 'habit:smoke', DRINK = 'habit:drink'
export const smokes = (s: Lived): boolean => s.age >= HIS_CHOICE_FROM && !!s.flags[SMOKE]
export const drinks = (s: Lived): boolean => s.age >= HIS_CHOICE_FROM && !!s.flags[DRINK]
/** how much of his chest he has to run on (1: all of it); the longer he has smoked, the less */
export const lungsOf = (s: Lived): number => smokes(s) ? Math.max(0.55, 0.8 - (s.age - HIS_CHOICE_FROM) * 0.012) : 1
