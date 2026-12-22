import {createHash} from 'node:crypto'
import {readFileSync, readdirSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'
import * as T from 'three'
import {afterEach, beforeAll, describe, expect, it} from 'vitest'
import {loadClub} from '@/lib/clubs/resolver'
import {awayNights, groundPicks} from '@/lib/clubs/life/away-grounds'
import {localNights} from '@/lib/clubs/life/local-nights'
import {clubLife} from '@/lib/clubs/life/pack'
import {LIFE_TIMELINE} from '@/lib/clubs/life/packs'
import {rushView} from '@/lib/clubs/life/rush'
import {trackNights} from '@/lib/clubs/life/tracks'
import {workerNights} from '@/lib/clubs/life/worker-nights'
import {isYellow} from '@/lib/isYellow'
import {AWAY_GROUND_IDS, groundFor, groundPick, type GroundClub, type GroundPick} from '@/lib/life/hood/away/ground'
import {awaySlots, bowlSide, endSlots, leaderSpot, railCloths} from '@/lib/life/hood/away/slots'
import {AWAY_PLAN, inStrip, keepToGate, layStrip, mayLeave, openStrip, stripStart, throughGate} from '@/lib/life/hood/away/way'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'
import {hoodLevel} from '@/lib/life/hood/level'
import {standHeight, standPlan} from '@/lib/life/hood/places/stand'
import {storyNights} from '@/lib/life/hood/story/night'
import {trackBorn} from '@/lib/life/hood/story/tracks'
import {HOOD_WORDS} from '@/lib/life/hood/words'
import {bannedColour} from '@/lib/life/rush-render/colour'
import {awaySet, setAwayGroundLoader, type AwayNow} from '@/lib/life/rush-render/look/awayGround'
import type {ArchiveRef} from '@/lib/life/universal/types'

const CLUBS = ['hapoel-tel-aviv', 'hapoel-petah-tikva', 'olympiacos', 'panathinaikos', 'aek-athens', 'st-pauli', 'atalanta', 'celtic', 'partizan-belgrade', 'fenerbahce', 'raja-casablanca', 'zrinjski-mostar'] as const
type Row = {nights: Record<string, ArchiveRef>; picks: Record<string, GroundPick>; away: ReturnType<typeof awayNights>; skin: ReturnType<typeof clubLife>['skin']}
const BOOK: Record<string, Row> = {}
async function rowOf(id: string): Promise<Row> {
  const club = (await loadClub(id))!, view = rushView(club.data), skin = clubLife(club.data).skin
  const life = (LIFE_TIMELINE as Record<string, {birthYear?: number; chapterNights?: Record<string, string>} | undefined>)[id]
  const birth = trackBorn(id) ?? life?.birthYear, born = typeof birth === 'number' ? birth : null, base = storyNights(view, born, undefined, life?.chapterNights)
  const nights = {...base, ...localNights(view, born, base), ...trackNights(id), ...workerNights(id)} as Record<string, ArchiveRef>
  return {nights, picks: groundPicks(club.data, nights), away: awayNights(club.data, skin, nights), skin}
}

describe('which ground a night is played in, over every club that has a LIFE', () => {
  beforeAll(async () => { for (const id of CLUBS) BOOK[id] = await rowOf(id)
    if (process.env.TG_OUT) writeFileSync(process.env.TG_OUT, CLUBS.flatMap(id => Object.entries(BOOK[id]!.nights).map(([m, n]) => [id, BOOK[id]!.picks[m]!.ground ?? '-', BOOK[id]!.picks[m]!.why, m, n.on, n.title, n.hint].join(' | '))).join('\n')) }, 900_000)

  it('a night the record puts away from home never stays at the club’s own ground', () => {
    for (const id of CLUBS) for (const [m, n] of Object.entries(BOOK[id]!.nights)) if (n.match?.us === 'away') expect(BOOK[id]!.picks[m]!.ground, `${id} ${m} ${n.title}`).not.toBe('home')
  })
  it('only the nights whose record does not say stay home as unknown, and they are these', () => {
    expect(CLUBS.flatMap(id => Object.entries(BOOK[id]!.picks).filter(([, p]) => p.why === 'unknown').map(([m]) => `${id}/${m}`)).sort()).toEqual(['hapoel-petah-tikva/the-new-gate', 'olympiacos/know-in-time'])
  })
  it('a cup final on a neutral ground is played in the bowl, a European one in the modern ground', () => {
    expect(BOOK['hapoel-petah-tikva']!.picks['hpt-final']!.ground).toBe('bowl')
    expect(BOOK['atalanta']!.picks['ata-third-drawing']!.ground).toBe('europe')
  })
  it('the game is handed exactly those nights, with the home crowd’s colours through the club’s policy', () => {
    for (const id of CLUBS) { const {picks, away, skin} = BOOK[id]!
      expect(Object.keys(away).sort()).toEqual(Object.keys(picks).filter(m => picks[m]!.ground && picks[m]!.ground !== 'home').sort())
      for (const [m, a] of Object.entries(away)) for (const h of [a.rival.p, a.rival.s]) { expect(h, `${id} ${m}`).toMatch(/^#[0-9a-f]{6}$/i); expect(bannedColour(h, skin), `${id} ${m} ${h}`).toBe(false) } }
    for (const a of Object.values(BOOK['hapoel-tel-aviv']!.away)) for (const h of [a.rival.p, a.rival.s]) { const v = parseInt(h.slice(1), 16); expect(isYellow(v >> 16, (v >> 8) & 255, v & 255), h).toBe(false) }
  })
  it('every ground is used, and no screen, radio or basketball night has one', () => {
    const all = CLUBS.flatMap(id => Object.values(BOOK[id]!.away).map(a => a.ground)); for (const g of AWAY_GROUND_IDS) expect(all.filter(x => x === g).length).toBeGreaterThan(5)
    for (const id of CLUBS) for (const [m, p] of Object.entries(BOOK[id]!.picks)) if (p.ground === null) expect(BOOK[id]!.away[m]).toBeUndefined()
  })
})

describe('the rule itself', () => {
  const club: GroundClub = {id: 'x', grounds: ['Bloomfield'], city: 'Tel Aviv', country: 'Israel', names: ['Reds']}
  const night = (o: Partial<Parameters<typeof groundFor>[1] & object>) => ({title: 'A 1-0 B', hint: 'League', on: '1990-01-01', ...o}) as Parameters<typeof groundFor>[1]
  it('reads sides, stage, venue and country', () => {
    const us = (u: 'home' | 'away') => ({match: {us: u, home: 'A', away: 'B', homeGoals: 1, awayGoals: 0} as ArchiveRef['match']})
    expect(groundFor(club, night(us('home')))).toBe('home'); expect(groundFor(club, night(us('away')))).toBe('quarter')
    expect(groundFor(club, night({...us('away'), hint: 'UEFA Cup'}))).toBe('europe'); expect(groundFor(club, night({...us('home'), hint: 'State Cup final'}))).toBe('bowl')
    expect(groundFor(club, night({...us('home'), stage: 'גמר'}))).toBe('bowl'); expect(groundFor(club, night({...us('home'), stage: 'חצי גמר'}))).toBe('home')
    expect(groundFor(club, night({...us('home'), hint: 'State Cup final', venue: 'Bloomfield Stadium'}))).toBe('home')
    expect(groundFor(club, night({...us('home'), hint: 'UEFA Cup', venue: 'GSP Stadium, Nicosia'}))).toBe('europe')
    expect(groundPick(club, night({title: 'A ground opened'})).why).toBe('unknown')
  })
})

describe('where people stand', () => {
  const plan = standPlan(-100)
  for (const g of AWAY_GROUND_IDS) it(`${g}: our end is ours, on real steps, aisles clear; the rest is theirs`, () => {
    const a = awaySlots(g, {lite: true, seed: 3}); expect(a.ours.map(s => s.id)).toEqual(['left', 'centre', 'right'])
    for (const sec of a.ours) { expect(sec.side).toBe('ours'); expect(sec.slots.length).toBeGreaterThan(150)
      for (const s of sec.slots) { expect(standHeight(plan, s.x, s.z + plan.terrace.z0)).toBeCloseTo(s.y, 5); expect(Math.abs(Math.abs(s.x) - 9)).toBeGreaterThan(0.8); expect(Math.cos(s.yaw)).toBeLessThan(-0.8) } }
    const theirs = a.far.filter(s => s.side === 'theirs').length
    if (g === 'bowl') { const ours = a.far.length - theirs; expect(ours / a.far.length).toBeGreaterThan(0.38); expect(ours / a.far.length).toBeLessThan(0.62); expect(bowlSide(-30)).toBe('ours') } else expect(theirs).toBe(a.far.length)
    for (const s of a.far) expect(s.z > -18 && Math.abs(s.x) < 23, 'nobody of the far stands in our end').toBe(false)
    expect(a.leader.role).toBe('capo'); expect(a.leader.y).toBeGreaterThan(a.ours[1]!.slots.filter(s => s.row === 17)[0]!.y); expect(Math.hypot(...a.light.key)).toBeCloseTo(1, 2)
    expect(endSlots(g, {seed: 3})).toEqual(endSlots(g, {seed: 3}))
    for (const c of railCloths()) expect(c.x1 < -1.7 || c.x0 > 1.7, 'the platform stays clear of cloths').toBe(true)
  })
})

describe('the road to it', () => {
  const lv = layStrip(hoodLevel({id: 'celtic', skin: {p: '#018749', s: '#ffffff', t: '#111111', strings: {}} as never, cast: {}} as never, 1)), S = lv.hood!.awayStrip!
  it('lies off the plan, inside edges of its own, and is laid once', () => {
    expect(S.rect.x0).toBeGreaterThan(lv.bounds.x1 + 1000); expect(lv.areas).toContain(S.rect); expect(lv.annex).toBe(S.rect); expect(layStrip(lv)).toBe(lv); expect(S.z - 4).toBeGreaterThan(lv.hood!.stand!.wallZ)
  })
  for (const g of AWAY_GROUND_IDS) it(`${g}: walked straight, it leads through the visitors’ gate`, () => {
    openStrip(S, g); const at = stripStart(S), b = {x: at.x, z: at.z}; let n = 0
    expect(inStrip(S, b.x, b.z)).toBe(true); while (!throughGate(S, b.z) && n++ < 2000) { b.z -= 0.05; keepToGate(S, g, b) } expect(n).toBeLessThan(2000)
    const side = {x: S.rect.x1, z: S.z + 0.2}; keepToGate(S, g, side); expect(side.z).toBeGreaterThan(S.z); expect(AWAY_PLAN[g].approach.length).toBeLessThanOrEqual(60)
  })
  it('he may leave at any time before the whistle; the wait after it ends', () => {
    for (const g of AWAY_GROUND_IDS) { expect(mayLeave(g, null)).toBe(true); expect(mayLeave(g, 60)).toBe(true) }
    expect(mayLeave('quarter', 2)).toBe(false); expect(mayLeave('europe', 2)).toBe(false); expect(mayLeave('bowl', 0)).toBe(true)
  })
  it('its lines exist in three languages, with no number and no ground’s name', () => {
    const keys = Object.keys(HOOD_WORDS).filter(k => k.startsWith('hood.away.')); expect(keys.length).toBe(26)
    for (const k of keys) for (const t of [HOOD_WORDS[k]!, (he as Record<string, string>)[k]!, (el as Record<string, string>)[k]!]) { expect(t, k).toBeTruthy(); expect(t).not.toMatch(/\d|Bloomfield|Ramat|בלומפילד|רמת גן|התקווה/) }
  })
})

const DIR = 'public/life/grounds', tris = (f: string) => { const b = readFileSync(f), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()) as {accessors: {count: number}[]; meshes: {primitives: {indices: number}[]}[]}; return {tris: j.meshes.flatMap(m => m.primitives).reduce((s, p) => s + j.accessors[p.indices]!.count / 3, 0), draws: j.meshes.flatMap(m => m.primitives).length} }
describe('the shipped files', () => {
  const man = JSON.parse(readFileSync(join(DIR, 'manifest.json'), 'utf8')) as {files: {file: string; bytes: number; sha256: string}[]; download: Record<string, {phone: number; desk: number}>}
  it('are listed with their true hashes', () => {
    expect(man.files.map(f => f.file).sort()).toEqual(['tex', ...AWAY_GROUND_IDS].flatMap(d => readdirSync(join(DIR, d)).map(f => `${d}/${f}`)).sort())
    for (const f of man.files) expect(createHash('sha256').update(readFileSync(join(DIR, f.file))).digest('hex'), f.file).toBe(f.sha256)
  })
  for (const g of AWAY_GROUND_IDS) it(`${g}: light enough for a phone, people included`, () => {
    const t = tris(join(DIR, g, 'ground-lite.glb')), a = awaySlots(g, {lite: true, seed: 1}), people = a.ours.reduce((s, x) => s + x.slots.length, 0) * 104 + a.far.length * 2
    expect(t.tris + people).toBeLessThan(260_000); expect(t.draws).toBeLessThan(40); expect(man.download[g]!.phone).toBeLessThan(2_600_000); expect(man.download[g]!.desk).toBeLessThan(6_500_000)
  })
})

describe('the picture', () => {
  afterEach(() => setAwayGroundLoader(null))
  const node = (n: string) => { const m = new T.Mesh(new T.PlaneGeometry(1, 1)); m.name = n; return m }
  const files = async () => { const scene = new T.Group(); scene.add(node('near.concrete'), node('far.grass'), node('way.asphalt'), node('far.band')); return {scene, tex: new Map(), light: new Map()} }
  const now = (o: Partial<AwayNow> = {}): AwayNow => ({ground: 'quarter', rival: {p: '#1d4f9e', s: '#ffffff'}, phase: 'in', ...o})
  const make = () => { const scene = new T.Scene(), street = new T.Group(), man = new T.Group(); scene.add(street, man)
    return {scene, street, man, set: awaySet({scene, plan: standPlan(-100), strip: {x: 900, z: -60, rect: {x0: 0, x1: 0, z0: 0, z1: 0}}, skin: {p: '#c8102e', s: '#ffffff', t: '#111111'}, allowed: () => true, lite: true, seed: 1})} }
  const settle = () => new Promise(r => setTimeout(r, 0))
  it('shows the visitors’ end in our colours and the far stands in theirs, hides the street, and gives it back', async () => {
    setAwayGroundLoader(files); const {scene, street, man, set} = make(), cam = new T.PerspectiveCamera(50, 1, 0.05, 1000)
    set.update(now({phase: 'soon'}), 0, 0, {x: 0, z: 0}); await settle(); set.update(now({phase: 'soon'}), 0, 0, {x: 0, z: 0}); expect(set.ready('quarter')).toBe(true); expect(set.on()).toBeNull()
    set.update(now(), 1, 0, {x: 0, z: 0}); expect(set.on()?.phase).toBe('in')
    const ours = scene.getObjectByName('away-ours') as T.InstancedMesh, c = new T.Color(), red = new T.Color('#c8102e'); let n = 0
    for (let i = 0; i < ours.count; i++) { ours.getColorAt(i, c); if (c.getHex() === red.getHex()) n++ } expect(n / ours.count).toBeGreaterThan(0.3)
    expect(scene.getObjectByName('away-far-theirs')).toBeTruthy(); expect(scene.getObjectByName('away-far-ours')).toBeUndefined()
    set.before(cam, x => x === man); expect(street.visible).toBe(false); expect(man.visible).toBe(true); set.after(); expect(street.visible).toBe(true); expect(cam.near).toBe(0.05)
    set.update(null, 2, 0, {x: 0, z: 0}); expect(set.on()).toBeNull(); set.dispose(); expect(scene.getObjectByName('away-ground')).toBeUndefined()
  })
  it('if the files do not arrive nothing appears, and the night keeps the old stand', async () => {
    setAwayGroundLoader(async () => null); const {street, set} = make(); set.update(now(), 0, 0, {x: 0, z: 0}); await settle(); set.update(now(), 1, 0, {x: 0, z: 0})
    expect(set.ready('quarter')).toBe(false); expect(set.on()).toBeNull(); set.before(new T.PerspectiveCamera(), () => false); expect(street.visible).toBe(true)
  })
  it('at the bowl both halves are there', async () => { setAwayGroundLoader(files); const {scene, set} = make(); set.update(now({ground: 'bowl'}), 0, 0, {x: 0, z: 0}); await settle(); expect(scene.getObjectByName('away-far-ours')).toBeTruthy(); expect(scene.getObjectByName('away-far-theirs')).toBeTruthy() })
})
it('leaderSpot is above the rail', () => { expect(leaderSpot().z).toBeLessThan(-18) })
