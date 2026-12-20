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

export function pacedSteps(steps: readonly StoryStep[], endsWith: string | null, keep: KeepStep = NONE, deep = false): StoryStep[] {
  // the road: a reach followed later by another move
  let ix = steps.map((_, i) => i).filter(i => keep(i) || steps[i]!.do !== 'reach' || !steps.slice(i + 1).some(x => x.do !== 'talk'))
  // the deep cut: past childhood every walk that is not a game's own step is travel; a way that is only walks keeps its last
  if (deep) { const kept = ix.filter(i => keep(i) || steps[i]!.do !== 'reach'); ix = kept.length ? kept : ix.slice(-1) }
  // one conversation: two lines in a row to the same person
  ix = ix.filter((i, k) => { const s = steps[i]!, nx = ix[k + 1] === undefined ? null : steps[ix[k + 1]!]!; return keep(i) || !(s.do === 'talk' && nx?.do === 'talk' && nx.who === s.who) })
  // the way's last line to the person the chapter ends with, when something is done before it
  const li = ix[ix.length - 1], last = li === undefined ? null : steps[li]!
  if (ix.length > 1 && last?.do === 'talk' && !keep(li!) && endsWith !== null && last.who === endsWith) ix = ix.slice(0, -1)
  return ix.map(i => steps[i]!)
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
/** the deep cut applies from this age (childhood, six to twelve, keeps its walks) */
export const DEEP_FROM = 13
/** chapters whose walk IS the story, kept from the deep cut: the last chapter walks back, stop by stop, the route learned at
 *  eight (ending.ts → LAST, WAY_IN) */
export const WALK_IS_THE_STORY: ReadonlySet<string> = new Set(['the-way-home'])
export const deepCut = (m: Pick<Mission, 'id' | 'age'>): boolean => m.age >= DEEP_FROM && !WALK_IS_THE_STORY.has(m.id)
export function pace(missions: readonly Mission[], keep: (m: Mission, a: Mission['approaches'][number]) => KeepStep = () => NONE): void {
  for (const m of missions) {
    for (const a of m.approaches) if (!WRITTEN.has(a)) WRITTEN.set(a, a.steps.map(s => ({...s})))
    if (PACE_KEEP(m.id)) continue
    const end = m.converge.do === 'talk' ? m.converge.who : null
    for (const a of m.approaches) {
      if (PACED.has(a)) continue
      PACED.add(a)
      ;(a as {steps: StoryStep[]}).steps = pacedSteps(a.steps, end, keep(m, a), deepCut(m))
    }
  }
}
