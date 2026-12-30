import type {FilmActor, FilmPoint} from '../hood/film'
import type {Pose} from './figure'

/**
 * LIFE · a film's actor as the renderer's pose: where his hands are and what his eyes are on, given in the world by the
 * film, turned here into his own (`eye` is the height of his eyes as he stands; on one knee they are lower). `reach` is
 * the hand a film sends to somebody without saying where (`FilmPose.reach`), found by the stage. Pure.
 */
export function filmPose(a: FilmActor, eye: number, reach: FilmPoint | null): Pose {
  const p = a.pose, L = p.look, at = (eye * (p.sit ? 0.74 : 1) + (a.up ?? 0)) * (1 - 0.42 * (p.kneel ?? 0))
  let lookY = 0, lookDown = p.lookDown ?? 0
  if (L) {
    const dx = L.x - a.x, dz = L.z - a.z, d = Math.atan2(dx, dz) - a.face
    lookY = Math.atan2(Math.sin(d), Math.cos(d)); lookDown = Math.atan2(at - L.y, Math.max(0.15, Math.hypot(dx, dz)))
  }
  return {empty: true, speak: p.speak ?? 0, ride: p.ride, ...(p.sit ? {sit: true} : {}), speed: p.speed ?? 0, mood: p.mood ?? 'warm', joy: p.joy ?? 0.5, lookDown, lookY, celebrate: !!p.celebrate, gesture: p.gesture ?? null, bend: p.bend ?? 0, kneel: p.kneel ?? 0, panting: !!p.panting, grip: p.grip ?? 0, pinch: p.pinch ?? 0, palm: !!p.palm, hang: p.hang ?? 0, gaze: true, reach: p.handR ?? reach, reachL: p.handL ?? null}
}
