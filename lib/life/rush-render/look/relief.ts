import type {LifeTown} from '@/lib/life/flowArtSpec'

// Local cross sections, measured from the wall towards the street.
// All pieces share one instanced box. No scene RNG, labels or street obstacles.
type Profile = {stone: string; trim: string; style: 'band' | 'pier' | 'architrave' | 'lattice' | 'brick' | 'eave'; bays: number}
export const profiles: Record<LifeTown, Profile> = {
  ath: {stone: '#ded8cb', trim: '#646967', style: 'band', bays: 3.4},
  tlv: {stone: '#f1ede4', trim: '#999d99', style: 'band', bays: 4.6},
  hfa: {stone: '#c4bcb0', trim: '#777d80', style: 'pier', bays: 3.6},
  ptk: {stone: '#d8d1c6', trim: '#858782', style: 'pier', bays: 4.3},
  mos: {stone: '#d4cbbd', trim: '#695444', style: 'eave', bays: 3},
  bgo: {stone: '#ddc6b5', trim: '#856255', style: 'architrave', bays: 3.2},
  ist: {stone: '#cdbfb6', trim: '#6f554a', style: 'eave', bays: 2.4},
  beg: {stone: '#b5b4b1', trim: '#686d74', style: 'pier', bays: 3},
  gla: {stone: '#c08e7b', trim: '#875e51', style: 'architrave', bays: 3.6},
  ham: {stone: '#a16e60', trim: '#674842', style: 'brick', bays: 2.6},
  cas: {stone: '#eeeae3', trim: '#637c8b', style: 'lattice', bays: 3.2},
  cai: {stone: '#cbb6a2', trim: '#785e50', style: 'lattice', bays: 2.5},
  eur: {stone: '#ccc8bf', trim: '#787878', style: 'band', bays: 4},
}
export type Relief = [out: number, y: number, z: number, depth: number, height: number, width: number, colour: string]
export function relief(town: LifeTown, width: number, height: number, floors: number, lite: boolean): Relief[] {
  const parts: Relief[] = []
  if (width < 3 || height < 4) return parts
  const {stone, trim, style, bays} = profiles[town]
  const w = width - 0.3, n = Math.max(1, Math.floor(w / bays)), step = w / n
  const bar = (y: number, h: number, d: number, c: string) => parts.push([d / 2, y, 0, d, h, w, c])
  const top = Math.min(height - 0.25, 4.2 + (floors - 1) * 3.1)
  if (style === 'pier' || style === 'brick') {
    for (let i = 0; i <= n; i++) parts.push([0.11, (top + 3) / 2, (i - n / 2) * step, 0.22, top - 3, town === 'beg' ? 0.44 : 0.24, stone])
  }
  for (let k = 0; k < floors; k++) {
    const y = 4.2 + k * 3.1
    if (y > height - 0.2) break
    if (style === 'band') {
      if (town === 'ath') {
        // Deep fascia beneath continuous balconies, shaded concrete reveal.
        bar(y - 0.16, 0.14, floors >= 3 && k < floors - 1 ? 1.33 : 0.32, stone)
        if (!lite) bar(y - 0.25, 0.05, 0.31, trim)
      } else {
        bar(y - 0.12, 0.13, 0.27, stone)
        if (!lite && town === 'tlv') bar(y - 0.26, 0.055, 0.25, stone)
      }
    } else if (style === 'eave') {
      const deep = k === floors - 1 || k === 0
      bar(y, 0.15, deep ? 0.7 : 0.24, trim)
      if (deep && !lite) for (let i = 0; i < n; i++) parts.push([0.26, y - 0.18, (i + 0.5 - n / 2) * step, 0.52, 0.21, 0.12, trim])
    } else if (style === 'architrave') {
      bar(y, 0.18, 0.34, stone)
      if (!lite) bar(y - 0.14, 0.09, 0.25, trim)
      if (town === 'gla' && !lite) bar(y - 0.25, 0.1, 0.19, stone)
    } else if (style === 'lattice') {
      bar(y, 0.24, 0.33, stone)
      const count = lite ? 3 : town === 'cai' ? 9 : 6
      for (let j = 0; j < count; j++) parts.push([0.2, y - 0.32, (j - (count - 1) / 2) * 0.25, 0.18, 0.4, 0.1, trim])
    } else {
      bar(y, style === 'brick' ? 0.1 : 0.24, 0.28, trim)
      if (!lite && style === 'brick') bar(y - 0.17, 0.08, 0.28, stone)
    }
  }
  return parts
}
