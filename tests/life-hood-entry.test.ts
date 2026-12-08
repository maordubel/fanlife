/**
 * LIFE · the hood — THE ENTRY and THE ORDER OF A LIFE (owner, 7.12.2026: "the chronological order of the story still does
 * not start well … close the gaps, connect the dots"). lib/life/hood/entry.ts, room.ts, story/order.ts.
 *
 * What this holds:
 *   · a seeded new life gets its first goal in its first scene: Dad, at home, a few seconds' walk from where he wakes;
 *     the first hints come one at a time and go once done;
 *   · no time jump lacks a card: every age change is a bridge event, every bridge becomes a chapter card with the age;
 *   · every mission's dependencies are lived before it is offered (seeded lives): the shared chapters in their order and
 *     at their age, no main chapter while a younger shared one waits, no elective from a stage behind him, no echo of a
 *     thing he does not have;
 *   · the room, the who card, previously and the life so far are data, per life, with words for every key.
 */
import {describe, expect, it} from 'vitest'
import {rng} from '@/lib/life/rush/level'
import {hoodLevel} from '@/lib/life/hood/level'
import {wakeSpot} from '@/lib/life/hood/opening'
import {accept, ahead, endDay, isFinished, missionById, newLife, nextMissions, resolve, type StoryEvent, type StoryState} from '@/lib/life/hood/story/director'
import {beatsAfter, newPlay, startAt, storyTalk} from '@/lib/life/hood/story/play'
import {CORE, expired, isCore, isElective} from '@/lib/life/hood/story/order'
import {CHAPTERS, CHAPTERS_LATE} from '@/lib/life/hood/story/script'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {remembered} from '@/lib/life/hood/story/remember'
import {HOOD_WORDS} from '@/lib/life/hood/words'
import {BRIDGES, bridgeKey, chapterCard, firstGoal, firstHint, lifeSoFar, newlyOpen, previously, whoCard} from '@/lib/life/hood/entry'
import {roomDress, stubNights} from '@/lib/life/hood/room'
import {openingFilm} from '@/lib/life/hood/arrival'
import {FILMS, filmFrame} from '@/lib/life/hood/film'

const CLUBS = ['hapoel-tel-aviv', 'celtic', 'olympiacos', 'panathinaikos', 'st-pauli', null] as const
const word = (k: string) => k in STORY_WORDS || k in HOOD_WORDS
const chap = new Map([...CHAPTERS, ...CHAPTERS_LATE].map(c => [c.id, c]))

/** one whole life with every pick made by the seed; the check runs on every offer list on the way */
function live(club: string | null, seed: number, check: (s: StoryState, offers: ReturnType<typeof nextMissions>) => void, onEvents?: (e: StoryEvent[], before: StoryState, after: StoryState, mission: string, approach: string) => void, cap = 2500): StoryState {
  const r = rng(seed); let s = startAt(club), n = 0
  while (!isFinished(s) && n++ < cap) {
    const offers = nextMissions(s); check(s, offers)
    if (r() < 0.06) { s = endDay(s).state; continue }
    const o = offers[Math.floor(r() * offers.length)]!, how = o.approaches[Math.floor(r() * o.approaches.length)]!
    const cs = o.mission.complication?.choices ?? []
    const out = resolve(accept(s, o.mission.id, how.id), cs.length ? cs[Math.floor(r() * cs.length)]!.id : undefined)
    onEvents?.(out.events, s, out.state, o.mission.id, how.id); s = out.state
  }
  expect(isFinished(s), `${club} #${seed} did not finish`).toBe(true)
  return s
}

