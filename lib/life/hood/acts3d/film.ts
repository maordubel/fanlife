/**
 * LIFE · the acts in the street — EVERY ACT IS A FILM (owner, 23.12.2026: "treat every mission, challenge and mini-game
 * as a film of its own … as if it were the most important one in the game"). Pure: the shots and the sound of each act.
 *
 *   entry   two or three cuts that show what is at stake (the thing, the one who stands in the way, him) and then
 *           settle into the lens he plays through. Shown under the title; pressing PLAY leaves it at any moment.
 *   exit    the picture after the last touch: up with him when it went well, slowly away from him when it did not.
 *   air     what the place sounds like while he is in it, from the owner's own recordings only (`maor-*`).
 *   cues    one sound on a cut, by the game's own names (`sfx.ts`).
 *
 * A shot is cut to, then moves slowly (`life-direction-craft.md`: the hook first, show and then say). Under reduced
 * motion there is no film: the act opens on its own lens.
 */
import type {MusicTrack} from '../music'
import type {SfxName} from '../sfx'
import type {TossS} from './ballback'
import type {HandS} from './hand'
import {outside, type CabS} from './cab'
import type {SwapS} from './swap'
import type {MarkS} from './mark'
import type {UpS} from './shoulders'
import type {RideS} from './drive'
import {DOOR, type BusS} from './bus'
import {allUp, type ChantS} from './chant'
import {bare, type ClothS} from './cloth'
import {upsideDown, type MosaicS} from './mosaic'
import {short, type PressS} from './press'
import type {FriskS} from './frisk'
import {FRISK, GATE_V, IN_END} from './frisk'
import {KICK3, type KickS} from './kick'
import {ROOF, type RoofS} from './roof'
import {RUN, type RunS} from './run'
import {RALLY} from './rally'
import {CAPS} from './caps'
import {besideOf, mouthV, type MovesS} from './moves'
import {HOTEL} from './wake'
import {plugAct, plugOf} from './plugs'
import {def3d} from './index'
import {glassOf} from './project'
import {alone, type MarchS} from './march'
import {silence, type CapoS} from './capo'
import type {SneakS} from './sneak'
import type {WakeS} from './wake'
import type {ConvoyS} from './convoy'
import type {Act3dState, ArenaCam, Kind, L3} from './types'

type View = {at: L3; look: L3; fov: number}
export type FilmShot = {s: number; a: View; b: View; cue?: SfxName; /** the title stays on this one (the act's own lens stands too close under it) */ stay?: true}
export type FilmAir = {name: string; level: number; /** the place alone is heard: no music over it */ dry?: true}
/** a cut: the lens is there at once; within a shot it follows the eased path */
export const CUT = 1000

const v3 = (u: number, y: number, v: number): L3 => ({u, y, v})
const shot = (s: number, a: [L3, L3, number], b: [L3, L3, number], cue?: SfxName): FilmShot => ({s, a: {at: a[0], look: a[1], fov: a[2]}, b: {at: b[0], look: b[1], fov: b[2]}, ...(cue ? {cue} : {})})
const near = (p: L3, d: L3): L3 => ({u: p.u + d.u, y: p.y + d.y, v: p.v + d.v})

