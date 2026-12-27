/**
 * LIFE · THE TABLE (owner, 27.12.2026: "an internal competition and a progress table, and tools so the players market us
 * themselves, out of pride"). One table, two kinds of rivals: the people of his own street, who live their lives beside
 * his, and real friends, who came in by a link. There is no server and no account: a link carries one life as a few small
 * numbers, and the phone that opens it keeps them. The points are always counted here, never believed from a link.
 *
 * The story alone keeps him in the middle of his street: what lifts him is what he does with it (the album, the people,
 * the things he kept, the cafe, the skin). Pure.
 */
import {cleanEntryName, sum36} from '@/lib/life/entry'
import {isPilot} from '@/lib/life/lock/pilots'
import {recordOf} from './rumbleTable'
import {managerOf} from './managerTable'

/** what a life has done, as a link carries it */
export type Life = {club: string; name: string; age: number; done: number; cards: number; keeps: number; people: number; work: number; cafe: number; titles: number; ink: number}
const PARTS = ['age', 'done', 'cards', 'keeps', 'people', 'work', 'cafe', 'titles', 'ink'] as const
const MOST: Readonly<Record<(typeof PARTS)[number], number>> = {age: 90, done: 256, cards: 999, keeps: 64, people: 200, work: 60, cafe: 50, titles: 50, ink: 5}
/** what each is worth */
export const WORTH = {done: 10, cards: 2, keeps: 4, people: 2, work: 1, cafe: 3, titles: 40, ink: 5} as const
export type Worth = keyof typeof WORTH
export const WORTHS = Object.keys(WORTH) as readonly Worth[]

type StateLike = {age: number; done: readonly string[]; keeps: readonly string[]; bonds: Readonly<Record<string, number>>; times: Readonly<Record<string, number>>; flags: Readonly<Record<string, unknown>>}
const whole = (v: number, max: number) => Math.max(0, Math.min(max, Math.floor(Number.isFinite(v) ? v : 0)))
export function tableLife(club: string, name: string, s: StateLike, cards: number): Life {
  const sum = (o: Readonly<Record<string, number>>, each: number) => Object.values(o).reduce((n, v) => n + Math.max(0, Math.min(each, v)), 0)
  return clamp({club, name: cleanEntryName(name), age: s.age, done: s.done.length, cards, keeps: s.keeps.length, people: sum(s.bonds, 12), work: sum(s.times, 8), cafe: recordOf(s.flags).w, titles: managerOf(s.flags)?.titles ?? 0, ink: Object.entries(s.flags).filter(([k, v]) => k.startsWith('ink:') && !!v).length})
}
function clamp(l: Life): Life { const o = {...l}; for (const k of PARTS) o[k] = whole(l[k], MOST[k]); return o }
export const pointsOf = (l: Life): number => WORTHS.reduce((n, k) => n + l[k] * WORTH[k], 0)

/** the six places a supporter grows into (`hood.table.rank.*`) */
export const RANKS = [0, 120, 320, 650, 1100, 1700] as const
export const rankOf = (points: number): number => RANKS.reduce<number>((r, at, i) => (points >= at ? i : r), 0)
/** how far to the next place, 0..1; 1 on the last one */
export const rankShare = (points: number): number => { const r = rankOf(points), a = RANKS[r]!, b = RANKS[r + 1]; return b === undefined ? 1 : (points - a) / (b - a) }

/* ── the street's own ── */
/** who of his street stands in the table, how much of the story they live, and what they do beside it */
export const STREET = [{who: 'mate', share: 1.02, more: 13}, {who: 'amit', share: .96, more: 8}, {who: 'keren', share: 1.1, more: 4}, {who: 'efi', share: .84, more: 5}, {who: 'yonatan', share: .7, more: 3}] as const
export type StreetWho = (typeof STREET)[number]['who']
/** they walk beside him: their lives are as long as his story, and each has his own good and bad weeks */
export const streetPoints = (i: number, me: Life, week: number): number => { const r = STREET[i]!
  return Math.max(0, Math.round(me.done * WORTH.done * r.share + Math.max(0, me.age - 5) * r.more + 9 * Math.sin(week * 0.7 + i * 2.1) + 9)) }

