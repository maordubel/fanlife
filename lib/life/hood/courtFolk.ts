/**
 * LIFE · the hood — WHO IS AT THE COURT, AND WHAT THEY ARE DOING (owner, 26.12.2026: "they just stand there; let there be
 * something going on: some smoke, some drink, some play, some read a paper").
 * The children on the lines keep a ball; the grown-ups are along the edges, never in the way in and never on the lines:
 * one smokes with his friend who has a bottle, by the street wall; one reads his paper beside a bench; three sit on the
 * benches and watch. Nobody under age holds a cigarette or a bottle. Pure.
 */
import type {CourtPlan} from './places/court'

export type CourtDo = 'smoke' | 'beer' | 'paper' | 'bounce'
export type CourtBody = {x: number; z: number; face: number; sit?: true; idle?: CourtDo}

export function courtFolk(c: CourtPlan): CourtBody[] {
  const wall = c.walls[0]!, z = wall.z1 + 0.6, [a, b] = [c.benches[0]!, c.benches[1]!], bz = (a.z0 + a.z1) / 2
  // (the tree stands at the wall's near end and the tap at its far one: the two of them are between)
  const x = (wall.x0 + wall.x1) / 2
  return [
    {x: x - 0.55, z, face: Math.PI / 2 - 0.35, idle: 'smoke'}, {x: x + 0.55, z: z + 0.1, face: -Math.PI / 2 + 0.35, idle: 'beer'},
    {x: a.x1 + 0.75, z: bz, face: Math.PI, idle: 'paper'},
    {x: a.x0 + 0.6, z: bz, face: Math.PI, sit: true}, {x: b.x0 + 0.5, z: bz, face: Math.PI + 0.2, sit: true}, {x: b.x1 - 0.5, z: bz, face: Math.PI - 0.2, sit: true},
  ]
}
/** a child on the lines keeps a ball up, every other one */
export const onLinesDoes = (i: number): CourtDo | undefined => (i % 2 === 0 ? 'bounce' : undefined)
