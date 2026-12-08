/**
 * LIFE · the hood — the ids of the adult paths' acts (`paths.ts`). Data only, no imports, so the script's `ActId`
 * can name them without loading the acts (the cards' ids live the same way in `card-ids.ts`).
 */
export const PATH_ACTS = ['four-journeys', 'late-shift', 'one-exposure', 'who-was-there', 'ticket-desk', 'tifo-mosaic', 'fanzine-deadline', 'four-sightlines', 'print-room'] as const
export type PathActId = typeof PATH_ACTS[number]
