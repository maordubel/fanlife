import {describe, expect, it} from 'vitest'
import {CINE_AGE, CINE_AFTER, CINE_IDS, FIRST_AT_THE_GROUND, cineFilm, cineWords} from '@/lib/life/hood/cine/films'
import {actorsAt} from '@/lib/life/hood/cine/timeline'
import {missionById} from '@/lib/life/hood/story/director'
import {LIFE_MISSIONS} from '@/lib/life/hood/story/stages'
import {FILM_IDS, filmWords} from '@/lib/life/hood/film'
import {HOOD_WORDS} from '@/lib/life/hood/words'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {e3} from '@/lib/life/universal/season/e3'

/** a line that says the first time at the ground is happening now (his, the family's) */
const CLAIM = /\b(?:the|your|my|our|his) first (?:time|match|night)\b|\bfirst time (?:in|inside|at|here)\b|“first time\?”/i
const ALL: Record<string, string> = {...HOOD_WORDS, ...STORY_WORDS}
const wordsOf = (id: string) => Object.entries(ALL).filter(([k]) => k.split('.').includes(id) || k.endsWith(`.${id}`)).map(([k, v]) => [k, v] as const)

describe('LIFE · one first time at the ground (owner, 8.12.2026)', () => {
  it('is first-noise\'s night at six, filmed whole by the first match, on Dad\'s shoulders', () => {
    expect(missionById(FIRST_AT_THE_GROUND.mission)!.age).toBe(FIRST_AT_THE_GROUND.age)
    expect(CINE_AGE[FIRST_AT_THE_GROUND.film]).toBe(FIRST_AT_THE_GROUND.age)
    expect(CINE_AFTER[FIRST_AT_THE_GROUND.film]).toBe(FIRST_AT_THE_GROUND.mission)
    const f = cineFilm(FIRST_AT_THE_GROUND.film, {night: null, club: 'x', year: 1990, scarf: true})
    const sh = f.shots.find(s => s.beat === 'shoulders')!
    expect(actorsAt(sh, 0.5, null).find(a => a.id === 'hero')!.on).toBe('dad')
  })

  it('no other chapter that takes him to the ground, and no other film, claims a first time', () => {
    const ground = LIFE_MISSIONS.filter(m => m.kind === 'main' && m.id !== FIRST_AT_THE_GROUND.mission && m.age < 12 && (m.place === 'ground' || m.day === 'matchday'))
    expect(ground.map(m => m.id)).toContain('the-way-in')
    for (const m of ground) for (const [k, v] of wordsOf(m.id)) expect(v, k).not.toMatch(CLAIM)
    for (const id of FILM_IDS) if (id !== 'on-the-shoulders' && id !== 'cold-open') for (const k of filmWords(id)) expect(ALL[k] ?? k, `${id} ${k}`).not.toMatch(CLAIM)
    for (const id of CINE_IDS) if (id !== FIRST_AT_THE_GROUND.film && id !== FIRST_AT_THE_GROUND.hook) for (const k of cineWords(cineFilm(id, {night: null, club: 'x', year: 1990, scarf: true}))) expect(ALL[k], `${id} ${k}`).not.toMatch(CLAIM)
    // the eight-year-old's episode is his own ticket now, in every line the hood plays of it
    expect(JSON.stringify(e3(null, 8))).not.toMatch(CLAIM)
    expect(ALL['story.m.the-way-in.title']).toBe('His Own Ticket')
  })
})