/** the entry, by the kind of act and what is on the ground in it */
export function entryOf(s: Act3dState): FilmShot[] {
  const K = KICK3
  switch (s.kind) {
    case 'kick': {
      const ball = v3(K.rest.u, 0.12, K.rest.v)
      return [
        // the ball on the chalk (from its open side: his own leg stands on the other), and past it the one who has to be beaten
        shot(1.7, [near(ball, v3(0.14, 0.12, -1.15)), v3(0.1, 0.75, K.goalV), 40], [near(ball, v3(0.1, 0.09, -0.9)), v3(0, 0.8, K.goalV), 37], 'bounce'),
        // from the far side: him, small, with everything in front of him
        shot(1.9, [v3(1.9, 1.05, K.goalV - 1.3), v3(0, 1, 0), 34], [v3(1.5, 1.15, K.goalV - 1.6), v3(0, 1.1, 0), 30]),
      ]
    }
    // one touch: along the bricks to the chalk square, forty years of balls on them; then the two of them, from the wall
    case 'rally': return [
      shot(1.8, [v3(-2.4, 1.15, RALLY.wallV - 1.1), v3(0.7, 1.2, RALLY.wallV), 44], [v3(-1.5, 1.2, RALLY.wallV - 1.3), v3(1.0, 1.2, RALLY.wallV), 40], 'bounce'),
      shot(1.9, [v3(1.5, 0.35, RALLY.wallV - 1.6), v3(-0.05, 1.0, RALLY.feetV), 36], [v3(1.0, 0.45, RALLY.wallV - 2.1), v3(-0.05, 1.05, RALLY.feetV), 33]),
    ]
    // bottle caps: from where a cap lies, the wall a long way off; then his face over it, at the height of the ground
    case 'caps': return [
      shot(1.8, [v3(0.26, 0.24, CAPS.startV - 0.6), v3(0, 0.12, CAPS.wallV), 38], [v3(0.16, 0.22, CAPS.startV - 0.3), v3(0, 0.1, CAPS.wallV), 34], 'coins'),
      shot(1.9, [v3(0.5, 0.3, CAPS.startV + 1.35), v3(-0.02, 0.62, 0), 40], [v3(0.3, 0.36, CAPS.startV + 1.1), v3(-0.02, 0.68, 0), 36]),
    ]
    // the give and go: the goal, and everybody who stands before it; then from behind the two jackets, him with the ball
    case 'moves': return [
      shot(1.8, [v3(-1.6, 0.7, mouthV(s as MovesS) - 4.6), v3(0.1, 0.55, mouthV(s as MovesS)), 46], [v3(-0.8, 0.85, mouthV(s as MovesS) - 3.6), v3(0, 0.6, mouthV(s as MovesS)), 42], 'bounce'),
      shot(1.9, [v3(1.5, 1.0, -3.2), v3(0, 0.95, 2.5), 48], [v3(1.0, 1.7, -4.2), v3(0, 0.7, 3.4), 50]),
    ]
    case 'run': return (s as RunS).way === 'street' ? [
      // two pairs of shoes at a chalk line, and one of them has started already; then whose they are
      shot(1.7, [v3(2.15, 0.28, 1.5), v3(0.36, 0.12, 0.08), 46], [v3(1.95, 0.24, 1.4), v3(0.36, 0.14, 0.1), 43], 'step'),
      shot(1.9, [v3(-1.5, 1.05, 4.6), v3(0.5, 1.15, 0.6), 44], [v3(0.9, 1.0, 4.2), v3(0.6, 1.2, 0.4), 42]),
    ] : (s as RunS).way === 'leave' ? [
      // his back, and the street ahead with nobody in it
      shot(2, [v3(0.5, 1.7, -1.3), v3(0.1, 1.4, 6), 40], [v3(0.7, 1.75, -2.6), v3(0.1, 1.3, 8), 46]),
      shot(1.8, [v3(-1.1, 0.4, 2.6), v3(0, 0.9, 0), 46], [v3(-0.9, 0.5, 2.2), v3(0, 1.2, 0), 44], 'step'),
    ] : [
      // the bus, its doors open, and it will not wait
      shot(1.8, [v3(-1.2, 0.8, RUN.stop + 10), v3(RUN.busU - 0.6, 1.5, RUN.stop + 1), 44], [v3(-0.7, 0.9, RUN.stop + 8.6), v3(RUN.busU - 0.6, 1.55, RUN.stop + 1), 42], 'bus'),
      // the length of the road between him and it
      shot(1.9, [v3(-1.3, 1.15, 9), v3(0, 1.2, 0), 40], [v3(-0.9, 1.05, 5.4), v3(0, 1.25, 0), 42]),
    ]
    case 'carry': return [
      // up the stack, from his shoes: how high it is
      shot(2, [v3(1.4, 0.6, 2.5), v3(0, 0.95, 0.2), 44], [v3(1.15, 1.5, 2.5), v3(0, 2.0, 0.2), 46], 'bounce'),
      // the stall at the end of the way
      shot(1.7, [v3(1.8, 1.3, 9.2), v3(-0.9, 1.1, 17.6), 38], [v3(1.4, 1.35, 10.8), v3(-0.9, 1.15, 17.6), 34]),
    ]
    case 'rope': return [
      // the hands on the rope, then the whole end that is waiting for it
      shot(1.7, [v3(2.1, 1.1, 2.3), v3(0, 1.5, 0.2), 42], [v3(1.8, 1.15, 2.0), v3(0, 1.6, 0.25), 39], 'tick'),
      shot(2.1, [v3(-5.4, 1.5, -1.2), v3(1, 3.4, 9), 46], [v3(-4.2, 2.3, -2.4), v3(0.6, 3.6, 9), 48], 'crowd-swell'),
    ]
    case 'chant': return !(s as ChantS).lead ? [
      // along the row: nobody is singing
      shot(1.8, [v3(2.6, 2.9, 3.6), v3(-0.6, 2.7, 6), 42], [v3(1.7, 2.95, 3.3), v3(-0.6, 2.8, 6), 40], 'tick'),
      // and his face among them
      shot(2.1, [v3(-0.5, 3.0, 2.9), v3(0.1, 2.95, 6), 40], [v3(-0.25, 2.95, 3.5), v3(0.05, 2.95, 6), 36], 'crowd-swell'),
    ] : [
      // the drum first
      shot(1.7, [v3(3.5, 1.2, -1.3), v3(1.2, 1.2, 1.3), 42], [v3(3.1, 1.3, -0.9), v3(1.2, 1.3, 1.3), 39], 'bounce'),
      // and him with the end over him, waiting for somebody to start
      shot(2.1, [v3(-1.5, 0.75, -2.7), v3(0.3, 2.5, 8), 50], [v3(-1.1, 1.0, -3.6), v3(0.2, 2.6, 8), 50], 'crowd-swell'),
    ]
    case 'frisk': return [
      // the man at the gate, from below: he is searching everybody tonight
      shot(1.8, [v3(1.0, 0.85, GATE_V + FRISK.steward - 2.7), v3(0, 1.3, GATE_V + FRISK.steward), 40], [v3(0.75, 0.95, GATE_V + FRISK.steward - 2.25), v3(0, 1.45, GATE_V + FRISK.steward), 36], 'door'),
      // what is in his hand
      shot(1.7, [v3(-0.15, 1.35, GATE_V - 2.3), v3(-0.2, 1.24, GATE_V), 36], [v3(-0.15, 1.35, GATE_V - 1.95), v3(-0.2, 1.26, GATE_V), 33], 'tick'),
      // and all of him, in front of the gate: where does it go? (held: the round itself is played closer)
      {...shot(1.6, [v3(0.35, 1.25, GATE_V - 4.4), v3(0, 1.05, GATE_V), 44], [v3(0.2, 1.25, GATE_V - 4.1), v3(0, 1.05, GATE_V), 43]), stay: true},
    ]
    case 'sneak': return (s as SneakS).job === 'raid' ? [
      // hands and doors only (nobody sees the whole street until he is out of it): the three locks, one after another, then his eyes
      shot(2, [v3(-2.5, 1.15, 3.5), v3(-1.7, 1.1, 5.2), 34], [v3(1.3, 1.15, 3.5), v3(2.1, 1.1, 5.2), 34], 'tick'),
      shot(1.9, [v3(-1.1, 1.75, 3.7), v3(0.1, 1.5, 1.4), 32], [v3(-0.8, 1.7, 3.3), v3(0.1, 1.55, 1.4), 28], 'heart'),
    ] : [
      // from the ground: the way, its lamp, and nobody in it yet
      shot(1.9, [v3(-0.9, 0.35, 1.4), v3(0.4, 1.1, 9), 46], [v3(-0.5, 0.45, 2.6), v3(0.3, 1.1, 10), 44], 'heart'),
      // and the ones who wait for his sign
      shot(1.9, [v3(1.5, 0.85, 3.0), v3(-0.1, 0.8, -0.3), 40], [v3(1.1, 0.9, 2.5), v3(-0.05, 0.85, -0.3), 36], 'tick'),
    ]
    case 'convoy': return [
      // his hand on the throttle
      shot(1.8, [v3(2.5, 1.25, 1.7), v3(0.05, 0.85, 0.1), 42], [v3(2.15, 1.2, 1.6), v3(0.05, 0.9, 0.15), 38], 'beep'),
      // and all of them behind him, waiting for it
      shot(2.1, [v3(1.9, 0.5, 5.6), v3(-0.2, 1, -2), 42], [v3(1.2, 1.5, 6.6), v3(-0.2, 0.9, -4), 42], 'car'),
    ]
    case 'march': return (s as MarchS).way === 'dad' ? [
      // two hands
      shot(1.9, [v3(-0.35, 0.95, 1.75), v3(-0.24, 0.94, 0.04), 32], [v3(-0.28, 0.98, 1.45), v3(-0.24, 0.98, 0.04), 30], 'drum'),
      // and how far down he is among them
      shot(2, [v3(1.6, 0.7, 3.0), v3(-0.2, 1.15, -0.6), 44], [v3(1.1, 0.8, 3.6), v3(-0.2, 1.1, -0.8), 44], 'crowd-swell'),
    ] : [
      // the skin of the drum
      shot(1.7, [v3(0.95, 1.5, 1.5), v3(0, 1.1, 0.35), 36], [v3(0.7, 1.45, 1.25), v3(0, 1.12, 0.35), 32], 'drum'),
      // the street's feet, from the road
      shot(2.1, [v3(-1.6, 0.28, 4.4), v3(0.2, 0.9, -2), 46], [v3(-1.1, 0.4, 3.7), v3(0.1, 1.1, -2), 46], 'crowd-swell'),
    ]
    case 'wake': return [
      // every window is dark
      shot(1.9, [v3(-3.6, 1.0, 3.2), v3(0, 7.5, HOTEL.v), 50], [v3(-3.0, 1.1, 4.0), v3(0, 9, HOTEL.v), 50], 'tick'),
      // and one watch
      shot(1.8, [v3(2.6, 1.45, 3.1), v3(1.42, 1.15, 1.3), 34], [v3(2.3, 1.4, 2.7), v3(1.42, 1.2, 1.3), 29], 'tick'),
    ]
    case 'cloth': return [
      // the cloth, from the floor: as long as a bus, and nothing on it
      shot(2, [v3(-3.4, 2.6, -2.2), v3(0.3, 0, 6), 54], [v3(-2.4, 3.2, -2.6), v3(0.2, 0, 5.6), 52], 'heart'),
      // and the roller, full
      shot(1.8, [v3(2.0, 1.7, 2.4), v3(-0.1, 0.55, -0.3), 44], [v3(1.6, 1.6, 2.1), v3(-0.1, 0.6, -0.4), 38], 'tick'),
    ]
    case 'mosaic': return [
      // the end, and every card in it still blank
      shot(2, [v3(-5.6, 3.4, -9), v3(0.4, 4.0, 8), 50], [v3(-3.6, 3.0, -7.4), v3(0.2, 4.2, 8), 48], 'crowd-swell'),
      // his two hands
      shot(1.8, [v3(1.7, 1.5, 2.4), v3(0, 1.35, 0), 38], [v3(1.3, 1.5, 2.1), v3(0, 1.4, 0), 33], 'heart'),
    ]
    case 'press': return [
      // the wheel, and nobody's hand on it yet
      shot(1.8, [v3(1.7, 1.35, 0.1), v3(0.5, 1.2, 1.0), 38], [v3(1.45, 1.4, 0.15), v3(0.5, 1.22, 1.0), 32], 'tick'),
      // two friends across a table
      shot(2, [v3(1.8, 1.9, 2.9), v3(-0.3, 1.1, 0.8), 44], [v3(1.4, 1.75, 2.7), v3(-0.3, 1.15, 0.8), 41], 'heart'),
    ]
    case 'capo': return [
      // the stand, from his eyes
      shot(2, [v3(0.7, 2.6, -1.8), v3(0, 3.2, 8), 54], [v3(0.35, 2.5, -1.0), v3(0, 3.3, 8), 50], 'crowd-swell'),
      // his face, and behind it the match he will not see
      // (from the side of his free hand: the megaphone stood between the lens and his face)
      shot(1.8, [v3(-0.95, 2.0, 2.9), v3(0, 1.9, 0.4), 38], [v3(-0.6, 2.05, 2.5), v3(0, 1.95, 0.4), 32], 'drum'),
    ]
    case 'stall': return [
      // the board, laid out: everything he has to sell tonight
      shot(1.8, [v3(1.05, 1.5, 1.75), v3(0.1, 0.95, 0.75), 38], [v3(0.6, 1.45, 1.8), v3(0, 0.98, 0.75), 34], 'coins'),
      // and the road, coming at him
      shot(2, [v3(-1.5, 1.35, -1.5), v3(0.3, 1.25, 4), 50], [v3(-0.8, 1.6, -1.3), v3(0.1, 1.25, 4), 52], 'crowd-swell'),
    ]
    case 'swap': return [
      // two packs, two thumbs
      shot(1.8, [v3(1.25, 0.95, 0.95), v3(0, 0.7, 0.75), 38], [v3(0.95, 0.95, 0.9), v3(0, 0.72, 0.75), 32], 'page'),
      // and his face across them: he is already lying
      shot(1.9, [v3(0.5, 1.15, 0.15), v3(-0.1, 1.05, 1.5), 40], [v3(0.32, 1.12, 0.35), v3(-0.1, 1.08, 1.5), 32], 'tick'),
    ]
    case 'toss': return (s as TossS).v === 'gate' ? [
      // it came over the wall, and it is his now
      shot(1.8, [v3(1.9, 0.35, 1.9), v3(0, 0.7, 0.2), 44], [v3(1.5, 0.5, 1.7), v3(0, 0.85, 0.2), 38], 'bounce'),
      shot(1.9, [v3(-1.7, 1.2, -1.2), v3(0.3, 2.2, 4.4), 50], [v3(-1.0, 1.4, -1.6), v3(0.1, 2.3, 4.4), 48], 'crowd-swell'),
    ] : [
      // the smallest one in the ground
      shot(1.9, [v3(1.5, 0.5, 2.6), v3(0, 0.95, -0.2), 46], [v3(1.1, 0.7, 2.2), v3(0, 1.05, -0.2), 38], 'heart'),
      // and all of it in front of him
      shot(2, [v3(-1.1, 1.0, -1.3), v3(0.2, 1.7, 9), 52], [v3(-0.5, 1.5, -1.6), v3(0.1, 1.7, 9), 50], 'crowd-swell'),
    ]
    case 'paw': return [
      // the corner, and two eyes in it
      shot(2.1, [v3(0.9, 0.7, 1.7), v3(-0.62, 0.35, 3.55), 40], [v3(0.45, 0.6, 2.0), v3(-0.62, 0.36, 3.55), 33], 'heart'),
      // and somebody at the gate who has stopped
      shot(1.9, [v3(-1.5, 0.55, 2.9), v3(0.1, 0.95, 0), 44], [v3(-1.3, 0.6, 2.5), v3(0.1, 1.05, 0), 38], 'tick'),
    ]
    case 'hand': return (s as HandS).v === 'old' ? [
      // the same street, and he has stopped to look at it
      shot(2.1, [v3(1.7, 1.15, 2.4), v3(0.1, 1.2, 0.4), 42], [v3(1.2, 1.3, 2.1), v3(0.1, 1.3, 0.4), 36], 'heart'),
      // two hands
      shot(1.9, [v3(0.75, 1.0, 1.35), v3(0, 0.9, 0.5), 32], [v3(0.5, 0.98, 1.2), v3(0, 0.88, 0.5), 26], 'step'),
    ] : [
      // coats, a whole street of them, and two backs
      shot(2, [v3(1.5, 2.5, -2.9), v3(-0.1, 1.1, 5), 50], [v3(0.9, 1.75, -2.6), v3(-0.15, 1.05, 4), 48], 'crowd-swell'),
      // and one hand that comes down to him
      shot(1.9, [v3(0.95, 0.95, 1.5), v3(0, 0.9, 0.5), 38], [v3(0.6, 0.92, 1.25), v3(0, 0.86, 0.5), 29], 'heart'),
    ]
    case 'cab': return [
      // the last cab in the city: two eyes, and its little lamp
      shot(1.8, [v3(3.9, 0.7, -2.6), v3(0, 0.75, 1.3), 46], [v3(3.1, 0.95, -2.0), v3(0, 0.85, 1.4), 42], 'horn'),
      // and all of them, counting the seats
      shot(2, [v3(-1.6, 1.55, 1.1), v3(0.1, 1.2, -1), 46], [v3(-1.0, 1.7, 1.0), v3(0, 1.3, -1), 44], 'coins'),
    ]
    case 'mark': return [
      // two minutes, one goal, and tired legs
      shot(1.9, [v3(1.4, 0.5, 7.2), v3(0, 0.9, 5.2), 44], [v3(1.0, 0.7, 6.9), v3(0, 1.1, 5.2), 36], 'heart'),
      // and the one who comes at him with the ball
      shot(1.9, [v3(-1.2, 0.45, 8.0), v3(0.4, 0.9, 11), 46], [v3(-0.7, 0.55, 7.4), v3(0.4, 0.95, 11), 38], 'tick'),
    ]
    case 'roof': return [
      // what the lightning did; the only one still standing, two roofs off; and who is there before him
      shot(2.1, [v3(0.9, 1.35, 0.7), v3(-1.0, 0.45, 3.7), 48], [v3(0.6, 1.05, 1.2), v3(-1.05, 0.45, 3.8), 44], 'kick'),
      shot(2.1, [v3(-1.5, 1.5, 26.5), v3(1.0, 1.7, ROOF.aerial.v), 44], [v3(-1.1, 1.7, 30.2), v3(1.2, 1.9, ROOF.aerial.v), 36], 'heart'),
      shot(2.1, [v3(1.3, 0.75, ROOF.bigV - 3.1), v3(0, 1.15, ROOF.bigV), 40], [v3(0.95, 0.85, ROOF.bigV - 2.4), v3(0, 1.3, ROOF.bigV), 36], 'step'),
    ]
    case 'up': return [
      // what he sees from down there: backs
      shot(1.8, [v3(0.35, 0.95, -1.5), v3(0.1, 1.25, 1.5), 50], [v3(0.25, 1.05, -1.3), v3(0.1, 1.35, 1.5), 46], 'crowd-swell'),
      // and from up here: all of it
      shot(2.2, [v3(0.9, 1.7, -1.9), v3(0, 1.75, 0.6), 44], [v3(0.35, 2.75, -2.6), v3(0, 1.3, 5), 54], 'heart'),
    ]
    case 'ride': return [
      // a glass of tea, on the dash, that has not been spilt yet
      shot(2, [v3(-0.34, 1.16, -0.1), v3(0.02, 0.98, 0.66), 34], [v3(-0.2, 1.1, 0.06), v3(0.01, 0.98, 0.66), 28], 'coins'),
      // the two of them, and who sits where
      shot(2, [v3(1.0, 1.35, 1.9), v3(0, 1.0, -0.1), 48], [v3(0.5, 1.4, 2.0), v3(0, 1.02, -0.1), 44], 'heart'),
    ]
    case 'bus': return [
      // the belly of the bus, open, and everything that has to go in
      shot(1.9, [v3(-2.6, 0.7, -2.4), v3(-0.6, 0.8, 1), 50], [v3(-1.9, 0.95, -2.6), v3(-0.1, 0.95, 1), 46], 'step'),
      // and the door, with more of them than seats
      shot(2, [v3(DOOR.u + 1.7, 1.1, -2.6), v3(DOOR.u - 0.3, 1.5, 0.9), 50], [v3(DOOR.u + 1.2, 1.4, -2.9), v3(DOOR.u - 0.2, 1.5, 0.9), 46], 'crowd-swell'),
    ]
    default: return plugOf(s.kind)?.entry(s) ?? []
  }
}

