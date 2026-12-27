/**
 * LIFE · the hood — the ghost hand for the GOLD bible's acts and the arcs' acts (`bible.ts`, `arcs.ts`): the same
 * contract as `demos.ts`, one short gesture on a fresh copy of the act, ending inside the demo's loop.
 */
import type {Pt} from './acts'
import type {Stroke} from './demos'
import {CUFFS, GIVE, MIC, RUN, TRIALS, coneAt, type Crates, type Encore, type Rebuild, type Trials} from './bible'
import {COMBO, CREST, EXHIBIT, LOST, SIGN, signY, type Exhibit, type Lost} from './arcs'

const P = (x: number, y: number): Pt => ({x, y})
const tap = (at: number, p: Pt): Stroke => ({at, dur: 0.08, pts: [p]})

export function goldDemo(s: {act: string} & Record<string, unknown>): Stroke[] | null {
  switch (s.act) {
    case 'chalk-goal': case 'cup-table': { const q = (s as unknown as Rebuild).pieces[0]!; return [{at: 0.3, dur: 1.4, pts: [q.tray, P((q.tray.x + q.home.x) / 2, q.home.y + 0.1), q.home]}] }
    case 'dust-trials': { const side = (s as unknown as Trials).sides[0]; const x = side === 'L' ? 0.3 : 0.7; return [{at: coneAt(0) - 0.15, dur: 0.2, pts: [P(0.5, 0.7), P(x, 0.7)]}].filter(k => k.at + k.dur < 2.5) }
    case 'platform-run': case 'concourse-walk': return [{at: 0.2, dur: 2.1, pts: [P(0.5, 0.9), P(0.42, 0.62), P(0.55, 0.4), P(RUN.door.x, 0.25)]}]
    case 'crate-shift': { const k = (s as unknown as Crates).kinds[0]; return [{at: 0.4, dur: 0.5, pts: [P(0.5, 0.4), P(k === 'glass' ? 0.18 : 0.82, 0.45)]}] }
    case 'touchline-mic': return [{at: 0.2, dur: 2.2, pts: [P(MIC.cue.x + 0.08, MIC.cue.y + 0.06), P(MIC.cue.x, MIC.cue.y), P(MIC.cue.x - 0.01, MIC.cue.y + 0.01)]}]
    case 'dads-pace': { const p = s.period as number; return [tap(p, P(0.5, 0.6)), tap(p * 2 - 0.2 > 2.4 ? 2.3 : p * 2, P(0.5, 0.6))].filter(k => k.at < 2.45) }
    case 'cuff-roll': return [{at: 0.3, dur: 0.45, pts: [P(CUFFS.at[0].x, CUFFS.at[0].y), P(CUFFS.at[0].x, CUFFS.at[0].y - 0.12)]}, {at: 1.2, dur: 0.45, pts: [P(CUFFS.at[1].x, CUFFS.at[1].y), P(CUFFS.at[1].x, CUFFS.at[1].y - 0.12)]}]
    case 'keepsake-give': return [{at: 0.2, dur: 2.2, pts: [P(GIVE.home.x, GIVE.home.y), P(0.5, 0.74), P(GIVE.hands.x, GIVE.hands.y), P(GIVE.hands.x, GIVE.hands.y)]}]
    case 'encore-beat': { const n = (s as unknown as Encore).notes[0]!; return [{at: n.at, dur: Math.min(n.len, 2.45 - n.at), pts: [P(0.5, 0.78), P(0.5, 0.78)]}] }
    case 'raid-slip': return [{at: 0.3, dur: 1.6, pts: [P(0.5, 0.9), P(0.5, 0.88)]}]
    case 'drum-tempo': return [tap(0.5, P(0.5, 0.8)), tap(1.0, P(0.5, 0.8)), {at: 1.3, dur: 0.3, pts: [P(0.3, 0.5), P(0.7, 0.5)]}, tap(2.0, P(0.5, 0.8))]
    case 'guarantee-sign': return [{at: 0.2, dur: 2.1, pts: Array.from({length: 9}, (_, k) => { const x = SIGN.x0 + (SIGN.x1 - SIGN.x0) * k / 8; return P(x, signY(x)) })}]
    case 'crest-kit': return [{at: 0.3, dur: 1.3, pts: [P(0.2, 0.8), P(0.35, 0.55), CREST.shirt]}]
    case 'lost-child': { const l = s as unknown as Lost; return [tap(0.4, P(0.27, 0.87)), tap(1.1, P(0.73, 0.87)), tap(1.9, LOST.at[l.truth])] }
    case 'leaflet-ledger': return [tap(0.6, P(0.2, 0.5)), tap(1.4, P(0.45, 0.5))]
    case 'combo-two': return [{at: COMBO.first - 0.1, dur: 0.25, pts: [P(0.65, 0.55), P(0.3, 0.55)]}]
    case 'exhibition': { const q = (s as unknown as Exhibit).items[0]!; return [{at: 0.3, dur: 1.4, pts: [q.home, P(0.2, 0.5), P(0.14, 0.26)]}] }
    default: return null
  }
}
/** (the constants the demos read, kept in one place so a retune of an act moves its demo too) */
export const DEMO_REFS = {TRIALS, EXHIBIT} as const
