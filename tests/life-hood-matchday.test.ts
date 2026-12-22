import {describe, expect, it} from 'vitest'
import {FILM_KID, filmCues, filmFrame, filmLength, filmNightOf, type FilmWorld} from '@/lib/life/hood/film'
import {hoodWord} from '@/lib/life/hood/words'
import {LATE_AFTER, goalsOf, loadStep, RADIO_FROM, fixtureOf, goalDue, goalFlag, isLate, knewHow, onShift, ourGoals, radioTonight, toldBy, tonightOf, tvTonight, workTonight} from '@/lib/life/hood/matchday'
import {hoodLevel} from '@/lib/life/hood/level'
import {MISSIONS, missionById} from '@/lib/life/hood/story'
import {barrierSpot, endsInside, toHoodJob} from '@/lib/life/hood/story/job'
import {storyWord} from '@/lib/life/hood/story/words'
import {atBarrier, inStand, pitchCentre} from '@/lib/life/hood/places/stand'
import {inArea} from '@/lib/life/rush/level'
import type {ArchiveRef} from '@/lib/life/universal/types'

const night = (us: 'home' | 'away', h: number, a: number): ArchiveRef => ({factId: 'f', title: 'A 1-0 B', on: '1990-05-17', year: 1990, precision: 'day', hint: '', locale: 'en', sources: [], match: {home: 'A', away: 'B', homeGoals: h, awayGoals: a, us, result: 'won', note: null} as never})
const level = hoodLevel({id: 'x', skin: {strings: {}}, cast: {}, born: 1978} as never, 7), st = level.hood!.stand!
const at = barrierSpot(level)!
const W: FilmWorld = {hero: {x: at.x, z: at.z}, who: {x: at.x + 0.62, z: at.z}, toward: pitchCentre(st)}
const frames = (w: FilmWorld) => { const out = []; let shot = -1; for (let t = 0; t <= filmLength('the-goal') + 0.2; t += 1 / 30) { const f = filmFrame('the-goal', t, w, shot); shot = f.shot; out.push(f) } return out }

