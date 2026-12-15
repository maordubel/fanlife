/**
 * LIFE · the hood — the ids of the GOLD bible's own mini-games (`bible.ts`): the multi-stage acts of file 06 that no
 * earlier act played as written (the chalk goal, the cups on the café table, the dust-pitch trials, the platform and the
 * cab, the crates and the envelope, the touchline mic, Dad's pace, the rolled cuffs, the keepsake given, the encore).
 * Data only, no imports, so the script's `ActId` can name them without loading the acts.
 */
export const BIBLE_ACTS = ['chalk-goal', 'cup-table', 'dust-trials', 'platform-run', 'concourse-walk', 'crate-shift', 'touchline-mic', 'dads-pace', 'cuff-roll', 'keepsake-give', 'encore-beat'] as const
export type BibleActId = typeof BIBLE_ACTS[number]
