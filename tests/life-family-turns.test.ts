import {describe, expect, it} from 'vitest'
import {answersTo} from '@/lib/life/hood/answers'
import {ECHO_ROWS} from '@/lib/life/hood/echo-rows'
import {MOMENTS, momentEffect} from '@/lib/life/hood/story/moments'
import {END_ROWS} from '@/lib/life/hood/end-rows'
import {echoFilm, echoReply, endFilmOf, endOf, endSays, isEcho, isEnd, momentFilm, momentReply} from '@/lib/life/hood/family-turns'
import {byOf} from '@/lib/life/hood/story/givers'
import {QUIET, WON} from '@/lib/life/hood/triumph'
import {FAMILY} from '@/lib/life/hood/family-rows'
import {saysOf} from '@/lib/life/hood/family-says'
import {filmFrame, filmLength, filmWith, turnHeld, type FilmFrame, type FilmWorld} from '@/lib/life/hood/film'
import {missionById} from '@/lib/life/hood/story'
import {ECHO} from '@/lib/life/hood/story/match-data'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {TURN_FILMS, TURN_SHOTS} from '@/lib/life/hood/turns'

const world = (tall: number): FilmWorld => ({hero: {x: 0, z: 0}, who: {x: 0, z: 3}, toward: {x: 10, z: 0}, small: tall < 1.5, tall: true, won: {thing: null, up: false, mood: 'warm', pals: 0, first: null, line: '', v: 0, tall}})
const gap = (a: {x: number; z: number}, b: {x: number; z: number}) => Math.hypot(a.x - b.x, a.z - b.z)

