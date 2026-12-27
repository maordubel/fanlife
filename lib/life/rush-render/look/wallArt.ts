/**
 * LIFE · what hangs on the walls of the neighbourhood's rooms: drawn pictures, no letters, no faces, no fact (a picture
 * of a ground is any ground). The frames were empty and read as black windows, and the wall he looks at was bare
 * (phone frames, 23.12.2026). Every picture is one small canvas, made once per kind and club and shared.
 */
import * as THREE from 'three'
import {painted} from './painted'
import {paintInk} from './inkArt'
import type {InkArt} from '@/lib/life/hood/ink'

export type WallArt = 'ground' | 'pitch' | 'sea' | 'line-up' | 'cork' | 'tools' | 'route' | 'pennants' | 'flash'
export const FRAME_ART: readonly WallArt[] = ['ground', 'line-up', 'sea', 'pitch']

/** the one large piece on the wall he faces: metres across from the room's left wall, the middle's height, its size */
export const BIG_ART: Readonly<Record<string, {art: WallArt; u: number; y: number; w: number; h: number; frame: string}>> = {
  'workshop/Craft room': {art: 'tools', u: 4.25, y: 1.55, w: 2.2, h: 1.1, frame: '#5b432f'},
  'media/Press desk': {art: 'cork', u: 2.2, y: 1.6, w: 1.2, h: 0.8, frame: '#6b4a32'},
  'station/Waiting hall': {art: 'route', u: 5, y: 1.6, w: 2.4, h: 1.05, frame: '#2b2f3a'},
  'adult_home/Family room': {art: 'ground', u: 3.0, y: 1.75, w: 1.3, h: 0.78, frame: '#4a3426'},
  'business/Shop floor': {art: 'pennants', u: 2.55, y: 1.95, w: 1.7, h: 0.85, frame: '#e4e0d8'},
  'tattoo/Tattoo room': {art: 'flash', u: 2.6, y: 1.72, w: 2.6, h: 1.3, frame: '#1b1e22'},
  'flat_cheap/The room': {art: 'pennants', u: 1.5, y: 1.65, w: 1.1, h: 0.6, frame: '#8a6a48'},
  // over the bed: a room that was slept in had one wall with nothing on it
  'flat_average/Bedroom': {art: 'ground', u: 2.1, y: 1.78, w: 1.15, h: 0.7, frame: '#f1ece2'},
  // over the sofa, beside the way through
  'flat_luxury/Living room': {art: 'ground', u: 1.42, y: 1.78, w: 1.5, h: 0.9, frame: '#23262b'},
  'flat_luxury/Bedroom': {art: 'sea', u: 2.4, y: 1.82, w: 1.5, h: 0.92, frame: '#2b2f33'},
  'flat_average/Living room': {art: 'sea', u: 1.05, y: 1.7, w: 1.1, h: 0.68, frame: '#f1ece2'},
}

