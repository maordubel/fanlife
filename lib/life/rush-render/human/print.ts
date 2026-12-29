/**
 * LIFE · what the small things in people's hands are painted with: a newspaper's page, and parts in one mesh with their colours in
 * the vertices. Used by what somebody holds as he stands (human.ts) and by what passes from hand to hand (handThing.ts).
 */
import * as THREE from 'three'
import {headFont} from '@/lib/life/type'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/** a folded newspaper's front page: a masthead, a picture and columns, so that what is in the hands reads as a newspaper and
 *  not as a blank board (owner, 25.12.2026). No words: at this size they would be a smear */
export function newsprint(): THREE.DataTexture {
  const w = 96, h = 72, px = new Uint8Array(w * h * 4)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const r = h - 1 - y, i = (y * w + x) * 4, edge = x < 5 || x > w - 6 || r < 4 || r > h - 5
    const head = r >= 6 && r < 15 && x > 14 && x < 82 && (x * 7 + (r >> 2) * 3) % 11 < 8, rule = r === 18, photo = r >= 22 && r < 46 && x >= 8 && x < 48
    const col = x < 50 ? r >= 50 : r >= 22, line = col && r % 3 === 0 && (x % 22) > 2 && ((x * 13 + r * 29) % 17 > 2)
    const v = edge ? 255 : head ? 40 : rule ? 90 : photo ? 105 + ((x * 31 + r * 17) % 60) : line ? 120 : 255
    px[i] = px[i + 1] = px[i + 2] = v; px[i + 3] = 255 }
  const t = new THREE.DataTexture(px, w, h); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t
}
/** painted parts merged into one: one draw */
export function paintedParts(list: readonly (readonly [THREE.BufferGeometry, string])[]): THREE.BufferGeometry {
  const gs = list.map(([g, c]) => { const n = g.attributes.position!.count, col = new THREE.Color(c), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) col.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g })
  /* (a merge takes all of them with an index or none) */ const all = gs.every(g => g.index) || gs.every(g => !g.index) ? gs : gs.map(g => g.index ? g.toNonIndexed() : g)
  const out = mergeGeometries(all) ?? gs[0]!; for (const g of gs) if (g !== out) g.dispose(); return out
}

/** a supporter's cloth, painted by hand on the kitchen floor: a hemmed sheet, one broad stroke of the brush across it with a ball
 *  in the middle and two thin lines, the paint thicker and thinner and run at its lower edge. Theirs is grey, its big letters
 *  crossed out: nobody's colours and nobody's name. No words on either */
/** the word two boys paint on a sheet, letter by letter as the brush goes (0 … 1 across, 0 … 1 down): one shout, in the alphabet of the
 *  street. Its last letter may have come out the wrong way round (story: the-banner) */