/** the tempo of the owner's track under each act (beats a minute, measured from the recordings, 23.12.2026) */
export const TEMPO: Readonly<Partial<Record<MusicTrack, number>>> = {
  'cobblestone-pursuit': 136, 'cobblestones-and-saltwater': 109.25, 'street-match-point': 126, 'maps-of-copper-and-clay': 100, 'steps-to-the-terrace': 109.25, hustle: 120, 'against-the-concrete-wall': 123,
}

/** the entry as it is shown: every cut lands on a beat of the act's own track */
export function entryFilm(act: string, s: Act3dState, tall?: number): FilmShot[] {
  const bpm = TEMPO[trackOf(act) ?? 'hustle'] ?? 120, beat = 60 / bpm, hero = def3d(act).hero(s), p = hero.pose as {crouch?: number; knees?: boolean; sit?: boolean}
  const up = tall && !p.crouch && !p.knees && !p.sit
  return entryOf(s).map(x => ({...x, ...(up ? {a: faceIn(x.a, hero.at, tall), b: faceIn(x.b, hero.at, tall)} : {}), s: Math.max(2, Math.round(x.s / beat)) * beat}))
}
/** a picture of HIM keeps his face in it whether he is six or sixty: the lens goes up or down with him, as little as it takes.
 *  A picture of his hands, his shoes or the way ahead is left as it was framed */
