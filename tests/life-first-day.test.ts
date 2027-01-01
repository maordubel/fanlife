/** LIFE · the first day is one story, and its hours pull (rule life-the-day-leads-to-the-game; owner, 30.12.2026) */
import {paceMs, SPEECH} from '@/lib/life/hood/speech/speech'
import {describe, expect, it} from 'vitest'
import {readFileSync} from 'node:fs'
import {DAY_CUT_SAYS, DAY_CUTS, cutInto, dayCutPlace, dayCutRoom, isDayCut} from '@/lib/life/hood/day-cuts'
import {acrossFrom, calledOver, stepToChair, TABLE} from '@/lib/life/hood/district/dadTable'
import {cityLevel} from '@/lib/life/hood/district/level'
import {hoodLevel} from '@/lib/life/hood/level'
import {openGround} from '@/lib/life/rush/sim'
import {filmFrame, filmLength, filmSees, filmShots, filmWords, isDayTurn, isLater, type FilmWorld} from '@/lib/life/hood/film'
import {FIRST_CLOCK, missionStart} from '@/lib/life/hood/daylight'
import {AT_THE_TABLE, chairKept, dadsScarf, dayGoesOn, FIRST_DAY, FOLK_GO, FOLK_GONE, folkNow, folkOut, HIS_SEAT, nextOfFirstDay, othersMeet, SCARF_LINE, TABLE_TALKS, tableLine, tableToday, THE_PROMISE, THE_SEAT, toTheChair} from '@/lib/life/hood/story/first-day'
import {castEntry} from '@/lib/life/hood/castBook'
import {accept, missionById, MISSIONS, nextMissions, resolve} from '@/lib/life/hood/story/director'
import {wayActBase} from '@/lib/life/hood/story/way-acts'
import {TABLE_ROOM} from '@/lib/life/hood/table-turns'
import {newPlay, startAt, storyTalk} from '@/lib/life/hood/story/play'
import {handedOn} from '@/lib/life/hood/speech/handover'
import {OFFERS} from '@/lib/life/hood/speech/staged-offers'
import {toHoodJob} from '@/lib/life/hood/story/job'
import {STAGED} from '@/lib/life/hood/speech/staged'

const H = (h: number) => h * 60
const world = (aspect: number, turn = 0, tall = 1.16): FilmWorld => ({hours: {from: 10 * 60, to: 15 * 60 + 20}, hero: {x: 3, z: -5}, who: {x: 3 + 3 * Math.sin(turn), z: -5 + 3 * Math.cos(turn)}, toward: {x: 3 + 10 * Math.cos(turn), z: -5 - 10 * Math.sin(turn)}, small: true, tall: aspect < 0.8, won: {thing: null, up: false, mood: 'warm', pals: 0, first: null, line: '', tall, v: 0}})
const far = (a: {x: number; y?: number; z: number}, b: {x: number; y?: number; z: number}) => Math.hypot(a.x - b.x, (a.y ?? 0) - (b.y ?? 0), a.z - b.z)

