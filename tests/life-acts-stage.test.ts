import {existsSync} from 'node:fs'
import {join} from 'node:path'
import {describe, expect, it} from 'vitest'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'
import {ACTS} from '@/lib/life/hood/story/script/types'
import {MISSIONS} from '@/lib/life/hood/story/director'
import {wayAct, wayStage} from '@/lib/life/hood/story/way-acts'
import {actAfterSay} from '@/lib/life/hood/story/script'
import {ACT_HOME, SETS, actFits, actStage, placeSet, plateOf, type SetId} from '@/lib/life/hood/acts/stage'
import {STAGE_WORDS} from '@/lib/life/hood/acts/stage-words'
import {CUE_WORDS, guide} from '@/lib/life/hood/acts/guide-words'
import {liveCue} from '@/lib/life/hood/acts/touchGuide'
import {newAct} from '@/lib/life/hood/acts/acts'
import {isInWorld, newAct3d} from '@/lib/life/hood/acts3d'
import {screenLines} from '@/lib/life/hood/i18n/lines'
import catalog from '@/lib/life/worker-art/catalog.json'

const HE = he as Record<string, string>, EL = el as Record<string, string>
const CLUBS = ['hapoel-tel-aviv', 'panathinaikos', 'aek-athens', 'celtic', 'st-pauli', 'raja-casablanca', 'maccabi-haifa', 'zrinjski-mostar']
const ERAS = [1984, 1995, 2004, 2016]
const ROOMS = ['kitchen', 'living', 'classroom', 'yard', 'terrace', 'counter', 'stop', null] as const