export const FACE = {top: 0.17, low: 0.46, aspect: 0.46} as const
export function faceIn(l: FilmShot['a'], him: L3, tall: number): FilmShot['a'] {
  if (Math.hypot(l.look.u - him.u, l.look.v - him.v) > 0.35 || l.look.y - him.y < 0.8 || Math.hypot(l.at.u - him.u, l.at.v - him.v) > 3.6) return l
  const face = {u: him.u, y: him.y + tall * 0.92, v: him.v}, lift = (d: number) => ({...l, at: {...l.at, y: l.at.y + d}, look: {...l.look, y: l.look.y + d}})
  const seen = (d: number) => glassOf({...lift(d), rate: CUT}, FACE.aspect, face).y, now = seen(0); if (now >= FACE.top && now <= FACE.low) return l
  const want = now < FACE.top ? FACE.top : FACE.low; let a = -1.2, b = 1.2
  for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (seen(m) < want) a = m; else b = m }
  return lift(Math.max(0.3 - l.at.y, (a + b) / 2))
}

/** the picture after the last touch: how well it went (`good`: at least two stars) decides which way it moves */
export function exitOf(s: Act3dState, hero: L3, good: boolean): FilmShot[] {
  const at = (u: number, y: number, v: number) => near(hero, v3(u, y, v)), own = plugOf(s.kind)
  if (own) return own.exit(s, hero, good)
  if (s.kind === 'frisk') {
    const f = s as FriskS
    // in: over their heads, the smoke and the whole end. Caught: the van's doors, and the lamps of a gate he does not go through
    return f.found ? [shot(7, [v3(1.6, 1.7, GATE_V - 3.4), near(v3(FRISK.van.u - 1.4, 0, GATE_V + FRISK.van.v), v3(0, 1.1, 0)), 48], [v3(0.6, 2.2, GATE_V - 5), near(v3(FRISK.van.u - 1.4, 0, GATE_V + FRISK.van.v), v3(0, 1.2, 0)), 50])]
      : [shot(8, [v3(0.3, IN_END.y + 1.6, IN_END.v - 4.8), v3(0, IN_END.y + 1.6, IN_END.v), 50], [v3(-1.9, IN_END.y + 3.1, IN_END.v - 7.6), v3(0, IN_END.y + 1.5, IN_END.v + 1), 52])]
  }
  if (s.kind === 'sneak') { const x = s as SneakS, open = hero.u > 0 ? -1 : 1 // (the side of the alley he does not stand at: with the alley turned round the lens was inside its wall, 25.12.2026)
    // over the shutter's side of it: him, out of breath, and nobody behind; else the alley closes over him from above
    if (x.run > 0) return good ? [shot(7, [at(1.7 * open, 1.1, 3.0), at(0, 1.3, 0), 46], [at(0.4 * open, 1.4, 3.6), at(0, 1.4, 0), 42])] : [shot(8, [at(1.2 * open, 1.6, 2.8), at(0, 1.1, -1.5), 48], [at(1.8 * open, 2.8, 4.6), at(0, 0.8, -2), 50])]
    return good ? [shot(7, /* from the side the wall leaves open: the post of the shutter stood across it, and his friend behind his head (25.12.2026) */ [at(2.0 * open, 1.25, 2.7), at(0.1 * open, 1.2, -0.5), 46], [at(1.45 * open, 1.45, 3.1), at(0.15 * open, 1.2, -0.7), 48])] : [shot(8, [at(0.4 * open, 3.0, -3.0), at(0, 1, 0.6), 48], [at(0.4 * open, 7.5, -4.6), at(0, 0.4, 1), 50])] }
  // his face first, then up, until the whole column is in it; or low behind the last wheel
  if (s.kind === 'convoy') return good ? [shot(2.6, [at(0.95, 1.45, 2.1), at(-0.06, 1.18, 0), 36], [at(0.7, 1.5, 2.0), at(-0.05, 1.2, 0), 34]), shot(6, [at(1.0, 3.6, 2.2), at(0, 0.6, -3.5), 52], [at(0.5, 6.6, 2.6), at(0, 0.2, -7.5), 56])] : [shot(8, [at(-1.4, 1.5, -3.0), at(0, 1, 3), 46], [at(-1.8, 2.1, -6.5), at(0, 1, 4), 46])]
  if (s.kind === 'march') return good ? [shot(8, [at(0.7, 1.5, 2.8), at(0, 1.2, 0), 46], [at(0.2, 2.9, 3.9), at(0, 0.7, -2.2), 60])] : [shot(8, [at(-1, 1.7, -2.4), at(0, 1.2, 3), 46], [at(-1.5, 2.4, -5), at(0, 1, 4), 46])]
  // from the van's side: all of them, and behind them a hotel that nobody is asleep in; or the blue light on his face
  if (s.kind === 'wake') return !good || (s as WakeS).phase === 'caught' ? [shot(8, [at(-1.2, 1.5, 2.6), at(0, 1.4, 0), 42], [at(-1.8, 1.7, 3.8), at(0, 1.3, 0), 44])] : [shot(8, [v3(0.5, 1.5, -7.4), v3(1.2, 2.2, 2), 50], [v3(1.7, 1.45, -8.6), v3(1.5, 5.6, HOTEL.v), 62])]
  // from the lamp down: the whole of it, drying
  // or down to the strip that stayed white, and the two who stand over it
  if (s.kind === 'cloth' && !good) { const b = bare(s as ClothS), k = b.u > 0 ? -1 : 1; return [shot(8, [v3(1.1, 7.2, -2.6), v3(0, 0, 5), 50], [v3(b.u + 1.3 * k, 2.5, b.v - 3.0), v3(b.u, 0.25, b.v + 0.2), 46])] }
  if (s.kind === 'cloth') return [shot(8, [v3(1.1, 7.2, -2.6), v3(0, 0, 5), 50], good ? [v3(0, 13.2, -3.4), v3(0, 0, 5.4), 52] : [v3(0.6, 10.5, -3.6), v3(0, 0, 5), 52])]
  // the photograph everybody keeps: from the pitch, a little up
  // or the one man in it who still holds his upside down
  if (s.kind === 'mosaic' && !good) { const w = upsideDown(s as MosaicS); if (w) return [shot(8, [v3(1.4, 2.6, -5.5), v3(0, 3.9, 8), 50], [v3(w.u * 0.8 + 0.4, w.y + 1.1, w.v - 3.2), v3(w.u, w.y + 0.5, w.v), 34])] }
  if (s.kind === 'mosaic') return [shot(8, [v3(1.4, 2.6, -5.5), v3(0, 3.9, 8), 50], good ? [v3(-1.2, 6.4, -13.5), v3(0, 4.3, 8), 54] : [v3(3.4, 3.4, -9), v3(0.8, 4.0, 8), 50])]
  // it comes down round the two of them
  // or a sack turned over, and nothing in it
  if (s.kind === 'press' && short(s as PressS)) return [shot(8, /* past him, never through the back of his head */ [v3(1.35, 1.75, 1.35), v3(-0.45, 1.02, 2.8), 56], [v3(1.15, 1.66, 1.5), v3(-0.45, 1.0, 2.8), 54])]
  if (s.kind === 'press') return [shot(8, [v3(1.5, 1.35, 3.3), v3(-0.3, 1.35, 0.6), 46], good ? [v3(1.0, 1.0, 3.5), v3(-0.3, 1.7, 0.6), 52] : [v3(1.6, 1.9, 2.4), v3(0.2, 0.9, 0.9), 42])]
  // his face, and then who he did it for
  // the stall: his hand in the tray under the lamp; or an empty road and a table to fold
  if (s.kind === 'stall') return good ? [shot(7, [v3(0.9, 1.6, 2.2), v3(-0.1, 1.15, 0.2), 42], [v3(0.35, 1.45, 1.8), v3(0, 1.15, 0.15), 36])] : [shot(8, [v3(-1.4, 1.9, -1.8), v3(0.2, 1.0, 1.6), 46], [v3(-2.0, 2.6, -3.0), v3(0.1, 0.9, 1.6), 48])]
  // in the café the table is between them: him across it, over the cards
  if (s.kind === 'swap' && (s as SwapS).v === 'cafe') return [shot(8, [v3(0.62, 1.42, -0.3), v3(-0.5, 0.96, 1.6), 50], [v3(0.8, 1.5, -0.55), v3(-0.46, 0.96, 1.6), 50])]
  if (s.kind === 'swap') return /* from the wall: the two of them on their feet, and the yard behind them */ [shot(8, [v3(0.75, 1.3, 2.95), v3(-0.16, 1.08, 0.1), 50], good ? [v3(0.55, 1.36, 3.0), v3(-0.16, 1.06, 0.1), 53] : [v3(0.9, 1.42, 3.3), v3(-0.16, 1.02, 0.1), 53])]
  // the boy on the line: he is looking for the other ball, and behind him the whole ground is up
  if (s.kind === 'toss') return good && (s as TossS).v === 'gate' ? /* he turns round to us, laughing, and over his shoulder the three on the wall are whole (it was his back and three men without heads, 26.12.2026) */ [shot(7, [at(0.42, 1.1, -2.2), at(0, 1.9, 3), 60], [at(0.4, 1.0, -2.5), at(0, 1.85, 3), 62])] : good ? [shot(7, [at(0.9, 1.0, -2.3), at(-0.65, 1.35, 2.5), 50], [at(0.15, 1.45, -3.5), at(0.05, 1.7, 4), 54])] : [shot(8, [at(1.2, 1.1, 2.2), at(0, 1.0, 0), 44], [at(1.8, 1.7, 3.4), at(0, 0.9, 0), 46])]
  if (s.kind === 'paw') return good ? [shot(8, /* the two of them, him and the dog beside him, from its first moment */ [v3(0.7, 0.8, hero.v - 3.9), at(-0.38, 0.72, 0), 46], [v3(0.45, 0.88, hero.v - 4.7), at(-0.36, 0.78, 0), 46])] : [shot(8, [v3(1.6, 1.3, 0.6), v3(-0.4, 0.4, 3.4), 44], [v3(2.0, 1.9, -0.4), v3(-0.3, 0.4, 3.2), 48])]
  // his hand: from low, the two of them against the street lamps; or a boy who holds on with both
  // he let go himself once, and found it again: from the two hands, back to the two of them
  if (s.kind === 'hand' && (good || (s as HandS).chose)) { const h = (s as HandS).hand; return [shot(8, /* the two of them, and the two hands in the middle of it */ [v3(h.u + 0.2, 1.2, 3.4), v3(h.u - 0.02, 1.08, 0.42), 50], [v3(h.u + 0.05, 1.28, 4.2), v3(h.u - 0.04, 1.04, 0.4), 51])] }
  if (s.kind === 'hand') return [shot(8, [at(1.0, 1.1, 2.0), at(-0.3, 0.95, 0), 42], [at(0.6, 1.05, 2.1), at(-0.2, 1.0, 0), 44])]
  // one of them is still on the pavement: from his shoes, up him, to his hands on his collar (he looks after the cab, and the lens stands where it went)
  if (s.kind === 'cab' && !good && outside(s as CabS).length) { const p = outside(s as CabS)[0]!.at, to = (d: number, y: number) => v3(p.u + 0.81 * d, y, p.v - 0.59 * d); return [shot(7, [to(1.5, 0.24), to(0, 0.1), 40], [to(1.6, 1.42), to(0, 1.4), 38])] }
  // the cab goes; whoever is on the pavement watches it go
  if (s.kind === 'cab')  return good ? [shot(7, /* over the heads in front, on whoever is squeezed in the back (the driver's cap was the picture) */ [v3(-0.9, 2.7, -1.2 - (s as CabS).drove), v3(0.12, 1.15, 2.1 - (s as CabS).drove), 46], [v3(-1.05, 2.85, -1.4 - (s as CabS).drove), v3(0.1, 1.12, 2.1 - (s as CabS).drove), 47])] : [shot(8, [v3(0.6, 1.4, 2.8), v3(-1.9, 1.1, 0.9), 44], [v3(1.4, 2.4, 5.2), v3(-1.9, 0.9, 0.6), 48])]
  // the pitch goes quiet round him, or it does not
  if (s.kind === 'mark') return good && !(s as MarkS).goals ? [shot(7, [at(0.9, 0.95, 3.5), at(-0.2, 1.25, 0), 52], [at(0.3, 1.5, 4.3), at(-0.2, 1.25, 0), 52])] : [shot(8, [at(1.2, 1.5, -2.2), at(0, 0.9, 2), 46], [at(1.7, 2.6, -4), at(0, 0.7, 2), 50])]
  // the small one on the shoulders, from in front with the crowd behind; or his hands still over the eyes
  if (s.kind === 'up') { const u = (s as UpS).u; return good ? [shot(8, [v3(u + 0.85, 1.9, -2.5), v3(u + 0.1, 1.62, 0), 46], [v3(u + 0.6, 2.05, -3.5), v3(u + 0.1, 1.5, 0), 50])] : [shot(8, [v3(u - 1.0, 1.8, -2.4), v3(u, 1.6, 0), 46], [v3(u - 0.6, 1.7, -2.0), v3(u, 1.66, 0), 38])] }
  // the engine is off; the two of them, or the glass that is empty
  if (s.kind === 'ride') return good && (s as RideS).heard.length ? /* from his father's side, past the wheel: its rim was across the boy's face (26.12.2026) */ [shot(8, [v3(1.05, 1.6, 2.1), v3(-0.02, 1.04, 0), 50], [v3(0.98, 1.68, 2.45), v3(-0.02, 1.02, 0), 50])] : [shot(8, [v3(0.5, 1.4, 1.6), v3(0, 0.98, 0.5), 44], good ? [v3(0.7, 1.5, 2.0), v3(0.05, 1.02, 0.2), 46] : [v3(0.25, 1.25, 1.1), v3(0, 0.97, 0.62), 32])]
  // it goes, with everybody in the windows; or the one it left stands in the bay
  if (s.kind === 'bus') return good && (s as BusS).late === 'on' ? [shot(7, [v3(DOOR.u + 1.45, 1.45, -3.0), v3(DOOR.u + 1.23, 1.3, 0.2), 48], [v3(DOOR.u + 0.9, 1.6, -4.0), v3(DOOR.u + 1.2, 1.45, 0.3), 50])] : [shot(8, [v3(DOOR.u - 2.4, 1.3, -2.6), v3(DOOR.u + 0.4, 1.1, 0.5), 46], good ? [v3(DOOR.u - 3.0, 2.2, -4.4), v3(DOOR.u + 0.5, 0.9, 0.6), 50] : [v3(DOOR.u - 1.6, 1.5, -2.2), v3(DOOR.u + 0.5, 1.0, 0.7), 40])]
  // up and away from him until every window is in it; or round to his face, with nobody behind him
  if (s.kind === 'roof') { const at = (u: number, y: number, v: number) => v3(hero.u + u, y, hero.v + v); return good && (s as RoofS).out !== 'left' ? /* what they did it for, and then who did it */ [shot(3.2, [at(0.9, 1.5, -2.7), at(-0.1, 1.7, 4), 48], [at(0.6, 2.2, -4.2), at(0, 1.8, 7), 50]), shot(8, [at(0.1, 1.5, 2.9), at(0.32, 1.02, 0), 44], [at(0.45, 1.42, 2.5), at(0.32, 1.06, 0), 44])] : [shot(8, [at(1.0, 1.2, 2.5), at(-0.1, 1.05, 0), 44], [at(1.7, 2.6, 4.2), at(0, 0.8, -1), 48])] }
  if (s.kind === 'capo') return good ? [shot(2.4, [v3(0.6, 2.1, 2.6), v3(0, 1.98, 0.4), 34], [v3(0.4, 2.15, 2.4), v3(0, 2.0, 0.4), 30]), shot(6, [v3(0.8, 2.7, -2.4), v3(0, 3, 7), 52], [v3(-0.6, 4.4, -7.5), v3(0, 3.2, 8), 56])] : [shot(8, [v3(-0.9, 2.5, -2.2), v3(0, 2.2, 3), 46], [v3(-1.5, 2.9, -5), v3(0, 1.8, 4), 48])]
  // the banner and the end are the picture: away and up, so all of it is in
  if (s.kind === 'chant' && !(s as ChantS).lead) return [shot(8, [v3(0.4, 3, 2.4), v3(0, 2.9, 6), 48], good ? [v3(-1.4, 4.2, -3.4), v3(0, 3.1, 8), 54] : [v3(-0.8, 2.9, 0.8), v3(0, 2.8, 6), 48])]
  // nobody came in: one boy sings it alone, with a whole end behind him that looks
  if (s.kind === 'chant' && !good && !allUp(s as ChantS)) return [shot(8, [at(0.2, 1.7, -2.4), at(1.0, 1.4, 1.4), 46], [at(2.3, 1.55, -0.9), at(1.35, 1.45, 1.1), 36])]
  if (s.kind === 'rope' || s.kind === 'chant') return good
    ? [shot(8, s.kind === 'rope' ? /* all of it over the whole end, above the card (it was three metres of cloth and a boy's back, 26.12.2026) */ [at(0.5, 3.6, -7.5), at(0, 0.5, 8), 58] : [at(0.6, 1.15, -3.0), at(0.1, 1.7, 3), 50], s.kind === 'rope' ? [at(-0.4, 4.2, -11), at(0, 0.2, 9), 58] : [at(-0.5, 1.3, -3.9), at(0.05, 1.75, 3), 52])]
    : [shot(8, [at(-1.1, 1.75, -2.2), at(0, 1.4, 2), 46], [at(-1.7, 1.9, -4.6), at(0, 1.5, 4), 46])]
  // the crates hide his face: from the side, the stack still standing and the stall behind it
  if (s.kind === 'carry' && good) return [shot(7, [at(2.5, 1.35, -1.9), at(-0.2, 1.4, 0.5), 50], [at(3, 1.55, -0.4), at(-0.2, 1.45, 0.6), 50])]
  // the bus stands at the kerb beside him: the lens stays on the road side of it
  if (s.kind === 'run' && (s as RunS).way === 'leave') return (s as RunS).end === 'back' ? [shot(7, [at(1.3, 0.9, -3.0), at(0, 1.0, 0), 44], [at(0.8, 1.0, -2.6), at(0, 1.05, 0), 44])] : [shot(8, [at(0.4, 1.6, -1.6), at(0, 1.3, 6), 42], [at(0.8, 3.4, -7), at(0, 1, 8), 52])]
  if (s.kind === 'run' && good) return [shot(7, [at(0.1, 1.05, 3.2), at(0, 1.4, 0), 48], [at(-1.2, 1.35, 4.1), at(0.1, 1.45, 0), 46])]
  // the wall: the two of them with their backs on it; or he stands there and the friend holds the ball
  if (s.kind === 'rally') return good ? [shot(8, [v3(0.9, 1.1, RALLY.feetV - 3.2), v3(0, 1.0, RALLY.feetV), 48], [v3(-0.4, 1.4, RALLY.feetV - 4.3), v3(0, 1.0, RALLY.feetV), 50])] : [shot(8, [at(-1.2, 1.5, -2.6), at(0, 1.15, 0), 44], [at(-1.9, 2.3, -4.2), at(0, 1.0, 0.5), 46])]
  // the caps: a fist closing over all of them, from the ground; or an empty bit of paving before a wall
  if (s.kind === 'caps') return good ? [shot(7, [v3(0.6, 0.9, -1.8), v3(0.1, 0.95, 0), 54], /* (this side of the yard's low wall: from behind it the wall was the picture) */ [v3(0.25, 1.2, -2.2), v3(0.08, 0.95, 0), 62])] : [shot(8, [v3(0.5, 0.9, 1.0), v3(0, 0.05, CAPS.wallV - 0.3), 46], [v3(0.9, 1.7, 0.1), v3(0, 0.05, CAPS.wallV - 0.4), 50])]
  // the yard: they run back together, the jackets behind them; or he walks away from it alone
  if (s.kind === 'moves') { const q = besideOf(s as MovesS) / 2; if (good || (s as MovesS).goals > 0) return [shot(8, /* the two of them, from its first moment to its last */ [at(q + 0.4, 1.15, -3.7), at(q, 1.06, 0), 50], [at(q + 0.12, 1.4, -4.3), at(q, 1.02, 0), 50])] }
  // (on the court the lens stays inside the fence: courtGame.ts)
  if (s.kind === 'moves') return [(s as MovesS).two ? shot(8, [at(-1.2, 1.7, -2.4), at(0, 1.1, 3), 46], [at(-1.8, 2.3, -3.4), at(0, 0.8, 4), 52]) : shot(8, [at(-1.2, 1.7, -2.6), at(0, 1.1, 3), 46], [at(-1.8, 3.0, -5.4), at(0, 0.8, 4), 50])]
  // the street: round in front of him when he made it (his face is the picture), away from his back when he did not
  return good
    ? [shot(7, [at(1.9, 1.05, 3.1), at(0, 1.4, 0), 46], [at(-0.6, 1.3, 3.7), at(0, 1.4, 0), 44])]
    : [shot(8, [at(-0.9, 1.7, -2.1), at(0, 1.25, 0.6), 44], [at(-1.5, 2.5, -4.8), at(0, 1, 1.5), 46])]
}

