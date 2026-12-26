/**
 * LIFE · THE REHEARSAL (26.12.2026, rule life-games-one-cast 34). The people of a drawn game are photographed when the
 * picture first draws them, so whoever comes in halfway was not there yet: a boy's scarf was tied in the air on nobody.
 * Before his clock starts the act is played to its end twice where nobody sees it, once by a hand and once by no hand, and
 * every state worth a look is given to the painter: whoever is in any of them is asked for now.
 */
import {actDone, actStep, actTap, newAct, type ActState} from './acts'
import type {ActId} from '../story/script/types'

const FRAME = 1 / 30, LONGEST = 100, EVERY = 3
/** what the picture turns on: a new phase, a new outcome, a new person */
const turnOf = (s: ActState): string => { const q = s as unknown as Record<string, unknown>; return ['phase', 'out', 'kid', 'done', 'act2', 'stage', 'step'].map(k => { const v = q[k]; return typeof v === 'object' && v ? 1 : v }).join('|') }

export function* rehearse(o: {act: ActId; seed: number; v?: string; level?: number; mode?: 'pass' | 'shoot'}): Generator<ActState, void> {
  for (const hand of [true, false]) {
    const s = newAct(o.act, {seed: o.seed, mode: o.mode, v: o.v, level: o.level ?? 0})
    let was = '', seen = 0, looks = 0, tap = 1, after = 0
    for (let t = 0; t < LONGEST && looks < 30; t += FRAME) {
      const now = turnOf(s)
      if (now !== was || t - seen >= EVERY) { was = now; seen = t; looks++; yield s }
      if (actDone(s)) { after += FRAME; if (after > 1.6) { yield s; break } if (after > 0.8 && seen < t - 0.5) { seen = t; yield s } }
      if (hand && t >= tap && !actDone(s)) { actTap(s); tap = t + 0.8 }
      actStep(s, FRAME)
    }
  }
}