type Stroke = readonly (readonly [number, number])[]
const ring = (from: number, to: number): Stroke => Array.from({length: 13}, (_, i) => { const a = from + (to - from) * i / 12; return [0.5 + 0.44 * Math.cos(a), 0.5 + 0.5 * Math.sin(a)] as const })
const SHOUT: Readonly<Record<'en' | 'he' | 'el', readonly (readonly Stroke[])[]>> = {
  en: [[ring(-0.75, -5.2), [[0.56, 0.56], [0.92, 0.56], [0.92, 0.9]]], [ring(0, 6.3)], [[[0.02, 1], [0.5, 0], [0.98, 1]], [[0.22, 0.64], [0.78, 0.64]]], [[[0.12, 0], [0.12, 1], [0.84, 1]]]],
  // (it is read from the right: the last of them is the first from the left)
  he: [[[[0.16, -0.24], [0.16, 0.12], [0.86, 0.12], [0.84, 0.5], [0.4, 1]]], [[[0.32, 0.06], [0.58, 0.06], [0.58, 1]]], [[[0.2, 0.06], [0.62, 0.06], [0.68, 0.6], [0.8, 1]], [[0.66, 0.66], [0.16, 1]]]],
  el: [[[[0.84, 0], [0.14, 0], [0.14, 1]]], [[[0.14, 0], [0.14, 1]], [[0.86, 0], [0.18, 0.52], [0.88, 1]]], [ring(0, 6.3)], [[[0.02, 1], [0.5, 0], [0.98, 1]]]],
}
/** which one is wrong: the one that says so at a glance */
const WRONG = {en: 3, he: 0, el: 0} as const
/** is there paint here (`u`, `v` over the whole sheet, `rag` the edge of the brush)? */
function painted(tongue: 'en' | 'he' | 'el', odd: boolean, u: number, v: number, rag: number): boolean {
  const L = SHOUT[tongue], cell = 0.86 / L.length, i = Math.floor((u - 0.07) / cell); if (i < 0 || i >= L.length) return false
  let x = ((u - 0.07) / cell - i - 0.12) / 0.76; const y = (v - 0.27 - 0.03 * Math.sin(i * 2.3 + 1)) / 0.52; if (odd && i === WRONG[tongue]) x = 1 - x
  // (as thick across as it is down: the sheet is twice as wide as it is high)
  const kx = cell * 0.76 * 2, ky = 0.52, t = 0.052 + rag
  return L[i]!.some(s => s.some((p, n) => { const q = s[n + 1]; if (!q) return false; const ax = p[0] * kx, ay = p[1] * ky, dx = q[0] * kx - ax, dy = q[1] * ky - ay, f = Math.max(0, Math.min(1, ((x * kx - ax) * dx + (y * ky - ay) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x * kx - ax - dx * f, y * ky - ay - dy * f) < t })) }
export function clothPrint(k: 'loot' | 'banner' | 'shout' | 'shout-odd', club: {a: string; b: string}, tongue: 'en' | 'he' | 'el' = 'en'): THREE.DataTexture {
  const w = 384, h = 192, px = new Uint8Array(w * h * 4), hex = (c: string) => { const q = new THREE.Color(c); return [q.r, q.g, q.b].map(v => Math.round((v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055) * 255)) as [number, number, number] }
  const noise = (x: number, y: number) => { const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return v - Math.floor(v) }, soft = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = (q: number) => q * q * (3 - 2 * q); return (noise(i, j) * (1 - s(u)) + noise(i + 1, j) * s(u)) * (1 - s(v)) + (noise(i, j + 1) * (1 - s(u)) + noise(i + 1, j + 1) * s(u)) * s(v) }
  const sheet = hex(k === 'loot' ? '#8a8d8c' : '#efe7d6'), paint = hex(k === 'loot' ? '#dedbd2' : club.a), dark = hex(k === 'loot' ? '#33363a' : club.b)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const r = h - 1 - y, i = (y * w + x) * 4, u = x / w, v = r / h
    let c: readonly number[] = sheet, m = 1 - 0.1 * soft(x / 46, r / 30) - 0.05 * noise(x, r)
    const rag = (soft(x / 9, r / 40) - 0.5) * 0.035, drip = Math.max(0, soft(x / 5, 3) - 0.72) * 0.5, streak = 0.82 + 0.3 * soft(x / 60, r / 2.2)
    const ink = (on: boolean, col: readonly number[]) => { if (on) { c = col; m = Math.min(1.08, streak) } }
    if (k === 'shout' || k === 'shout-odd') { ink(painted(tongue, k === 'shout-odd', u + rag * 0.12, v - drip * 0.1, rag * 0.35), paint)
      // (a line of the other colour under it, as far as the tin went)
      ink(v > 0.88 + rag && v < 0.94 + rag && u > 0.1 && u < 0.9 + rag * 2 && !painted(tongue, k === 'shout-odd', u, v, 0), Math.min(...dark) > 200 ? paint : dark) }
    else if (k === 'banner') {
      // three strokes of the big brush, each a different length, and a ball beside them, both patched in the paint that was left
      const bar = (v0: number, u1: number) => v > v0 + rag && v < v0 + 0.17 + rag + drip * 0.4 && u > 0.36 + rag * 2 && u < u1 + rag * 3
      ink(bar(0.14, 0.95) || bar(0.68, 0.88), paint); ink(bar(0.41, 0.8), k === 'banner' && Math.min(...dark) > 200 ? [Math.round(paint[0] * 0.5), Math.round(paint[1] * 0.5), Math.round(paint[2] * 0.5)] : dark)
      const dx = (u - 0.185) * w, dy = (v - 0.5) * h, R = Math.hypot(dx, dy) + (soft(x / 7, r / 7) - 0.5) * 3
      if (R < 58) { c = sheet; m = 0.97 + 0.05 * noise(x, r)
        // (patches of a ball: one in the middle, five cut by its edge)
        const patch = (px0: number, py0: number, q: number, turn: number) => { const X = dx - px0, Y = dy - py0, L = Math.hypot(X, Y), T = Math.atan2(Y, X) + turn, z = Math.PI * 0.4; return L * Math.cos((((T % z) + z) % z) - z / 2) < q }
        const at5 = [0, 1, 2, 3, 4].some(j => { const T = -Math.PI / 2 + Math.PI / 5 + j * Math.PI * 0.4; return patch(Math.cos(T) * 52, Math.sin(T) * 52, 15, -T) })
        if (patch(0, 0, 15, Math.PI / 2) || at5 || R > 53) { c = paint; m = streak } } }
    else {
      const band = v > 0.24 + rag && v < 0.76 + rag, cell = ((u - 0.08) / 0.14) % 1, n = Math.floor((u - 0.08) / 0.14), q = (v - 0.3) / 0.4
      if (band && u > 0.08 && u < 0.92 && cell > 0.14 && cell < 0.86 && q > 0 && q < 1) { const e = (cell - 0.14) / 0.72, st = 0.24
        ink([e < st || e > 1 - st || (q > 0.4 && q < 0.6), e < st || q < 0.2 || q > 0.8, Math.abs(e - 0.5) < st / 2 || q < 0.2, e < st || (q > 0.4 && q < 0.6) || q < 0.2, e < st || e > 1 - st || q > 0.8, e < st || e > 1 - st || q < 0.2][((n % 6) + 6) % 6]!, paint) }
      // (two strokes of the brush over what it said)
      ink(Math.abs((v - 0.5) * h - (u - 0.5) * w * 0.32 + rag * 60) < 7 && u > 0.1 && u < 0.9, dark); ink(Math.abs((v - 0.5) * h + (u - 0.5) * w * 0.32 + rag * 60) < 7 && u > 0.1 && u < 0.9, dark) }
    // the hem, sewn round it
    const edge = Math.min(x, w - 1 - x, r, h - 1 - r); if (edge < 7) m *= edge === 6 && (x + r) % 6 < 4 ? 0.7 : 0.93
    for (let j = 0; j < 3; j++) px[i + j] = Math.max(0, Math.min(255, Math.round(c[j]! * m))); px[i + 3] = 255 }
  const t = new THREE.DataTexture(px, w, h); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t
}

