import {describe, expect, it} from 'vitest'
import {FIRST_FILM_IDS, PACKET_AT, packetRoom, type FirstFilmId} from '@/lib/life/hood/firsts'
import {GUIDES, guideFlag, guideNext, guideStep, type GuideId} from '@/lib/life/hood/guide-first'
import {FILMS, FILM_IDS, filmCues, filmFrame, filmLength, filmLive, type FilmFrame, type FilmWorld} from '@/lib/life/hood/film'
import {WON, wonFilm, type Won} from '@/lib/life/hood/triumph'
import {MISSIONS, missionById} from '@/lib/life/hood/story'
import {hoodWord, HOOD_WORDS} from '@/lib/life/hood/words'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'

const wonOf = (id: FirstFilmId, tall: number): Won => ({thing: id === 'got-packet' ? null : id === 'got-shirt' ? 'shirt' : id === 'got-scarf' ? 'scarf' : 'key', up: false, mood: 'warm', pals: 0, first: null, line: 'story.m.six-short.done', v: 0, tall})
const world = (id: FirstFilmId, tall = 1.2, over: Partial<FilmWorld> = {}): FilmWorld => ({hero: {x: 0, z: 0}, who: id === 'got-packet' ? {x: 0, z: PACKET_AT} : {x: 0, z: 1.5}, toward: {x: 10, z: 0}, small: true, tall: true, won: wonOf(id, tall), ...over})
const run = (id: FirstFilmId, tall = 1.2, over: Partial<FilmWorld> = {}) => { const out: (FilmFrame & {t: number})[] = []; let shot = -1; for (let t = 0; t < filmLength(id); t += 1 / 30) { const f = filmFrame(id, t, world(id, tall, over), shot); shot = f.shot; out.push({...f, t}) } return out }

