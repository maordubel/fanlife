/**
 * LIFE · the street's people, round two (owner, 21.12.2026: "the characters look and dress the same, without unique body
 * language; the atmosphere and surroundings should look varied"). Held here:
 *   - a person keeps his look (seeded), in every decade from the 1960s and in every town;
 *   - the decade AND the town dress him: 1960s Athens, 1980s and 2000s Tel Aviv are different streets; light and warm
 *     tops are there; an elder's hair is grey (never a young man's black on the father's body a phone stands him in);
 *   - the club's colour policy holds on every piece (the real packs' policy), and no yellow on Hapoel Tel Aviv;
 *   - every gesture has a reading of its own: no two share (clip, overlay, hand), every clip and hand shape is in the kit;
 *   - nobody moves in step: each person's weight shift has its own period and phase, and the old stoop.
 */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {decadeOf, isYellow, seedOf, streetRow, streetWear} from '@/lib/life/hood/streetWear'
import {GESTURE_READ, HAND_SHAPES, gestureClip, idleStyle, idleSway, JEANS_LIFT, newOverlay, OVERLAYS, overlayPose, TINT_LIFT} from '@/lib/life/rush-render/human/bodyLanguage'
import {isYellowHex} from '@/lib/isYellow'

const read = (p: string) => readFileSync(p, 'utf8')
const seeds = (n: number, salt = 0) => Array.from({length: n}, (_, i) => seedOf(i, salt))
function hsv(hex: string) {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn
  let h = 0; if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4
  return {h: (h * 60 + 360) % 360, s: mx ? d / mx : 0, v: mx}
}
// the years of a few streets (constants, so the timeline guard reads no stamped year here)
const Y60 = 1965, Y86 = 1986, Y04 = 2004

describe('palettes by decade and town', () => {
  it('the 1960s are a decade of their own', () => {
    expect(decadeOf(Y60)).toBe('60s'); expect(decadeOf(1970)).toBe('70s')
  })
  it('a person keeps his look in every decade and town', () => {
    for (const club of ['hapoel-tel-aviv', 'panathinaikos', 'celtic', 'raja-casablanca', 'atalanta']) for (const year of [Y60, 1976, Y86, 1995, Y04, 2016, 2024])
      for (const s of seeds(30, year)) expect(streetWear(s, {year, club})).toEqual(streetWear(s, {year, club}))
  })
  it('1960s Athens, 1980s Tel Aviv and 2000s Tel Aviv are different streets', () => {
    const tops = (club: string, year: number) => new Set(streetRow(seeds(400), {year, club}).map(w => w.top))
    const ath60 = tops('panathinaikos', Y60), tlv86 = tops('hapoel-tel-aviv', Y86), tlv04 = tops('hapoel-tel-aviv', Y04)
    const shared = (a: Set<string>, b: Set<string>) => [...a].filter(x => b.has(x)).length / Math.min(a.size, b.size)
    expect(shared(ath60, tlv86)).toBeLessThan(0.25); expect(shared(tlv86, tlv04)).toBeLessThan(0.25)
    // the town's own colours ride beside the decade's: Athens' Aegean blue on an Athens street, not on a Glasgow one
    expect(ath60.has('#3f6e9e')).toBe(true); expect(tops('celtic', Y60).has('#3f6e9e')).toBe(false)
    expect(tops('celtic', Y60).has('#4b5a3a')).toBe(true)
  })
  it('light and warm tops on every street, not six grey-navies', () => {
    for (const club of ['hapoel-tel-aviv', 'panathinaikos', 'celtic']) for (const year of [Y60, 1976, Y86, 1995, Y04, 2016, 2024]) {
      const row = streetRow(seeds(300, year), {year, club})
      const light = row.filter(w => hsv(w.top).v > 0.75).length, warm = row.filter(w => { const c = hsv(w.top); return c.s >= 0.2 && (c.h <= 40 || c.h >= 330) }).length
      expect(light / row.length, `${club} ${year} light`).toBeGreaterThan(0.08)
      expect(warm / row.length, `${club} ${year} warm`).toBeGreaterThan(0.05)
      expect(new Set(row.map(w => w.top)).size).toBeGreaterThanOrEqual(8)
      expect(new Set(row.map(w => w.hair)).size).toBeGreaterThanOrEqual(4)
    }
  })
  it('an elder has grey hair, always a colour (a phone draws him on the father\'s body)', () => {
    const row = streetRow(seeds(600), {year: Y86, club: 'hapoel-tel-aviv'})
    const elders = row.filter(w => w.grey)
    expect(elders.length).toBeGreaterThan(30)
    for (const w of row) expect(typeof w.hair).toBe('string')
    for (const w of elders) { const c = hsv(w.hair); expect(c.s, w.hair).toBeLessThan(0.12); expect(c.v).toBeGreaterThan(0.4) }
  })
  it('the stand-in wears a skirt only where the body that replaces it does (nobody changes clothes at the tier swap)', async () => {
    const {SKIRTED, drawnBody, CAST} = await import('@/lib/life/rush-render/human/kit')
    expect([...SKIRTED]).toEqual(['girl']) // scripts/life/assets/cast.json: the girl's lace skirt; the women's bodies wear trousers
    const cast = JSON.parse(read('scripts/life/assets/cast.json')) as {cast: {id: string}[]}
    for (const c of cast.cast) expect(SKIRTED.includes(c.id as never), c.id).toBe(JSON.stringify(c).includes('skirt'))
    expect(drawnBody('girl', true)).toBe('boy'); expect(drawnBody('girl', false)).toBe('girl')
    for (const c of CAST) expect(drawnBody(c, false)).toBe(c)
    expect(read('lib/life/rush-render/stage.ts')).toContain('skirt: SKIRTED.includes(drawnBody(cast, lite))')
  })
})

