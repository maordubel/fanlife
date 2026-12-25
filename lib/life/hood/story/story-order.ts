/**
 * LIFE · the hood — THE ORDER OF THE STORY, club by club: the missions a life on one club can hold, in the order the
 * canon ledger reads them (by age; the first morning before the first match; the spine, then the shared chapters, the
 * club's track, its own chapters, the path scenes, the small jobs, a big night's week, the week's standing work; each in
 * its written order). One source for the ledger (`scripts/life/story/ledger.ts`) and for the spread of the mini-games
 * (`scripts/life/story/way-acts.ts` → `way-acts-spread.ts`: no game twice within three nodes). Pure.
 */
import type {Mission} from './types'
import {LIFE_MISSIONS, LIFE_SPINE} from './stages'
import {BEFORE_SAME_AGE, CORE, NIGHT_BEFORE} from './order'
import {TRACKS, trackOfMission, stationId} from './tracks'
import {actAfterSay, cardOf, chapterOf, localOf} from './script'
import {wayAct} from './way-acts'
import {pathSceneOf} from './script/paths'
import {isPrep} from './heist'

/** what kind of node a mission is, as the ledger names it */
export const kindOf = (m: Mission): string => trackOfMission(m.id) ? 'track' : localOf(m.id) ? 'local' : CORE.includes(m.id) ? 'shared' : pathSceneOf(m.id) ? 'path' : m.prep ? 'big-night-week' : m.kind === 'main' ? 'chapter' : m.kind === 'standing' ? 'standing' : 'small-job'

const trackFlagOf = (m: Mission): string | null => (m.needs?.has ?? []).find(f => f.startsWith('track:') && !f.slice(6).includes(':'))?.slice(6) ?? null
/** the club a mission belongs to (null: every club's life holds it) */
export const missionClub = (m: Mission): string | null => trackOfMission(m.id)?.club ?? localOf(m.id)?.club ?? trackFlagOf(m)
/** the missions a life on this club can hold */
export const clubMissions = (club: string, missions: readonly Mission[] = LIFE_MISSIONS): Mission[] => missions.filter(m => { const c = missionClub(m); return !c || c === club })

const KIND_RANK: Readonly<Record<string, number>> = {chapter: 0, shared: 1, track: 2, local: 3, path: 4, 'small-job': 5, 'big-night-week': 6, standing: 7}
const SPINE_IX = new Map(LIFE_SPINE.flatMap((slot, i) => slot.map(id => [id, i] as const)))
const CORE_IX = new Map(CORE.map((id, i) => [id, i]))

/** the missions of a club's life in story order (the ledger's order) */
export function storyOrder(club: string, mine: readonly Mission[] = clubMissions(club)): Mission[] {
  const t = TRACKS.find(x => x.club === club)
  const trackIx = new Map((t?.stations ?? []).map((s, i) => [stationId(t!, s), i]))
  const rank = (m: Mission) => SPINE_IX.get(m.id) ?? CORE_IX.get(m.id) ?? trackIx.get(m.id) ?? 999
  const first = (m: Mission) => (BEFORE_SAME_AGE.has(m.id) ? 0 : 1)
  // a big night's prep stands just before its night (the director offers it only while the night is ahead); its Monday after the night's own chain
  const byId = new Map(mine.map(m => [m.id, m]))
  // (a station whose night came first stands just before the chapter that waits for it: order.ts → NIGHT_BEFORE)
  const waits = new Map(Object.entries(NIGHT_BEFORE).flatMap(([main, stations]) => stations.map(s => [s, main] as const)))
  const own = (m: Mission, at: Mission) => (at === m ? 2 : waits.has(m.id) ? 0 : 1)
  const anchor = (m: Mission) => (isPrep(m) && byId.get(m.prep!)) || byId.get(waits.get(m.id) ?? '') || m
  return mine.slice().sort((x, y) => { const a = anchor(x), b = anchor(y); return a.age - b.age || first(a) - first(b) || KIND_RANK[kindOf(a)]! - KIND_RANK[kindOf(b)]! || rank(a) - rank(b) || own(x, a) - own(y, b) || x.id.localeCompare(y.id) })
}

/* ───────────── the mini-games along that order (audit 21.12.2026: the same game three nodes running) ───────────── */
/** no game is played twice within three consecutive nodes in story order: a node's games are not the two nodes' before it */
export const ACT_WINDOW = 2
/** the games a node plays: every way's game and every line that opens one (the ledger's `acts`, without the skills) */
export function nodeActs(m: Mission): string[] {
  const out = new Set<string>()
  for (const a of m.approaches) {
    const w = wayAct(m, a.id); if (w) out.add(w.act)
    for (const s of a.steps) if (s.do === 'talk') { const x = actAfterSay(s.say); if (x) out.add(x) }
  }
  return [...out]
}
/** the screenplay scenes a node plays (a chapter's, an arc's, a card's) */
const scenesOf = (id: string): readonly string[] => chapterOf(id)?.scenes ?? cardOf(id)?.scenes ?? []
/** two nodes that tell one scene of the screenplay (a card that replays its chapter's morning, the arc's press box) */
export const sameScene = (a: string, b: string): boolean => { const x = scenesOf(a); return scenesOf(b).some(s => x.includes(s)) }
/** each time a node plays a game one of the ACT_WINDOW nodes before it played (in story order); one scene told twice may */
export function actRepeats(order: readonly Mission[], acts: (m: Mission) => readonly string[] = nodeActs, window = ACT_WINDOW): {id: string; act: string; after: string}[] {
  const of = order.map(acts), out: {id: string; act: string; after: string}[] = []
  order.forEach((m, i) => { for (const a of of[i]!) for (let j = i - 1; j >= Math.max(0, i - window); j--) if (of[j]!.includes(a) && !sameScene(order[j]!.id, m.id)) { out.push({id: m.id, act: a, after: order[j]!.id}); break } })
  return out
}
