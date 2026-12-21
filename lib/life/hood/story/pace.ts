/**
 * LIFE · the hood — THE PACE PASS (owner, 20.12.2026, binding: "הדגש על קצב מהיר של מעבר בין פעילות לשחקן... שהפעילות
 * תהיה כמעט תמידית, להוריד משמעותית נסיעות והליכות. להוריד משמעותית דיאלוגים"). Pure.
 *
 * A way is what he does, not the road between the things he does. Applied once to every way of the life as it is
 * assembled (`stages.ts`), so the director, the hood, the way-acts and the master script all read the same steps:
 *  · a walk that leads only to another walk is cut: a `reach` with a later move after it is the road, not a stop
 *    (the cut lands him at the next thing he does; the place he ends at is kept);
 *  · two lines in a row to the same person are one conversation: the last is kept;
 *  · a way that ends in a line to the person the chapter ends with is one conversation with its end: the chapter's own
 *    last word (the converge) is said, the way's extra line before it is not. A way that is only that line keeps it.
 * Nothing that carries a fact, a choice or a consequence moves: effects, challenges, choices and the converge stay as
 * written, a fetch (`collect`) is something he does, never cut, and a step a game opens on stays where it is. The pilots of PR #858 and THE WORKER's Hapoel track
 * keep their own steps (they are reviewed beat by beat elsewhere).
 *
 * THE DEEP CUT (coordinator follow-up, 21.12.2026: the owner asked for walks and rides cut SIGNIFICANTLY, and the first
 * pass took 1200 → 1181). Past childhood (from thirteen), a `reach` that is not the step the way's game opens on is pure
 * travel: it carries no line, no act and no fetch, so it is cut wherever it stands (two walks to one place are one place,
 * a walk before a line is the line). A way is never left empty: a way that is only a walk keeps its last walk. Childhood
 * keeps its walks (the first streets he learns are the story there), and so does the last chapter, which walks them back.
 */
import type {Mission, StoryStep} from './types'

/** missions whose steps are directed beat by beat elsewhere and are left exactly as written */
export const PACE_KEEP = (id: string): boolean => id === 'the-way-in' || id.startsWith('hta-')

/** a step the pass never cuts, by its index in the way as written: a line that opens its own game (`actAfterSay`), the step
 *  a way's mini-game opens after (`wayAct`), or anything else that is the activity itself */
export type KeepStep = (i: number) => boolean
const NONE: KeepStep = () => false

/** the indices (into the way as written) the pass keeps; `pacedSteps` is these steps */
export function pacedIndices(steps: readonly StoryStep[], endsWith: string | null, keep: KeepStep = NONE, deep = false, hold: KeepStep = NONE): number[] {
  // past childhood what the deep cut holds (a game's place, a hall visit, a walk a line speaks of) is held from every rule
  const held: KeepStep = deep ? i => keep(i) || hold(i) : keep
  // the road: a reach followed later by another move
  let ix = steps.map((_, i) => i).filter(i => held(i) || steps[i]!.do !== 'reach' || !steps.slice(i + 1).some(x => x.do !== 'talk'))
  // one conversation: two lines in a row to the same person
  ix = ix.filter((i, k) => { const s = steps[i]!, nx = ix[k + 1] === undefined ? null : steps[ix[k + 1]!]!; return held(i) || !(s.do === 'talk' && nx?.do === 'talk' && nx.who === s.who) })
  // the way's last line to the person the chapter ends with, when something is done before it
  const li = ix[ix.length - 1], last = li === undefined ? null : steps[li]!
  if (ix.length > 1 && last?.do === 'talk' && !held(li!) && endsWith !== null && last.who === endsWith) ix = ix.slice(0, -1)
  // the deep cut, after the conversation is merged with its end: past childhood every walk that is not held is travel;
  // a way that would be left with nothing keeps its last step
  if (deep) { const kept = ix.filter(i => held(i) || steps[i]!.do !== 'reach'); ix = kept.length ? kept : ix.slice(-1) }
  return ix
}

export function pacedSteps(steps: readonly StoryStep[], endsWith: string | null, keep: KeepStep = NONE, deep = false, hold: KeepStep = NONE): StoryStep[] {
  return pacedIndices(steps, endsWith, keep, deep, hold).map(i => steps[i]!)
}

/** what the pass would take out of a mission's ways as written (the measure in tests and the PR): road legs and lines */
export function paceCut(m: Pick<Mission, 'approaches' | 'converge'>, keep: (a: Mission['approaches'][number]) => KeepStep = () => NONE): {legs: number; lines: number} {
  const end = m.converge.do === 'talk' ? m.converge.who : null
  let legs = 0, lines = 0
  for (const a of m.approaches) { const was = a.steps, now = pacedSteps(was, end, keep(a))
    legs += was.filter(s => s.do !== 'talk').length - now.filter(s => s.do !== 'talk').length
    lines += was.filter(s => s.do === 'talk').length - now.filter(s => s.do === 'talk').length }
  return {legs, lines}
}

/** the pass over the assembled life, in place, once: every module that holds a mission reads the paced ways */
const PACED = new WeakSet<object>()
/** every way's steps as written, before the pass (the tests compare the kept missions against them, step for step) */
const WRITTEN = new WeakMap<object, readonly StoryStep[]>()
export const writtenSteps = (a: Mission['approaches'][number]): readonly StoryStep[] => WRITTEN.get(a) ?? a.steps
/** the layouts a saved step index can refer to, as indices into the way as written: `first` is the pass of 20.12.2026
 *  (#871, no deep cut), `now` is the pass as it stands (matchday.ts → loadStep maps an older save's step through them) */
