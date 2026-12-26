/**
 * LIFE · THE SPREAD OF THE MINI-GAMES — the generator of `lib/life/hood/story/way-acts-spread.ts` (audit 21.12.2026: the
 * same game came back within three nodes 177 times on Hapoel Tel Aviv, the drawer four nodes running, 51 nodes with one
 * game on every way).
 *
 *   node --import tsx scripts/life/story/way-acts.ts          writes the map and prints what still repeats
 *
 * Every club's story order (`story-order.ts → storyOrder`, the canon ledger's order) is walked. A way whose game is also
 * played by another way of the same node, by a line of the node, or by a node within ACT_WINDOW of it on any club's order,
 * plays the first game of its pool (`way-acts.ts → wayActBase`: a hand's list in its order, else its own games, then what is
 * true where it opens) that is free there; the ways with the fewest choices are placed first. The recall of who was there
 * is a filler outside `WHO_WAS_THERE`. A chapter's own game, a street mini-game and every line's act (written in the
 * script) are never moved. Deterministic: the same data, the same map. Run after the givers (`givers.ts`): the pool follows
 * who asks. The test (tests/life-story-act-spread.test.ts) holds the map to the data and the rule to the ledger order.
 */
import {writeFileSync} from 'node:fs'
import type {Mission} from '@/lib/life/hood/story/types'
import {TRACKS} from '@/lib/life/hood/story/tracks'
import {ACT_WINDOW, actRepeats, clubMissions, storyOrder} from '@/lib/life/hood/story/story-order'
import {IN_FULL, IN_FULL_AT, WHO_WAS_THERE, wayActBase} from '@/lib/life/hood/story/way-acts'
import {actAfterSay} from '@/lib/life/hood/story/script'
import type {ActId} from '@/lib/life/hood/story/script/types'

export const OUT = 'lib/life/hood/story/way-acts-spread.ts'
const PASSES = 12

type Unit = {key: string; pool: readonly ActId[]; nodes: string[]}

