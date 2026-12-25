import {existsSync, readFileSync, readdirSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {CLOSE, CUTS, DIVE, DRAWN, OPEN, PRINTS, TINTED, coveredAt, heldAt, holeAt, layoutOf, lensAt, paperCues, paperLength, paperTurn, thingAt, viewOf, washAt} from '@/lib/life/hood/paper/engine'
import {PAPER_IDS, paperFor, paperOf, paperWords} from '@/lib/life/hood/paper/films'
import {PAPER_WORDS} from '@/lib/life/hood/paper/words'
import {CAPTIONED} from '@/lib/life/hood/soundCaption'
import {filmFrame, filmLength, filmShots, type FilmWorld} from '@/lib/life/hood/film'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'
import {page} from '../scripts/life/paper/direction'

/** a phone upright, a phone lying down, a tablet, a desk */
const GLASS = [[390, 844], [844, 390], [820, 1180], [1440, 900]] as const
const films = PAPER_IDS.map(id => [id, paperOf(id)] as const)
const order = (line: string) => PAPER_IDS.indexOf(line.split(':')[0] as typeof PAPER_IDS[number])

describe('LIFE · the paper films: the 27 transitions of the approved script (lib/life/hood/paper)', () => {
  it('has the 27, each at an age of its own, in the order of the life; the first is the only one with no year before it', () => {
    expect(PAPER_IDS).toHaveLength(27); const ages = films.map(([, f]) => f.to)
    expect(new Set(ages).size).toBe(27); expect(ages).toEqual([...ages].sort((a, b) => a - b))
    expect(films.filter(([, f]) => f.cold).map(([id]) => id)).toEqual(['bread'])
    for (const [id, f] of films) if (!f.cold) expect(paperFor(f.to), id).toBe(id)
  })
  it('one lens: it never cuts, never jerks and never stands still between the two prints', () => {
    for (const [id, f] of films) for (const [w, h] of GLASS) { const v = viewOf(w, h), L = layoutOf(f, v), dt = 1 / 30; expect(L.len).toBeCloseTo(paperLength(f), 5)
      let still = 0, p = lensAt(L, 0), vx = 0, vy = 0, vz = 0
      for (let t = dt; t <= L.len; t += dt) { const c = lensAt(L, t)
        const nx = ((c.x - p.x) * c.z) / v.w, ny = ((c.y - p.y) * c.z) / v.h, nz = Math.log(c.z / p.z)
        // the speed on the glass changes by no more than this in a frame: no corner in the way, no stop
        if (t > dt * 2) { expect(Math.hypot(nx - vx, ny - vy), `${id} ${w}x${h} at ${t.toFixed(2)}`).toBeLessThan(0.028); expect(Math.abs(nz - vz), `${id} zoom ${w}x${h} at ${t.toFixed(2)}`).toBeLessThan(0.03) }
        vx = nx; vy = ny; vz = nz
        if (t > 0.5 && t < L.len - 0.5) { still = Math.hypot(nx * v.w, ny * v.h) + Math.abs(nz) * 390 < 0.004 ? still + 1 : 0; expect(still, `${id} stands still at ${t.toFixed(2)}`).toBeLessThan(4) }
        p = c } }
  })
  it('opens on the picture he was playing in and ends in the picture he will play in: the print is the whole glass, straight, to the pixel', () => {
    for (const [id, f] of films) for (const [w, h] of GLASS) { const v = viewOf(w, h), L = layoutOf(f, v)
      for (const t of f.cold ? [L.len] : [0, L.len]) { const q = holeAt(L, v, t, lensAt(L, t)); expect(q, `${id} at ${t}`).not.toBeNull()
        expect(q!.x, id).toBeCloseTo(w / 2, 1); expect(q!.y, id).toBeCloseTo(h / 2, 1); expect(q!.z, id).toBeCloseTo(1, 3); expect(q!.r, id).toBeCloseTo(0, 3) }
      if (!f.cold) { // he turns while nothing of the street is in the picture
        expect(coveredAt(f, v, paperTurn(f)) || holeAt(L, v, paperTurn(f), lensAt(L, paperTurn(f))) === null, `${id} ${w}x${h}`).toBe(true) } }
  })
  it('the street under it is the game\'s own lens from the first frame to the last, and he is given back facing the way he went', () => {
    const W: FilmWorld = {hero: {x: 4, z: -10}, who: {x: 4, z: -10}, toward: {x: 0, z: -60}, face: 1.1}
    for (const [id, f] of films) { const film = `paper-${id}` as const, len = filmLength(film); expect(len).toBeCloseTo(paperLength(f), 5)
      if (f.cold) { const a = filmFrame(film, len, W), b = filmFrame('act-child', 0, W); expect(a.cam, 'it goes down into the first picture of Act One').toEqual(b.cam); expect(a.hero.face).toBe(b.hero.face); continue }
      expect(filmShots(film).map(s => s.mark)).toEqual([null, 'turn'])
      for (let t = 0; t <= len; t += 0.1) { const q = filmFrame(film, t, W); expect(q.street, id).toBe(true); expect(q.hero.x).toBe(4); expect(q.hero.z).toBe(-10) }
      expect(filmFrame(film, 0, W).hero.face).toBeCloseTo(1.1, 5); expect(filmFrame(film, len, W).hero.face).toBeCloseTo(1.1, 3)
      // in the middle of the new print he looks into the lens
      expect(Math.abs(filmFrame(film, len - DIVE - 0.6, W).hero.face - 1.1)).toBeGreaterThan(2.5) }
  })
  it('one thing to read at a time, typed out with time to read it, in three languages and never a match, a result or a year', () => {
    expect(Object.keys(PAPER_WORDS).sort()).toEqual(PAPER_IDS.flatMap(paperWords).sort())
    const HE = he as Record<string, string>, EL = el as Record<string, string>
    for (const [k, en] of Object.entries(PAPER_WORDS)) for (const t of [en, HE[k], EL[k]]) { expect(t, k).toBeTruthy(); expect(t!.length, k).toBeLessThanOrEqual(46); expect(t, k).not.toMatch(/\d/) }
    expect(HE['film.paper.bread.1']).toMatch(/[א-ת]/); expect(EL['film.paper.bread.1']).toMatch(/[α-ω]/)
    for (const [id, f] of films) f.beats.forEach((b, i) => { const lines = b.things.filter(t => t.k === 'say' || t.k === 'pen'); expect(lines.length, id).toBeLessThanOrEqual(2)
      for (const t of lines) { const text = (t as {key: string}).key, longest = Math.max(PAPER_WORDS[text]!.length, HE[text]!.length, EL[text]!.length)
        // the lens begins to leave a quarter of a second before the beat ends: the last letter has stood 0.6 s by then
        expect(b.dur - 0.25 - 0.12 - (t.in ?? 0) - longest / 27, `${text} (beat ${i})`).toBeGreaterThanOrEqual(0.599) } })
  })
  it('every thing in it is a picture we have, inside the glass of a phone, and what a life may lack is asked for', () => {
    const art = readdirSync('public/life/paper')
    for (const n of [...PRINTS, ...CUTS, 'sheet']) expect(art, n).toContain(`${n}.webp`)
    for (const n of TINTED) expect(art, n).toContain(`${n}-c.webp`)
    expect(art.length).toBe(PRINTS.length + CUTS.length + TINTED.length + 1); expect(new Set(PRINTS.map(String).concat(CUTS)).size).toBe(PRINTS.length + CUTS.length)
    const used = new Set(films.flatMap(([, f]) => f.beats.flatMap(b => b.things.flatMap(t => (t.k === 'print' || t.k === 'cut' ? [t.src as string] : t.k === 'drawn' ? [t.d as string] : [])))))
    for (const n of [...PRINTS, ...CUTS]) expect(used, `${n} is in no film`).toContain(n)
    expect(DRAWN.filter(n => !used.has(n))).toEqual([])
    for (const [id, f] of films) for (const b of f.beats) for (const t of b.things) { const q = thingAt(t, b.dur - 0.3, b.dur); if (!t.move && t.k !== 'drawn' && !t.out) { expect(Math.abs(q.x) + t.w * 0.25, `${id} ${JSON.stringify(t).slice(0, 60)}`).toBeLessThan(195); expect(Math.abs(q.y), id).toBeLessThan(330) } }
    // a ring, a scarf: only in a life that has them
    for (const [id, f] of films) for (const b of f.beats) for (const t of b.things) if ((t.k === 'art' && t.art.look === 'rings') || (t.k === 'cut' && t.src === 'scarf')) expect(t.if, id).toBeTruthy()
  })
  it('its sounds land inside it, and the film of the dust has no music and one sound at a time', () => {
    for (const [id, f] of films) { const cues = paperCues(f), len = paperLength(f); expect(cues.length, id).toBeGreaterThan(1)
      for (const c of cues) { expect(c.at, id).toBeGreaterThanOrEqual(0); expect(c.at, id).toBeLessThan(len) } expect(cues.map(c => c.at)).toEqual([...cues.map(c => c.at)].sort((a, b) => a - b))
      expect(len - CLOSE - (f.cold ? 0 : OPEN), id).toBeGreaterThan(4) }
    expect(paperOf('chalk').silent).toBe(true)
    const sounds = readFileSync('components/clubs/life/sound.ts', 'utf8'); for (const [id, f] of films) for (const c of paperCues(f)) expect(sounds.includes(`'${c.cue}'`) || sounds.includes(`${c.cue}:`), `${id}: ${c.cue}`).toBe(true)
  })
  it('a sound that is written says what it is: one the picture shows, or that borrows another thing\'s name, is played and not written', () => {
    const said = films.flatMap(([id, f]) => paperCues(f).filter(c => !c.seen && CAPTIONED[c.cue]).map(c => `${id}: ${c.cue}`))
    expect(said).toEqual(['mended: static', 'one-room: radio', 'one-room: static', 'press: schoolbell', 'today-note: door', 'today-note: door', 'bus-mic: whistle', 'pencil-door: static'].sort((a, b) => order(a) - order(b)))
  })
  it('with less motion asked for the light of a held frame is whole: the last line of a life is on black, not on bare paper', () => {
    const f = paperOf('hold-tight'), L = layoutOf(f, viewOf(390, 844)), t = heldAt(f, L, L.at[1]! + 1)
    expect(washAt(f, L, t, true)).toEqual({kind: 'black', a: 0.94})
  })
  it('its light never blinks: a dark, a blue or a black comes and goes over the journey, never in one frame (the lamp that fails is the one that may)', () => {
    for (const [id, f] of films) { const L = layoutOf(f, viewOf(390, 844)); let p = 0
      for (let t = 0.6; t < L.len; t += 1 / 60) { const q = washAt(f, L, t), a = q && q.kind !== 'flash' ? q.a : 0
        if (!(id === 'mended' && t > 2.2 + 1.7 && t < 2.8 + 1.7)) expect(p - a, `${id} at ${t.toFixed(2)}`).toBeLessThan(0.12); p = a } }
  })
  it('the street under the sheet follows the lens to the frame: its own easing is off while the paper is on, and back after it', () => {
    const src = readFileSync('components/clubs/life/hood/paper/Paper.tsx', 'utf8'), css = readFileSync('components/clubs/life/hood/hood.module.css', 'utf8')
    expect(css).toMatch(/\.lgCanvas \{[^}]*transition:/); expect(src).toContain("cv.style.transition = 'none'"); expect(src).toContain("cv.style.transition = ''")
  })
  it('the written direction is the films themselves (scripts/life/paper/direction.ts)', () => { expect(readFileSync('docs/life/direction/transitions.md', 'utf8')).toBe(page) })
  it('is drawn by the page and by nothing else: no yellow, no raw colour, no word of its own in the code', () => {
    const css = readFileSync('components/clubs/life/hood/paper/paper.module.css', 'utf8'); expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(/i)
    expect(existsSync('scripts/life/paper/drive.py')).toBe(true)
  })
})
