/**
 * LIFE · a woven rug: one flat plane with one drawn picture (border, field, a small repeated figure, the weave and a
 * little wear), instead of strips of coloured board on the floor (frames of 23.12.2026).
 */
import type * as THREE from 'three'
import {painted} from './painted'

export type RugKind = 'diamonds' | 'stripes' | 'plain'

export function rugTexture(kind: RugKind, base: string, ivory: string, accent: string): THREE.CanvasTexture {
  return painted(768, 512, g => weave(g, kind, base, ivory, accent), 8)
}
function weave(g: CanvasRenderingContext2D, kind: RugKind, base: string, ivory: string, accent: string): void {
  const W = 768, H = 512
  g.fillStyle = base; g.fillRect(0, 0, W, H)
  const line = (inset: number, w: number, col: string) => { g.strokeStyle = col; g.lineWidth = w; g.strokeRect(inset, inset, W - inset * 2, H - inset * 2) }
  line(26, 7, ivory); line(48, 16, accent); line(68, 3, ivory)
  g.save(); g.beginPath(); g.rect(78, 78, W - 156, H - 156); g.clip()
  const dia = (x: number, y: number, r: number, col: string) => { g.fillStyle = col; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); g.fill() }
  if (kind === 'diamonds') for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) { const x = 114 + i * 90, y = 121 + j * 90; dia(x, y, 40, j % 2 === i % 2 ? accent : ivory); dia(x, y, 29, base); dia(x, y, 14, j % 2 === i % 2 ? ivory : accent) }
  if (kind === 'stripes') for (let j = 0; j < 9; j++) { g.fillStyle = j % 2 ? ivory : accent; g.fillRect(78, 92 + j * 38, W - 156, j % 2 ? 6 : 15) }
  if (kind === 'plain') for (let j = 0; j < 12; j++) for (let i = 0; i < 20; i++) { g.fillStyle = ivory; g.globalAlpha = 0.35; g.fillRect(96 + i * 31, 96 + j * 30, 4, 4) }
  g.restore(); g.globalAlpha = 1
  // the weave: thin dark and light threads both ways, and wear in the middle where people walk
  for (let y = 0; y < H; y += 3) { g.fillStyle = y % 2 ? 'rgba(0,0,0,.10)' : 'rgba(255,246,230,.07)'; g.fillRect(0, y, W, 1) }
  for (let x = 0; x < W; x += 4) { g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(x, 0, 1, H) }
  const wear = g.createRadialGradient(W / 2, H / 2, 30, W / 2, H / 2, W * 0.42); wear.addColorStop(0, 'rgba(225,212,190,.16)'); wear.addColorStop(1, 'rgba(225,212,190,0)'); g.fillStyle = wear; g.fillRect(0, 0, W, H)
  // the fringe at both ends
  for (let y = 0; y < H; y += 6) { g.fillStyle = ivory; g.fillRect(0, y, 14, 4); g.fillRect(W - 14, y, 14, 4) }
}