describe('LIFE · the first day leads to the game', () => {
  it('is one date in four scenes: his father’s table and the promise, the errand, the ticket given away, and only then the arm', () => {
    for (const club of ['hapoel-tel-aviv', 'panathinaikos', 'celtic']) { let s = startAt(club); const day = `${s.week}/${s.day}`
      for (const id of FIRST_DAY) { const now = nextMissions(s); expect(now.map(o => o.mission.id), `${club} ${id}`).toEqual([id]); expect(nextOfFirstDay(s)).toBe(id); expect(`${s.week}/${s.day}`, id).toBe(day)
        const r = resolve(accept(s, id, now[0]!.approaches[0]!.id)); expect(r.events.some(e => (e as {k?: string}).k === 'tomorrow'), id).toBe(false); s = r.state }
      expect(nextOfFirstDay(s)).toBeNull(); expect(nextMissions(s)[0]!.mission.id).toBe('open-wall') }
  })
  it('its hours run morning, midday, afternoon, evening, and he wakes into the first of them', () => {
    const at = FIRST_DAY.map(id => missionStart(missionById(id)!)); expect([...at].sort((a, b) => a - b)).toEqual(at)
    expect(at[0]!).toBeGreaterThanOrEqual(FIRST_CLOCK); expect(at[0]!).toBeLessThan(H(11)); expect(at[1]!).toBeGreaterThan(H(13)); expect(at[2]!).toBeGreaterThan(at[1]! + 30); expect(at[3]!).toBeGreaterThan(H(17))
  })
  it('nobody asks him to play at the table or when the ticket goes: those two are a father and his boy', () => {
    for (const id of [AT_THE_TABLE, 'the-street-empties']) { const m = missionById(id)!; for (const a of m.approaches) expect(wayActBase(m, a.id), `${id}/${a.id}`).toBeNull() }
    // his father first, then the street, and only then football
    expect(FIRST_DAY.map(id => missionById(id)!.giver)).toEqual(['dad', 'dad', 'neighbour', 'dad'])
    for (const id of FIRST_DAY) expect(STAGED[`story.m.${id}.offer`]?.length, id).toBeGreaterThan(1)
  })
  it('a life from before the morning was written, with the radio behind it, is not sent back to it', () => {
    const s = startAt('hapoel-tel-aviv'), old = {...s, done: ['open-radio'], flags: {...s.flags, 'story:done:open-radio': true as const}}
    expect(nextOfFirstDay(old)).toBeNull(); expect(nextMissions(old).some(o => dayGoesOn(o.mission.id))).toBe(false); expect(nextMissions(old)[0]!.mission.id).toBe('open-wall')
  })
  it('the street goes to the match one way, and then there is nobody in it', () => {
    const s = startAt('panathinaikos'), at = (done: string[], clock: number) => folkNow({age: 6, done}, clock), goal = {x: 0, z: 100}
    expect(at([], FIRST_CLOCK)).toBeNull(); expect(at(['one-ticket'], FOLK_GO - 5)).toBeNull(); expect(at(['one-ticket'], FOLK_GO)).toBe('going')
    const eve = FIRST_DAY.slice(0, -1); expect(at(eve, FOLK_GONE - 5)).toBe('going'); expect(at(eve, FOLK_GONE)).toBe('gone'); expect(at([...FIRST_DAY], H(20))).toBeNull(); expect(folkNow({age: 9, done: s.done}, H(20))).toBeNull()
    const p = (o: object) => ({x: 0, z: 0, face: 0, mode: 'walk', look: {scarf: true}, ...o})
    expect(folkOut('going', p({}), goal)).toBe(false); expect(folkOut('going', p({face: Math.PI}), goal)).toBe(true); expect(folkOut('going', p({look: {}}), goal)).toBe(true); expect(folkOut('going', p({mode: 'stand', look: {}}), goal)).toBe(false)
    expect(folkOut('gone', p({mode: 'stand'}), goal)).toBe(true); expect(folkOut('gone', p({cast: {id: 'rafi'}}), goal)).toBe(false); expect(folkOut(null, p({}), goal)).toBe(false)
  })
})