export function wallArt(art: WallArt, club: string, second: string, seed = 1): THREE.CanvasTexture {
  const H = art === 'route' ? 224 : art === 'tools' || art === 'flash' ? 256 : 312
  return painted(512, H, g => paintArt(g, H, art, club, second, seed))
}
function paintArt(g: CanvasRenderingContext2D, H: number, art: WallArt, club: string, second: string, seed: number): void {
  const W = 512
  let sd = seed * 7919 + 13; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647
  const fill = (c: string, x: number, y: number, w: number, h: number) => { g.fillStyle = c; g.fillRect(x, y, w, h) }
  const sky = (a: string, b: string, to: number) => { const l = g.createLinearGradient(0, 0, 0, to); l.addColorStop(0, a); l.addColorStop(1, b); g.fillStyle = l; g.fillRect(0, 0, W, to) }
  if (art === 'flash') { // the tattoo artist's wall: the drawings he makes, on sheets of old paper (inkArt.ts)
    fill('#2a2d31', 0, 0, W, H); const f = {crest: null, founded: null, born: null, gate: null, p: club, s: second}
    ;(['walk', 'ball', 'radio', 'terrace', 'lights', 'key', 'coach', 'stub', 'paw', 'ball', 'walk', 'lights'] as InkArt[]).forEach((k, i) => { const x = 14 + (i % 6) * 82, y = 12 + Math.floor(i / 6) * 120, paper = i % 5 === 2 ? '#e6dcc6' : '#f3eee2'; fill(paper, x, y, 74, 112); g.save(); g.translate(x + 7, y + 14); g.beginPath(); g.rect(0, 0, 60, 84); g.clip(); paintInk(g, k, f, null, 60, 84); /* a drawing starts from an empty sheet: the paper goes back under it */ g.globalCompositeOperation = 'destination-over'; g.fillStyle = paper; g.fillRect(0, 0, 60, 84); g.restore(); fill('#8b9096', x + 34, y + 3, 6, 6) })
  } else if (art === 'ground') { // a full terrace over a pitch, late afternoon, four masts
    sky('#7fa3bf', '#ecd2ae', 150)
    for (const x of [70, 200, 330, 450]) { fill('#4a4a4c', x, 40, 4, 110); fill('#f7f0dc', x - 15, 34, 34, 12) }
    fill('#8d8478', 0, 118, W, 88)
    for (let i = 0; i < 2600; i++) fill(r() < 0.45 ? club : r() < 0.6 ? second : ['#c99f80', '#3b3a40', '#5a6b7c'][Math.floor(r() * 3)]!, r() * W, 122 + r() * 80, 3, 3)
    for (let i = 0; i < 7; i++) fill(i % 2 ? '#4f8040' : '#5a8f49', 0, 206 + i * 15.2, W, 16)
    g.strokeStyle = '#f0ede2'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 214); g.lineTo(W, 214); g.moveTo(256, 214); g.lineTo(256, H); g.stroke(); g.beginPath(); g.ellipse(256, 276, 74, 26, 0, 0, Math.PI * 2); g.stroke()
  } else if (art === 'pitch') { // the ground from above
    for (let i = 0; i < 10; i++) fill(i % 2 ? '#4b7c3e' : '#568a47', i * 51.2, 0, 52, H)
    g.strokeStyle = '#f2efe4'; g.lineWidth = 3; g.strokeRect(24, 22, W - 48, H - 44); g.beginPath(); g.moveTo(256, 22); g.lineTo(256, H - 22); g.stroke(); g.beginPath(); g.arc(256, H / 2, 42, 0, Math.PI * 2); g.stroke()
    for (const x of [24, W - 24 - 74]) g.strokeRect(x, H / 2 - 74, 74, 148)
  } else if (art === 'sea') { // a beach town at sundown
    sky('#5f8db0', '#f1bd94', 190); g.fillStyle = '#f8e3bd'; g.beginPath(); g.arc(348, 164, 25, 0, Math.PI * 2); g.fill()
    fill('#3f7186', 0, 188, W, 74); for (let i = 0; i < 90; i++) fill('rgba(255,232,200,.45)', r() * W, 190 + r() * 70, 8 + r() * 26, 1.5)
    fill('#d9bd8d', 0, 262, W, 50); for (let i = 0; i < 9; i++) { const h = 24 + r() * 60; fill(['#cfc3ae', '#b8a68e', '#ded5c4'][i % 3]!, i * 27, 190 - h, 25, h) }
  } else if (art === 'line-up') { // two rows of a team, seen too far to be anyone
    sky('#a9b7bd', '#d8cfbc', 180); fill('#6f8a55', 0, 180, W, H - 180)
    for (const [n, y, s] of [[6, 128, 1], [5, 186, 1]] as const) for (let i = 0; i < n; i++) { const x = 256 + (i - (n - 1) / 2) * 70; fill('#c39a79', x - 9, y - 27 * s, 18, 22); fill('#2e2622', x - 10, y - 32, 20, 9); fill(i === 0 && n === 6 ? '#3f6a55' : club, x - 23, y - 5, 46, 48); fill(second, x - 23, y + 14, 46, 6); fill(second, x - 17, y + 43, 34, 18) }
  } else if (art === 'cork') { // cuttings and photographs pinned on cork
    fill('#b58a5e', 0, 0, W, H); for (let i = 0; i < 2200; i++) fill(r() < 0.5 ? 'rgba(90,58,30,.35)' : 'rgba(235,200,150,.35)', r() * W, r() * H, 3, 2)
    for (let i = 0; i < 9; i++) { const x = 26 + (i % 5) * 98 + r() * 10, y = 24 + Math.floor(i / 5) * 145 + r() * 14, w = 78, h = 104; g.save(); g.translate(x + w / 2, y + h / 2); g.rotate((r() - 0.5) * 0.16); fill('rgba(0,0,0,.22)', -w / 2 + 4, -h / 2 + 5, w, h); fill('#efe7d4', -w / 2, -h / 2, w, h)
      if (i % 3 === 0) { fill('#8a9aa2', -w / 2 + 6, -h / 2 + 7, w - 12, 48); fill(club, -14, -h / 2 + 28, 28, 27) } else fill(i % 2 ? club : '#3a3a3c', -w / 2 + 7, -h / 2 + 9, w - 14, 9)
      for (let k = 0; k < 6; k++) fill('#a59c8c', -w / 2 + 8, (i % 3 === 0 ? 10 : -22) + k * 7, w - 16 - (k % 3) * 10, 2.5); g.restore(); g.fillStyle = club; g.beginPath(); g.arc(x + w / 2, y + 6, 5, 0, Math.PI * 2); g.fill() }
  } else if (art === 'tools') { // a pegboard and the tools on it
    fill('#c9a878', 0, 0, W, H); g.fillStyle = 'rgba(70,46,24,.5)'; for (let y = 12; y < H; y += 20) for (let x = 12; x < W; x += 20) { g.beginPath(); g.arc(x, y, 1.8, 0, Math.PI * 2); g.fill() }
    const sh = () => { g.shadowColor = 'rgba(40,24,10,.45)'; g.shadowBlur = 5; g.shadowOffsetX = 4; g.shadowOffsetY = 5 }; sh()
    for (const x of [50, 92]) { fill('#7a4a2c', x, 58, 11, 120); fill('#5c6268', x - 17, 38, 46, 24) } // hammers
    for (let i = 0; i < 5; i++) { const x = 148 + i * 27; fill([club, '#2f5d73', '#c8752e', '#3f5b3c', '#3a3a3e'][i]!, x, 40, 12, 46); fill('#b9bec2', x + 4, 86, 4, 58 - i * 6) } // screwdrivers
    g.fillStyle = '#aeb4b8'; g.beginPath(); g.moveTo(306, 54); g.lineTo(474, 86); g.lineTo(474, 100); g.lineTo(306, 104); g.fill(); fill('#7a4a2c', 288, 46, 34, 66) // a saw
    for (const [x, c] of [[314, club], [366, second], [418, '#c9c2b2'], [470, '#33506a']] as const) { g.fillStyle = c; g.beginPath(); g.arc(x, 182, 22, 0, Math.PI * 2); g.fill(); g.fillStyle = '#5b4632'; g.beginPath(); g.arc(x, 182, 7, 0, Math.PI * 2); g.fill() } // reels of thread
    g.strokeStyle = '#8f969b'; g.lineWidth = 7; for (const x of [168, 236]) { g.beginPath(); g.arc(x - 11, 218, 11, 0, Math.PI * 2); g.arc(x + 15, 218, 11, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(x - 4, 207); g.lineTo(x + 12, 160); g.moveTo(x + 8, 207); g.lineTo(x - 8, 160); g.stroke() } // scissors
  } else if (art === 'route') { // the line's map: stations and changes, no names
    fill('#20303b', 0, 0, W, H); const line = (c: string, p: readonly (readonly [number, number])[]) => { g.strokeStyle = c; g.lineWidth = 9; g.lineJoin = 'round'; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1]!, [bx, by] = p[i]!, n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 44)); for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, y = ay + (by - ay) * k / n; g.fillStyle = '#f4efe4'; g.beginPath(); g.arc(x, y, 6.5, 0, Math.PI * 2); g.fill(); fill('rgba(244,239,228,.55)', x + 9, y - 14, 20, 3) } } }
    line(club, [[34, 168], [150, 168], [214, 104], [478, 104]]); line('#6fa7c0', [[34, 58], [170, 58], [256, 144], [330, 144], [400, 190], [478, 190]]); line('#c9c2b2', [[214, 24], [214, 200]])
  } else { // pennants on a string
    fill('#efe8da', 0, 0, W, H); g.strokeStyle = '#5c4a3a'; g.lineWidth = 4
    for (const y of [40, 172]) { g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(W / 2, y + 34, W, y); g.stroke(); for (let i = 0; i < 7; i++) { const x = 20 + i * 70, d = 17 - Math.abs(i - 3) * 4.5, c = (i + (y > 100 ? 1 : 0)) % 2; g.fillStyle = c ? second : club; g.beginPath(); g.moveTo(x, y + d); g.lineTo(x + 54, y + d); g.lineTo(x + 27, y + d + 88); g.fill(); g.fillStyle = c ? club : second; g.fillRect(x + 4, y + d + 8, 46, 8) } }
  }
  // printed paper, a little yellowed at the edges
  const age = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.62); g.shadowColor = 'transparent'; age.addColorStop(0, 'rgba(80,50,20,0)'); age.addColorStop(1, 'rgba(80,50,20,.2)'); g.fillStyle = age; g.fillRect(0, 0, W, H)
}