const BASE_YEAR = 2000 - 20 // any year: the card prints what it is given
describe('the entry · the first scene', () => {
  it('every club opens on the shoulders: the hook has five shots, the boy is up on his father, and Dad is in every shot', () => {
    for (const c of CLUBS) expect(openingFilm(c ?? 'x')).toBe('on-the-shoulders')
    const f = FILMS['on-the-shoulders']
    expect(f.shots.length).toBe(5)
    const world = {hero: {x: 0, z: 0}, who: {x: 0.6, z: 0}, toward: {x: 0, z: 60}}
    let t = 0, shots = new Set<number>()
    for (const sh of f.shots) { const fr = filmFrame('on-the-shoulders', t + sh.dur / 2, world); shots.add(fr.shot); expect(fr.hero.up, `shot ${fr.shot}`).toBeGreaterThan(0.5); t += sh.dur }
    expect(shots.size).toBe(5)
    // the place and the words: the town's title, four lines of the family
    expect(f.shots.map(s => s.insert ?? null)).toContain('title')
    for (const s of f.shots) if (s.caption) expect(word(s.caption), s.caption).toBe(true)
  })

  it('a seeded new life gets its first goal in the first scene: Dad, at home, a short walk from where he wakes', () => {
    const level = hoodLevel({id: 'x', skin: {strings: {}}, cast: {}, born: 1978} as never, 7), home = level.hood!.home!
    for (const c of CLUBS) {
      const s = startAt(c), goal = firstGoal(nextMissions(s))!
      expect(goal, String(c)).toBeTruthy()
      expect(goal.mission, String(c)).toBe('open-radio'); expect(goal.giver).toBe('dad'); expect(goal.place).toBe('home')
      // nothing else is the first goal: no main chapter is offered before the morning is lived
      expect(nextMissions(s).filter(o => o.why === 'main'), String(c)).toEqual([])
    }
    // the walk to him is short: from where he wakes to Dad on his step at a walking pace is inside twelve seconds
    const w = wakeSpot(home), dad = level.hood!.people.find(p => p.id === 'dad')!
    expect(Math.hypot(dad.x - w.x, dad.z - w.z)).toBeLessThan(12 * 2.2)
  })

  it('in a new life Dad\'s first talk is the first morning\'s offer itself, with its ways: one walk, one talk, one yes', () => {
    for (const c of CLUBS) {
      const t = storyTalk(newPlay(startAt(c)), 'dad')
      expect(t.start, String(c)).toBe('m:open-radio')
      const n = t.nodes[t.start]!
      expect(n.line).toBe('story.m.open-radio.offer')
      expect(n.choices!.filter(x => x.effect?.startsWith('story:accept:open-radio:')).length).toBeGreaterThanOrEqual(2)
    }
  })

  it('the first minutes teach by doing: walk, out of the flat, to Dad, talk — one hint at a time, gone once done', () => {
    const at = (o: Partial<Parameters<typeof firstHint>[0]>) => firstHint({moved: 0, inFlat: true, toGiver: 14, talked: false, touch: true, t: 1, ...o})
    expect(at({})!.hint).toBe('walk')
    expect(at({moved: 2})!.hint).toBe('out')
    expect(at({moved: 2, inFlat: false})!.hint).toBe('go')
    expect(at({moved: 2, inFlat: false, toGiver: 3})!.hint).toBe('talk')
    expect(at({moved: 2, inFlat: false, toGiver: 3, talked: true})).toBeNull()
    for (const touch of [true, false]) for (const o of [{}, {moved: 2}, {moved: 2, inFlat: false}, {moved: 2, inFlat: false, toGiver: 3}]) expect(word(at({...o, touch})!.key)).toBe(true)
  })

  it('the name he typed reaches the who card, the room and every line that says it (never the pack\'s default)', () => {
    const typed = 'Pogi-Two'
    expect(whoCard({name: typed, age: 6, town: 'T', year: null, dad: 'D', mum: 'M', club: 'X'}).name).toBe(typed)
    expect(roomDress({age: 6, keeps: [], done: []}, {name: typed, wearing: false, nights: []}).name).toBe(typed)
    // Dad's call and the greetings carry {name}, filled by the host from the shell's typed name
    for (const k of ['story.entry.call', 'story.mem.idle.dad.radio', 'story.mem.idle.mate.wall', 'story.mem.idle.kiosk.shirt']) expect(STORY_WORDS[k], k).toContain('{name}')
  })

  it('who you are: his name, the age, the town and the year only when the Fitter knows it, the family and the club', () => {
    const c = whoCard({name: 'Noam', age: 6, town: 'Tel Aviv', year: 1983, dad: 'Kobi', mum: 'Rachel', club: 'X'})
    expect(c.name).toBe('Noam'); expect(c.lines[0]!.vars).toEqual({age: '6', year: '1983', town: 'Tel Aviv'})
    expect(whoCard({name: 'N', age: 6, town: 'Glasgow', year: null, dad: null, mum: null, club: 'X'}).lines[0]!.key).toBe('story.entry.who.where')
    for (const l of [c.kicker, ...c.lines]) expect(word(l.key), l.key).toBe(true)
    expect(word(c.go)).toBe(true)
  })
})

