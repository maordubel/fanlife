/**
 * LIFE · Mostar's bazaar lanterns (QA 01.12.2026: three big flat discs, pale yellow, orange and light green, floating
 * over the pavement at the height of a face).
 *
 * The cause was three things at once: the lanterns were unlit colour multiplied by 2.2 at night with tone mapping off,
 * so every channel past 1 clipped and the hue went with it (orange became pale yellow, green became mint, red became
 * orange); they hung on nothing, a metre out from the wall at 2.0 to 2.35 m, right in the lane the lens follows the boy
 * down; and a plain sphere of one flat colour has no edge but its outline.
 *
 * Now: the glow scales the colour only as far as its brightest channel allows (the hue stays), no colour that is or turns
 * yellow is hung, each lantern hangs on its cord from a bracket close to the wall above the doors, and the paper is
 * brighter at its waist than at its caps.
 */
import * as THREE from 'three'
import {isYellowHex} from '@/lib/isYellow'
import {yellowBanned} from '@/lib/brand/yellowBan'
import {hueSat} from './balloons'

/** the bazaar's lantern paper (orange left the list: lit, it reads yellow) */
export const LANTERN_PAPER = ['#d2462e', '#2f7fb8', '#3c9a62', '#8a3fa0'] as const
/** where they hang: off the wall, the lantern's centre height (a random 0..0.2 on top), the cord above it */
export const LANTERN_HANG = {out: 0.42, y: 2.8, jitter: 0.2, cord: 0.55, r: 0.2, tall: 1.3} as const

const rgb = (h: string): [number, number, number] => { const n = parseInt(h.replace('#', '').slice(0, 6), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255] }
const hex = (c: readonly number[]) => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')

/** a colour made brighter by `gain` without leaving its hue: it stops where its brightest channel is full */
export function glowKeepHue(colour: string, gain: number): string {
  const c = rgb(colour), mx = Math.max(...c, 1), k = Math.min(gain, 255 / mx)
  return hex(c.map(v => v * k))
}
/** the lantern colours for one street: each one lit, and — on Hapoel Tel Aviv's street (rule yellow-hapoel-only) — none that is (or turns) yellow */
export function lanternColours(paper: readonly string[], gain: number, clubId: string | null = null): string[] {
  const lit = paper.map(p => glowKeepHue(p, gain))
  const out = yellowBanned(clubId) ? lit.filter(c => { const o = hueSat(rgb(c)); return !isYellowHex(c) && !(o.h >= 38 && o.h <= 70 && o.s > 0.2) }) : lit
  return out.length ? out : [glowKeepHue('#2f7fb8', gain)]
}

/** one lantern on its cord, for an InstancedMesh with an unlit material (`vertexColors`): the instance colour is the
 *  paper's, the vertex colour shades it (full at the waist, darker at the caps) and makes the cord dark */
export function lanternGeometry(): THREE.BufferGeometry {
  const {r, tall, cord} = LANTERN_HANG
  const ball = new THREE.SphereGeometry(r, 12, 8).scale(1, tall, 1).toNonIndexed()
  const line = new THREE.CylinderGeometry(0.008, 0.008, cord, 4, 1, true).translate(0, r * tall + cord / 2, 0).toNonIndexed()
  const shade = (g: THREE.BufferGeometry, f: (y: number) => number) => { const p = g.attributes.position!, col = new Float32Array(p.count * 3)
    for (let i = 0; i < p.count; i++) { const v = f(p.getY(i)); col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = v } g.setAttribute('color', new THREE.BufferAttribute(col, 3)) }
  shade(ball, y => 1 - 0.5 * Math.abs(y / (r * tall)) ** 1.5)
  shade(line, () => 0.08)
  for (const g of [ball, line]) for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k)
  const pos = (g: THREE.BufferGeometry) => g.attributes.position!.array as Float32Array, nor = (g: THREE.BufferGeometry) => g.attributes.normal!.array as Float32Array, colr = (g: THREE.BufferGeometry) => g.attributes.color!.array as Float32Array
  const out = new THREE.BufferGeometry()
  const cat = (a: Float32Array, b: Float32Array) => { const o = new Float32Array(a.length + b.length); o.set(a); o.set(b, a.length); return o }
  out.setAttribute('position', new THREE.BufferAttribute(cat(pos(ball), pos(line)), 3))
  out.setAttribute('normal', new THREE.BufferAttribute(cat(nor(ball), nor(line)), 3))
  out.setAttribute('color', new THREE.BufferAttribute(cat(colr(ball), colr(line)), 3))
  ball.dispose(); line.dispose()
  out.computeBoundingSphere()
  return out
}
