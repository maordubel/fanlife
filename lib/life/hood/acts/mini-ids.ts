/**
 * the ids of the story's own mini-games (Wave 4, item 12 of the LIFE work plan): street football with the mate, the
 * shirts on Dad's rail, the fare on the only bus. Each is registered in its own file under `scenes/`. Data only, no imports.
 */
export const MINI_ACTS = ['street-football', 'shirt-memory', 'bus-fare'] as const
export type MiniActId = typeof MINI_ACTS[number]