describe('the club colour policy holds on every piece', () => {
  it('no colour a club bans, from its real pack; no yellow on Hapoel Tel Aviv', async () => {
    const {bannedColour} = await import('@/lib/life/rush-render/colour')
    const {loadClub} = await import('@/lib/clubs/resolver')
    const {clubLife} = await import('@/lib/clubs/life/pack')
    const {TOPS, PANTS, HAIR} = await import('@/lib/life/rush-render/figure')
    for (const id of ['hapoel-tel-aviv', 'olympiacos', 'panathinaikos', 'aek-athens', 'celtic', 'maccabi-haifa']) {
      const club = await loadClub(id); if (!club) continue
      const skin = clubLife(club.data).skin, banned = (hx: string) => bannedColour(hx, skin)
      for (const year of [Y60, 1976, Y86, 1995, Y04, 2016, 2024]) for (const w of streetRow(seeds(250, year), {year, club: id, banned})) {
        for (const hx of [w.top, w.pants]) expect(banned(hx), `${id} ${year} ${hx}`).toBe(false)
        if (id === 'hapoel-tel-aviv') for (const hx of [w.top, w.pants, w.hair, w.skin]) { expect(isYellow(hx), hx).toBe(false); expect(isYellowHex(hx), hx).toBe(false) }
      }
      // the named and far crowd's palette passes through the same filter on the stage (`allowed`): here, that it still has colours after it
      expect(TOPS.filter(h => !banned(h)).length, id).toBeGreaterThanOrEqual(6)
      if (id === 'hapoel-tel-aviv') for (const hx of [...TOPS, ...PANTS, ...HAIR]) expect(isYellowHex(hx), hx).toBe(false)
    }
  }, 120_000)
})