describe('LIFE · tonight, and whether a goal is due (lib/life/hood/matchday.ts)', () => {
  it('late and the kiosk\'s set: counted from the gold hour, only on a night with a goal of ours he has not lived; the card says how he knew', () => {
    const nights = {'the-end': night('home', 2, 0), nil: night('home', 0, 1), dull: night('home', 0, 0)}, o = {open: 'the-end', day: 6, clock: RADIO_FROM + LATE_AFTER, nights, flags: {}}
    expect(isLate(o)?.of).toBe('the-end'); expect(isLate({...o, clock: RADIO_FROM + LATE_AFTER - 1})).toBeNull()
    // a night we only conceded in is lived too (the goals against are events): nothing is late only on a night with no goal at all
    expect(isLate({...o, open: 'nil'})?.of).toBe('nil'); expect(isLate({...o, open: 'dull'})).toBeNull()
    expect(isLate({...o, flags: {[goalFlag('the-end')]: 'radio'}})).toBeNull()
    expect(tvTonight({...o, clock: RADIO_FROM, kicked: false})?.of).toBe('the-end'); expect(tvTonight({...o, clock: RADIO_FROM - 1, kicked: false})).toBeNull()
    expect(tvTonight({...o, kicked: true})).toBeNull(); expect(tvTonight({...o, day: 3, kicked: false})).toBeNull()
    for (const how of ['seen', 'heard', 'radio', 'told', 'late', 'tv'] as const) { expect(knewHow({[goalFlag('m')]: how}, 'm')).toBe(how); expect(hoodWord(`hood.knew.${how}`)).not.toBe(`hood.knew.${how}`) }
    expect(knewHow({}, 'm')).toBeNull(); expect(knewHow({[goalFlag('m')]: true}, 'm')).toBeNull()
    for (const k of ['hood.late.title', 'hood.late.sub', 'hood.tv.title', 'hood.tv.sub']) expect(hoodWord(k), k).not.toBe(k)
  })
  it('at work: only on a shift, on a matchday evening, with a goal of ours not yet lived; the sixth way', () => {
    const nights = {'the-end': night('home', 2, 0)}, o = {plan: 'kiosk-shift/behind-the-counter', open: 'the-end', day: 6, clock: RADIO_FROM + 10, nights, flags: {}}
    expect(onShift('the-week/x')).toBe(true); expect(onShift('the-wall/listen')).toBe(false); expect(onShift(null)).toBe(false)
    expect(workTonight(o)?.of).toBe('the-end'); expect(workTonight({...o, plan: 'the-wall/listen'})).toBeNull(); expect(workTonight({...o, plan: null})).toBeNull()
    expect(workTonight({...o, clock: 9 * 60})).toBeNull(); expect(workTonight({...o, day: 2})).toBeNull(); expect(workTonight({...o, flags: {[goalFlag('the-end')]: 'radio'}})?.of).toBe('the-end')   // the match is on all evening: the counter keeps telling it
    expect(knewHow({[goalFlag('m')]: 'work'}, 'm')).toBe('work')
    for (const k of ['hood.work.title', 'hood.work.sub', 'hood.knew.work']) expect(hoodWord(k), k).not.toBe(k)
  })
  it('from a friend: the newest night he lived and never saw, heard or caught is told him once, with the row\'s own scoreline', () => {
    const nights = {old: night('home', 3, 1), last: night('away', 1, 2), nil: night('home', 0, 0)}
    expect(toldBy({done: ['old', 'personal', 'last'], nights, flags: {}})).toMatchObject({of: 'last', result: 'A 1–2 B'})
    for (const how of ['seen', 'heard', 'radio', 'told']) expect(toldBy({done: ['old', 'last'], nights, flags: {[goalFlag('last')]: how}})).toBeNull()
    // an old night is not news even if he missed it; a night with no goal of ours has nothing to tell; a personal chapter is skipped
    expect(toldBy({done: ['last', 'nil'], nights, flags: {}})).toBeNull()
    expect(toldBy({done: ['old', 'personal'], nights, flags: {}})?.of).toBe('old')
    expect(toldBy({done: [], nights, flags: {}})).toBeNull()
    for (const k of ['hood.told.title', 'hood.told.sub']) expect(hoodWord(k), k).not.toBe(k)
  })
  it('the radio at home carries the night only on a matchday evening, and a goal heard there is lived', () => {
    const nights = {'the-end': night('home', 2, 0), 'nil': night('home', 0, 1), dull: night('home', 0, 0)}
    const o = {open: 'the-end', day: 6, clock: RADIO_FROM + 30, nights, flags: {}}
    expect(radioTonight(o).kind).toBe('goal')
    expect(radioTonight({...o, clock: 10 * 60}).kind).toBe('off')
    expect(radioTonight({...o, day: 2}).kind).toBe('off')
    expect(radioTonight({...o, open: 'personal'}).kind).toBe('off')
    expect(radioTonight({...o, open: 'nil'}).kind).toBe('goal')   // a night with a goal against is lived too
    expect(radioTonight({...o, open: 'dull'}).kind).toBe('on')
    expect(radioTonight({...o, flags: {[goalFlag('the-end')]: 'radio'}}).kind).toBe('on')
    expect(goalDue({...o, flags: {[goalFlag('the-end')]: 'radio'}})).toBeNull()
    expect(fixtureOf(nights['the-end'])).toBe('A v B')
    expect(fixtureOf({...nights['the-end'], match: undefined})).toBeNull()
    for (const k of ['hood.home.radio.on', 'hood.home.radio.goal', 'hood.home.radio.goal.sub']) expect(hoodWord(k), k).not.toBe(k)
  })
  it('reads tonight only on a matchday and only for a chapter the archive dates', () => {
    const nights = {'the-end': night('home', 2, 0)}
    expect(tonightOf({open: 'the-end', day: 6, nights})?.of).toBe('the-end')
    expect(tonightOf({open: 'the-end', day: 3, nights})).toBeNull()
    expect(tonightOf({open: 'the-wall', day: 6, nights})).toBeNull()
    expect(tonightOf({open: null, day: 6, nights})).toBeNull()
  })
  it('counts the club\'s own goals from the recorded score, home or away, and none when the score was not read', () => {
    expect(ourGoals(night('home', 2, 1))).toBe(2); expect(ourGoals(night('away', 2, 1))).toBe(1); expect(ourGoals(night('away', 3, 0))).toBe(0)
    expect(ourGoals({...night('home', 2, 0), match: undefined})).toBe(0); expect(ourGoals(null)).toBe(0)
  })
  it('owes a goal once: on a night the club scored, until it has been seen or heard', () => {
    const nights = {'the-end': night('home', 1, 0), 'the-road': night('away', 2, 0)}
    expect(goalDue({open: 'the-end', day: 6, nights, flags: {}})?.of).toBe('the-end')
    expect(goalDue({open: 'the-end', day: 6, nights, flags: {[goalFlag('the-end')]: 'heard'}})).toBeNull()
    expect(goalDue({open: 'the-road', day: 6, nights, flags: {}})?.of).toBe('the-road')   // nil for us, two against: still a night to live, goal by goal
    expect(goalsOf(night('home', 0, 0))).toBe(0); expect(goalDue({open: 'z', day: 6, nights: {z: night('home', 0, 0)}, flags: {}})).toBeNull()
  })
})

