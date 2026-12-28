/**
 * LIFE · the hood — TO TWO, on the court (the owner's screenplay, 1:18–3:00: "go down for two against two, to two goals").
 * He steps into the centre circle, the children make room, and the press opens the game itself: give and go with a score
 * (`acts3d/moves.ts`, `v: 'two'`; owner, 26.12.2026: "to two is not a good game, make it a real graphic experience").
 * Here is only what the street needs: where it is offered, and what the end of it leaves in his life. Pure.
 */
import {TWO} from './acts3d/moves'
import type {Anchor} from './acts3d/types'
import type {CourtPlan} from './places/court'
import type {ActId} from './story/script/types'
import type {StoryState} from './story/types'

export const COURT_ACT: ActId = 'first-touch'
export const COURT_CIRCLE = 2.3
export const WON_FLAG = 'court:won', WINS_FLAG = 'court:wins'
/** he is where a game begins: inside the centre circle */
export const inCircle = (c: CourtPlan, x: number, z: number): boolean => Math.hypot(c.centre.x - x, c.centre.z - z) < COURT_CIRCLE

/** the game is played where he stands, on the court's own lines, at the goal at its western end */
export const courtAnchor = (c: CourtPlan): Anchor => ({x: c.lines.x0 + TWO.goalV, z: c.centre.z, yaw: -Math.PI / 2})

/** what a game leaves: a win is counted, the first one is remembered; one he walked off leaves nothing */
export function courtEnd(flags: Record<string, unknown>, st: StoryState): {state: StoryState; won: boolean; us: number; them: number; key: 'won' | 'lost' | 'left'; sub: 'won.first' | 'won.sub' | 'lost.sub' | null} {
  const us = Number(flags['court:us']) || 0, them = Number(flags['court:them']) || 0, won = us >= 2, over = won || them >= 2, first = won && !st.flags[WON_FLAG]
  const state: StoryState = !won ? st : {...st, flags: {...st.flags, [WON_FLAG]: true, [WINS_FLAG]: (Number(st.flags[WINS_FLAG]) || 0) + 1}, ...(first ? {rep: st.rep + 1, bonds: {...st.bonds, mate: (st.bonds.mate ?? 0) + 1}} : {})}
  return {state, won, us, them, key: won ? 'won' : over ? 'lost' : 'left', sub: first ? 'won.first' : won ? 'won.sub' : over ? 'lost.sub' : null}
}
