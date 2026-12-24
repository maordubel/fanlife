import * as THREE from 'three'
import {createDetail} from '@/lib/life/rush-render/look/detail'
import {describe, expect, it} from 'vitest'
import {capitals, emblemAt, paintSign, sealAt, SIGN, SIGN_PLACES} from '@/lib/life/rush-render/look/signArt'
import {VENUES, venuePlan} from '@/lib/life/hood/places/venue'
import {placeShell} from '@/lib/life/rush-render/look/placeShell'
import {frontPieces} from '@/lib/life/rush-render/look/cityFronts'
import EL from '@/lib/life/hood/i18n/el.json'
import HE from '@/lib/life/hood/i18n/he.json'

/** a canvas that writes down what is painted on it: every fill, every colour, every word */
function painted(id: string, name: string, ink = {p: '#c8201f', s: '#ffffff'}) {
  const log: string[] = [], words: {text: string; font: string}[] = [], state: Record<string, unknown> = {font: '10px x'}, depth = {now: 0, low: 0}
  const width = (t: string) => t.length * parseFloat(/([\d.]+)px/.exec(String(state.font))![1]!) * 0.5
  const g: unknown = new Proxy(state, {
    get: (s, k) => k in s ? s[k as string] : (...a: unknown[]) => {
      if (k === 'measureText') return {width: width(String(a[0]))}
      if (k === 'createLinearGradient') return {addColorStop: (_: number, c: string) => log.push(c)}
      if (k === 'save') depth.now++; if (k === 'restore') depth.low = Math.min(depth.low, --depth.now)
      if (k === 'fillText') words.push({text: String(a[0]), font: String(s.font)})
      log.push(`${String(k)}(${a.map(x => (typeof x === 'number' ? Math.round(x) : typeof x === 'string' ? x : '·')).join()})`)
      return undefined
    },
    set: (s, k, v) => { s[k as string] = v; if (typeof v === 'string') log.push(`${String(k)}=${v}`); return true },
  })
  const doc = (globalThis as {document?: unknown}).document
  ;(globalThis as {document?: unknown}).document = {createElement: () => ({width: 0, height: 0, getContext: () => g})}
  try { paintSign(g as CanvasRenderingContext2D, id, name, ink) } finally { (globalThis as {document?: unknown}).document = doc }
  return {log, words, depth}
}
const nameOf = (id: string, words: Record<string, string>) => words[`hood.place.${id}`]!

describe('LIFE · a thing built where it stands is measured from where it stands (look/detail.ts)', () => {
  it('a small mesh far from the world’s zero is drawn when the lens is beside it, and leaves when the lens is far', () => {
    const scene = new THREE.Scene(), m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(400, 3, 90)); scene.add(m); scene.updateMatrixWorld(true)
    const d = createDetail(scene, true); d.update(new THREE.Vector3(396, 2, 90)); expect(m.layers.isEnabled(0)).toBe(true)
    d.update(new THREE.Vector3(0, 2, 0)); expect(m.layers.isEnabled(0)).toBe(false); d.update(new THREE.Vector3(396, 2, 90)); expect(m.layers.isEnabled(0)).toBe(true)
  })
})

describe('LIFE · the signs over the doors (rule life-place-signs)', () => {
  it('every place a door opens on has a board of its own, and so have the two shops and the Swap Room', () => {
    for (const id of [...VENUES, 'club_store', 'fanlife_store', 'swap_room']) expect(SIGN_PLACES, id).toContain(id)
  })
  it('no two are the same picture, whatever is written on them', () => {
    const seen = new Map<string, string>()
    for (const id of SIGN_PLACES) { const key = painted(id, 'FAN').log.join('|'); expect(seen.get(key), id).toBeUndefined(); seen.set(key, id) }
  })
  it('the whole name is on the board, never smaller than the street can read, in Hebrew and in Greek', () => {
    for (const id of VENUES) for (const words of [HE, EL] as Record<string, string>[]) {
      const name = nameOf(id, words), said = painted(id, name)
      expect(said.words.some(w => w.text === capitals(name)), `${id}: ${name}`).toBe(true)
      for (const w of said.words) expect(parseFloat(/([\d.]+)px/.exec(w.font)![1]!), `${id}: ${name}`).toBeGreaterThan(34)
      expect(said.depth, id).toEqual({now: 0, low: 0})
    }
  })
  it('a Greek capital carries no accent and keeps its diaeresis', () => {
    expect(capitals('Το καφενείο')).toBe('ΤΟ ΚΑΦΕΝΕΙΟ'); expect(capitals('Παναθηναϊκός')).toBe('ΠΑΝΑΘΗΝΑΪΚΟΣ'); expect(capitals('Fan Life')).toBe('FAN LIFE')
  })
  it('the emblem stands where the reading starts and our roundel at the other end', () => {
    expect(emblemAt('הסדנה').x).toBeGreaterThan(SIGN.w / 2); expect(sealAt('הסדנה').x).toBeLessThan(SIGN.w / 2)
    expect(emblemAt('ΤΑΜΕΙΑ').x).toBeLessThan(SIGN.w / 2); expect(sealAt('ΤΑΜΕΙΑ').x).toBeGreaterThan(SIGN.w / 2)
    for (const n of ['הסדנה', 'ΤΑΜΕΙΑ']) { const s = sealAt(n); expect(s.x - s.r).toBeGreaterThanOrEqual(0); expect(s.x + s.r).toBeLessThanOrEqual(SIGN.w); expect(s.y + s.r).toBeLessThanOrEqual(SIGN.h) }
  })
  it('no yellow and no colour of somebody else’s club is written into a board', () => {
    for (const id of SIGN_PLACES) for (const line of painted(id, 'FAN', {p: '#808080', s: '#909090'}).log) for (const m of line.matchAll(/#([0-9a-f]{6})\b/gi)) {
      const n = parseInt(m[1]!, 16), [r, g, b] = [n >> 16 & 255, n >> 8 & 255, n & 255] as const
      expect(r > 170 && g > 140 && b < 110, `${id} yellow ${m[0]}`).toBe(false)
      expect(r > 150 && g < 70 && b < 70, `${id} red ${m[0]}`).toBe(false)
      expect(g - Math.max(r, b) > 45, `${id} a shirt’s green, not a leaf’s ${m[0]}`).toBe(false)
    }
  })
  it('a cut across town finds the door it lands on, whatever else the street holds', () => {
    const scene = new THREE.Scene(), box = new THREE.BoxGeometry(0.1, 1, 1), mat = new THREE.MeshBasicMaterial()
    const at = (x: number) => { const m = new THREE.Mesh(box, mat); m.position.set(x, 1, 0); scene.add(m); return m }
    for (let i = 0; i < 1000; i++) at(0); const door = at(900); scene.updateMatrixWorld(true)
    const d = createDetail(scene, true); d.update(new THREE.Vector3(0, 2, 20)); expect(door.layers.isEnabled(0)).toBe(false)
    d.update(new THREE.Vector3(893, 2, 0)); expect(door.layers.isEnabled(0)).toBe(true)
  })
  it('nothing hangs over a place’s board from the half metre of house beside it', () => {
    for (const town of ['tlv', 'ath'] as const) for (const id of VENUES) for (const dir of [1, -1] as const) {
      const s = placeShell(venuePlan(id, 100, 200, dir), town === 'ath'); if (!s) continue
      for (const w of s.walls.filter(q => q.nz === -dir && q.L < 0.9)) expect(frontPieces(w, {town, year: 1990}).filter(q => /^d_|bal|box|round|open|shut/.test(q.m)).map(q => q.m), `${town} ${id}`).toEqual([]) }
  })
})
