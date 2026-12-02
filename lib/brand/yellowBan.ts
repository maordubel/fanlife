/**
 * WHO the no-yellow rule is for (owner, 1.12.2026 11:27: **"חוק הבלי צהוב חל אך ורק על הפועל תל אביב"**).
 *
 * Rule 8 came from THE WORKER, where every surface is Hapoel Tel Aviv's and yellow is the other club's colour.
 * FAN LIFE inherited it as an absolute and enforced it on every club's street, kit and accent. It is not: the ban is
 * Hapoel's, and only Hapoel's (rule yellow-hapoel-only). This module is the one place that answers "may this surface
 * be yellow?" by WHO it is drawn for; `lib/isYellow.ts` still answers "is this colour yellow?".
 *
 * Banned for: Hapoel Tel Aviv's club id and pages (and LIFE for that club), THE WORKER's own host, and THE WORKER's
 * art, brand and shell (the Hapoel edition). Not banned for: every other club, and FAN LIFE's hub surfaces with no
 * club (the magazine, the home page, the shop, the legends hub).
 *
 * What this does NOT touch: a club's rival-colour policy (`lib/clubs/theme.ts → forbiddenColor`, a skin's `policy` and
 * `rivals`). A club whose rival wears yellow still never gets yellow on what its fans choose; that is asked of the
 * club's own policy, beside this function, never instead of it. The owner-approved exemptions for Hapoel's surfaces
 * stay in `lib/brand/yellowExemptions.ts`.
 */
import {clubFromHost} from '@/lib/master/registry'

/** the one club the rule is for */
export const YELLOW_BANNED_CLUB = 'hapoel-tel-aviv'
/** THE WORKER's own host — the Hapoel edition, banned whatever page it serves */
export const WORKER_HOST = 'theworker.dubelteam.com'
/** THE WORKER's own surfaces: its art (`public/life/worker`, `lib/life/worker-art`), its brand and its two-plate shell */
export const WORKER_SURFACES = ['worker-art', 'worker-brand', 'worker-shell'] as const
export type WorkerSurface = (typeof WORKER_SURFACES)[number]

export type YellowScope = {
  /** the club the surface is drawn for; null or absent: a hub surface with no club */
  clubId?: string | null
  /** the host the page is served on (THE WORKER's host is Hapoel's, and a club subdomain is that club) */
  host?: string | null
  /** one of THE WORKER's own surfaces */
  surface?: WorkerSurface | null
}

const bareHost = (host: string) => host.toLowerCase().split(':')[0] ?? ''

/**
 * Is yellow banned on what is drawn for this scope? A string is read as a club id. True only for Hapoel Tel Aviv.
 */
export function yellowBanned(scope: string | null | undefined | YellowScope): boolean {
  if (scope == null) return false
  if (typeof scope === 'string') return scope === YELLOW_BANNED_CLUB
  if (scope.clubId === YELLOW_BANNED_CLUB) return true
  if (scope.surface && (WORKER_SURFACES as readonly string[]).includes(scope.surface)) return true
  if (scope.host) {
    if (bareHost(scope.host) === WORKER_HOST) return true
    if (clubFromHost(scope.host) === YELLOW_BANNED_CLUB) return true
  }
  return false
}