describe('LIFE · the cuts between them', () => {
  it('each leads into its own scene, once, tells it in pictures, and is a passing of the hours', () => {
    expect(FIRST_DAY.map(cutInto)).toEqual([null, 'later-pocket', null, 'later-gone'])
    for (const id of DAY_CUTS) { expect(isDayCut(id) && isDayTurn(id) && isLater(id), id).toBe(true); expect(filmLength(id)).toBeLessThanOrEqual(8); expect(filmWords(id), id).toEqual([]); for (const s of filmShots(id)) expect(s.dur).toBeLessThanOrEqual(2.9)
      expect(filmShots(id).length).toBeGreaterThan(DAY_CUT_SAYS) }
  })
  it('nothing jumps inside a look, the hour never runs back, and nobody is in the lens', () => {
    for (const id of DAY_CUTS) for (const aspect of [0.46, 1.8]) for (const turn of [0, 1.1, -2.4]) { const w = world(aspect, turn); let was: ReturnType<typeof filmFrame> | null = null, clock = 0
      for (let t = 0; t < filmLength(id); t += 1 / 60) { const f = filmFrame(id, t, w, was?.shot ?? -1), n = `${id} ${t.toFixed(2)}`
        if (f.clock !== undefined) { expect(f.clock, n).toBeGreaterThanOrEqual(clock - 1e-6); clock = f.clock }
        if (f.street) { was = f; continue }
        expect(far({x: f.cam.x, z: f.cam.z}, f.hero), n).toBeGreaterThan(0.95); for (const c of f.cast) expect(far({x: f.cam.x, z: f.cam.z}, c), `${n} ${c.who}`).toBeGreaterThan(0.7)
        if (was && was.shot === f.shot) { expect(far(f.cam, was.cam), n).toBeLessThan(0.09); for (const c of f.cast) { const b = was.cast.find(q => q.who === c.who); if (!b) continue; expect(far(c, b), `${n} ${c.who}`).toBeLessThan(0.05)
          for (const h of ['handL', 'handR'] as const) { const p = c.pose[h], q = b.pose[h]; if (p && q) expect(far(p, q), `${n} ${c.who} ${h}`).toBeLessThan(0.07) } } }
        was = f } expect(clock).toBeCloseTo(w.hours!.to, 0) }
  })
  it('the ticket goes into the pocket and is not seen again, and his hand has not left it when the scarves go by', () => {
    const fs = Array.from({length: 65}, (_, i) => filmFrame('later-pocket', i / 10, world(0.46))), hand = (f: typeof fs[number]) => f.cast.find(c => c.who === 'dad')!.pose.handR!
    const gone = fs.findIndex(f => !f.thing); expect(fs.slice(0, gone).every(f => f.thing?.id === 'ticket')).toBe(true); expect(fs.slice(gone).every(f => !f.thing)).toBe(true)
    const pass = fs.filter(f => f.shot === 2); expect(pass.length).toBeGreaterThan(15); for (const f of pass) expect(far(hand(f), hand(pass[0]!))).toBeLessThan(0.01)
    // all of them one way
    const walk = pass[0]!.cast.filter(c => c.who !== 'dad'); expect(walk.length).toBeGreaterThanOrEqual(4); expect(new Set(walk.map(c => c.face.toFixed(3))).size).toBe(1)
  })
  it('the same picture twice: people in it, and nobody', () => {
    const w = world(0.46), last = filmFrame('later-gone', 2.38, w), next = filmFrame('later-gone', 2.42, w)
    expect(last.shot).toBe(0); expect(next.shot).toBe(1); expect(far(last.cam, next.cam)).toBeLessThan(0.05); expect(last.cast.length).toBeGreaterThanOrEqual(5); expect(next.cast.map(c => c.who)).toEqual(['dad'])
    // and up, to the windows
    const up = filmFrame('later-gone', 7.1, w); expect(up.cam.ly).toBeGreaterThan(5)
  })
  it('is played only where there is ground for it', () => {
    for (const id of DAY_CUTS) { expect(dayCutRoom(id, {x: 0, z: 0}, 0, () => true), id).toBeTruthy(); expect(dayCutRoom(id, {x: 0, z: 0}, 0, () => false), id).toBeNull(); expect(dayCutRoom(id, {x: 0, z: 0}, 0, x => Math.abs(x) < 0.3), id).toBeNull() }
  })
  it('finds him by his father’s table wherever he has run to, and never with the table before the lens', () => {
    const table = {x: 0, z: 0}
    for (const id of DAY_CUTS) for (const me of [{x: 0, z: 0.6}, {x: 1, z: 1}, {x: 40, z: -30}]) { const p = dayCutPlace(id, me, 0.4, table, () => true)!; expect(p, id).toBeTruthy()
      expect(far(p.hero, table), id).toBeLessThan(9); expect(far(p.hero, table), id).toBeGreaterThan(1.4) }
    const own = {x: 5, z: 0}; expect(dayCutPlace('later-gone', own, 0, table, () => true)!.hero).toEqual(own); expect(dayCutPlace('later-pocket', own, 0, null, () => false)).toBeNull()
  })
  it('the game plays them, he goes to the chair that was kept for him, and the evening opens by the radio', () => {
    const host = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
    expect(host).toContain('playBridgeRef.current({id: cut.id, hours, room: cut.room})'); expect(host).toContain('intoHouseRef.current(fm, false, true)'); expect(host).toContain('stepToChair(')
  })
})

