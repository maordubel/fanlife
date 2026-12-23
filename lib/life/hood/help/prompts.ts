/**
 * LIFE · the hood — the start's prompts (GOLD 27 "Start, skip and resume"): the one line each first moment gets. Pure.
 *  - the first arrival at the ground: as the lens rises past Dad's shoulder, "Look toward the stand." (the film's second shot)
 */
import {TOUCHES} from '../firstTime'
export const LOOK_SHOT: Readonly<Record<string, number>> = {'first-arrival': 1}
export const lookPrompt = (film: string, shot: number): string | null => (LOOK_SHOT[film] === shot ? 'hood.film.look' : film === 'first-time' ? TOUCHES[shot]?.word ?? null : null)