describe('LIFE · the act is played where he is (acts/stage.ts, owner 19.12.2026)', () => {
  it('every act a story place opens resolves to a set that is that place, or (when the act is not true there) its own room', () => {
    const wrong: string[] = []
    for (const m of MISSIONS) for (const a of m.approaches) {
      const w = wayAct(m, a.id)
      const acts = new Set<string>([...(w ? [w.act] : []), ...a.steps.flatMap(s => (s.do === 'talk' && actAfterSay(s.say) ? [actAfterSay(s.say)!] : []))])
      for (const act of acts) {
        const st = wayStage(m, a.id, act, 'panathinaikos', 1990)
        const step = w?.act === act ? a.steps[w.at]! : a.steps.find(s => s.do === 'talk' && actAfterSay(s.say) === act)!
        const place = step.do === 'talk' ? m.place : step.at, set = placeSet(place)
        expect(SETS, `${m.id}/${a.id}`).toContain(st.set)
        if (st.live) continue
        if (actFits(act, set)) { if (st.set !== set) wrong.push(`${m.id}/${a.id} ${act}: ${place} → ${st.set}`) }
        else if (st.set !== ACT_HOME[act as keyof typeof ACT_HOME]) wrong.push(`${m.id}/${a.id} ${act}: not true at ${place}, played on ${st.set}`)
      }
    }
    expect(wrong).toEqual([])
  })

  it('a way of the written life opens its game where the game is true (no print room at the kiosk, no terrace at home)', () => {
    const contra: string[] = []
    for (const m of MISSIONS) for (const a of m.approaches) {
      const w = wayAct(m, a.id); if (!w) continue
      const st = a.steps[w.at]!, place = st.do === 'talk' ? m.place : st.at
      if (!actFits(w.act, placeSet(place))) contra.push(`${m.id}/${a.id} ${w.act}@${place}`)
    }
    expect(contra).toEqual(['the-only-bus/another-way platform-run@kiosk'])
  })

  it('every place of the story has a set, and every set a picture rule for every club and decade', () => {
    for (const p of ['home', 'kiosk', 'corner', 'school', 'pitch', 'ground', 'hall', 'club-store', 'fanlife-store', 'cafe', 'workshop', 'ticket', 'office', 'media', 'station', 'adult_home', 'business', 'training', 'park', 'flat_cheap', 'flat_average', 'flat_luxury']) expect(placeSet(p), p).not.toBeNull()
    for (const club of CLUBS) for (const year of ERAS) for (const set of SETS) for (const room of ROOMS) {
      const pl = plateOf(set as SetId, room, actStage({act: 'coin-count', year, club}).era, club)
      if (pl) expect(existsSync(join(process.cwd(), 'public', pl.path.split('?')[0]!)), `${club} ${year} ${set}: ${pl.path}`).toBe(true)
    }
  })

  it('pictures keep to rule life-worker-art: no Tel Aviv street or Bloomfield away from Tel Aviv, no Hapoel-only art away from Hapoel, nothing refused', () => {
    const cls = new Map((catalog as {entries: {path: string; cls: string; blockers: string[]}[]}).entries.map(e => [e.path.replace(/^public/, ''), e]))
    for (const club of CLUBS) for (const year of ERAS) for (const act of ACTS) for (const set of SETS) {
      const st = actStage({act, place: set === 'bus' ? 'station' : set === 'flat' ? 'adult_home' : set === 'shop' ? 'club-store' : set, year, club})
      if (!st.plate) continue
      // (a place of his own city, photographed in the running game: never another club's: rule life-close-ups-are-ours)
      if (st.plate.startsWith('/life/backs/')) { expect(st.plate).toContain(`/${club}-`); expect(existsSync(`public${st.plate.split('?')[0]}`), st.plate).toBe(true); continue }
      const e = cls.get(st.plate.replace('/life/worker/universal/', '/life/art/').replace('/life/worker/tlv/', '/life/art/'))
      if (st.cls === 'flow') { expect(st.plate, st.plate).toMatch(/^\/life\/flow\//); if (/stadium/.test(st.plate)) expect(st.plate).toContain(club); continue }
      expect(e, st.plate).toBeDefined()
      expect(e!.blockers.filter(b => b === 'provenance-unknown'), st.plate).toEqual([])
      if (e!.cls === 'hapoel-only') expect(club, st.plate).toBe('hapoel-tel-aviv')
      if (e!.cls === 'tlv') expect(['hapoel-tel-aviv', 'maccabi-haifa'], `${club} ${st.plate}`).toContain(club)
    }
  })

  it('a radio at the kiosk is on the kiosk counter, a terrace act on the terrace, and the in-street acts are the street itself', () => {
    expect(actStage({act: 'radio-dial', place: 'kiosk', year: 1986, club: 'panathinaikos'})).toMatchObject({set: 'kiosk', room: 'counter', plate: expect.stringContaining('/life/backs/panathinaikos-kiosk.webp')})
    expect(actStage({act: 'radio-dial', place: 'home', year: 1986, club: 'panathinaikos'})).toMatchObject({set: 'home', room: 'kitchen'})
    expect(actStage({act: 'four-sightlines', place: 'ground', year: 1991, club: 'panathinaikos'}).plate).toContain('/life/backs/panathinaikos-ground.webp')
    expect(actStage({act: 'four-sightlines', place: 'ground', year: 1991, club: 'hapoel-tel-aviv'}).plate).toContain('/life/backs/hapoel-tel-aviv-ground.webp')
    // a club with no stadium plate of its own gets no stranger's ground in the eighties: the shell draws it in its colours
    expect(actStage({act: 'four-sightlines', place: 'ground', year: 1983, club: 'celtic'}).plate).toBeNull()
    // the print room is not at the kiosk: it is played in its own room
    expect(actStage({act: 'print-room', place: 'kiosk', year: 1990, club: 'celtic'}).set).toBe('workshop')
    expect(actStage({act: 'terrace-echo', place: 'home', year: 1990, club: 'celtic'})).toMatchObject({live: true, plate: null})
  })

  it('the story\'s own mini-games open where they are true: the street game in the street or on the pitch, the rail at home, the last ride on their bus', () => {
    const stage = (id: string, way: string) => { const m = MISSIONS.find(x => x.id === id)!; const w = wayAct(m, way)!; return wayStage(m, way, w.act, 'hapoel-tel-aviv', 1990) }
    for (const [id, way] of [['lost-ball', 'search'], ['lost-ball', 'ask'], ['kickabout', 'play'], ['kickabout', 'bring-all']] as const) {
      const s = stage(id, way)
      expect(s.act, `${id}/${way}`).toBe('street-football')
      expect(['street', 'corner', 'pitch', 'school'], `${id}/${way}`).toContain(s.set)
    }
    expect(stage('dads-cupboard', 'his-shirts')).toMatchObject({act: 'shirt-memory', set: 'home', room: 'living'})
    const bus = stage('the-only-bus', 'board')
    expect(bus.act).toBe('straight-face')
    expect(['bus', 'street', 'corner']).toContain(bus.set)
    expect(actStage({act: 'bus-fare', place: 'home', year: 1990, club: 'panathinaikos'}).set).toBe('bus')
  })
})

describe('LIFE · the phone experience of every act: one line, in his language', () => {
  const en = screenLines()
  it('every act has its touch guide (verb, one line, the pause card) in English, Hebrew and Greek', () => {
    for (const id of ACTS) for (const part of ['verb', 'touch', 'detail']) {
      const k = `story.act.${id}.${part}`
      expect(en[k], k).toBeTruthy(); expect(HE[k], `he ${k}`).toBeTruthy(); expect(EL[k], `el ${k}`).toBeTruthy()
    }
    // the Play button holds 'Play · <verb>' on one line at 360px: a verb of a word
    for (const id of ACTS) for (const t of [en, HE, EL]) expect(t[`story.act.${id}.verb`]!.length, `${id} ${t[`story.act.${id}.verb`]}`).toBeLessThanOrEqual(9)
    // the one line is one line: a phone reads it at a glance
    for (const id of ACTS) { expect(guide[id][1].length, id).toBeLessThanOrEqual(72); expect(HE[`story.act.${id}.touch`]!.length, id).toBeLessThanOrEqual(72); expect(EL[`story.act.${id}.touch`]!.length, id).toBeLessThanOrEqual(80) }
  })
  it('every set, shell button and live coach line is on the screen in Hebrew and Greek', () => {
    for (const k of [...Object.keys(STAGE_WORDS), ...Object.keys(CUE_WORDS)]) { expect(HE[k], `he ${k}`).toBeTruthy(); expect(EL[k], `el ${k}`).toBeTruthy() }
  })
  it('the coach speaks through the card\'s words when it has them (no English left on a Hebrew screen)', () => {
    const seen: string[] = []
    for (const id of ACTS) {
      const s = isInWorld(id) ? newAct3d(id, {seed: 7}) : newAct(id, {seed: 7})
      const c = liveCue(id, s, false, k => { seen.push(k); return `«${k}»` })
      expect(c.line, id).toMatch(/^«story\.act\./)
      for (const a of c.actions ?? []) expect(a, id).toMatch(/^«story\.act\.|^[←→↑0-9]$/)
    }
    for (const k of new Set(seen)) expect(en[k], k).toBeTruthy()
  })
})

describe('nobody of the street stands in a game', () => {
  it('whoever stood where it is played is out of its picture, and back when it ends', async () => {
    const src = (await import('node:fs')).readFileSync('lib/life/rush-render/stage.ts', 'utf8')
    expect(src).toMatch(/staged\?\.\(f\.position\.x, f\.position\.z\) && !wa\.cast\.some/)
    expect(src).toMatch(/for \(const \[id, f\] of aside\) f\.visible = !goneNow\.includes\(id\)/)
  })
})