/**
 * A packet of stickers, printed in the club's own colours: a crimped strip at its head and foot, rays behind a ball, and the name it
 * is sold by (a word of the game: `hood.packet`). No price, no year, no crest. Both faces are the one picture.
 */
export function packetPrint(club: {a: string; b: string}, name: string): THREE.CanvasTexture {
  const W = 420, H = 560, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d')!
  const c = (hex: string, l: number) => { const q = new THREE.Color(hex).offsetHSL(0, 0, l); return `#${q.getHexString()}` }
  g.fillStyle = club.a; g.fillRect(0, 0, W, H)
  // rays out of the ball, two tones of the one colour
  const cx = W / 2, cy = H * 0.6; g.fillStyle = c(club.a, -0.09); for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, H, t, t + Math.PI / 12); g.closePath(); g.fill() }
  // the band of the name, a little uphill
  g.save(); g.translate(cx, H * 0.27); g.rotate(-0.07); g.fillStyle = '#fbf7ee'; g.fillRect(-W, -58, W * 2, 116); g.fillStyle = '#1b1d22'; g.fillRect(-W, 58, W * 2, 7); g.fillRect(-W, -65, W * 2, 7)
  g.fillStyle = club.a.toLowerCase() === '#ffffff' ? '#1b1d22' : club.a; g.textAlign = 'center'; g.textBaseline = 'middle'; let px = 104
  do { g.font = headFont(px); px -= 4 } while (px > 30 && g.measureText(name).width > W * 0.88)
  g.fillText(name, 0, 5); g.restore()
  // the ball: a middle patch, five cut by its edge, the seams between
  const R = 118; g.save(); g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fillStyle = '#fbf7ee'; g.fill(); g.clip(); g.fillStyle = '#1b1d22'; g.strokeStyle = '#1b1d22'; g.lineWidth = 6
  const pent = (x: number, y: number, r: number, t: number) => { g.beginPath(); for (let i = 0; i < 5; i++) { const q = t + i * Math.PI * 0.4; g.lineTo(x + Math.cos(q) * r, y + Math.sin(q) * r) } g.closePath(); g.fill() }
  pent(cx, cy, 34, -Math.PI / 2); for (let i = 0; i < 5; i++) { const t = -Math.PI / 2 + i * Math.PI * 0.4, u = t + Math.PI / 5
    g.beginPath(); g.moveTo(cx + Math.cos(t) * 34, cy + Math.sin(t) * 34); g.lineTo(cx + Math.cos(t) * 72, cy + Math.sin(t) * 72); g.lineTo(cx + Math.cos(u) * 88, cy + Math.sin(u) * 88); g.moveTo(cx + Math.cos(t) * 72, cy + Math.sin(t) * 72); g.lineTo(cx + Math.cos(t - Math.PI / 5) * 88, cy + Math.sin(t - Math.PI / 5) * 88); g.stroke(); pent(cx + Math.cos(u) * 116, cy + Math.sin(u) * 116, 36, u + Math.PI) }
  const sh = g.createRadialGradient(cx - 40, cy - 46, 20, cx, cy, R); sh.addColorStop(0, 'rgba(255,255,255,.35)'); sh.addColorStop(0.6, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.32)'); g.fillStyle = sh; g.fillRect(cx - R, cy - R, R * 2, R * 2); g.restore(); g.lineWidth = 7; g.strokeStyle = '#1b1d22'; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke()
  // the crimps, and the light on foil
  for (const y of [0, H - 34]) for (let x = 0; x < W; x += 10) { g.fillStyle = (x / 10) % 2 ? 'rgba(255,255,255,.34)' : 'rgba(0,0,0,.2)'; g.fillRect(x, y, 5, 34) }
  const foil = g.createLinearGradient(0, 0, W, H); foil.addColorStop(0.3, 'rgba(255,255,255,0)'); foil.addColorStop(0.42, 'rgba(255,255,255,.3)'); foil.addColorStop(0.5, 'rgba(255,255,255,0)'); g.fillStyle = foil; g.fillRect(0, 0, W, H)
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t
}

