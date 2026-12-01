/**
 * LIFE · the look — the stall balloons' colours (QA 01.12.2026, Mostar at 19:00: white balloons under the stalls' amber
 * glow read light green, orange and YELLOW). Pure: the club's own two colours only, never white or cream, and — for
 * Hapoel Tel Aviv only (rule yellow-hapoel-only) — none whose colour under the dusk's amber light lands in the yellow band
 * (hue 38–70°, with any colour in it). Another club's own yellow hangs as itself. Fallback: slate blues.
 */
import {isYellowHex} from '@/lib/isYellow'
import {yellowBanned} from '@/lib/brand/yellowBan'

export const DUSK_AMBER = '#ffa862'
const rgb = (h: string): [number, number, number] => { const n = parseInt(h.replace('#', '').slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255] }
/** hue (degrees) and saturation of a colour */
export function hueSat(c: readonly [number, number, number]): {h: number; s: number; l: number} {
  const [r, g, b] = c.map(v => v / 255) as [number, number, number], mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2
  if (d === 0) return {h: 0, s: 0, l}
  const h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4
  return {h: h * 60, s: d / (1 - Math.abs(2 * l - 1)), l}
}
/** the colour a surface of `hex` gives back under `light` (a straight multiply, as a lit diffuse does) */
export const litBy = (hex: string, light = DUSK_AMBER): [number, number, number] => { const a = rgb(hex), b = rgb(light); return [a[0] * b[0] / 255, a[1] * b[1] / 255, a[2] * b[2] / 255] }
/** reads as yellow: in the band and coloured enough to read as a colour */
export const yellowUnder = (hex: string, light = DUSK_AMBER): boolean => { const o = hueSat(litBy(hex, light)); return (o.h >= 38 && o.h <= 70 && o.s > 0.2) || isYellowHex(hex) }
const pale = (hex: string) => { const o = hueSat(rgb(hex)); return o.l > 0.78 || o.s < 0.18 }

export function balloonColours(club: readonly string[], allowed: (l: string[]) => string[] = l => l, clubId: string | null = null): string[] {
  const noYellow = yellowBanned(clubId)
  const ok = allowed([...club]).filter(c => /^#[0-9a-f]{6}$/i.test(c) && !pale(c) && !(noYellow && yellowUnder(c)))
  return ok.length ? ok : ['#2b3a52', '#3a5e88']
}
