/**
 * LIFE · THE DOOR OF A PLACE: one leaf of it, painted (rule life-place-fronts). Twelve fronts with one brown door between
 * them were still one street of the same room. Metres, `v` up; the leaf is `LEAF.w` × `LEAF.h`, and a pair shows it twice.
 * Its glass is painted, not cut: a door is a small thing that swings, and one sheet costs the phone nothing.
 */
import * as THREE from 'three'
import {painted} from './painted'
import {boards, corrugated, disc, fill, line, mix, plaster, poly, roll, type G, type Ink} from './placeFront'

export const LEAF = {w: 0.8, h: 2.1} as const
const {w: W, h: H} = LEAF, whole = {u: 0, v: 0, w: W, h: H}
const glass = (g: G, u: number, v: number, w: number, h: number, frame: string, warm = false) => { fill(g, frame, u - 0.03, v - 0.03, w + 0.06, h + 0.06); const l = g.createLinearGradient(u, v + h, u + w * 0.6, v); l.addColorStop(0, warm ? '#c9b7a6' : '#a9bac6'); l.addColorStop(0.48, warm ? '#93806f' : '#7b8e9c'); l.addColorStop(0.52, warm ? '#a8968a' : '#93a5b2'); l.addColorStop(1, '#4e5a66'); fill(g, l, u, v, w, h) }
const panel = (g: G, c: string, u: number, v: number, w: number, h: number) => { fill(g, mix(c, '#000000', 0.42), u, v, w, h); fill(g, mix(c, '#ffffff', 0.24), u + 0.014, v, w - 0.014, h - 0.014); fill(g, c, u + 0.02, v + 0.02, w - 0.04, h - 0.04) }
const kick = (g: G, c: string) => { fill(g, c, 0.04, 0.04, W - 0.08, 0.2); for (const u of [0.07, W - 0.07]) for (const v of [0.07, 0.21]) disc(g, mix(c, '#000000', 0.4), u, v, 0.008) }
const port = (g: G, v: number, rim: string) => { disc(g, rim, W / 2, v, 0.17); disc(g, '#2f3a44', W / 2, v, 0.135); disc(g, '#8ea2b0', W / 2 - 0.02, v + 0.02, 0.105) }

