/** Types for the plain-node photo pipeline (`ingest-media.mjs`), so a test can prove its yellow is the rule's. */
export function isYellow(r: number, g: number, b: number): boolean
export const YELLOW_BANNED_CLUB: string
export function jobBansYellow(job: { club?: string | null }): boolean
export function countYellow(data: Uint8Array, channels: number): number