describe('LIFE · the first time a thing is his (firsts.ts)', () => {
  it('is live, short, one lens that never cuts, drawable at every height and with a screen on its side', () => {
    for (const id of FIRST_FILM_IDS) { expect(FILM_IDS).toContain(id); expect(filmLive(id), id).toBe(true); expect(filmLength(id), id).toBeLessThan(14)
      expect(filmCues(id).every(c => c.at < filmLength(id))).toBe(true)
      for (const tall of [1.16, 1.4, 1.78]) for (const wide of [true, false]) { const fs = run(id, tall, {tall: wide})
        for (const f of fs) { expect(f.glide, id).toBe(true); expect([...Object.values(f.cam), f.hero.x, f.hero.z, f.hero.face].every(Number.isFinite), id).toBe(true); expect(f.cam.y).toBeGreaterThan(0.3); expect(f.cam.fov).toBeGreaterThan(20); expect(f.cam.fov).toBeLessThanOrEqual(64) }
        // the lens never jumps: a step between two frames is a step of a hand
        for (let i = 1; i < fs.length; i++) expect(Math.hypot(fs[i]!.cam.x - fs[i - 1]!.cam.x, fs[i]!.cam.y - fs[i - 1]!.cam.y, fs[i]!.cam.z - fs[i - 1]!.cam.z), `${id} ${fs[i]!.t.toFixed(2)}`).toBeLessThan(0.45) } }
  })
  it('his hands never jump while they hold something', () => {
    for (const id of FIRST_FILM_IDS) { const fs = run(id); for (let i = 1; i < fs.length; i++) { const a = fs[i - 1]!, b = fs[i]!; if (!a.thing || !b.thing || (a.thing.of ?? 'hero') !== 'hero' || (b.thing.of ?? 'hero') !== 'hero') continue
      for (const h of ['handR', 'handL'] as const) { const p = a.hero.pose[h], q = b.hero.pose[h]; if (p && q) expect(Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z), `${id} ${h} ${b.t.toFixed(2)}`).toBeLessThan(0.16) } } }
  })
  it('the shirt: held out by the one who gives it, then in the boy’s hands, over his head, and only then on him', () => {
    const fs = run('got-shirt'), first = (q: (f: FilmFrame) => boolean) => fs.findIndex(q)
    const his = first(f => f.thing?.id === 'kit' && f.thing.of === 'hero'), over = first(f => (f.hero.pose.handR?.y ?? 0) > 1.2), on = first(f => f.shirtOn === true), touch = fs.findIndex((f, i) => i > on && f.hero.pose.handR !== undefined && f.hero.pose.handR !== null && Math.hypot(f.hero.pose.handR.x, f.hero.pose.handR.z) < 0.16)
    expect(fs[0]!.thing).toMatchObject({id: 'kit', of: 'other'}); expect(0 < his && his < over && over < on && on < touch).toBe(true)
    // never two of them, and never off him again
    for (const f of fs.slice(on)) { expect(f.shirtOn).toBe(true); expect(f.thing).toBeNull() }
    for (const f of fs.slice(0, on)) { expect(f.shirtOn).toBe(false); expect(f.glow ?? 0).toBeLessThan(0.4) }
    expect(Math.max(...fs.map(f => f.glow ?? 0))).toBeGreaterThan(0.95)
  })
  it('the scarf is not round his neck when it starts and is when it ends', () => {
    const fs = run('got-scarf'); expect(fs[0]!.scarf).toBe(false); expect(fs.at(-1)!.scarf).toBe(true); for (const f of fs) expect(!!f.scarf && f.thing?.id === 'scarf').toBe(false)
  })
  it('the packet: on the ground, in his hand, torn, and then the one who is in it', () => {
    const fs = run('got-packet'), k = fs.map(f => (f.thing?.at ? 0 : (f.thing?.card ?? 0) > 0 ? 3 : f.thing!.up > 0 ? 2 : 1))
    expect([...new Set(k)]).toEqual([0, 1, 2, 3]); expect(Math.max(...fs.map(f => f.hero.pose.kneel ?? 0))).toBeGreaterThan(0.9); expect(fs.at(-1)!.thing!.card).toBe(1)
    expect(fs.every(f => f.caption === null || f.caption === undefined)).toBe(true)
  })
  it('it lies where a hand and a lens can get to it, and nowhere in a doorway', () => {
    const r = packetRoom({x: 0, z: 0}, 0, () => true)!; expect(Math.hypot(r.at.x, r.at.z)).toBeCloseTo(PACKET_AT)
    const wall = packetRoom({x: 0, z: 0}, 0, (_, z) => z < 0.4)!; expect(wall.at.z).toBeLessThan(0.4); expect(packetRoom({x: 0, z: 0}, 0, () => false)).toBeNull()
  })
  it('each is played after the chapter that gives the thing, once', () => {
    const got = Object.entries(WON).filter(([, r]) => r.got); expect(got.map(([id]) => id)).toEqual(expect.arrayContaining(['first-noise', 'six-short', 'f01-drawer', 'the-box', 'the-key']))
    expect(got.filter(([, r]) => r.got === 'shirt').map(([id]) => id)).toEqual(['six-short']); expect(got.filter(([, r]) => r.got === 'scarf').map(([id]) => id)).toEqual(['first-noise'])
    for (const [id, r] of got) { const m = missionById(id)!; expect(MISSIONS).toContain(m); expect(m.aftermath.some(e => 'keep' in e), id).toBe(true); expect(FILMS[wonFilm({...wonOf('got-dear', 1.2), got: r.got})]).toBeTruthy() }
  })
})

describe('LIFE · shown once where it lives (guide-first.ts)', () => {
  it('every step has a line in the three languages, short enough to be read as it is shown', () => {
    for (const id of Object.keys(GUIDES) as GuideId[]) for (const s of GUIDES[id]) { expect(hoodWord(s.line), s.line).not.toBe(s.line)
      for (const t of [(HOOD_WORDS as Record<string, string>)[s.line]!, (he as Record<string, string>)[s.line]!, (el as Record<string, string>)[s.line]!]) { expect(t.length).toBeLessThanOrEqual(46); expect(t.split(' ').length).toBeLessThanOrEqual(8) }
      expect(s.ms).toBeGreaterThanOrEqual(1400) }
  })
  it('starts in the street and is shown to its end, once, and never over something else', () => {
    for (const id of Object.keys(GUIDES) as GuideId[]) { expect(GUIDES[id][0]!.on).toBe('playing'); let n = 0, i: number | null = 0; while (i !== null) { i = guideStep(id, i); n++ } expect(n).toBe(GUIDES[id].length) }
    expect(guideNext(['album'], {}, {screen: 'playing', busy: false})).toBe('album'); expect(guideNext(['album'], {[guideFlag('album')]: true}, {screen: 'playing', busy: false})).toBeNull()
    expect(guideNext(['album'], {}, {screen: 'playing', busy: true})).toBeNull(); expect(guideNext(['album'], {}, {screen: 'dialogue', busy: false})).toBeNull()
  })
})