const LAYOUT = new WeakMap<object, {first: readonly number[]; now: readonly number[]}>()
export const layoutOf = (a: Mission['approaches'][number]): {written: number; first: readonly number[]; now: readonly number[]} => {
  const w = writtenSteps(a).length, l = LAYOUT.get(a), all = [...Array(w).keys()]
  return {written: w, first: l?.first ?? all, now: l?.now ?? all}
}
/** the deep cut applies from this age (childhood, six to twelve, keeps its walks) */
export const DEEP_FROM = 13
/** chapters whose walk IS the story, kept from the deep cut: the last chapter walks back, stop by stop, the route learned at
 *  eight (ending.ts → LAST, WAY_IN) */
export const WALK_IS_THE_STORY: ReadonlySet<string> = new Set(['the-way-home'])
export const deepCut = (m: Pick<Mission, 'id' | 'age'>): boolean => m.age >= DEEP_FROM && !WALK_IS_THE_STORY.has(m.id)
/** the places a line can name, by the place a walk goes to (English words: the canon the other languages translate) */
const PLACE_WORDS: Readonly<Record<string, RegExp>> = {
  ground: /\b(gates?|ground|stadium|turnstiles?|stands?|terraces?|stairs)\b/i, pitch: /\b(pitch|field|goal ?posts?)\b/i,
  corner: /\bcorner\b/i, school: /\b(school|hall|gym|playground|court|free-throw|doorway|press)\b/i, home: /\b(home|house|kitchen|flat|door)\b/i,
  kiosk: /\b(kiosk|counter)\b/i, station: /\b(station|platform|train)\b/i,
}
/** a line that tells him to go somewhere: the walk it speaks of is the scene */
const MOVES = /\b(walk|walks|walking|walked|run|runs|running|ran|the long way|the other way|the back way|round the back|go round|go back|cross|across|follow|on foot|turns? you round|drive|drives|driving|ride|rides|riding|out of the window|straight to|take it to|bring it to)\b/i
/**
 * The walks a way's own lines speak of (indices into the way as written): a line that tells him to move keeps every walk
 * of the way; a line that names a place keeps the walk to that place ("Wrong gate, son" keeps the walk to the ground).
 * Past childhood only (childhood keeps its walks). The lines are the way's label (`story.m.<id>.a.<way>`) and its own talks. Generated into pace-lines.ts.
 */
export function lineHolds(m: Pick<Mission, 'id'>, a: Pick<Mission['approaches'][number], 'id'>, steps: readonly StoryStep[], word: (k: string) => string | undefined): number[] {
  const lines = [word(`story.m.${m.id}.a.${a.id}`) ?? '', ...steps.flatMap(s => s.do === 'talk' ? [word(s.say) ?? ''] : [])].join(' ')
  const moves = MOVES.test(lines)
  return steps.flatMap((s, i) => s.do === 'reach' && (moves || PLACE_WORDS[s.at]?.test(lines)) ? [i] : [])
}
type Keeper = (m: Mission, a: Mission['approaches'][number]) => KeepStep
/**
 * The pass over the assembled life, in place, once. `keep` holds what the first pass held (a game's own step, a line that
 * opens a game); `hold` adds what the deep cut must not take (a challenge's place, a hall visit, a walk a line speaks of).
 */
export function pace(missions: readonly Mission[], keep: Keeper = () => NONE, hold: Keeper = () => NONE): void {
  for (const m of missions) {
    for (const a of m.approaches) if (!WRITTEN.has(a)) WRITTEN.set(a, a.steps.map(s => ({...s})))
    if (PACE_KEEP(m.id)) continue
    const end = m.converge.do === 'talk' ? m.converge.who : null
    const ks = m.approaches.map(a => [keep(m, a), hold(m, a)] as const)
    m.approaches.forEach((a, n) => {
      if (PACED.has(a)) return
      PACED.add(a)
      // (what the deep cut holds is held from the deep cut; the first pass is as it went live)
      const [k, h] = ks[n]!
      const first = pacedIndices(a.steps, end, k), now = pacedIndices(a.steps, end, k, deepCut(m), h)
      LAYOUT.set(a, {first, now})
      ;(a as {steps: StoryStep[]}).steps = now.map(i => a.steps[i]!)
    })
  }
}

/** the step layout a save written now counts its `step` in (save.ts → HoodSave.pace): 2 is the deep cut (21.12.2026) */
export const PACE_LAYOUT = 2
/** when the first pass (#871) went live: a save without a layout stamp from after this counts in the first pass's steps */
export const FIRST_PASS_AT = Date.parse('2026-12-20T22:23:35Z')
export type SavedLayout = 'now' | 'first' | 'written'
export const savedLayout = (s: {pace?: number; at?: number}): SavedLayout => s.pace === PACE_LAYOUT ? 'now' : typeof s.at === 'number' && s.at >= FIRST_PASS_AT ? 'first' : 'written'
/**
 * A saved step (counted from the job's first step) in an older layout → the same place in the way as it is now: the first
 * step still on the way at or after the one he stood at (a cut walk lands him at the next thing he does, never past it).
 * Steps past the way's own (the converge, and the barrier after it) keep their distance from the end.
 */
export function mapStep(a: Mission['approaches'][number], from: SavedLayout, k: number): number {
  if (from === 'now' || k < 0) return k
  const l = layoutOf(a), old = from === 'first' ? l.first : [...Array(l.written).keys()]
  if (k >= old.length) return l.now.length + (k - old.length)
  const w = old[k]!, q = l.now.findIndex(x => x >= w)
  return q === -1 ? l.now.length : q
}