/**
 * The song each act is directed to (owner, 23.12.2026: "in your head you sing a theme song for every mission"). The song
 * in his head sets the pace of the cuts and is named in `docs/life/mini-games-design.md`; it is somebody else's, so it is
 * never played. What plays is the owner's own track with the nearest energy.
 */
export const SCORE: Readonly<Record<string, MusicTrack>> = {
  'last-bus': 'cobblestone-pursuit', 'four-journeys': 'cobblestones-and-saltwater',
  'street-football': 'street-match-point', 'penalty-wall': 'against-the-concrete-wall', 'tile-flick': 'maps-of-copper-and-clay', 'first-touch': 'cobblestones-and-saltwater',
  'shirt-rescue': 'maps-of-copper-and-clay', 'banner-crew': 'steps-to-the-terrace', 'terrace-echo': 'street-match-point', 'gate-flare': 'cobblestone-pursuit',
  'alley-run': 'hustle', 'raid-slip': 'hustle', 'storeroom-raid': 'hustle', 'convoy-ride': 'cobblestones-and-saltwater', 'march-walk': 'steps-to-the-terrace', 'derby-eve': 'cobblestone-pursuit',
  'cloth-roll': 'maps-of-copper-and-clay', 'mosaic-raise': 'steps-to-the-terrace', 'press-night': 'cobblestone-pursuit', 'capo-lead': 'street-match-point',
  'stall-shift': 'maps-of-copper-and-clay', 'swap-wall': 'cobblestone-pursuit', 'ball-back': 'street-match-point', 'shelter-shift': 'maps-of-copper-and-clay',
  'dads-hand': 'maps-of-copper-and-clay', 'one-taxi': 'cobblestones-and-saltwater', 'hold-result': 'street-match-point',
  'on-shoulders': 'steps-to-the-terrace', 'drive-dad': 'maps-of-copper-and-clay', 'bus-list': 'cobblestones-and-saltwater', 'roof-run': 'against-the-concrete-wall',
}
export const trackOf = (act: string): MusicTrack | null => SCORE[act] ?? plugAct(act)?.track ?? null