describe('LIFE · the chair his father kept for him', () => {
  for (const id of ['hapoel-tel-aviv', 'panathinaikos']) it(`${id}: he can walk to it from his door, round the table and never over it, and what is shown over the board is seen from it`, () => {
    const L = cityLevel(hoodLevel({id, skin: {} as never, cast: {}, given: {}, nights: {}, things: null, born: 1979} as never, 1), JSON.parse(readFileSync(`public/life/city/${id}.json`, 'utf8')) as never, 1), open = (x: number, z: number) => openGround(L, x, z)
    const dad = L.hood!.people.find(q => q.id === 'dad')!, seat = dad.seat!; expect(seat).toBeTruthy()
    const chair = acrossFrom(seat), mid = {x: (seat.x + chair.x) / 2, z: (seat.z + chair.z) / 2}; expect(far(seat, chair)).toBeCloseTo(2 * TABLE.half, 5)
    // the two of them look at each other
    expect(Math.cos(chair.face - seat.face)).toBeCloseTo(-1, 5)
    for (let k = 0; k < 12; k++) { let at = {x: mid.x + 3 * Math.cos(k * Math.PI / 6), z: mid.z + 3 * Math.sin(k * Math.PI / 6), there: false}, n = 0
      for (; !at.there && n < 900; n++) { const was = at; at = stepToChair(at, chair, 0.03); expect(far(was, at), `${k}`).toBeLessThan(0.06) }
      expect(at.there, `${k}`).toBe(true); expect(far(at, chair), `${k}`).toBeLessThan(0.05) }
    const side = (s: 1 | -1): FilmWorld => ({hero: {x: chair.x, z: chair.z}, who: {x: seat.x, z: seat.z}, toward: {x: mid.x + s * 9 * Math.cos(seat.face), z: mid.z - s * 9 * Math.sin(seat.face)}, small: true, tall: true, won: {thing: null, up: false, mood: 'warm', pals: 0, first: null, line: '', tall: 1.16, v: 0}})
    expect(TABLE_ROOM['turn-ticket']).toBeGreaterThan(1)
    expect([1, -1].some(s => filmSees('turn-ticket', side(s as 1 | -1), open, () => true))).toBe(true)
  })
  // (the walk to the chair checks no walls: run off behind the houses and he was drawn back through them, review of 30.12.2026)
  for (const [id, starts] of [['hapoel-tel-aviv', [{x: 41.3, z: -14.7}, {x: 30.3, z: -3.48}]], ['panathinaikos', [{x: 6.5, z: -28.3}]]] as const) it(`${id}: his father calls him over from where the day begins, and never through a house`, () => {
    const L = cityLevel(hoodLevel({id, skin: {} as never, cast: {}, given: {}, nights: {}, things: null, born: 1979} as never, 1), JSON.parse(readFileSync(`public/life/city/${id}.json`, 'utf8')) as never, 1), open = (x: number, z: number) => openGround(L, x, z)
    const chair = acrossFrom(L.hood!.people.find(q => q.id === 'dad')!.seat!)
    for (const q of starts) expect(calledOver(q, chair, open), JSON.stringify(q)).toBe(true)
    let called = 0, not = 0
    for (let r = 1; r <= 24; r += 1) for (let k = 0; k < 90; k++) { const q = {x: chair.x + r * Math.cos(k * Math.PI / 45), z: chair.z + r * Math.sin(k * Math.PI / 45)}; if (!open(q.x, q.z)) continue
      if (!calledOver(q, chair, open)) { not++; continue }
      called++; for (let at = {...q, there: false}, n = 0; !at.there && n < 900; n++) { at = stepToChair(at, chair, 0.1); if (far(at, chair) > 2.3) expect(open(at.x, at.z), `${JSON.stringify(q)} at ${at.x.toFixed(1)},${at.z.toFixed(1)}`).toBe(true) } }
    expect(called).toBeGreaterThan(40); expect(not).toBeGreaterThan(20)
  })
  it('what he promised there is kept the first time they go, two years later', () => {
    const st = startAt('hapoel-tel-aviv'), made = missionById(AT_THE_TABLE)!.aftermath, kept = missionById('the-way-in')!
    expect(JSON.stringify(made)).toContain('promise:take-me-there'); expect(JSON.stringify(kept.aftermath)).toContain('promise:take-me-there'); expect(kept.age).toBeGreaterThan(st.age)
  })
  it('at eight it is the same chair, the same lens and the same words, and this time there is another', () => {
    const w: FilmWorld = {...world(0.46, 0, 1.3), who: {x: 3, z: -5 + 2 * TABLE.half}}, len = filmShots('turn-ticket')[0]!.dur
    for (let t = 0; t < len; t += 0.1) { const a = filmFrame('turn-ticket', t, w), b = filmFrame('turn-pair', t, w); expect(b.cam).toEqual(a.cam); expect(b.hero).toEqual(a.hero); expect(b.cast).toEqual(a.cast); expect(b.caption).toBe('sp.day.turn.1'); expect(b.thing).toMatchObject({id: 'tickets', up: 0}) }
    const two = Array.from({length: 28}, (_, i) => filmFrame('turn-pair', len + 0.02 + i / 10, w)); expect(two[0]!.thing!.up).toBe(0); expect(two.at(-1)!.thing!.up).toBe(1); for (let i = 1; i < two.length; i++) expect(two[i]!.thing!.up).toBeGreaterThanOrEqual(two[i - 1]!.thing!.up)
    // (called from further off than the chair: the first picture is a cut, never a glide over a boy who is not there)
    expect(filmFrame('turn-pair', 0, w).glide).toBe(true); expect(filmFrame('turn-pair', 0, {...w, cutTo: true}).glide).toBe(false); expect(filmFrame('turn-pair', len + 0.1, {...w, cutTo: true}).glide).toBe(true)
    expect(STAGED[THE_PROMISE.seat]!.map(b => b.key)).toEqual([STAGED[`story.m.${AT_THE_TABLE}.offer`]![1]!.key]); expect(handedOn({line: THE_PROMISE.offer, beat: STAGED[THE_PROMISE.offer]![1]!})).toMatchObject({thing: 'tickets', from: 'them'})
  })
  it('the chair is his on that match day until he has been inside, and only what is said there is said there', () => {
    const at = (o: object) => ({age: 8, day: 6, done: [...FIRST_DAY], ...o}); expect(missionById(THE_PROMISE.id)!.age).toBe(THE_PROMISE.age)
    expect(chairKept(at({}), null)).toBe(true); expect(chairKept(at({}), 'the-way-in/with-dad')).toBe(true); expect(chairKept(at({day: 3}), null)).toBe(false); expect(chairKept(at({age: 9}), null)).toBe(false)
    expect(chairKept(at({done: [...FIRST_DAY, THE_PROMISE.id]}), null)).toBe(false); expect(chairKept(at({}), 'lost-ball/search')).toBe(false); expect(chairKept({age: 6, day: 6, done: []}, null)).toBe(true)
    for (const club of ['hapoel-tel-aviv', 'panathinaikos']) { const s0 = startAt(club, THE_PROMISE.id), s = {...s0, day: 6, flags: {...s0.flags, 'heist:table:the-way-in': true as const}}, off = nextMissions(s).find(o => o.mission.id === THE_PROMISE.id); expect(off, club).toBeTruthy()
      const t = {who: 'dad' as const, start: 'm:the-way-in', nodes: {'m:the-way-in': {id: 'm:the-way-in', who: 'dad' as const, line: THE_PROMISE.offer, choices: []}}}, c = toTheChair(t)!
      expect(c.start).toBe('seat'); expect(c.nodes.seat!.next).toBe(t.start); expect(c.nodes['m:the-way-in']).toBe(t.nodes['m:the-way-in']) }
    expect(toTheChair(storyTalk(newPlay(startAt('panathinaikos', 'half-a-loaf')), 'dad', () => false))).toBeNull()
  })
  it('a life later it is his to say: the same chair, his own pocket, a stool for the child, and his father holds up the third', () => {
    const m = missionById(THE_SEAT.id)!; expect(m.age).toBe(THE_SEAT.age); expect(m.giver).toBe('dad'); expect(TABLE_TALKS.map(p => p.id)).toEqual([THE_PROMISE.id, THE_SEAT.id, HIS_SEAT.id])
    const at = (o: object) => ({age: 34, day: 6, done: [...FIRST_DAY, THE_PROMISE.id], ...o})
    expect(tableToday(at({}))).toBe(THE_SEAT); expect(chairKept(at({}), null)).toBe(true); expect(chairKept(at({day: 2}), null)).toBe(false); expect(chairKept(at({done: [THE_SEAT.id]}), null)).toBe(false); expect(chairKept(at({}), 'their-first/shoulders')).toBe(true); expect(tableToday(at({age: 8, done: []}))).toBe(THE_PROMISE)
    expect(tableLine(THE_SEAT.offer)).toBe(THE_SEAT); expect(tableLine('story.m.lost-ball.offer')).toBeNull()
    const t = {who: 'dad' as const, start: 'm:their-first', nodes: {'m:their-first': {id: 'm:their-first', who: 'dad' as const, line: THE_SEAT.offer, choices: []}}}; expect(toTheChair(t)!.nodes.seat!.line).toBe(THE_SEAT.seat)
    for (const tall of [true, false]) { const w: FilmWorld = {hero: {x: 0, z: 0}, who: {x: 0, z: 2 * TABLE.half}, toward: {x: 10, z: 0}, tall, won: {thing: null, up: false, mood: 'warm', pals: 0, first: null, line: '', tall: 1.76, v: 0}}, shots = filmShots('turn-three'), L = shots.reduce((n, q) => n + q.dur, 0); expect(L).toBeLessThanOrEqual(8)
      const seats: string[] = []; let was: ReturnType<typeof filmFrame> | null = null, cut = 0, at0 = 0
      for (const [i, q] of shots.entries()) { for (let k = 0; k < q.dur - 0.01; k += 1 / 30) { const f = filmFrame('turn-three', at0 + k, w), kid = f.cast.find(c => c.who === 'kid')!, dad = f.cast.find(c => c.who === 'dad')!; expect(kid && dad).toBeTruthy()
        // nobody sits in anybody, nothing is in the lens, and whoever sits does not move from his place
        for (const [a, b] of [[f.hero, kid], [f.hero, dad], [kid, dad]] as const) expect(far(a, b)).toBeGreaterThan(0.6)
        for (const b of [f.hero, kid, dad]) expect(Math.hypot(b.x - f.cam.x, b.z - f.cam.z), `${i} ${k.toFixed(1)}`).toBeGreaterThan(0.7)
        expect(far(f.hero, {x: 0, z: 0})).toBeLessThan(0.01); expect(kid.pose.sit).toBe(true)
        // the hero and the child are in every picture of it
        const dir = Math.atan2(f.cam.lx - f.cam.x, f.cam.lz - f.cam.z), half = Math.atan(Math.tan(f.cam.fov * Math.PI / 360) * (tall ? 390 / 844 : 16 / 9)); for (const b of [f.hero, kid]) expect(Math.abs(Math.atan2(Math.sin(Math.atan2(b.x - f.cam.x, b.z - f.cam.z) - dir), Math.cos(Math.atan2(b.x - f.cam.x, b.z - f.cam.z) - dir))), `${i} ${k.toFixed(1)} ${b === kid ? 'kid' : 'hero'}`).toBeLessThan(half + 0.06)
        if (was && k > 0) expect(Math.hypot(f.cam.x - was.cam.x, f.cam.z - was.cam.z)).toBeLessThan(0.03); was = f; seats.push(f.thing!.id) } at0 += q.dur; cut++ }
      expect(cut).toBe(3); expect(seats[0]).toBe('stool'); const end = filmFrame('turn-three', L - 0.05, w); expect(end.thing).toMatchObject({id: 'tickets', of: 'hero', also: {id: 'stool', also: {id: 'ticket', held: true}}}); expect(end.thing!.up).toBeGreaterThan(0.99) }
  })
  it('the last time at that table is the picture of the first, and the ticket goes over the board to him', () => {
    const m = missionById(HIS_SEAT.id)!; expect(m.age).toBe(HIS_SEAT.age); expect(m.giver).toBe('dad'); expect(tableToday({age: 40, day: 6, done: [...FIRST_DAY]})).toBe(HIS_SEAT); expect(tableLine(HIS_SEAT.offer)).toBe(HIS_SEAT)
    for (const tall of [true, false]) { const w: FilmWorld = {hero: {x: 0, z: 0}, who: {x: 0, z: 2 * TABLE.half}, toward: {x: 10, z: 0}, tall, won: {thing: null, up: false, mood: 'warm', pals: 0, first: null, line: '', tall: 1.76, v: 0}}, L = filmShots('turn-give').reduce((n, q) => n + q.dur, 0), first = filmShots('turn-ticket')[0]!.dur; expect(L).toBeLessThanOrEqual(8)
      for (let t = 0; t < first; t += 0.1) expect(filmFrame('turn-give', t, w).cam).toEqual(filmFrame('turn-ticket', t, w).cam)
      const at = (t: number) => { const f = filmFrame('turn-give', t, w); return f.thing!.of === 'hero' ? f.hero.pose.handR! : f.cast[0]!.pose.handR! }
      expect(filmFrame('turn-give', 0, w).thing!.of).toBe('other'); expect(filmFrame('turn-give', L - 0.05, w).thing!.of).toBe('hero'); expect(far({...at(L - 0.05), y: 0}, {x: 0, z: 0})).toBeLessThan(0.45); expect(far({...at(0), y: 0}, w.who)).toBeLessThan(0.45)
      // it is in one hand or the other the whole way: where the one lets go the other has it
      for (let t = 0.05; t < L - 0.05; t += 1 / 30) { const a = at(t), b = at(t + 1 / 30); expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z), t.toFixed(2)).toBeLessThan(0.09) } }
  })
  it('every main chapter opens as a meeting: both of them speak, and the last word is his who asks', () => {
    for (const m of MISSIONS.filter(q => q.kind === 'main')) { const bs = STAGED[`story.m.${m.id}.offer`]; expect(bs, m.id).toBeTruthy()
      if (!OFFERS[`story.m.${m.id}.offer`]) continue
      expect(bs!.length, m.id).toBeGreaterThan(2); expect(bs!.some(b => b.who === 'hero'), m.id).toBe(true); expect(bs!.at(-1)!.who, m.id).not.toBe('hero') }
  })
  it('between two pieces of the day nobody has another story for him', () => {
    const src = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8'), f = src.slice(src.indexOf('const storyFor = useCallback'), src.indexOf('const dr = dramaFor('))
    expect(f).toContain('if (nextOfFirstDay(playRef.current.state) !== null) return null')
  })
  it('and nobody of the street stops him: the small meetings start the day after, and the ticket woman once he has been to a match', () => {
    for (let n = 0; n < FIRST_DAY.length; n++) expect(othersMeet({age: 6, done: FIRST_DAY.slice(0, n)})).toBe(false)
    expect(othersMeet({age: 6, done: FIRST_DAY})).toBe(true); expect(othersMeet({age: 30, done: []})).toBe(true)
    expect(readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8').match(/othersMeet\(/g)).toHaveLength(3)
    expect(castEntry('crowd-aliza')!.from).toBeGreaterThanOrEqual(missionById('the-way-in')!.age)
  })
  it('whoever has walked up to him about one thing says that thing first', () => {
    const s0 = startAt('hapoel-tel-aviv', 'half-a-loaf'), play = newPlay(s0), his = nextMissions(s0).filter(o => o.mission.giver === 'dad' && !o.mission.prep)
    expect(his.length).toBeGreaterThan(1)
    for (const o of his.slice(0, 4)) { const t = storyTalk(play, 'dad', () => false, o.mission.id), main = his.find(q => q.why === 'main'); expect(t.start).toBe(`m:${(main ?? o).mission.id}`) }
  })
})