/** the face of the family's transistor, after the owner's own drawing of it (public/life/worker/universal/propRadio.webp): black, a field of small round holes, and a tall window
 *  with a white needle on a scale and one red line. The lowest strip is plain white: the parts that carry only their own colour read there */
export const RADIO_FACE = {w: 512, h: 344, strip: 24} as const
export function radioPrint(): THREE.CanvasTexture {
  const W = RADIO_FACE.w, H = RADIO_FACE.h - RADIO_FACE.strip, cv = document.createElement('canvas'); cv.width = W; cv.height = RADIO_FACE.h; const g = cv.getContext('2d')!
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, RADIO_FACE.h)
  const body = g.createLinearGradient(0, 0, W, H); body.addColorStop(0, '#3a3b3e'); body.addColorStop(0.5, '#232427'); body.addColorStop(1, '#17181a'); g.fillStyle = body; g.fillRect(0, 0, W, H)
  g.strokeStyle = '#4c4d51'; g.lineWidth = 5; g.strokeRect(5, 5, W - 10, H - 10)
  for (let r = 0; r < 17; r++) for (let c = 0; c < 19; c++) { const x = 32 + c * 15.4, y = 38 + r * 15.4; g.fillStyle = '#58595d'; g.beginPath(); g.arc(x + 0.9, y + 1.1, 4.6, 0, 7); g.fill(); g.fillStyle = '#08090a'; g.beginPath(); g.arc(x, y, 4.3, 0, 7); g.fill() }
  const X = 352, Y = 34, w = 118, h = H - 68; g.fillStyle = '#8f9194'; g.fillRect(X - 6, Y - 6, w + 12, h + 12); g.fillStyle = '#2c2a27'; g.fillRect(X, Y, w, h)
  const glow = g.createLinearGradient(X, 0, X + w, 0); glow.addColorStop(0, 'rgba(236,224,196,.1)'); glow.addColorStop(0.5, 'rgba(236,224,196,.34)'); glow.addColorStop(1, 'rgba(236,224,196,.1)'); g.fillStyle = glow; g.fillRect(X, Y, w, h)
  g.fillStyle = '#d9cfb8'; for (let i = 0; i < 23; i++) { const y = Y + 12 + i * (h - 24) / 22, l = i % 4 ? 11 : 24; g.fillRect(X + 12, y, l, 2.4); g.fillRect(X + w - 12 - l, y, l, 2.4) }
  g.fillStyle = '#f6f1e6'; g.fillRect(X + w / 2 - 2.5, Y + 8, 5, h - 16); g.fillStyle = '#c3262b'; g.fillRect(X + 30, Y + h * 0.56, w - 60, 6)
  g.fillStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + w * 0.6, Y); g.lineTo(X + w * 0.2, Y + h); g.lineTo(X, Y + h); g.fill()
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t
}
/** a small old snapshot, faded brown, with a white edge: a father and his boy from behind on the terrace steps, the pitch and the
 *  lights before them. Nobody's face, nobody's colours, no date */
