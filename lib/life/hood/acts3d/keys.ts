/**
 * FAN LIFE · LIFE · acts3d/keys.ts — whose key is it (pure). A game on the glass shares the keyboard with the page round it:
 * the help, the way out, "Again". A key belongs to the game only while the game is being played.
 *  · `game`: it is his hand, and the page hears nothing of it
 *  · `drop`: nobody's. A key still held from the game before (or from the street) neither presses a button nor plays
 *  · `page`: the button that has the focus is pressed by it, as on any page
 */
export type KeyFor = 'game' | 'drop' | 'page'
export type KeyNow = {phase: 'intro' | 'count' | 'play' | 'result'; paused: boolean; /** the act is over and its last picture is up */ done: boolean}

/** a key goes down. `known`: one of the act's own keys; `once`: a held key is one press here */
export const keyDown = (o: KeyNow & {known: boolean; repeat: boolean; once: boolean; /** space or enter: the keys that press a button */ presses: boolean}): KeyFor =>
  !o.known ? 'page' : o.phase === 'play' && !o.paused ? (o.done || (o.repeat && o.once) ? 'drop' : 'game') : o.repeat && o.presses ? 'drop' : 'page'

/** a key comes up. `held`: one of the act's own that is held; what was held when the game stopped has been let go already */
export const keyUp = (o: KeyNow & {held: boolean}): KeyFor => (!o.held ? 'page' : o.phase === 'play' && !o.paused ? 'game' : 'page')
