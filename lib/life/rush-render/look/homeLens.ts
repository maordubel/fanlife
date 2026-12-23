/**
 * LIFE · the lens beside his own front (the two real cities). He stands a step from the wall of the house over the flat,
 * too near for the chase's own line to meet it, so the lens is kept outside the plaster here. It never passes him: coming
 * out of the open door it stays behind him and looks through the doorway, and it moves over in half a second, never in
 * one frame (review of 23.12.2026: the first way put it a step in front of him the moment he was out).
 */
import {HOME_SET} from '@/lib/life/hood/district/clear'

export type HomeFront = {wallX: number; doorZ: number; /** the front's ends along the street */ z0: number; z1: number}
type P = {x: number; y: number; z: number}
const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }

/** where the lens may be at the nearest: outside what juts from the front, and always some way behind him when it is straight behind */
export function outside(h: HomeFront, p: {x: number; z: number}, him: {x: number; z: number}): number {
  const past = Math.max(0, h.z0 - p.z, p.z - h.z1), wall = h.wallX + HOME_SET + 0.64 - past, beside = smooth(0.5, 1.4, Math.abs(p.z - him.z))
  return beside >= 1 ? wall : Math.min(wall, Math.max(h.wallX + HOME_SET + 0.1 - past, him.x - 0.45 + beside * 1.4))
}

export function createHomeLens(h: HomeFront | null) {
  let k = 1
  return {
    /** moves `p`; `dt` null keeps the pace of the last frame (a second lens in the same frame) */
    keep(p: P, him: {x: number; z: number}, dt: number | null, doorOpen: boolean): void {
      if (!h || him.x <= h.wallX) { k = 0; return }
      if (him.x >= h.wallX + 12) { k = 1; return }
      const least = outside(h, p, him), through = doorOpen && p.x < h.wallX && Math.abs(p.z - h.doorZ) < 0.8
      if (p.x >= least) { if (dt != null) k = 1; return }
      if (dt != null) k += ((through ? 0 : 1) - k) * (1 - Math.exp(-dt * 7))
      const squeezed = Math.max(0, 0.9 - Math.abs(him.x - least)) * (1 - smooth(0.5, 1.4, Math.abs(p.z - him.z)))
      p.x += (least - p.x) * k; p.y += squeezed * 0.5 * k
    },
  }
}