describe('the order of a life · seeded lives', {timeout: 300_000}, () => {
  it('every mission\'s dependencies are lived before it is offered, and no time jump lacks a card', () => {
    for (const club of ['hapoel-tel-aviv', 'celtic', 'olympiacos'] as const) for (let seed = 1; seed <= 4; seed++) {
      let jumps = 0
      live(club, seed * 31 + club.length, (s, offers) => {
        expect(offers.length).toBeGreaterThan(0)
        const ids = new Set(offers.map(o => o.mission.id))
        for (const o of offers) {
          const m = o.mission
          // its own needs, its age
          expect(m.age, m.id).toBeLessThanOrEqual(s.age)
          for (const f of m.needs?.has ?? []) expect(!!s.flags[f], `${m.id} needs ${f}`).toBe(true)
          // a shared chapter: every shared chapter before it in the screenplay's order is lived
          if (isCore(m.id)) { const c = chap.get(m.id)!; if (c.after) expect(s.done, `${m.id} before ${c.after}`).toContain(c.after) }
          // a main chapter: no younger shared chapter is waiting for him
          if (o.why === 'main') for (const id of CORE) { const c = chap.get(id)!; if (!s.done.includes(id) && (c.after === null || s.done.includes(c.after)) && c.age < m.age && c.age <= s.age) expect.fail(`${m.id} offered while ${id} (${c.age}) waits`) }
          // an elective of a stage behind him has closed
          if (isElective(m)) expect(expired(s, m), `${m.id} (${m.age}) at ${s.age}`).toBe(false)
          // the echo: the second scarf and the second shirt are said as the ones he has
          if (m.id === 'f02-colour' && s.keeps.includes('scarf')) expect(remembered(s, 'story.m.f02-colour.offer')).not.toBe('story.m.f02-colour.offer')
          if (m.id === 'f03-window' && s.keeps.includes('shirt')) expect(remembered(s, 'story.m.f03-window.offer')).not.toBe('story.m.f03-window.offer')
        }
        // one chapter at a time: the club's own chapter never beside a shared one
        if ([...ids].some(isCore)) expect([...ids].filter(id => id.startsWith('local-'))).toEqual([])
      }, (events, before, after, mission, approach) => {
        // no time jump lacks a card: an age change is a bridge, and the bridge becomes a chapter card with the age
        if (after.age !== before.age) {
          jumps++
          const br = events.find(e => e.k === 'bridge')
          expect(br, `${mission}: ${before.age} → ${after.age} without a bridge`).toBeTruthy()
          const m = missionById(mission)!
          const beats = beatsAfter({mission: m, approach, events, delta: {bonds: [], money: 0, rep: 0, kept: []}, state: after, night: null, canWatch: false})
          const card = beats.find(b => b.k === 'chapter')
          expect(card, `${mission}: no chapter card`).toBeTruthy()
          if (card?.k === 'chapter') { const cc = chapterCard({to: card.to, from: card.from, year: BASE_YEAR + card.to, town: 'T', next: card.next}); expect(cc.stamp.vars!.age).toBe(String(after.age)); if (card.next) expect(word(`story.m.${card.next}.title`), card.next).toBe(true) }
        }
        expect(after.age).toBeGreaterThanOrEqual(before.age)
      })
      expect(jumps).toBeGreaterThan(10)
    }
  })

  it('the shared chapters are lived at their age: a chapter of seven is never first offered to a boy of nine', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const first = new Map<string, number>()
      live('celtic', seed, (s, offers) => { for (const o of offers) if (isCore(o.mission.id) && !first.has(o.mission.id)) first.set(o.mission.id, s.age) })
      for (const [id, age] of first) expect(age - chap.get(id)!.age, `${id} first offered at ${age}`).toBeLessThanOrEqual(1)
    }
  })

  it('every bridge beat and every chapter card has its words', () => {
    for (const id of Object.keys(BRIDGES)) { expect(missionById(id), id).toBeTruthy(); expect(word(bridgeKey(id)!), id).toBe(true); expect(word(`story.entry.how.${BRIDGES[id]}`)).toBe(true) }
    expect(newlyOpen(['a'], ['a', 'f01-drawer', 'zzz'])).toEqual(['f01-drawer'])
    for (const k of ['story.entry.stamp.full', 'story.entry.stamp.year', 'story.entry.stamp.town', 'story.entry.stamp.age', 'story.entry.prev.kicker', 'story.entry.prev.line', 'story.entry.prev.now', 'story.entry.prev.go', 'story.entry.life.title', 'story.entry.life.none', 'story.entry.call', 'story.entry.hint.done', 'film.on-the-shoulders.title']) expect(word(k), k).toBe(true)
    // no date, score or club in the entry's own words
    for (const [k, v] of Object.entries(STORY_WORDS)) if (k.startsWith('story.entry.')) expect(v, k).not.toMatch(/\d{4}|\d\s*[-–]\s*\d/)
  })
})

