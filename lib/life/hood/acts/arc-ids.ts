/** the ids of the arcs' own acts (`arcs.ts`, GOLD 06 Part III). Data only, no imports. */
export const ARC_ACTS = ['raid-slip', 'drum-tempo', 'guarantee-sign', 'crest-kit', 'lost-child', 'leaflet-ledger', 'combo-two', 'exhibition'] as const
export type ArcActId = typeof ARC_ACTS[number]
