export const KEEP_MS: number
export const KEEP_BYTES: number
export function keepStatic(staticDir: string, keptDir: string, now?: number, keepBytes?: number): { build: number; added: number; bytes: number; probe: string }