export const filmLength = (f: readonly FilmShot[]): number => f.reduce((n, x) => n + x.s, 0)
const ease = (k: number): number => k * k * (3 - 2 * k)
const mix = (a: L3, b: L3, k: number): L3 => ({u: a.u + (b.u - a.u) * k, y: a.y + (b.y - a.y) * k, v: a.v + (b.v - a.v) * k})
/** the lens at `t`; `hold`: after the last shot it stays on its last picture, else the film is over (null) */
export function filmCam(f: readonly FilmShot[], t: number, hold = false): {cam: ArenaCam; i: number} | null {
  let at = 0
  for (let i = 0; i < f.length; i++) {
    const x = f[i]!, last = i === f.length - 1
    if (t < at + x.s || (last && (hold || x.stay))) { const k = ease(Math.max(0, Math.min(1, (t - at) / x.s))); return {i, cam: {at: mix(x.a.at, x.b.at, k), look: mix(x.a.look, x.b.look, k), fov: x.a.fov + (x.b.fov - x.a.fov) * k, rate: CUT}} }
    at += x.s
  }
  return null
}

/** what the place sounds like (only what the owner recorded): the end's own murmur, heard through the wall at the gate */
export function airOf(s: Act3dState, phase: string): FilmAir | null {
  const k: Kind = s.kind, own = plugOf(k)
  if (own) return own.air(s, phase)
  // up on the roof: the ground they cannot see, clearer the better he holds the line
  if (k === 'roof') { const r = s as RoofS; return {name: 'crowd-real-murmur', level: r.phase === 'line' ? 0.05 + 0.4 * r.clear : 0.05} }
  if (k === 'frisk') {
    const f = s as FriskS
    if (f.phase === 'end') return {name: 'crowd-real-build', level: 0.5}
    // led away: it gets further from him; searched: everything else goes quiet
    return {name: 'crowd-real-murmur', level: f.phase === 'led' ? 0.05 : f.phase === 'search' ? 0.09 : 0.18}
  }
  // the end is as loud as he has raised it: quiet while they sit, and the roof when he lets go
  if (k === 'chant') { const c = s as ChantS; return phase === 'result' ? {name: 'crowd-real-after', level: 0.4} : {name: c.roar > 0.55 ? 'crowd-real-build' : 'crowd-real-murmur', level: 0.12 + 0.6 * c.roar} }
  if (k === 'rope') return {name: phase === 'result' ? 'crowd-real-build' : 'crowd-real-murmur', level: 0.36}
  // the street is as loud as he has made it, and it holds its breath past the hospital; the gate is where a convoy hears them
  if (k === 'march') { const m = s as MarchS; return {name: phase === 'result' || m.over ? 'crowd-real-build' : 'crowd-real-murmur', level: (0.04 + 0.5 * m.loud) * (alone(m) ? 0.25 : 1)} }
  // no sound at all: under his palm, and from the cry on, when he is running away from it
  if ((k === 'capo' && phase === 'play' && silence(s as CapoS)) || (k === 'run' && phase === 'play' && (s as RunS).way === 'leave' && (s as RunS).bark)) return {name: 'crowd-real-murmur', level: 0}
  if (k === 'convoy' && (s as ConvoyS).over) return {name: 'crowd-real-murmur', level: 0.4}
  return null
}