describe('LIFE · the goal, the same picture at three ages (film.ts → the-goal)', () => {
  const cases: [string, FilmWorld, string][] = [['a child', {...W, small: true}, 'film.the-goal.small'], ['a man', W, 'film.the-goal.man'], ['a father', {...W, kid: true}, 'film.the-goal.kid'], ['a man whose dad is by the radio', {...W, listening: true}, 'film.the-goal.radio'], ['a father, upright phone', {...W, kid: true, listening: true, tall: true}, 'film.the-goal.kid']]
  it('is short, has a roar, and says one line for who he is tonight', () => {
    expect(filmLength('the-goal')).toBeGreaterThan(9); expect(filmLength('the-goal')).toBeLessThan(14)
    expect(filmCues('the-goal').some(c => c.cue === 'roar')).toBe(true)
    expect(filmNightOf('the-goal')).toBeNull(); expect(filmNightOf('kick-off')).toBeNull(); expect(filmNightOf('with-dad')).toBe('the-way-in'); expect(filmNightOf('their-first')).toBe('their-first')
    for (const [name, w, line] of cases) { const caps = [...new Set(frames(w).map(f => f.caption).filter(Boolean))] as string[]
      expect(caps, name).toContain(line); expect(caps.length, name).toBeLessThanOrEqual(3)
      for (const c of caps) { expect(hoodWord(c), c).not.toBe(c); expect(hoodWord(c).length, c).toBeLessThan(60) } }
  })
  it('casts who is really beside him: Dad until he stays home, the child once there is one', () => {
    for (const [name, w] of cases) for (const f of frames(w)) {
      expect(f.cast.some(c => c.who === 'dad'), name).toBe(!w.listening)
      expect(f.cast.some(c => c.who === FILM_KID), name).toBe(!!w.kid)
    }
  })
  it('every frame is drawable from the barrier: a lens off the floor, never in a head, people on the walkway', () => {
    for (const [name, w] of cases) for (const f of frames(w)) {
      const nums = [...Object.values(f.cam), f.hero.x, f.hero.z, f.hero.face, ...f.cast.flatMap(c => [c.x, c.z, c.face])]
      expect(nums.every(Number.isFinite), `${name} shot ${f.shot}`).toBe(true)
      expect(f.cam.y, name).toBeGreaterThan(0.9); expect(f.cam.fov).toBeGreaterThan(30); expect(f.cam.fov).toBeLessThanOrEqual(60)
      for (const c of [f.hero, ...f.cast]) expect(Math.hypot(f.cam.x - c.x, f.cam.z - c.z), `${name} shot ${f.shot} lens on a body`).toBeGreaterThan(0.25)
      for (const c of f.cast) expect(inStand(st, c.x, c.z), `${name} ${c.who}`).toBe(true)
    }
  })
})