export function photoPrint(): THREE.CanvasTexture {
  const W = 420, H = 300, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d')!
  g.fillStyle = '#f4efe2'; g.fillRect(0, 0, W, H); g.save(); g.beginPath(); g.rect(20, 18, W - 40, H - 50); g.clip()
  const sky = g.createLinearGradient(0, 0, 0, 150); sky.addColorStop(0, '#b9a283'); sky.addColorStop(1, '#e2cfab'); g.fillStyle = sky; g.fillRect(0, 0, W, H)
  // the far stand, its people a grain, and two masts of lights
  g.fillStyle = '#8b765b'; g.beginPath(); g.moveTo(0, 104); g.lineTo(W, 88); g.lineTo(W, 146); g.lineTo(0, 146); g.fill()
  for (let i = 0; i < 620; i++) { const x = (i * 61.8) % W, y = 108 - x * 0.03 + ((i * 37.7) % 34); g.fillStyle = i % 3 ? '#6b5943' : '#d5c09a'; g.fillRect(x, y, 3, 4) }
  for (const x of [84, 338]) { g.fillStyle = '#5f4f3d'; g.fillRect(x, 34, 4, 74); g.fillRect(x - 13, 28, 30, 15); g.fillStyle = '#f3e6c8'; for (let i = 0; i < 6; i++) g.fillRect(x - 10 + (i % 3) * 9, 31 + (i > 2 ? 6 : 0), 5, 4) }
  // the pitch, its line and the rail
  g.fillStyle = '#a99a74'; g.fillRect(0, 146, W, 60); g.strokeStyle = '#e6d9b8'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 164); g.lineTo(W, 156); g.moveTo(214, 147); g.lineTo(230, 206); g.stroke()
  g.fillStyle = '#77654d'; g.fillRect(0, 206, W, H); g.fillStyle = '#5b4c3b'; g.fillRect(0, 194, W, 6)
  // the two of them, his hand on the boy's shoulder
  const man = (x: number, y: number, k: number, coat: string, hair: string) => { g.fillStyle = coat; g.beginPath(); g.moveTo(x - 34 * k, y + 130 * k); g.quadraticCurveTo(x - 40 * k, y + 34 * k, x - 14 * k, y + 26 * k); g.lineTo(x + 14 * k, y + 26 * k); g.quadraticCurveTo(x + 40 * k, y + 34 * k, x + 34 * k, y + 130 * k); g.fill()
    g.fillStyle = '#b08e6b'; g.fillRect(x - 7 * k, y + 12 * k, 14 * k, 18 * k); g.fillStyle = hair; g.beginPath(); g.ellipse(x, y, 17 * k, 20 * k, 0, 0, Math.PI * 2); g.fill() }
  man(174, 112, 1.16, '#41372d', '#2c241d'); man(250, 172, 0.74, '#cdb98f', '#3a2e23')
  g.strokeStyle = '#41372d'; g.lineCap = 'round'; g.lineWidth = 19; g.beginPath(); g.moveTo(204, 160); g.quadraticCurveTo(222, 196, 246, 197); g.stroke(); g.fillStyle = '#b08e6b'; g.beginPath(); g.ellipse(253, 197, 10, 7, 0.1, 0, Math.PI * 2); g.fill()
  // the light of the years in one corner, and a crease
  const old = g.createRadialGradient(W, 0, 20, W, 0, 330); old.addColorStop(0, 'rgba(255,240,214,.6)'); old.addColorStop(1, 'rgba(255,240,214,0)'); g.fillStyle = old; g.fillRect(0, 0, W, H); g.restore()
  g.strokeStyle = 'rgba(120,104,80,.4)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(330, 0); g.lineTo(W, 74); g.stroke()
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t
}