/** rule life-turns-by-family */
describe('LIFE · turns filmed from a row (family-rows.ts)', () => {
  it('a row is a mission’s own turn, and has an act for each of its answers and no other', () => {
    for (const [m, row] of Object.entries(FAMILY)) { const c = missionById(m)?.complication; expect(c, m).toBeTruthy(); expect(Object.keys(row.replies).sort(), m).toEqual(c!.choices.map(q => q.id).sort()); expect(TURN_FILMS[m], m).toBe(`turn-f-${m}`) }
    expect(Object.keys(FAMILY).length).toBeGreaterThan(280)
  })
  it('whatever is said of a match in the days after it is seen, by the one who says it, and so is what he answers', () => {
    expect(Object.keys(ECHO_ROWS).sort()).toEqual(ECHO.map(r => r.id).sort())
    for (const r of ECHO) { const id = echoFilm(r.id)!; expect(isEcho(id), r.id).toBe(true); expect(filmWith(id), r.id).toBe(r.who); expect(TURN_SHOTS[id].shots.every(s => s.caption === `story.match.echo.${r.id}.say`), r.id).toBe(true)
      for (const x of ['a', 'b'] as const) { const f = echoReply(`hood:match:${r.id}:${x}`)!; expect(answersTo(id), r.id).toContain(f); const c = filmFrame(f, 0.5, world(1.5), 0).caption; expect(c).toBe(`story.match.echo.${r.id}.r${x}`); expect(STORY_WORDS[c as keyof typeof STORY_WORDS], c!).toBeTruthy() } }
    expect(echoReply('hood:match:half:believe')).toBeNull(); expect(isEcho('turn-f-the-news')).toBe(false)
  })
  it('the small thing he does with his own hands at the last line is seen being done, over the line he is asked with', () => {
    for (const m of MOMENTS) { const id = momentFilm(m.mission)!; expect(id, m.mission).toBeTruthy(); expect(TURN_SHOTS[id].shots.every(s => s.caption === `story.moment.${m.mission}.ask`), m.mission).toBe(true); expect([...answersTo(id)].sort()).toEqual(m.ids.map(x => `${id}/${x}`).sort())
      for (const x of m.ids) { const f = momentReply(momentEffect(m.mission, x))!, c = filmFrame(f, 0.5, world(1.16), 0).caption; expect(c).toBe(`story.moment.${m.mission}.${x}.say`); expect(STORY_WORDS[c as keyof typeof STORY_WORDS], c!).toBeTruthy() } }
    // the radio really comes to his father's ear, and Dad is down on a knee for it
    const e = filmFrame(momentReply('story:moment:first-noise:radio')!, 2.4, world(1.16), 0), dad = e.cast.find(q => q.who === 'dad')!
    expect(dad.pose.kneel).toBe(1); expect(Math.hypot(e.thing!.at!.x - dad.x, e.thing!.at!.z - dad.z)).toBeLessThan(0.25); expect(e.thing!.at!.y).toBeGreaterThan(0.9)
    expect(momentReply('story:answer:run')).toBeNull(); expect(momentFilm('the-wall')).toBeNull()
  })
  it('a mission ends on a picture of what came of it: the one who asked says his last words in it himself (rule life-the-end-is-seen)', () => {
    for (const m of Object.keys(END_ROWS)) { const id = endFilmOf(m)!, mission = missionById(m)!, row = END_ROWS[m]!, words = STORY_WORDS as Record<string, string>
      expect(mission, m).toBeTruthy(); expect(isEnd(id), m).toBe(true); expect(endOf(id), m).toBe(m); expect(words[`story.m.${m}.aftermath`], m).toBeTruthy()
      // he who says the last words is he who asked; what is somebody else's picture says only what is told
      if (endSays(m)) { expect(row.who, m).toBe(byOf(mission).replace('rachel', 'mum')); expect(words[`story.m.${m}.done`], m).toMatch(/^“/) }
      // the first of its kind is put on him in a film of its own; nobody laughs over what it cost
      expect(WON[m]?.got, m).toBeUndefined(); if (QUIET.has(m)) { expect(row.mood?.[1], m).not.toBe('laugh'); expect(row.his?.[1], m).not.toBe('laugh') }
      expect(filmLength(id), m).toBeGreaterThan(5); expect(answersTo(id), m).toEqual([]) }
    expect(Object.keys(END_ROWS).length).toBeGreaterThan(70); expect(isEnd('turn-f-the-news')).toBe(false)
  })
  it('no lens goes through anybody, nobody stands in anybody, and no hand or thing jumps', () => {
    const out: string[] = []
    for (const id of [...Object.keys(FAMILY).map(m => TURN_FILMS[m]!), ...ECHO.map(r => echoFilm(r.id)!), ...MOMENTS.map(m => momentFilm(m.mission)!), ...Object.keys(END_ROWS).map(m => endFilmOf(m)!)]) for (const tall of [1.16, 1.78]) { const w = world(tall)
      for (const f0 of [id, ...answersTo(id)]) { let was: FilmFrame | null = f0 === id ? null : turnHeld(id, w)
        for (let t = 0; t < filmLength(f0); t += 1 / 24) { const f = filmFrame(f0, t, w, t ? 0 : -1), all = [f.hero, ...f.cast], at = `${f0} ${tall} ${t.toFixed(2)}`
          if (all.some(b => gap(b, f.cam) < 0.36)) out.push(`${at} lens`)
          if (all.some((b, i) => all.some((q, j) => j > i && gap(b, q) < 0.41))) out.push(`${at} two in one place`)
          if (was?.thing?.at && f.thing?.at && was.thing.id === f.thing.id && Math.hypot(was.thing.at.x - f.thing.at.x, was.thing.at.y - f.thing.at.y, was.thing.at.z - f.thing.at.z) > 0.32) out.push(`${at} thing`)
          for (const h of ['handR', 'handL'] as const) { const a = was?.hero.pose[h], b = f.hero.pose[h]; if (a && b && Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) > 0.36) out.push(`${at} ${h}`) }
          was = f } } }
    expect(out.slice(0, 12)).toEqual([])
  }, 60000)
  it('what is quoted in a turn’s line is said, the rest is told, and no word of it is lost but a bare tag', () => {
    expect(saysOf('“It’s only a game,” he says. He has never said that before.', 'neighbour').map(b => b.who)).toEqual(['neighbour', 'n', 'n'])
    expect(saysOf('Training’s over. An empty stand. Dad stays.', 'dad').every(b => b.who === 'n')).toBe(true)
    expect(saysOf('הקול אומר “יו״ר”. אתה נעצר במקום.', 'w').map(b => b.who)).toEqual(['n', 'n'])
    expect(saysOf('“Was this yours first?” Dad: “Mine, actually.”', 'child').map(b => b.who)).toEqual(['child', 'dad'])
    expect(saysOf('“אפשר ללכת הביתה עכשיו?” הבטחת שאפשר.', 'w').map(b => b.who)).toEqual(['w', 'n'])
    expect(saysOf('Σε τραβάει από το μανίκι. «Πάμε σπίτι τώρα;»', 'w').map(b => b.who)).toEqual(['n', 'w'])
    expect(saysOf('“עוד משהו?” הוא שואל.', 'kiosk').map(b => b.who)).toEqual(['kiosk'])
    expect(saysOf('«Μείνε», λέει. Και κλείνει το ρολό του μαγαζιού.', 'kiosk').map(b => b.who)).toEqual(['kiosk', 'n', 'n'])
  })
})