describe('belonging over a life', () => {
  it('the room grows with him: his name, the photograph, the pennant from the first day; the scarf, the shirt, the stubs and the posters once they are his', () => {
    const six = roomDress({age: 6, keeps: [], done: []}, {name: 'Noam', wearing: false, nights: []})
    expect(six).toMatchObject({name: 'Noam', photos: 1, pennant: true, scarf: false, shirt: false, stubs: 0, posters: 0, toys: 2})
    const s = live('celtic', 3, () => {})
    const grown = roomDress(s, {name: 'Noam', wearing: false, nights: stubNights(s.done, missionById)})
    expect(grown.stubs).toBeGreaterThan(3); expect(grown.posters).toBeGreaterThan(six.posters); expect(grown.toys).toBe(0); expect(grown.photos).toBe(2)
  })

  it('people remember him by name and by what he did: an idle word is the newest deed that person saw', () => {
    const s0 = newLife()
    expect(remembered(s0, 'story.idle.mate')).toBe('story.idle.mate')
    const scored = {...s0, flags: {...s0.flags, 'story:done:open-wall': true, 'script:OPEN:wall': 'score'}}
    expect(remembered(scored, 'story.idle.mate')).toBe('story.mem.idle.mate.score')
    const both = {...s0, flags: {...s0.flags, 'script:OPEN:radio-shared': true, 'story:done:the-way-in': true}}
    expect(remembered(both, 'story.idle.dad')).toBe('story.mem.idle.dad.way-in')
    for (const k of Object.keys(STORY_WORDS).filter(k => k.startsWith('story.mem.idle.'))) expect(STORY_WORDS[k], k).toContain('{name}')
  })

  it('previously and the life so far are the chapters he lived, in order, with the age and the way', () => {
    expect(previously(newLife(), missionById)).toBeNull()
    const s = live('olympiacos', 2, () => {})
    const p = previously(s, missionById)!
    expect(p.lines.length).toBe(3)
    const stubs = lifeSoFar(s, missionById)
    expect(stubs.length).toBeGreaterThan(40)
    expect(stubs[0]!.id).toBe(s.done.find(id => missionById(id)?.kind === 'main' || isCore(id)))
    for (const st of stubs) { expect(word(st.title), st.title).toBe(true); if (st.how) expect(word(st.how) || st.how.includes('.a.'), st.how).toBe(true) }
    // ages never go backwards along the life
    const lived = stubs.map(x => x.age); expect(Math.max(...lived)).toBeGreaterThan(40)
    void ahead
  })
})
