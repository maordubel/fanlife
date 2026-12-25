export const CLEAR: string
export function fix(req: {method?: string; url?: string; headers: Record<string, string | string[] | undefined>}, status: number, h: Record<string, string | string[] | undefined>): Record<string, string | string[] | undefined>
export const FRESH_MS: number
export const STALE_MS: number
type Req = {method?: string; url?: string; headers: Record<string, string | string[] | undefined>}
export function shelfKey(req: Req): string | null
export function shelvable(status: number, h: Record<string, string | string[] | undefined>, bytes: number): boolean
export function makeShelf(now?: () => number): {age(): void; size(): number; get(key: string): {status: number; headers: Record<string, string | string[] | undefined>; body: Buffer; gz: Buffer; at: number; state: 'hit' | 'stale'} | null; put(key: string, status: number, headers: Record<string, string | string[] | undefined>, body: Buffer): void}
export const SITE_HOST: string
export function warmList(html: string): string[]
export const OLDER_PATH: string
export const OLDER_SCRIPT: string
export function olderBuild(method: string | undefined, url: string | undefined, status: number): boolean
export function refusal(req: Req): number
export const EBAY_PATH: string
export const EBAY_FILE: string
export function nameHash(s: string): string
export function stranger(body: string, list: unknown, ageMs: number): boolean
export function staticFile(req: Req, root?: string): {file: string; type: string} | null