/** what a flat's window looks out on: the houses over the way and the sky, by day or with their lamps on */
export function windowView(night: boolean): THREE.CanvasTexture {
  return painted(320, 288, g => paintView(g, night), 1)
}
function paintView(g: CanvasRenderingContext2D, night: boolean): void {
  const l = g.createLinearGradient(0, 0, 0, 200); l.addColorStop(0, night ? '#141c30' : '#8fbbdc'); l.addColorStop(1, night ? '#3b3a52' : '#e4ecec'); g.fillStyle = l; g.fillRect(0, 0, 320, 288)
  const day = ['#d9cdb8', '#c7b79e', '#e3dccd'], dark = ['#3a3942', '#33333d', '#42404a']
  for (const [i, x, w, h] of [[0, 0, 112, 168], [1, 112, 96, 124], [2, 208, 112, 190]] as const) { g.fillStyle = (night ? dark : day)[i]!; g.fillRect(x, 288 - h, w, h); g.fillStyle = night ? '#24242c' : '#a99a83'; g.fillRect(x, 288 - h, w, 5); g.fillRect(x + w - 6, 288 - h, 6, h)
    for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) { const wx = x + 12 + k * (w - 18) / 3, wy = 288 - h + 20 + r * 44; g.fillStyle = night ? ((i * 3 + r * 2 + k) % 4 === 0 ? '#ffc79a' : '#1d2029') : '#6f8593'; g.fillRect(wx, wy, 18, 24); g.fillStyle = night ? '#2c2c35' : '#7d5a44'; g.fillRect(wx - 5, wy, 5, 24) } }
  g.fillStyle = night ? '#1d2a26' : '#5c8a52'; for (let i = 0; i < 60; i++) { g.beginPath(); g.arc(118 + (i * 37) % 92, 226 + (i * 23) % 62, 11, 0, Math.PI * 2); g.fill() }
}