describe('every gesture reads as itself', () => {
  const manifest = JSON.parse(read('public/life/assets/manifest.json')) as {assets: {id: string; clips?: {name: string}[]}[]}
  const kit = new Set(manifest.assets.find(a => a.id === 'clips')!.clips!.map(c => c.name))
  const ual = new Set((JSON.parse(read('public/life/assets/clips/ual.json')) as {clips: {name: string}[]}).clips.map(c => c.name))
  const gestures = (/export type Gesture = ([^\n]+)/.exec(read('lib/life/rush-render/figure.ts'))![1]!.match(/'(\w+)'/g) ?? []).map(s => s.slice(1, -1))
  it('covers every gesture the figure knows', () => {
    expect(gestures.length).toBeGreaterThanOrEqual(19)
    expect(Object.keys(GESTURE_READ).sort()).toEqual([...gestures].sort())
  })
  it('no two gestures share (clip, overlay, hand), and no two share an overlay', () => {
    const triple = (g: string) => { const r = GESTURE_READ[g as keyof typeof GESTURE_READ]; return `${r.prefer ?? r.clip}|${r.overlay}|${r.hand[0]}@${r.hand[1]}` }
    expect(new Set(gestures.map(triple)).size).toBe(gestures.length)
    expect(new Set(gestures.map(g => GESTURE_READ[g as keyof typeof GESTURE_READ].overlay)).size).toBe(gestures.length)
    // the three talking clips no longer stand for seven gestures with nothing else to tell them apart
    for (const c of ['talk_1', 'talk_2', 'talk_3']) {
      const on = gestures.filter(g => GESTURE_READ[g as keyof typeof GESTURE_READ].clip === c)
      expect(new Set(on.map(g => GESTURE_READ[g as keyof typeof GESTURE_READ].hand.join('@'))).size, c).toBe(on.length)
    }
  })
  it('every clip and hand shape it names is in the kit (CC0, nothing new), and every overlay is one the renderer knows', () => {
    for (const r of Object.values(GESTURE_READ)) {
      if (r.clip) expect(kit.has(r.clip) || ual.has(r.clip), r.clip).toBe(true)
      if (r.prefer) expect(kit.has(r.prefer) || ual.has(r.prefer), r.prefer).toBe(true)
      expect(kit.has(r.hand[0]), r.hand[0]).toBe(true)
      expect(OVERLAYS).toContain(r.overlay)
    }
    for (const h of HAND_SHAPES) expect(kit.has(h), h).toBe(true)
  })
  it('the laugh plays the kit\'s own whole-body laugh once it is there, the talk clip till then', () => {
    expect(gestureClip('laugh', c => c === 'laugh_body')![0]).toBe('laugh_body')
    expect(gestureClip('laugh', () => false)).toEqual(['talk_1', 0.35])
    expect(gestureClip('nod', () => true)).toBeNull()
  })
  it('the overlays move the body the way the gesture says', () => {
    const sh = overlayPose('shrug', 0.7)
    expect(sh.clavL).toBeGreaterThan(0.15); expect(sh.clavR).toBeLessThan(-0.15) // both shoulders up (left +z, right −z: checked on the bind pose)
    expect(overlayPose('shrug', 2.0).clavL).toBeLessThan(0.02) // and down again between shrugs
    const ahead = overlayPose('point', 1, 0, 0), left = overlayPose('point', 1, 0, 1), right = overlayPose('point', 1, 0, -1)
    expect(ahead.rOn).toBe(true); expect(ahead.r[2]).toBeGreaterThan(0.5); expect(right.r[0]).toBeLessThan(ahead.r[0] - 0.3) // the arm goes where he points
    expect(left.rOn).toBe(false); expect(left.lOn).toBe(true); expect(left.l[0]).toBeGreaterThan(0.6) // to his left, with his left hand
    const lb = [0.1, 0.2, 0.3, 0.4].map(t => overlayPose('laughBob', t).spineX); expect(Math.max(...lb) - Math.min(...lb)).toBeGreaterThan(0.02)
    expect(overlayPose('lift', 0).r[1]).toBeGreaterThan(1.7); expect(overlayPose('offer', 0).r[2]).toBeGreaterThan(0.35)
    expect(overlayPose('holdR', 0).abs).toBe(true) // hand in hand: the same height for the man and the child
    // one pose object is filled again and again (no garbage per frame), and nothing of the last gesture is left on it
    const out = newOverlay(); overlayPose('lift', 0, 0, 0, out); const again = overlayPose('rest', 0, 0, 0, out)
    expect(again).toBe(out); expect(again.rOn || again.lOn).toBe(false); expect(again.ik).toBe(0)
    expect(gestureClip('point', () => true)).toBe(gestureClip('point', () => true))
  })
  it('the renderer plays it: human.ts reads the table, lays the overlay and its hands, the laugh loops', () => {
    const h = read('lib/life/rush-render/human/human.ts')
    expect(h).toContain('gestureClip(gest'); expect(h).toContain('GESTURE_READ[gest].hand'); expect(h).toContain('overlayPose(GESTURE_READ[gest].overlay')
    expect(h).toMatch(/turn\(h, 'clavicle_l'/); expect(h).not.toMatch(/const CLIP\b/); expect(h).not.toMatch(/const HANDSHAPE\b/)
    expect(h).not.toMatch(/ONCE = new Set\([^)]*laugh_body/)
  })
})

describe('nobody moves in step', () => {
  it('each person has his own weight shift: period, phase and depth', () => {
    const styles = seeds(80).map((s, i) => idleStyle((s % 4000) / 100, (i * 0.137) % 1, 'father'))
    expect(new Set(styles.map(s => s.period.toFixed(3))).size).toBeGreaterThan(70)
    expect(new Set(styles.map(s => s.offset.toFixed(3))).size).toBeGreaterThan(70)
    for (const s of styles) { expect(s.period).toBeGreaterThanOrEqual(5.5); expect(s.period).toBeLessThanOrEqual(9.5); expect(s.sway).toBeGreaterThan(0.01); expect(s.sway).toBeLessThan(0.045) }
    // at one moment the crowd leans both ways
    const now = styles.map(s => idleSway(s, 12.3))
    expect(now.filter(v => v > 0.004).length).toBeGreaterThan(15); expect(now.filter(v => v < -0.004).length).toBeGreaterThan(15)
    // and some stand the kit's feet-apart scan instead of its weight shift (never the library's knees-bent game stance)
    // his idle clip stays his mien's (motion.ts): the style carries none
    expect(Object.keys(styles[0]!)).not.toContain('idle')
  })
  it('the same person keeps his rhythm; the old stoop, a child stands straight', () => {
    expect(idleStyle(12.34, 0.5, 'father')).toEqual(idleStyle(12.34, 0.5, 'father'))
    const stoop = (cast: string) => seeds(40).reduce((m, s) => m + idleStyle((s % 4000) / 100, 0.3, cast).stoop, 0) / 40
    expect(stoop('grandfather')).toBeGreaterThan(stoop('father') + 0.06); expect(stoop('grandmother')).toBeGreaterThan(stoop('mother') + 0.05)
    expect(stoop('boy')).toBeLessThan(0.01)
  })
})

describe('colours read on the skinned body', () => {
  it('hair, brows and trousers take little white over the neutral cloth (it was 35 % and 45 %)', () => {
    expect(TINT_LIFT.hair).toBeLessThanOrEqual(0.15); expect(TINT_LIFT.pants).toBeLessThanOrEqual(0.2); expect(TINT_LIFT.brows).toBeLessThanOrEqual(0.15)
    const h = read('lib/life/rush-render/human/human.ts')
    expect(h).toContain('TINT_LIFT.hair'); expect(h).toContain('TINT_LIFT.pants')
    expect(h).not.toMatch(/lerp\(new THREE\.Color\('#ffffff'\), 0\.45\)/)
  })
})

describe('review fixes', () => {
  // sRGB → linear, and the relative luminance of a colour lifted toward white in linear light (as THREE.Color.lerp does)
  const lin = (c: number) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4) }
  const liftedLum = (hex: string, k: number) => { const n = parseInt(hex.slice(1), 16), ch = [n >> 16 & 255, n >> 8 & 255, n & 255].map(c => lin(c) + (1 - lin(c)) * k); return 0.2126 * ch[0]! + 0.7152 * ch[1]! + 0.0722 * ch[2]! }
  it('the player\'s undyed jeans keep the linear lift: dark trousers over the blue denim never go near-black', async () => {
    const {PANTS} = await import('@/lib/life/rush-render/palette')
    expect(JEANS_LIFT).toBeGreaterThanOrEqual(0.4)
    for (const p of PANTS) expect(liftedLum(p, JEANS_LIFT), p).toBeGreaterThan(0.4)
    expect(liftedLum('#2c3446', JEANS_LIFT)).toBeCloseTo(0.469, 2)
    const h = read('lib/life/rush-render/human/human.ts')
    expect(h).toContain('c.color.set(o.pants!).lerp(WHITE, JEANS_LIFT)')
  })
  it("a film's people wear only colours the club allows, for every club (a stranger in a rival's red was a bug)", async () => {
    const {bannedColour} = await import('@/lib/life/rush-render/colour')
    const {loadClub} = await import('@/lib/clubs/resolver')
    const {clubLife} = await import('@/lib/clubs/life/pack')
    const {cineDress} = await import('@/lib/life/hood/cine/dress')
    const {readdirSync} = await import('node:fs')
    let checked = 0
    for (const id of readdirSync('club-packs')) {
      const club = await loadClub(id); if (!club) continue
      const skin = clubLife(club.data).skin, banned = (hx: string) => bannedColour(hx, skin)
      const d = cineDress(skin, banned, null)
      expect(d.people.tops.length, id).toBeGreaterThan(0); expect(d.people.pants.length, id).toBeGreaterThan(0)
      for (const hx of [...d.people.tops, ...d.people.pants]) expect(banned(hx), `${id} ${hx}`).toBe(false)
      checked++
    }
    expect(checked).toBeGreaterThanOrEqual(10)
    const c = read('lib/life/rush-render/cine/cine.ts')
    expect(c).not.toMatch(/TOPS\[\(i \* 3\) % TOPS\.length\]/); expect(c).not.toMatch(/PANTS\[i % PANTS\.length\]/)
    expect(read('components/clubs/life/hood/Cine.tsx')).toContain('people: dress.people')
  }, 120_000)
  it('a named person stands the same way every visit: his style is seeded from what he is, never Math.random, and made once', () => {
    const h = read('lib/life/rush-render/human/human.ts')
    expect(h).toContain('function stableSeed(h: Human)'); expect(h).toContain('const style = styleOf(h)')
    expect(h).not.toMatch(/idleStyle\(S\.seed/)
    // the player keeps his own carriage
    expect(h).toMatch(/const own = h\.o\.rank === 0 \? 0 : 1/)
    // the street's trousers go through the policy too
    expect(read('lib/life/rush-render/stage.ts')).toContain('pantsOk = allowed(PANTS, skin)')
  })
})