export type Row = {id: string; kind: 'me' | 'street' | 'friend'; who?: StreetWho; name: string; club: string; age: number; points: number; place: number}
export function tableOf(me: Life, week: number, friends: readonly Friend[]): Row[] {
  const rows: Omit<Row, 'place'>[] = [{id: 'me', kind: 'me', name: me.name, club: me.club, age: me.age, points: pointsOf(me)},
    ...STREET.map((r, i) => ({id: r.who, kind: 'street' as const, who: r.who, name: '', club: me.club, age: me.age, points: streetPoints(i, me, week)})),
    ...friends.map(f => ({id: `f:${f.id}`, kind: 'friend' as const, name: f.life.name, club: f.life.club, age: f.life.age, points: pointsOf(f.life)}))]
  // level on points: he stands above them (the table is his), then by who was there first
  return rows.map((r, i) => ({r, i})).sort((a, b) => b.r.points - a.r.points || a.i - b.i).map(({r}, i) => ({...r, place: i + 1}))
}
/** who is right above him, and by how much; null when he is first */
export function aheadOf(rows: readonly Row[]): {row: Row; by: number} | null { const i = rows.findIndex(r => r.kind === 'me'); return i > 0 ? {row: rows[i - 1]!, by: rows[i - 1]!.points - rows[i]!.points + 1} : null }
/** what he is told on the street: a new place in the stand, or somebody he went past. Never bad news, and each thing once in a life. */
export type Pride = {k: 'rank'; rank: number} | {k: 'pass'; row: Row}
/** the highest place he reached and everybody he has ever stood above, as one flag of the life keeps them */
export const STOOD_FLAG = 'table:stood'
export function prideOf(flag: unknown, rows: readonly Row[]): {say: Pride | null; stood: string} {
  const i = rows.findIndex(r => r.kind === 'me'), rank = rankOf(rows[i]!.points), below = rows.slice(i + 1), m = /^([0-5])\|([\w:.-]*)$/.exec(String(flag ?? ''))
  // a life from before the table: it starts from where it stands, and nothing is said
  const was = m ? {rank: +m[1]!, below: m[2]!.split('.').filter(Boolean)} : null, fresh = was ? below.filter(r => !was.below.includes(r.id)) : []
  return {say: !was ? null : rank > was.rank ? {k: 'rank', rank} : fresh[0] ? {k: 'pass', row: fresh[0]} : null, stood: `${Math.max(rank, was?.rank ?? 0)}|${[...(was?.below ?? []), ...(was ? fresh : below).map(r => r.id)].slice(-60).join('.')}`}
}

/* ── the link ── */
export type Friend = {/** the phone it came from */ id: string; life: Life; /** the day it was opened here */ at: number}
const ID = /^[a-z0-9]{6}$/
const toB64 = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
const fromB64 = (s: string) => new TextDecoder('utf-8', {fatal: true}).decode(Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0)))
/** one life in a link: a version, whose, and nine small numbers; the sum only catches a link cut short, it is no lock */
export function codeOf(id: string, l: Life): string { const body = JSON.stringify([1, id, l.club, l.name, ...PARTS.map(k => l[k])]); return `${toB64(body)}.${sum36(body).slice(0, 4)}` }
export function readCode(code: unknown): Friend | null {
  if (typeof code !== 'string' || code.length > 260 || !/^[\w-]+\.[a-z0-9]{1,4}$/.test(code)) return null
  try {
    const [b, sum] = code.split('.') as [string, string], body = fromB64(b); if (sum36(body).slice(0, 4) !== sum) return null
    const a = JSON.parse(body) as unknown; if (!Array.isArray(a) || a.length !== 4 + PARTS.length || a[0] !== 1) return null
    const [, id, club, name] = a as unknown[], n = a.slice(4) as unknown[]
    if (typeof id !== 'string' || !ID.test(id) || typeof club !== 'string' || !isPilot(club) || typeof name !== 'string' || !n.every(v => Number.isSafeInteger(v) && (v as number) >= 0)) return null
    const clean = cleanEntryName(name); if (!clean) return null
    return {id, at: 0, life: clamp({club, name: clean, ...Object.fromEntries(PARTS.map((k, i) => [k, n[i] as number]))} as Life)}
  } catch { return null }
}
export const LINK_PARAM = 'f'
export const linkOf = (code: string) => `https://fanlife.dubelteam.com/life?${LINK_PARAM}=${code}`

/* ── kept in this browser ── */
const KEY = 'fanlife.life.table.v1', MOST_FRIENDS = 20
type Store = Pick<Storage, 'getItem' | 'setItem'>
type Kept = {id: string; friends: {code: string; at: number}[]}
function kept(s: Store | null): Kept { try { const o = JSON.parse(s?.getItem(KEY) ?? '{}') as Partial<Kept>; return {id: typeof o.id === 'string' && ID.test(o.id) ? o.id : '', friends: Array.isArray(o.friends) ? o.friends.slice(0, MOST_FRIENDS) : []} } catch { return {id: '', friends: []} } }
const put = (s: Store | null, k: Kept) => { try { s?.setItem(KEY, JSON.stringify(k)) } catch { /* it lives until the tab closes */ } }
/** this phone's own mark in the table: six letters made once, never anything about him */
export function myId(s: Store | null): string { const k = kept(s); if (k.id) return k.id; const id = Array.from(crypto.getRandomValues(new Uint8Array(6)), b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join(''); put(s, {...k, id}); return id }
export const friendsOf = (s: Store | null): Friend[] => kept(s).friends.flatMap(f => { const r = readCode(f?.code); return r ? [{...r, at: whole(f.at, 1e14)}] : [] })
/** a friend's link was opened: his newest life stands in the table (one row a friend; his own link changes nothing) */
export function meet(s: Store | null, code: string, now = Date.now()): Friend | null {
  const f = readCode(code); if (!f) return null
  const k = kept(s); if (k.id === f.id) return null
  put(s, {...k, friends: [{code, at: now}, ...k.friends.filter(x => readCode(x?.code)?.id !== f.id)].slice(0, MOST_FRIENDS)}); return {...f, at: now}
}
export function part(s: Store | null, id: string): void { const k = kept(s); put(s, {...k, friends: k.friends.filter(x => readCode(x?.code)?.id !== id)}) }
