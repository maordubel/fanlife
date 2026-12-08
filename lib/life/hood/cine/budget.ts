/**
 * LIFE · CINE — the phone's budget while a film plays (the brief, 8.12.2026: under 500 draw calls and 600k triangles),
 * and what each film was MEASURED at on the QA stand (`/qa/life-cine`, quality lite, 390×844, `window.__cine.seek` over
 * every shot: the heaviest frame). A new measurement replaces the row; the test holds every row under the budget.
 */
import type {CineId} from './types'

export const CINE_BUDGET = {calls: 500, tris: 600_000} as const
export type Measured = {calls: number; tris: number; /** the beat of the heaviest frame */ beat: string; on: string}
export const CINE_MEASURED: Readonly<Record<CineId, Measured>> = {
  open: {calls: 165, tris: 237908, beat: 'lift', on: '2026-12-08'},
  'first-match': {calls: 161, tris: 199683, beat: 'walk-home', on: '2026-12-08'},
  'first-away': {calls: 142, tris: 226358, beat: 'erupt', on: '2026-12-08'},
  'cup-final': {calls: 119, tris: 275258, beat: 'room', on: '2026-12-08'},
  'dream-dies': {calls: 94, tris: 232722, beat: 'silence', on: '2026-12-08'},
  derby: {calls: 104, tris: 179622, beat: 'erupt', on: '2026-12-08'},
  'last-away': {calls: 96, tris: 286626, beat: 'room', on: '2026-12-08'},
}
