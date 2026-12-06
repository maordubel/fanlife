import {existsSync, readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {CAST_NEVER, CAST_WHO, castWhoAt, HOOD_CAST, MEMORY_EVENTS, MEMORY_FROM_FLAGS, WORKER_CLUB, castLook, castName, castNameKeys, castPlate, memoryOf, packNamesOf, type CastWho} from '@/lib/life/hood/cast'
import {BOOK_CLUBS, CAST_WORDS} from '@/lib/life/hood/cast-words'
import {hoodWord, HOOD_WORDS} from '@/lib/life/hood/words'
import {lookFor, type LookPick} from '@/lib/life/hood/looks'
import {CHARACTERS, FORBIDDEN_CHARACTER_IDS, ALL_CHARACTERS} from '@/lib/life/characters'
import {CLUB_TOWN} from '@/lib/life/flowArtSpec'
import {LIFE_CAST} from '@/lib/clubs/life/packs'
import {buildCast} from '@/lib/life/universal/cast'
import {isYellowHex} from '@/lib/isYellow'
import {yellowBanned} from '@/lib/brand/yellowBan'
import {streetLine, STREET_FAMILY_KEYS} from '@/lib/life/hood/streetTalk'
import {MISSIONS} from '@/lib/life/hood/story/director'

const CLUBS = [...new Set([...Object.keys(CLUB_TOWN), ...Object.keys(LIFE_CAST)])]
/** every name THE WORKER's cast goes by (English), and the registry's own ids: none of these may name a person on another club */
const WORKER_NAMES = new Set(CAST_WHO.map(w => HOOD_CAST[w].workerName.toLowerCase()))
const packOf = (club: string) => packNamesOf({cast: buildCast(LIFE_CAST[club] ?? null), given: LIFE_CAST[club]?.names})
const name = (club: string, who: CastWho) => castName(club, who, club === WORKER_CLUB ? packOf(club) : packOf(club), k => hoodWord(k))

describe('LIFE · the hood is THE WORKER\'s cast, on every club (lib/life/hood/cast.ts; rule life-cast-is-the-workers)', () => {
  it('every club resolves every person to a name, except the boy, whom the player names', () => {
    for (const club of [...CLUBS, 'some-new-club']) for (const who of CAST_WHO) {
      const n = name(club, who)
      if (who === 'hero' && club !== WORKER_CLUB && !BOOK_CLUBS.includes(club)) expect(n, `${club} ${who}`).toBeNull()
      else { expect(n, `${club} ${who}`).toBeTruthy(); expect(n!.startsWith('hood.'), `${club} ${who}`).toBe(false) }
    }
  })
  it('THE WORKER\'s club gets THE WORKER\'s names, whatever its older pack says', () => {
    const want: Record<CastWho, string> = {hero: 'Pogi', dad: 'Kobi', mum: 'Rachel', mate: 'Ofir', kiosk: 'Rafi', neighbour: 'Batya', elder: 'Barry', amit: 'Amit', efi: 'Efi', keren: 'Keren', ilan: 'Ilan', yonatan: 'Yonatan'}
    for (const who of CAST_WHO) expect(name(WORKER_CLUB, who), who).toBe(want[who])
    for (const who of CAST_WHO) expect(CHARACTERS[HOOD_CAST[who].worker], who).toBeDefined()
  })
  it('the owner\'s directors\' book casts each of its clubs by name (1.12.2026)', () => {
    const want: Record<string, Partial<Record<CastWho, string>>> = {
      olympiacos: {hero: 'Petros', dad: 'Nikos', mum: 'Eleni', mate: 'Stelios', amit: 'Andreas', efi: 'Lefteris', keren: 'Ioanna', kiosk: 'Thanasis', elder: 'Giannis', neighbour: 'Anna', ilan: 'Alexandros', yonatan: 'Loukas'},
      celtic: {hero: 'Ewan', dad: 'Frank', neighbour: 'Eileen', yonatan: 'Angus'},
      'hapoel-petah-tikva': {hero: 'Noam', amit: 'Gadi', neighbour: 'Tamar', ilan: 'Yoav'},
      'zrinjski-mostar': {hero: 'Luka', neighbour: 'Iva'},
    }
    for (const [club, m] of Object.entries(want)) for (const [who, n] of Object.entries(m)) expect(name(club, who as CastWho), `${club} ${who}`).toBe(n)
    expect(BOOK_CLUBS.length).toBe(11)
    // documented real people have no local name: the book says "local documentation per event"
    for (const club of BOOK_CLUBS) for (const id of ['michel', 'shachor', 'omer-hermesh', 'shalom-tikva', 'ofer-yannay']) expect(CAST_WORDS[`hood.cast.club.${club}.${id}`], `${club} ${id}`).toBeUndefined()
    // and no book name is Hebrew script (product copy is English)
    for (const [k, v] of Object.entries(CAST_WORDS)) expect(/[\u0590-\u05ff]/.test(v), k).toBe(false)
    expect(HOOD_CAST.efi.ageOffset).toBe(4)
  })
  it('no other club gets a WORKER name, a WORKER plate or a Hapoel place', () => {
    for (const club of CLUBS.filter(c => c !== WORKER_CLUB)) for (const who of CAST_WHO) {
      const n = name(club, who)
      if (n) expect(WORKER_NAMES.has(n.toLowerCase()), `${club} ${who}: ${n}`).toBe(false)
      for (const age of [6, 9, 14, 22, 35, 48]) expect(castPlate(club, who, age), `${club} ${who}`).toBeNull()
      expect(castNameKeys(club, who).some(k => k.startsWith('hood.cast.worker.')), club).toBe(false)
    }
    for (const [k, v] of Object.entries(CAST_WORDS)) {
      if (!k.startsWith('hood.cast.worker.') && k.startsWith('hood.cast.')) expect(WORKER_NAMES.has(v.toLowerCase()), `${k}: ${v}`).toBe(false)
      expect(/gate\s*[57]|ussishkin|bloomfield|hapoel/i.test(v), k).toBe(false)
    }
    // the look data is club-agnostic: a place of THE WORKER's club only in words that say it is THE WORKER's
    for (const who of CAST_WHO) {
      const p = HOOD_CAST[who], text = JSON.stringify(p.looks) + p.role + p.temperament + JSON.stringify(p.voice) + JSON.stringify(p.bonds)
      expect(/gate\s*[57]|bloomfield|hapoel|tel aviv/i.test(text), who).toBe(false)
      expect(p.does.filter(d => /ussishkin/i.test(d)).every(d => /THE WORKER’s club/.test(d)), who).toBe(true)
    }
  })
  it('only fiction: no composite, real or open-history row, and no forbidden id', () => {
    for (const id of FORBIDDEN_CHARACTER_IDS) expect(CAST_NEVER).toContain(id)
    for (const c of ALL_CHARACTERS) if (c.provenance && c.provenance !== 'fiction') expect(CAST_NEVER, c.id).toContain(c.id)
    for (const who of CAST_WHO) {
      const row = CHARACTERS[HOOD_CAST[who].worker]!
      expect(HOOD_CAST[who].provenance).toBe('fiction')
      expect(row.provenance ?? 'fiction', who).toBe('fiction')
      expect(CAST_NEVER, who).not.toContain(HOOD_CAST[who].worker)
      expect(FORBIDDEN_CHARACTER_IDS, who).not.toContain(HOOD_CAST[who].worker)
    }
  })
  it('THE WORKER\'s plates are THE WORKER\'s files, by the year THE WORKER draws them', () => {
    for (const who of CAST_WHO) for (const [, plate] of HOOD_CAST[who].faces) expect(existsSync(`public/life/art/${plate}.webp`), plate).toBe(true)
    expect(castPlate(WORKER_CLUB, 'dad', 8)).toBe('/life/art/faceKobi.webp')
    expect(castPlate(WORKER_CLUB, 'dad', 14)).toBe('/life/art/faceKobi90.webp')
    expect(castPlate(WORKER_CLUB, 'dad', 40)).toBe('/life/art/faceKobi72.webp')
    expect(castPlate(WORKER_CLUB, 'mate', 35)).toBe('/life/art/faceOfir40.webp')
    // Batya is THE WORKER's from 2000 (CAST-ACCURACY 27.9.2026): no plate of her before he is twenty-two
    expect(castPlate(WORKER_CLUB, 'neighbour', 10)).toBeNull()
    expect(castPlate(WORKER_CLUB, 'neighbour', 25)).toBe('/life/art/faceBatya.webp')
  })
  it('every key has words, and every look holds the canon (Amit wears no glasses) and no yellow on THE WORKER\'s club', () => {
    // every name key a club can reach first has words (the resolver's fallback is never the bare key)
    for (const club of [...CLUBS, 'some-new-club']) for (const who of CAST_WHO) { const ks = castNameKeys(club, who); if (ks.length) expect(ks.some(k => !!HOOD_WORDS[k]), `${club} ${who}`).toBe(true) }
    expect(yellowBanned(WORKER_CLUB)).toBe(true)
    for (const who of CAST_WHO) for (const age of [6, 13, 19, 31, 50]) {
      const l = castLook(who, age)
      expect(l.ageNow).toBe(age + HOOD_CAST[who].ageOffset)
      for (const c of [l.hair.colour, ...l.wears.map(w => w.colour)]) if (c.startsWith('#')) expect(isYellowHex(c), `${who} ${age} ${c}`).toBe(false)
    }
    for (const st of ['child', 'teen', 'young', 'adult'] as const) {
      expect(HOOD_CAST.amit.looks[st].face.some(f => /^glasses/.test(f)), st).toBe(false)
      expect(HOOD_CAST.neighbour.sex).toBe('f')
    }
  })
  it('the asset pipeline\'s canon looks: the hood\'s friend on THE WORKER\'s club is Ofir, and nobody else gets a canon look', () => {
    const index = (JSON.parse(readFileSync('public/life/assets/manifest.json', 'utf8')) as {looks: {index: LookPick[]}}).looks.index
    for (const who of CAST_WHO) { const c = HOOD_CAST[who].canonLook; if (c) expect(index.some(r => r.id === c), c).toBe(true) }
    expect(lookFor(index, {role: 'friend', club: WORKER_CLUB, decade: '80s'})?.id).toBe('hta-ofir')
    expect(lookFor(index, {role: 'father', club: WORKER_CLUB, decade: '80s'})?.id).toBe('hta-kobi')
    expect(lookFor(index, {role: 'friend', club: 'olympiacos', decade: '80s'})?.family).toBe('universal')
  })
  it('the neighbour slot is Ilan until 1999 and Batya from 2000 (the owner\'s directors\' book), one person id', () => {
    expect(castWhoAt('neighbour', 1986)).toBe('ilan'); expect(castWhoAt('neighbour', 1999)).toBe('ilan'); expect(castWhoAt('neighbour', 2000)).toBe('neighbour')
    expect(castWhoAt('neighbour', null)).toBe('neighbour'); expect(castWhoAt('dad', 1986)).toBe('dad')
    expect(castPlate(WORKER_CLUB, 'neighbour', 25, 1999)).toBeNull(); expect(castPlate(WORKER_CLUB, 'neighbour', 25, 2003)).toBe('/life/art/faceBatya.webp')
    expect(castPlate(WORKER_CLUB, castWhoAt('neighbour', 1986), 8, 1986)).toBeNull()   // Ilan shares Rafi's plate: a gap, no face
    expect(name(WORKER_CLUB, castWhoAt('neighbour', 1986))).toBe('Ilan'); expect(name('olympiacos', castWhoAt('neighbour', 1990))).toBe('Alexandros')
  })
  it('the street knows the family: the kiosk and next door name the father, with words for both', () => {
    const things = {crest: null, kits: [], cards: [{id: 'x', code: 'X', name: 'The Nine', from: 1980, to: 1990, src: null, kit: null}]}
    const seen = new Set<string>()
    for (let turn = 0; turn < 6; turn++) for (const who of ['kiosk', 'neighbour'] as const) { const l = streetLine({who, things, year: 1986, have: [], lived: [], turn, dad: 'Kobi'}); if (l) seen.add(l.key) }
    for (const k of STREET_FAMILY_KEYS) { expect(seen.has(k), k).toBe(true); const t = hoodWord(k, {dad: 'Kobi'}); expect(t).toContain('Kobi'); expect(/\{[a-z]+\}/.test(t)).toBe(false) }
    expect(streetLine({who: 'mate', things, year: 1986, have: [], lived: [], turn: 0, dad: 'Kobi'})?.key).not.toMatch(/family/)
  })
  it('bible §6: the memory of a bond is read from flags the story already writes', () => {
    const set = new Set<string>()
    for (const m of MISSIONS) {
      const effects = [...m.aftermath, ...m.approaches.flatMap(a => a.effects), ...(m.complication?.choices.flatMap(c => c.effects) ?? [])]
      for (const e of effects) if ('flag' in e) set.add(`${e.flag}=${String(e.v ?? true)}`)
    }
    for (const r of MEMORY_FROM_FLAGS) { expect(MEMORY_EVENTS).toContain(r.event); expect(set.has(`${r.flag}=${String(r.v ?? true)}`), `${r.flag}=${String(r.v ?? true)}`).toBe(true) }
    expect(memoryOf({'story:hand-held': true, 'story:dad-paid': true}, 'dad')).toEqual(['showed_up', 'helped_me'])
    expect(memoryOf({'story:mate': 'back'}, 'mate')).toEqual(['came_back'])
    expect(memoryOf({}, 'neighbour')).toEqual([])
  })
})
