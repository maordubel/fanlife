/**
 * LIFE · the hood — the cloud copy of a life (owner, 6.12.2026: "a reliable save, cloud and browser; progress and the
 * personal album follow the player across devices").
 *
 * The browser save (save.ts) is always written first and the game never waits on the network. When the player is
 * signed in (the FAN LIFE account, lib/portal/sync.ts), the same save is pushed behind it through
 * `worker_life_save_put`, which refuses a write based on a stale revision and returns what the cloud holds; `choose`
 * then keeps the life that has lived further. The story state carries the history (done), ownership (keeps),
 * relationships (bonds) and story flags; the album's finds ride in `cards`.
 */
import type {HoodSave} from './save'

/** how far a life has gone: missions lived, then the story's days, then minutes in the street */
export function progressOf(s: HoodSave | null | undefined): number {
  if (!s) return -1
  const st = s.story?.state
  const done = st?.done.length ?? 0, days = st ? (st.week - 1) * 7 + st.day : 0
  return done * 1e7 + days * 1e4 + Math.min(9999, Math.floor((s.t ?? 0) / 60)) + Math.min(999, s.cards?.length ?? 0) * 1e-3
}

export type Choice = {use: 'local' | 'remote'; why: 'only-local' | 'only-remote' | 'further' | 'newer' | 'same'}
/** which copy to play: the one that has lived further; on a tie, the newer write */
export function choose(local: HoodSave | null, remote: HoodSave | null): Choice {
  if (!remote) return {use: 'local', why: 'only-local'}
  if (!local) return {use: 'remote', why: 'only-remote'}
  const a = progressOf(local), b = progressOf(remote)
  if (Math.abs(a - b) > 1e-6) return {use: a > b ? 'local' : 'remote', why: 'further'}
  const ta = local.at ?? 0, tb = remote.at ?? 0
  return ta === tb ? {use: 'local', why: 'same'} : {use: ta > tb ? 'local' : 'remote', why: 'newer'}
}

type Rpc = {rpc(fn: string, args: Record<string, unknown>): PromiseLike<{data: unknown; error: unknown}>}
let client: Promise<Rpc | null> | null = null
/** the shared account's client, or null in a build with no keys (the game is then a browser game, never an error) */
async function db(): Promise<Rpc | null> {
  if (!client) client = (async () => {
    try {
      const [{portalConfigured}, {createClient}] = await Promise.all([import('@/lib/portal/env'), import('@/lib/supabase/client')])
      if (!portalConfigured()) return null
      const c = createClient() as unknown as Rpc & {auth: {getSession(): Promise<{data: {session: unknown}}>}}
      const {data} = await c.auth.getSession()
      return data.session ? c : null
    } catch { return null }
  })()
  return client
}
/** forget the cached client (after a sign-in or sign-out) */
export function cloudReset(): void { client = null }

export type CloudCopy = {rev: number; body: HoodSave | null}
/** the cloud's copy for this club, or null (signed out, no network, nothing saved). Never throws. */
export async function pullLife(club: string, parse: (raw: string) => HoodSave | null): Promise<CloudCopy | null> {
  const c = await db()
  if (!c) return null
  try {
    const {data, error} = await c.rpc('worker_life_save_get', {p_club: club})
    if (error || !data || typeof data !== 'object') return data === null && !error ? {rev: 0, body: null} : null
    const d = data as {rev?: number; body?: unknown}
    return {rev: Number(d.rev) || 0, body: d.body ? parse(JSON.stringify(d.body)) : null}
  } catch { return null }
}
export type PushResult = {ok: true; rev: number} | {ok: false; why: string; rev?: number; body?: HoodSave | null}
/** push this save on top of revision `base`. Never throws; a refusal carries the cloud's copy. */
export async function pushLife(club: string, base: number, save: HoodSave, parse: (raw: string) => HoodSave | null, device?: string): Promise<PushResult> {
  const c = await db()
  if (!c) return {ok: false, why: 'signed-out'}
  try {
    const {data, error} = await c.rpc('worker_life_save_put', {p_club: club, p_base: base, p_body: save, p_device: device ?? null})
    if (error || !data || typeof data !== 'object') return {ok: false, why: 'network'}
    const d = data as {ok?: boolean; why?: string; rev?: number; body?: unknown}
    if (d.ok) return {ok: true, rev: Number(d.rev) || 0}
    return {ok: false, why: d.why ?? 'refused', rev: typeof d.rev === 'number' ? d.rev : undefined, body: d.body ? parse(JSON.stringify(d.body)) : null}
  } catch { return {ok: false, why: 'network'} }
}

/**
 * The sync: push, and on a conflict keep the life that has lived further (pushing it again over the cloud's revision
 * when it is ours). Answers the save to play now and the revision the cloud is at.
 */
export async function syncLife(club: string, base: number, local: HoodSave, parse: (raw: string) => HoodSave | null, device?: string): Promise<{save: HoodSave; rev: number; changed: boolean} | null> {
  const r = await pushLife(club, base, local, parse, device)
  if (r.ok) return {save: local, rev: r.rev, changed: false}
  if (r.why !== 'conflict' || r.rev === undefined) return null
  const pick = choose(local, r.body ?? null)
  if (pick.use === 'remote' && r.body) return {save: r.body, rev: r.rev, changed: true}
  const again = await pushLife(club, r.rev, local, parse, device)
  return again.ok ? {save: local, rev: again.rev, changed: false} : null
}

/**
 * LIFE × THE ALBUM: the stickers of the men who signed for him in this life go into the fan's real album, signed. The
 * database reads the fan's own cloud save, never this call's word (worker_life_signed_claim). Answers the new sticker ids.
 */
export async function claimSigned(club: string): Promise<string[]> {
  const c = await db()
  if (!c) return []
  try {
    const {data, error} = await c.rpc('worker_life_signed_claim', {p_club: club})
    const n = (data as {new?: unknown} | null)?.new
    return !error && Array.isArray(n) ? n.filter((x): x is string => typeof x === 'string') : []
  } catch { return [] }
}

/** LIFE × THE ALBUM, the other way: which of these men the fan's real album already holds. His own row, read by his own session; nothing when signed out. */
export async function siteAlbum(): Promise<ReadonlySet<string>> {
  const c = await db()
  if (!c) return new Set()
  try {
    const {data, error} = await c.rpc('worker_album_me', {})
    const copies = (data as {copies?: unknown} | null)?.copies
    return new Set(!error && Array.isArray(copies) ? copies.flatMap(r => Array.isArray(r) && typeof r[0] === 'string' && Number(r[1]) > 0 ? [r[0]] : []) : [])
  } catch { return new Set() }
}