const PAINT: Readonly<Record<string, {frame: string; leaf(g: G, i: Ink, r: () => number): void}>> = {
  cafe: {frame: '#eadfca', leaf: (g, i) => { const c = i.gr ? '#2f4d63' : '#2f5a4e'; fill(g, c, 0, 0, W, H); glass(g, 0.12, 0.92, W - 0.24, 1.04, '#eadfca', true); for (const v of [1.26, 1.6]) fill(g, '#eadfca', 0.12, v, W - 0.24, 0.025); fill(g, '#eadfca', W / 2 - 0.012, 0.92, 0.024, 1.04); panel(g, c, 0.12, 0.32, W - 0.24, 0.46); kick(g, '#a98d6d') }},
  workshop: {frame: '#3b3431', leaf: (g, i, r) => { boards(g, whole, '#7d6a58', 0.13, r); const c = '#5d4c3f'; for (const v of [0.24, 1.0, 1.76]) fill(g, c, 0, v, W, 0.13); poly(g, c, [[0, 0.37], [0.13, 0.37], [W, 1.0], [W - 0.13, 1.0]]); poly(g, c, [[0, 1.13], [0.13, 1.13], [W, 1.76], [W - 0.13, 1.76]]); for (let k = 0; k < 26; k++) disc(g, r() < 0.6 ? i.p : i.s, r() * W, r() * 1.4, 0.006 + r() * 0.02) }},
  ticket: {frame: '#8f8678', leaf: (g, i) => { fill(g, '#efe6d8', 0, 0, W, H); for (let u = 0; u < W; u += 0.2) fill(g, mix(i.p, '#efe6d8', 0.08), u, 0, 0.1, H); fill(g, '#efe6d8', 0.09, 1.1, W - 0.18, 0.72); glass(g, 0.15, 1.17, W - 0.3, 0.58, '#6d6458'); for (let u = 0.22; u < W - 0.16; u += 0.09) fill(g, '#43352c', u, 1.17, 0.014, 0.58); kick(g, '#a39a8c') }},
  office: {frame: '#5b3b29', leaf: (g, i, r) => { boards(g, whole, '#5f3d2a', 0.4, r); for (const [v, h] of [[0.32, 0.5], [0.92, 0.3], [1.32, 0.64]] as const) for (const u of [0.08, 0.43]) panel(g, '#6b4630', u, v, 0.29, h); kick(g, '#a98a72'); fill(g, '#b89a80', W - 0.13, 0.86, 0.07, 0.34); void i }},
  media: {frame: '#171c26', leaf: (g, i) => { fill(g, '#222b39', 0, 0, W, H); glass(g, 0.1, 0.3, W - 0.2, 1.66, '#e8e2d6'); g.globalAlpha = 0.55; fill(g, '#dfe3e6', 0.1, 0.3, W - 0.2, 0.8); g.globalAlpha = 1; for (let k = 0; k < 9; k++) fill(g, '#cfc9bd', 0.1, 1.9 - k * 0.062, W - 0.2, 0.036); fill(g, i.p, 0.1, 1.08, W - 0.2, 0.045); kick(g, '#5d6673') }},
  station: {frame: '#8f9aa0', leaf: (g, i) => { fill(g, '#9aa5aa', 0, 0, W, H); glass(g, 0.07, 0.3, W - 0.14, 1.72, '#6f7b81'); fill(g, '#dfe4e3', 0.07, 1.02, W - 0.14, 0.07); fill(g, i.p, 0.07, 1.55, W - 0.14, 0.05); disc(g, '#ffffff', W / 2, 1.575, 0.05); disc(g, '#26363e', W / 2, 1.575, 0.032); kick(g, '#c2c9ca') }},
  adult_home: {frame: '#80503a', leaf: (g, i) => { const c = i.gr ? '#4f6f78' : '#4d6d5c'; fill(g, c, 0, 0, W, H); glass(g, 0.14, 1.42, W - 0.28, 0.5, '#f2e9dc', true); for (const k of [1, 2]) fill(g, '#f2e9dc', 0.14 + k * (W - 0.28) / 3 - 0.01, 1.42, 0.02, 0.5); for (const u of [0.1, 0.43]) { panel(g, c, u, 0.18, 0.27, 0.44); panel(g, c, u, 0.72, 0.27, 0.54) } }},
  business: {frame: '#39434c', leaf: (g, i) => { corrugated(g, whole, '#6f7e8a', 0.1); fill(g, '#5c6a75', 0, 0.96, W, 0.16); glass(g, 0.2, 1.3, 0.4, 0.44, '#46525c'); for (let k = 0; k < 4; k++) { line(g, '#4a555e', 0.008, [[0.2 + k * 0.1, 1.3], [0.3 + k * 0.1, 1.74]]); line(g, '#4a555e', 0.008, [[0.3 + k * 0.1, 1.3], [0.2 + k * 0.1, 1.74]]) } fill(g, '#eee9e0', 0, 0, W, 0.24); g.save(); g.beginPath(); g.rect(0, 0, W, 0.24); g.clip(); for (let u = -0.3; u < W + 0.2; u += 0.26) poly(g, i.p, [[u, 0], [u + 0.13, 0], [u + 0.31, 0.24], [u + 0.18, 0.24]]); g.restore() }},
  training: {frame: '#5c6a5e', leaf: (g, i) => { fill(g, '#3f6b50', 0, 0, W, H); fill(g, '#f1eee6', 0, 0.98, W, 0.05); port(g, 1.55, '#e4e8e2'); fill(g, i.p, 0, 1.03, W, 0.09); kick(g, '#b4bab4') }},
  flat_cheap: {frame: '#5c4c3e', leaf: (g, i, r) => { plaster(g, whole, '#7a5a49', r, 2); fill(g, '#64493b', 0.07, 1.16, W - 0.14, 0.74); for (let k = 0; k < 12; k++) { g.globalAlpha = 0.7; const u = r() * (W - 0.12), v = r() * 1.9; poly(g, '#a99282', [[u, v], [u + 0.05 + r() * 0.06, v + 0.02], [u + 0.07, v + 0.06 + r() * 0.08], [u + 0.01, v + 0.05]]) } g.globalAlpha = 1; fill(g, '#8d8f90', W - 0.17, 0.86, 0.11, 0.2); disc(g, '#2b2723', W - 0.115, 0.93, 0.018); disc(g, '#2b2723', W / 2, 1.5, 0.016); line(g, '#4c372c', 0.01, [[0.1, 0.12], [0.3, 0.3], [0.26, 0.42]]); void i }},
  flat_average: {frame: '#f1f2ee', leaf: (g, i) => { fill(g, '#54616a', 0, 0, W, H); glass(g, 0.08, 0.34, W - 0.16, 1.66, '#3d4850'); g.strokeStyle = '#e4e8e8'; g.lineWidth = 0.018; for (let k = 0; k < 4; k++) { const v = 0.55 + k * 0.415; g.beginPath(); g.arc(W / 2, v, 0.2, 0, 7); g.stroke(); line(g, '#e4e8e8', 0.014, [[0.08, v - 0.2], [W - 0.08, v + 0.2]]); line(g, '#e4e8e8', 0.014, [[W - 0.08, v - 0.2], [0.08, v + 0.2]]) } kick(g, '#a7b0b3'); void i }},
  tattoo: {frame: '#15171a', leaf: (g, i) => { fill(g, '#23272c', 0, 0, W, H); glass(g, 0.12, 0.7, W - 0.24, 1.24, '#e9e2d4', true); g.strokeStyle = i.p; g.lineWidth = 0.02; g.beginPath(); g.arc(W / 2, 1.32, 0.17, 0, 7); g.stroke(); fill(g, i.p, 0.12, 0.66, W - 0.24, 0.02); kick(g, '#8b9096') }},
  flat_luxury: {frame: '#17191b', leaf: (g, i) => { fill(g, '#232629', 0, 0, W, H); for (let k = 0; k < 4; k++) { fill(g, '#8a6446', 0.1 + k * 0.07, 0, 0.045, H); fill(g, '#a97f5d', 0.1 + k * 0.07, 0, 0.012, H) } fill(g, '#d8d4cf', W - 0.13, 0.55, 0.03, 1.1); void i }},
}
export const DOORS = Object.keys(PAINT)
/** the colour of its frame, for the posts that stand before it on the street */
export const doorFrame = (id: string): string | null => PAINT[id]?.frame ?? null
export function paintDoor(g: G, id: string, ink: Ink): void { const p = PAINT[id]; if (!p) return; g.save(); p.leaf(g, ink, roll([...id].reduce((s, c) => s + c.charCodeAt(0), 53))); g.restore() }
/** the leaf's picture and its frame's colour, or null for a doorway that is not a place's (and where nothing can be painted) */
export function doorOf(id: string, ink: Ink): {map: THREE.CanvasTexture; frame: string} | null {
  const p = PAINT[id]; if (!p || typeof document === 'undefined') return null
  const w = 176, h = Math.round(176 * H / W)
  return {map: painted(w, h, g => { g.setTransform(w / W, 0, 0, -h / H, 0, h); paintDoor(g, id, ink) }), frame: p.frame}
}