/** a sticker of the album: a white edge, the stand behind him, a man of ours with his arms up, his back to us (nobody's face), and the bar with a name too small to read */
export function stickerPrint(club: {a: string; b: string}): THREE.CanvasTexture {
  const W = 192, H = 256, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d')!
  g.fillStyle = '#fbf8f0'; g.fillRect(0, 0, W, H); g.save(); g.beginPath(); g.rect(12, 12, W - 24, H - 58); g.clip()
  const sky = g.createLinearGradient(0, 0, 0, 90); sky.addColorStop(0, '#7fb0cf'); sky.addColorStop(1, '#cfe2ea'); g.fillStyle = sky; g.fillRect(0, 0, W, H)
  // the far stand, its people a grain of his club's colours; the grass
  g.fillStyle = '#7d7f86'; g.beginPath(); g.moveTo(0, 74); g.lineTo(W, 62); g.lineTo(W, 142); g.lineTo(0, 142); g.fill()
  for (let i = 0; i < 420; i++) { g.fillStyle = [club.a, club.b, '#d9b596', '#3a3a40'][i % 4]!; g.fillRect((i * 61.8) % W, 76 + ((i * 37.7) % 62), 4, 5) }
  g.fillStyle = '#5f8f4a'; g.fillRect(0, 142, W, H); g.fillStyle = '#6d9e55'; g.fillRect(0, 160, W, 18)
  // him, from behind: both arms up
  g.lineCap = 'round'; g.strokeStyle = club.a; g.lineWidth = 24; g.beginPath(); g.moveTo(70, 112); g.lineTo(44, 70); g.moveTo(122, 112); g.lineTo(148, 70); g.stroke()
  g.strokeStyle = '#c99873'; g.lineWidth = 15; g.beginPath(); g.moveTo(44, 70); g.lineTo(38, 34); g.moveTo(148, 70); g.lineTo(154, 34); g.stroke()
  g.fillStyle = club.a; g.beginPath(); g.moveTo(60, 104); g.quadraticCurveTo(96, 90, 132, 104); g.lineTo(126, 188); g.lineTo(66, 188); g.fill()
  g.fillStyle = club.b; g.fillRect(64, 186, 64, 30); g.fillRect(78, 95, 36, 5)
  g.fillStyle = '#c99873'; g.fillRect(87, 80, 18, 17); g.fillStyle = '#2c231d'; g.beginPath(); g.ellipse(96, 64, 18, 22, 0, 0, Math.PI * 2); g.fill()
  g.restore()
  g.fillStyle = club.a; g.fillRect(12, H - 40, W - 24, 28); g.fillStyle = club.b; g.fillRect(24, H - 30, 74, 8); g.beginPath(); g.arc(W - 30, H - 26, 9, 0, Math.PI * 2); g.fill()
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t
}