describe('LIFE · a matchday chapter ends inside the ground (story/job.ts → endsInside)', () => {
  it('moves the last step to the barrier for the chapters that go to the match, and for no other', () => {
    const inside = MISSIONS.filter(m => endsInside(level, m)).map(m => m.id)
    // (a big night is the whole day, to the whistle: rule life-matchday-day C, so no-ticket and the title night end inside too)
    expect(inside).toEqual(expect.arrayContaining(['lead-the-way', 'the-end', 'the-new-gate', 'the-way-in', 'the-same-step', 'their-first', 'no-ticket', 'nobody-went-home']))
    // the gate's own films stay at the gate; the coach door stays a coach door; a chapter that ends on a person stays with the person
    // (the three gate films play AT the gate and the night is then lived in the stand: arrival.ts → WALK_IN_AT_GATE)
    for (const id of ['too-dear', 'her-seat', 'six-short']) expect(inside, id).not.toContain(id)
    for (const id of inside) { const m = missionById(id)!
      // (a way that stays away from the ground is not held at the barrier: no-ticket's radio, on the kiosk's crate)
      for (const a of m.approaches) { if (!endsInside(level, m, a.id)) { expect(a.stays, `${id}/${a.id}`).toBe(true); expect(toHoodJob(level, m, a.id).steps.some(s => s.key === 'story.o.reach.barrier'), `${id}/${a.id}`).toBe(false); continue }
        const plan = toHoodJob(level, m, a.id), last = plan.steps[plan.steps.length - 1]!
        expect(last.kind, id).toBe('reach'); expect(atBarrier(st, last.x, last.z), id).toBe(true); expect(inArea(level, last.x, last.z), id).toBe(true)
        expect(last.key).toBe('story.o.reach.barrier'); expect(storyWord(last.key)).not.toBe(last.key)
        // every earlier step is where it was: in the street
        for (const s of plan.steps.slice(0, -1)) expect(inStand(st, s.x, s.z), `${id}/${a.id}`).toBe(false) } }
  })
  it('leaves every chapter at the gate when the ground has no inside', () => {
    const flat = {...level, hood: {...level.hood!, stand: undefined}}
    expect(MISSIONS.some(m => endsInside(flat, m))).toBe(false)
  })
})

describe('LIFE · the first shirt is a thing in the picture (film.ts → first-shirt)', () => {
  it('is held out by the man, then held up against the boy, and is gone from the hands once it is on him', () => {
    const w: FilmWorld = {hero: {x: 4, z: -10}, who: {x: 5.2, z: -10.6}, toward: {x: 0, z: -60}}
    let shot = -1; const seen: Record<number, boolean[]> = {}
    for (let t = 0; t < filmLength('first-shirt'); t += 1 / 20) { const f = filmFrame('first-shirt', t, w, shot); shot = f.shot; (seen[f.shot] ??= []).push(!!f.prop)
      if (f.prop) { expect(f.prop.kind).toBe('shirt'); expect(f.prop.y).toBeGreaterThan(0.7); expect(f.prop.y).toBeLessThan(1.3)
        // between the two of them, never behind either
        const d = Math.hypot(w.who.x - w.hero.x, w.who.z - w.hero.z); expect(Math.hypot(f.prop.x - f.hero.x, f.prop.z - f.hero.z)).toBeLessThan(d + 0.05); expect(Math.hypot(f.prop.x - w.who.x, f.prop.z - w.who.z)).toBeLessThan(d + 0.05) } }
    expect(seen[0]!.every(Boolean)).toBe(true); expect(seen[1]!.every(Boolean)).toBe(true); expect(seen[2]!.some(Boolean)).toBe(false); expect(seen[3]!.some(Boolean)).toBe(false)
    expect(filmLength('first-shirt')).toBeLessThan(20)
  })
})

describe('LIFE · the scarf is filmed, not said (film.ts → the-scarf)', () => {
  it('plays after the chapter that gives it, is not round his neck when it starts and is when it ends, and can be lived again from the cupboard', async () => {
    const {filmAfter, FILM_OF_KEEP, filmWith} = await import('@/lib/life/hood/film')
    expect(filmAfter('first-noise')).toBe('the-scarf'); expect(FILM_OF_KEEP.scarf).toBe('the-scarf'); expect(filmWith('the-scarf')).toBe('dad')
    const w: FilmWorld = {hero: {x: 4, z: -10}, who: {x: 5.2, z: -10.6}, toward: {x: 0, z: -60}}
    const first = filmFrame('the-scarf', 0.1, w, -1), last = filmFrame('the-scarf', filmLength('the-scarf') - 0.1, w, 2)
    expect(first.scarf).toBe(false); expect(last.scarf).toBe(true); expect(first.cam.near).toBeLessThan(0.5)
    expect(filmLength('the-scarf')).toBeGreaterThan(8); expect(filmLength('the-scarf')).toBeLessThan(14)
    for (const k of ['film.the-scarf.1', 'film.the-scarf.2']) expect(hoodWord(k)).not.toBe(k)
  })
})

describe('LIFE · a save loaded mid-match never comes back held (matchday.ts → loadStep)', () => {
  it('puts a done or last-step chapter back AT its last step, the barrier, and keeps the clamp for every other step', () => {
    expect(loadStep(99, 4, 3)).toBe(6)      // the job was done: the step is past the end
    expect(loadStep(6, 4, 3)).toBe(6)       // standing at the barrier
    expect(loadStep(5, 4, 3)).toBe(5); expect(loadStep(0, 4, 3)).toBe(4)
  })
})
