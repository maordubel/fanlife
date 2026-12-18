/**
 * LIFE · the hood — the start's prompts (GOLD 27 "Start, skip and resume"): the one line each first moment gets. Pure.
 *  - the opening on Dad's shoulders: when the lens turns to the stand, "Look toward the stand." (the film's third shot)
 */
export const LOOK_SHOT: Readonly<Record<string, number>> = {'on-the-shoulders': 2}
export const lookPrompt = (film: string, shot: number): string | null => (LOOK_SHOT[film] === shot ? 'hood.film.look' : null)
