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
 */
import type {Mission, StoryStep} from './types'

/** missions whose steps are directed beat by beat elsewhere and are left exactly as written */
export const PACE_KEEP = (id: string): boolean => id === 'the-way-in' || id.startsWith('hta-')

/** a step the pass never cuts, by its index in the way as written: a line that opens its own game (`actAfterSay`), the step
 *  a way's mini-game opens after (`wayAct`), or anything else that is the activity itself */
export type KeepStep = (i: number) => boolean
const NONE: KeepStep = () => false

export function pacedSteps(steps: readonly StoryStep[], endsWith: string | null, keep: KeepStep = NONE): StoryStep[] {
  // the road: a reach followed later by another move
  let ix = steps.map((_, i) => i).filter(i => keep(i) || steps[i]!.do !== 'reach' || !steps.slice(i + 1).some(x => x.do !== 'talk'))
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
export function pace(missions: readonly Mission[], keep: (m: Mission, a: Mission['approaches'][number]) => KeepStep = () => NONE): void {
  for (const m of missions) {
    if (PACE_KEEP(m.id)) continue
    const end = m.converge.do === 'talk' ? m.converge.who : null
    for (const a of m.approaches) {
      if (PACED.has(a)) continue
      PACED.add(a)
      ;(a as {steps: StoryStep[]}).steps = pacedSteps(a.steps, end, keep(m, a))
    }
  }
}