describe('LIFE · his father’s scarf', () => {
  const steps = [{say: null}, {say: null}, {say: 'story.s.first-noise.kiosk'}, {say: SCARF_LINE}, {say: 'story.s.first-noise.dad'}], six = {age: 6, done: ['one-ticket']}
  it('is on his friend until he takes it off, and round the boy’s neck all the way back: one scarf, on one of them', () => {
    expect(dadsScarf(six, 'first-noise/kiosk-first', steps, 3, null)).toBe(null)
    expect(dadsScarf(six, 'first-noise/kiosk-first', steps, 4, SCARF_LINE), 'it goes over in the talk, not before it').toBe(null)
    expect(dadsScarf(six, 'first-noise/kiosk-first', steps, 4, null)).toBe('worn')
    expect(dadsScarf({age: 6, done: ['one-ticket', 'first-noise']}, null, [], 0)).toBe('given')
    expect(dadsScarf({age: 6, done: ['one-ticket', 'first-noise', 'the-street-empties', 'open-radio']}, null, [], 0)).toBe(null)
  })
  it('is given and put on in the talk itself, and the last line is said to his face with it on', () => {
    const b = STAGED[SCARF_LINE]!; expect(b.at(-2)).toMatchObject({gesture: 'give', prop: 'scarf'}); expect(b.at(-1)).toMatchObject({gesture: 'scarfOn', shot: 'close'})
  })
  it('the act is seen through before the next word, and no words lie over the hands', () => {
    const b = STAGED[SCARF_LINE]!; expect(paceMs('Tell him.', b.at(-2)!)).toBeGreaterThanOrEqual(SPEECH.gives); expect(paceMs('Tell him.', b.at(-1)!)).toBeGreaterThanOrEqual(SPEECH.lays); expect(paceMs('Tell him.', {gesture: 'nod'})).toBeLessThan(SPEECH.gives)
    expect(readFileSync('components/clubs/life/hood/Talk.tsx', 'utf8')).toContain("where?.('hands')")
    const st = readFileSync('lib/life/rush-render/stage.ts', 'utf8'); expect(st).toContain("if (who === 'hands')"); expect(st).toContain('handPass.raise(')
  })
  it('the ball by his friend is the only one he has', () => {
    expect(readFileSync('lib/life/rush-render/business.ts', 'utf8')).toContain('userData.hasBall = on'); expect(readFileSync('lib/life/rush-render/human/human.ts', 'utf8')).toContain("idle0 === 'bounce' && h.root.userData.hasBall")
  })
  it('a morning at his father’s table begins in his father’s street, wherever he lives by then', () => { const src = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
    expect(src).toContain('tableTalk(sceneAhead().fm?.id) ? null : homeVenue('); expect(src).toContain('chapterAt && !tableTalk(chapterAt) ? homeVenue(') })
  it('no whistle of the match is heard after the last word at home', () => { const src = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8'), a = src.indexOf("if (atEnd === 'barrier')"), b = src.indexOf("playFilm('kick-off', goal, id)", a)
    expect(a).toBeGreaterThan(0); expect(src.slice(a, b)).toContain('!inStand(st1, run.sim.x, run.sim.z) && !atBarrier(st1') })
  it('a question put again is not told again', () => expect(readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')).toMatch(/atTable\.current \? tableLine\(n\.line\) : null, kept = told && !promised\.current\.has\(told\.id\)/))
  for (const id of ['hapoel-tel-aviv', 'panathinaikos']) it(`${id}: every way of the errand passes his friend`, () => {
    for (const a of missionById('first-noise')!.approaches) expect(a.steps.some(q => 'say' in q && q.say === SCARF_LINE), a.id).toBe(true)
    const level = cityLevel(hoodLevel({id, skin: {} as never, cast: {}, given: {}, nights: {}, things: null, born: 1979} as never, 1), JSON.parse(readFileSync(`public/life/city/${id}.json`, 'utf8')) as never, 1)
    for (const a of missionById('first-noise')!.approaches) expect(toHoodJob(level, missionById('first-noise')!, a.id).steps.some(q => q.say === SCARF_LINE), a.id).toBe(true)
  })
})