export function spread(): {map: Record<string, ActId>; orders: Record<string, Mission[]>; acts: (m: Mission) => string[]} {
  const orders = Object.fromEntries(TRACKS.map(t => [t.club, storyOrder(t.club, clubMissions(t.club))]))
  const all = new Map<string, Mission>()
  for (const o of Object.values(orders)) for (const m of o) all.set(m.id, m)
  /* the units that play a game: each way (its base and pool), each line that opens one (keyed by the line: one line, one game) */
  const units = new Map<string, Unit>(), of = new Map<string, string[]>(), cur = new Map<string, ActId>(), base = new Map<string, ActId>()
  const add = (id: string, u: Unit, act: ActId) => { const had = units.get(u.key); if (had) { if (!had.nodes.includes(id)) had.nodes.push(id); if (had.pool.length > 1 && u.pool.length < 2) had.pool = u.pool } else { units.set(u.key, u); cur.set(u.key, act); base.set(u.key, act) } const l = of.get(id) ?? []; if (!l.includes(u.key)) l.push(u.key); of.set(id, l) }
  for (const m of all.values()) {
    of.set(m.id, of.get(m.id) ?? [])
    for (const a of m.approaches) { const b = wayActBase(m, a.id); if (b && !IN_FULL[`${m.id}/${a.id}`] && !IN_FULL_AT[`${m.id}/${a.id}`]) add(m.id, {key: `${m.id}/${a.id}`, pool: b.pool, nodes: [m.id]}, b.act) }
    // (a scene played in full is a game he has just played: it is never moved, and the ways around it keep clear of it)
    for (const a of m.approaches) { const f = IN_FULL[`${m.id}/${a.id}`] ?? IN_FULL_AT[`${m.id}/${a.id}`]?.act; if (f) add(m.id, {key: `full:${m.id}/${a.id}`, pool: [f], nodes: [m.id]}, f) }
    for (const a of m.approaches) for (const s of a.steps) if (s.do === 'talk') {
      const x = actAfterSay(s.say); if (!x) continue
      add(m.id, {key: `line:${s.say}`, pool: [x], nodes: [m.id]}, x)
    }
  }
  const acts = (m: Mission): string[] => [...new Set((of.get(m.id) ?? []).map(k => cur.get(k)!))]
  /* the nodes around each node, on every club's order */
  const near = new Map<string, Set<string>>()
  for (const o of Object.values(orders)) o.forEach((m, i) => { const s = near.get(m.id) ?? new Set(); for (let j = Math.max(0, i - ACT_WINDOW); j <= Math.min(o.length - 1, i + ACT_WINDOW); j++) if (j !== i) s.add(o[j]!.id); near.set(m.id, s) })
  const ids = [...new Set(Object.values(orders).flatMap(o => o.map(m => m.id)))]
  const pos = new Map(ids.map((id, i) => [id, i]))
  /* first placement, the tightest first: the fixed games stand; then the ways with the fewest choices (a hand's list before
     a place's), each taking the first of its pool that no game already placed around it plays */
  /** the recall of who was there is a filler outside its own places (`WHO_WAS_THERE`) */
  const filler = (k: string): string[] => (WHO_WAS_THERE.has(k) ? [] : ['who-was-there'])
  const placed = new Set([...units].filter(([, u]) => u.pool.length < 2).map(([k]) => k))
  const placedActs = (n: string, but: string) => (of.get(n) ?? []).filter(x => x !== but && placed.has(x)).map(x => cur.get(x)!)
  const queue = [...units].filter(([k]) => !placed.has(k)).sort(([ka, a], [kb, b]) => a.pool.length - b.pool.length || pos.get(a.nodes[0]!)! - pos.get(b.nodes[0]!)! || ka.localeCompare(kb))
  for (const [k, u] of queue) {
    const mine = new Set([...u.nodes.flatMap(n => placedActs(n, k)), ...filler(k)])
    const around = new Set(u.nodes.flatMap(n => [...(near.get(n) ?? [])].filter(x => !u.nodes.includes(x)).flatMap(x => placedActs(x, k))))
    cur.set(k, u.pool.find(x => !mine.has(x) && !around.has(x)) ?? u.pool.find(x => !mine.has(x)) ?? u.pool[0]!)
    placed.add(k)
  }
  /* then repair: whatever still meets its own game around it moves on to the next free one */
  for (let pass = 0; pass < PASSES; pass++) {
    let changed = false
    for (const id of ids) {
      const ks = of.get(id)!
      ks.forEach((k, ki) => {
        const u = units.get(k)!
        if (u.pool.length < 2) return
        // the other games of its own node(s) that it must differ from: the fixed ones and those before it
        const mine = new Set<string>([...u.nodes.flatMap(n => (of.get(n) ?? []).filter((x, xi) => x !== k && (units.get(x)!.pool.length < 2 || n !== id || xi < ki)).map(x => cur.get(x)!)), ...filler(k)])
        const around = new Set<string>(u.nodes.flatMap(n => [...(near.get(n) ?? [])].filter(x => !u.nodes.includes(x)).flatMap(x => acts(all.get(x)!))))
        const now = cur.get(k)!
        if (!mine.has(now) && !around.has(now)) return
        // the first of its pool free everywhere; else free in its own node (two ways of one node differ where they can)
        const pick = u.pool.find(x => !mine.has(x) && !around.has(x)) ?? (mine.has(now) ? u.pool.find(x => !mine.has(x)) : undefined)
        if (pick && pick !== now) { cur.set(k, pick); changed = true }
      })
    }
    if (!changed) break
  }
  const map: Record<string, ActId> = {}
  for (const k of units.keys()) if (!/^(line|full):/.test(k) && cur.get(k) !== base.get(k)) map[k] = cur.get(k)!
  return {map: Object.fromEntries(Object.entries(map).sort(([a], [b]) => a.localeCompare(b))), orders, acts}
}

export function render(map: Record<string, ActId>): string {
  return `/**
 * LIFE · the hood — THE SPREAD OF THE MINI-GAMES (generated by \`scripts/life/story/way-acts.ts\`; do not edit by hand).
 * A way whose own game is played by a node around it (within ACT_WINDOW, on any club's story order) plays the first other
 * game of its pool (\`way-acts.ts → wayActBase\`). Only the ways that change are listed. Audit 21.12.2026.
 */
import type {ActId} from './script/types'

export const SPREAD: Readonly<Record<string, ActId>> = {
${Object.entries(map).map(([k, v]) => `  '${k}': '${v}',`).join('\n')}
}
`
}

if (process.argv[1] && /way-acts\.ts$/.test(process.argv[1])) {
  const {map, orders, acts} = spread()
  writeFileSync(OUT, render(map))
  console.log(`${Object.keys(map).length} ways moved`)
  for (const [club, o] of Object.entries(orders)) {
    const r = actRepeats(o, acts)
    console.log(`${club}: ${r.length} repeat(s) within ${ACT_WINDOW}${r.length ? `: ${r.slice(0, 12).map(x => `${x.after}→${x.id} ${x.act}`).join(', ')}` : ''}`)
  }
}
