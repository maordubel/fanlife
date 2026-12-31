/**
 * LIFE · the adult paths (master catalog parts II–IV, the shooting script's rows AGENT … TURN and the R-* routes), played
 * in the hood's loop (rules life-story-watch, life-missed-it-and-retry):
 *   · every career (27), identity (26) and route (9) is mapped, with an entry, a defining moment and an exit or turn;
 *   · every scene of the rows is a mission: a giver, two open ways, a turn, a last step, words, a fail kind, no date,
 *     score, club or real name; Dad gives nothing after the empty seat;
 *   · earlier choices open them, and seeded lives reach every one of them and still walk on to the end of the life;
 *   · the acts of `acts/paths.ts`: the real verb, the tap way, determinism, words, no colour literal.
 */
import {isLead} from '@/lib/life/hood/story/heist'
import {isOfAYear, isStation} from '@/lib/life/hood/story/order'
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import '@/lib/life/hood/acts/acts'
import {actDone, actInput, actResult, actStep, actTap, actWords, actMeter, actEffects, newAct, type ActState, type Pt} from '@/lib/life/hood/acts/acts'
import {PATH_ACTS, blocked, framed, type Exposure, type Mosaic, type Route, type Steps, type Counter, type Witness, type Desk, type Column, type Pull} from '@/lib/life/hood/acts/paths'
import {extraDef} from '@/lib/life/hood/acts/registry'
import {PATHS, PATH_SCENES, PATH_MISSIONS, pathByCode, pathOpen, pathProgress, pathRank, pathsOf, coveringToday, pathActs, pathActAfterSay, openFlag} from '@/lib/life/hood/story/script/paths'
import {PATH_WORDS} from '@/lib/life/hood/story/script/words-paths'
import {BIOS, SCRIPT_MISSIONS, actAfterSay, type ActId} from '@/lib/life/hood/story/script'
import {ACTS} from '@/lib/life/hood/story/script/types'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {FIRST_DAY} from '@/lib/life/hood/story/first-day'
import {accept, applyEffects, endDay, isFinished, MISSIONS, missionById, newLife, nextMissions, resolve, SPINE} from '@/lib/life/hood/story/director'
import {withTrack} from '@/lib/life/hood/story/tracks'
import {failOf} from '@/lib/life/hood/story/miss'
import {LAST as ENDING} from '@/lib/life/hood/story/ending'
import {CAST_WHO} from '@/lib/life/hood/cast'
import {QUESTS} from '@/lib/life/hood/story/tracks'
import type {Effect, Mission, StoryState} from '@/lib/life/hood/story/types'

const PERSONS = ['dad', 'mate', 'kiosk', 'neighbour'], PLACES = ['home', 'kiosk', 'corner', 'school', 'pitch', 'ground']
const BANNED = /hapoel|maccabi|beitar|ussishkin|bloomfield|tel aviv|israel|jerusalem|shekel|uefa|nike|pogi|kobi|rachel|ofir|amit|keren|\befi\b|soko|lina|inbal|olympiacos|panathinaikos|celtic|petah/i
const byId = new Map(PATH_MISSIONS.map(m => [m.id, m]))

/** the checklist's rows of this group (docs/life/asset-scene-checklist.md), every scene id under them */
const ROWS: Record<string, number> = {KIT: 4, TRAIN: 4, HALL: 6, DISPLAY: 5, LOYAL: 3, PLAYER: 3, PRESS: 2, BADGE: 3, HOME: 10, AWAY: 4, CIVIC: 2, RETURN: 2, NIGHT: 1, CUP: 3, DRAW: 2, CROWD: 3, BUS: 6, STREET: 7, INTL: 3, AGENT: 3, SPONSOR: 2, LIFE: 4, TURN: 2}
const ROUTE_SCENES: Record<string, string[]> = {'R-REG': ['S1', 'S2', 'S3', 'S4'], 'R-TER': ['S1', 'S2', 'S5', 'S3', 'S4'], 'R-WAY': ['S1', 'S2', 'S3', 'S4'], 'R-CREATE': ['S1', 'S2', 'S3', 'S4'], 'R-STORY': ['S1', 'S2', 'S3', 'S4'], 'R-COMM': ['S1', 'S2', 'S3', 'S4'], 'R-ABROAD': ['S1', 'S2', 'S3', 'S4'], 'R-DIST': ['S1', 'S2', 'S3', 'S4'], 'R-OWNER': ['S1', 'S2', 'S3', 'S4']}

describe('the paths: the catalog, mapped', () => {
  it('maps every career, identity and route, each with an entry, a defining moment and an exit, on real scenes', () => {
    const codes = PATHS.map(p => p.code)
    for (let i = 1; i <= 27; i++) expect(codes, `JOB${i}`).toContain(`JOB${String(i).padStart(2, '0')}`)
    for (let i = 1; i <= 26; i++) expect(codes, `T${i}`).toContain(`T${String(i).padStart(2, '0')}`)
    for (const r of Object.keys(ROUTE_SCENES)) expect(codes).toContain(r)
    expect(new Set(codes).size).toBe(codes.length)
    for (const p of PATHS) {
      expect(p.stages.length, p.code).toBeGreaterThanOrEqual(p.kind === 'route' && !p.code.startsWith('R-') ? 2 : 3)
      for (const st of p.stages) expect(byId.has(st), `${p.code} ${st}`).toBe(true)
      expect(p.code in Object.fromEntries(Object.keys(PATH_WORDS).filter(k => k.startsWith('story.path.')).map(k => [k.slice(11), 1])), p.code).toBe(true)
    }
  })

  it('plays every scene of the rows and every route scene as the screenplay lists them (R-TER: S5 before S3)', () => {
    const scenes = PATH_SCENES.flatMap(s => s.scenes)
    for (const [row, n] of Object.entries(ROWS)) for (let i = 1; i <= n; i++) expect(scenes, `${row}.0${i}`).toContain(`${row}.${String(i).padStart(2, '0')}`)
    for (const [r, ss] of Object.entries(ROUTE_SCENES)) expect(pathByCode(r)!.stages.map(id => PATH_SCENES.find(s => s.id === id)!.scenes[0])).toEqual(ss.map(s => `${r}-${s}`))
  })

  it('opens on earlier choices: every code the biographies open is a path here, and every path has a way in', () => {
    for (const b of BIOS) for (const code of b.opens) expect(pathByCode(code), `${b.id} opens ${code}`).not.toBeNull()
    const opened = new Set(SCRIPT_MISSIONS.flatMap(m => [...m.aftermath, ...m.approaches.flatMap(a => a.effects), ...(m.complication?.choices ?? []).flatMap(c => c.effects), ...(m.close?.choices ?? []).flatMap(c => c.effects)])
      .flatMap(e => ('flag' in e && e.flag.startsWith('path:open:') ? [e.flag.slice(10)] : [])))
    for (const b of BIOS) for (const c of b.opens) opened.add(c)
    for (const p of PATHS) {
      const first = PATH_SCENES.find(s => s.id === p.stages[0])!
      // opened by a biography or a scene, or its first scene opens on what came before (an earlier scene, a choice, a route fork)
      expect(opened.has(p.code) || !!first.open?.length || !!first.after || p.code === 'R-REG', p.code).toBe(true)
    }
    // nothing is open to a six-year-old but what every life has; a path's later stages wait for the one before
    expect(nextMissions(newLife()).some(o => byId.has(o.mission.id))).toBe(false)
    expect(pathOpen(newLife(), 'JOB18')).toBe(false)
    expect(pathOpen({flags: {[openFlag('JOB18')]: true}}, 'JOB18')).toBe(true)
    expect(pathOpen({flags: {'bio:opens:JOB18': true}}, 'JOB18')).toBe(true)
  })
})

describe('the paths: every scene is a mission of the loop', () => {
  for (const p of PATH_SCENES) it(`${p.id} (${p.scenes.join(' ')}): a giver, two open ways, a turn, one last step, a fail kind`, () => {
    const m = missionById(p.id)!
    expect(m).toBeTruthy(); expect(m.kind).toBe('side')
    expect(SPINE.flat()).not.toContain(m.id)
    expect(CAST_WHO).toContain(p.giver[0]); expect(PERSONS).toContain(m.giver)
    expect(m.approaches.filter(a => !a.needs).length).toBeGreaterThanOrEqual(2)
    expect(m.approaches.length).toBeLessThanOrEqual(4)
    expect(m.complication!.choices.length).toBeGreaterThanOrEqual(2)
    for (const a of m.approaches) for (const st of [...a.steps, m.converge]) { if (st.do === 'talk') expect(PERSONS).toContain(st.who); else expect(PLACES).toContain(st.at) }
    for (const v of p.verbs) expect(QUESTS).toContain(v)
    expect(['slow', 'fast']).toContain(p.mood)
    const f = failOf(m)
    expect(['missed-moment', 'soft', 'none']).toContain(f.kind)
    if (f.kind === 'missed-moment') { expect(m.place).toBe('ground'); expect(m.day).toBe('matchday') }
    // an age window: closed by a chapter of the spine, so a boyhood scene is never offered to a grown man
    expect(m.needs!.not!.some(n => n.startsWith('story:done:'))).toBe(true)
    // Dad lives to the last away day (rule life-dad-lives): nothing waits for him to be gone
    expect([...(m.needs!.has ?? []), ...(m.needs!.not ?? []), ...(m.needs!.any ?? [])].some(f => /empty-seat|dad-steps/.test(f))).toBe(false)
  })

  it('words for every key, short, with no year, score, digit, club or real name', () => {
    const missing: string[] = []
    for (const m of PATH_MISSIONS) {
      const k = `story.m.${m.id}`
      const keys = ['title', 'offer', 'again', 'done', 'aftermath', 'c'].map(x => `${k}.${x}`).concat(m.approaches.map(a => `${k}.a.${a.id}`), m.complication!.choices.map(c => `${k}.c.${c.id}`),
        [...m.approaches.flatMap(a => a.steps), m.converge].flatMap(s => (s.do === 'talk' ? [s.say] : [])),
        [...m.aftermath, ...m.complication!.choices.flatMap(c => c.effects)].flatMap(e => ('keep' in e ? [`story.keep.${e.keep}`] : 'flag' in e && /^promise:/.test(e.flag) ? [`story.promise.${e.flag.slice(8)}`] : 'flag' in e && /^owner:/.test(e.flag) ? [`story.keep.${e.flag.slice(6)}`] : [])))
      const f = failOf(m); if (f.kind !== 'none') keys.push(f.words, f.hint!)
      for (const x of keys) if (!(x in STORY_WORDS)) missing.push(x)
    }
    expect(missing).toEqual([])
    for (const [k, v] of Object.entries(PATH_WORDS)) {
      expect(v, k).not.toMatch(/\d/); expect(v, k).not.toMatch(BANNED); expect(v, k).not.toMatch(/[֐-׿Ͱ-Ͽ]/); expect(v.length, k).toBeLessThanOrEqual(170)
      expect(STORY_WORDS[k], k).toBe(v)
    }
    for (const m of PATH_MISSIONS) { expect(m.id).not.toMatch(BANNED); expect(JSON.stringify(m), m.id).not.toMatch(/\b(19|20)\d\d\b/) }
  })

  it('a line that opens an act opens one the game has (the paths\' own, or a registered one once it lands)', () => {
    for (const [line, act] of pathActs()) {
      expect(line in STORY_WORDS, line).toBe(true)
      // the first seven (radio-dial, first-touch …) live in the script's own list, the rest are registered: both open from a line
      if (extraDef(act) || (ACTS as readonly string[]).includes(act)) expect(actAfterSay(line)).toBe(act)
      else expect(pathActAfterSay(line), `${line} → ${act}`).toBeNull()
    }
    for (const id of PATH_ACTS) expect([...pathActs().values()], id).toContain(id)
  })
})

/* ---- seeded lives: the director's own semantics; a life leans toward one path by its earlier choices ---- */
const rng = (seed: number) => { let r = seed >>> 0 || 1; return () => { r = (Math.imul(r, 1103515245) + 12345) >>> 0; return (r >>> 8) / 16777216 } }
const effectsOf = (m: Mission): Effect[] => [...m.aftermath, ...m.approaches.flatMap(a => a.effects), ...(m.complication?.choices ?? []).flatMap(c => c.effects), ...(m.close?.choices ?? []).flatMap(c => c.effects)]
/** the scenes a target needs lived: the target scenes, the scenes they follow, and a scene for each opener only a scene sets */
const setters = (f: string) => PATH_SCENES.find(p => PATH_MISSIONS.find(m => m.id === p.id)!.complication!.choices.some(c => c.effects.some(e => 'flag' in e && e.flag === f)) || p.aftermath.some(e => 'flag' in e && e.flag === f))?.id
function needed(ids: readonly string[]): Set<string> {
  const out = new Set<string>(), todo = [...ids]
  while (todo.length) {
    const id = todo.pop()!; if (out.has(id)) continue
    const sc = PATH_SCENES.find(x => x.id === id); if (!sc) continue
    out.add(id)
    if (sc.after) todo.push(sc.after)
    for (const f of sc.has ?? []) { const d = f.match(/^story:done:(.+)$/)?.[1]; const x = d ?? (f.startsWith('script:') ? setters(f) : undefined); if (x) todo.push(x) }
    const open = sc.open ?? []
    // a way in that the early life gives (a lean, a lived biography that opens it, a route fork, a chapter's answer) is left to the lean
    const early = (f: string) => /^(bio:lean:|bio:[a-z]+$|story:route:|story:mate-drifted|track:|script:(OPEN|F\d\d):)/.test(f) || (f.startsWith('bio:opens:') && BIOS.some(b => b.opens.includes(f.slice(10))))
    if (open.length && !open.some(early)) {
      const d = open.map(f => f.match(/^story:done:(.+)$/)?.[1]).find(x => x && PATH_SCENES.some(p => p.id === x))
      const x = d ?? open.map(f => (f.startsWith('script:') ? setters(f) : undefined)).find(Boolean)
      if (x) todo.push(x)
    }
  }
  return out
}
/** the flags that lead toward a path: what opens it and its scenes, what they ask for, the biographies that open it */
function wanted(code: string, need: Set<string>): Set<string> {
  const w = new Set<string>([openFlag(code), `bio:opens:${code}`])
  for (const id of need) { const sc = PATH_SCENES.find(x => x.id === id)!; for (const f of [...(sc.open ?? []), ...(sc.has ?? [])]) w.add(f); for (const c of sc.open?.filter(f => f.startsWith('bio:opens:') || f.startsWith('path:open:')) ?? []) for (const b of BIOS) if (b.opens.includes(c.split(':')[2]!)) { w.add(`bio:lean:${b.id}`); w.add(`bio:${b.id}`) } }
  for (const b of BIOS) if (b.opens.includes(code)) { w.add(`bio:lean:${b.id}`); w.add(`bio:${b.id}`) }
  return w
}
const leadsTo = (fx: readonly Effect[], w: Set<string>) => fx.some(e => 'flag' in e && w.has(e.flag))
function live(seed: number, code: string | null, club: string | null, target?: string): StoryState {
  const r = rng(seed), need = target ? needed([target]) : code ? needed(pathByCode(code)!.stages) : new Set<string>(), w = code || target ? wanted(code ?? '-', need) : new Set<string>()
  const first = new Set((target ? [target] : code ? pathByCode(code)!.stages : []).flatMap(id => { const sc = PATH_SCENES.find(x => x.id === id)!; return [...(sc.open ?? []), ...(sc.has ?? [])] }))
  let s = withTrack(newLife(), club)
  for (let turn = 0; turn < 3000 && !over(s); turn++) {
    const offers = nextMissions(s)
    expect(offers.length, `seed ${seed} age ${s.age}: nothing offered`).toBeGreaterThan(0)
    const mains = offers.filter(o => o.why === 'main')
    // (a big night waits for its one prep, heist.ts → LEAD: a life that plays only the chapters plays that too; so are the small chapters a year is made of, order.ts → OF_A_YEAR)
    const pick = (offers.length === 1 && FIRST_DAY.includes(offers[0]!.mission.id) ? offers[0] : undefined) ?? offers.find(o => need.has(o.mission.id)) ?? offers.find(o => o.mission.shared) ?? offers.find(o => o.mission.id.startsWith('bio-') && leadsTo(o.mission.aftermath, w))
      ?? offers.find(o => byId.has(o.mission.id) && leadsTo(effectsOf(o.mission), w)) ?? mains.find(o => leadsTo(effectsOf(o.mission), w)) ?? mains[0] ?? offers.find(o => isLead(o.mission) || isStation(o.mission) || isOfAYear(o.mission.id)) ?? (code || target ? null : offers.find(o => o.why === 'side' && r() < 0.5))
    if (!pick) { s = endDay(s).state; continue }
    const m = pick.mission
    // what the target scenes themselves ask for comes first, then anything that leads toward them
    const lean = (xs: {id: string; effects: Effect[]}[]) => (r() < 0.85 ? xs.find(x => leadsTo(x.effects, first)) ?? xs.find(x => leadsTo(x.effects, w)) : undefined) ?? xs[Math.floor(r() * xs.length)]!
    const way = lean(pick.approaches)
    s = accept(s, m.id, way.id)
    if (m.close) s = applyEffects(s, lean(m.close.choices).effects).state
    s = resolve(s, m.complication ? lean(m.complication.choices).id : undefined).state
  }
  return s
}
/** the last away day with Dad (LAST.01–04, `last-away` once round 3's chapters land), else the written life's last chapter */
const LAST = missionById('last-away') ? 'last-away' : ENDING
/** the life is over when the spine is behind him and the last away day is lived */
const over = (s: StoryState) => isFinished(s) && s.done.includes(LAST)
const clubFor = (code: string) => (code === 'JOB21' ? 'hapoel-tel-aviv' : 'celtic')

describe('the paths: seeded lives reach every one, and every one converges', {timeout: 600_000}, () => {
  for (const p of PATHS) it(`${p.code}: a life leaning that way reaches every stage, and the life still ends`, () => {
    let held = false
    for (let seed = 1; seed <= 6 && !held; seed++) {
      const s = live(seed * 7919 + p.code.length, p.code, clubFor(p.code))
      // converges: the whole written life behind him, the last chapter lived, whatever path he took
      expect(isFinished(s), `${p.code} seed ${seed}`).toBe(true)
      expect(s.done).toContain(LAST)
      if (pathRank(s, p.code) === 'held') held = true
    }
    expect(held, `${p.code} never reached its last stage`).toBe(true)
  })

  it('every scene of the rows is reached by a seeded life leaning toward it (the cup and the founding on their own clubs)', () => {
    const club = (id: string) => (PATH_SCENES.find(p => p.id === id)!.has ?? []).find(f => f.startsWith('track:'))?.slice(6) ?? 'celtic'
    const missed = PATH_SCENES.map(p => p.id).filter(id => ![1, 2, 3, 4].some(seed => live(seed * 7907, null, club(id), id).done.includes(id)))
    expect(missed).toEqual([])
  })

  it('random lives taking any path they like always have a mission ahead, and all reach the end', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const r = rng(seed * 31)
      let s = withTrack(newLife(), seed % 2 ? 'hapoel-tel-aviv' : 'atalanta')
      for (let i = 0; i < 4000 && !over(s); i++) {
        const o = nextMissions(s); expect(o.length).toBeGreaterThan(0)
        if (r() < 0.05) { s = endDay(s).state; continue }
        const pick = o[Math.floor(r() * o.length)]!, how = pick.approaches[Math.floor(r() * pick.approaches.length)]!, cs = pick.mission.complication?.choices ?? []
        s = resolve(accept(s, pick.mission.id, how.id), cs.length ? cs[Math.floor(r() * cs.length)]!.id : undefined).state
      }
      expect(isFinished(s), `seed ${seed}`).toBe(true)
      expect(s.done).toContain(LAST)
      // what the last day reads: the career he holds today (or none, for a quiet fan)
      const c = coveringToday(s)
      if (c) expect(pathByCode(c)!.kind).toBe('career')
      for (const x of pathsOf(s)) expect(pathProgress(s, x.code)).toBeGreaterThan(0)
    }
  })

  it('reads a path off the scenes lived, in order: entered, trusted, held', () => {
    const p = pathByCode('JOB23')!
    expect(pathRank({done: []}, 'JOB23')).toBeNull()
    expect(pathRank({done: [p.stages[0]!]}, 'JOB23')).toBe('entered')
    expect(pathRank({done: p.stages.slice(0, 2)}, 'JOB23')).toBe('trusted')
    expect(pathRank({done: [...p.stages]}, 'JOB23')).toBe('held')
    expect(pathRank({done: [p.stages[1]!]}, 'JOB23')).toBeNull()
    expect(coveringToday({done: [...p.stages]})).toBe('JOB23')
    expect(coveringToday({done: []})).toBeNull()
    expect(MISSIONS.filter(m => byId.has(m.id)).length).toBe(PATH_MISSIONS.length)
  })
})

/* ---- the acts ---- */
const drag = (s: ActState, from: Pt, to: Pt, ms = 600, t0 = 0, n = 12) => { const ev = [...actInput(s, {k: 'down', p: from, t: t0})]; for (let i = 1; i <= n; i++) ev.push(...actInput(s, {k: 'move', p: {x: from.x + (to.x - from.x) * i / n, y: from.y + (to.y - from.y) * i / n}, t: t0 + ms * i / n})); ev.push(...actInput(s, {k: 'up', p: to, t: t0 + ms})); return ev }
const act = <T extends ActState>(id: string, seed = 5) => newAct(id as ActId, {seed}) as T

describe('the paths\' acts', () => {
  it('the tap way finishes every one inside its minute, deterministic, with words, a meter and a result the story keeps', () => {
    for (const id of PATH_ACTS) {
      expect(JSON.stringify(newAct(id as ActId, {seed: 9})), id).toBe(JSON.stringify(newAct(id as ActId, {seed: 9})))
      const s = newAct(id as ActId, {seed: 9})
      let t = 0
      for (let i = 0; i < 1200 && !actDone(s); i++) { if (i % 10 === 0) actTap(s); actStep(s, 0.05); t += 0.05 }
      expect(actDone(s), id).toBe(true); expect(t, id).toBeLessThanOrEqual(60)
      const r = actResult(s)
      expect(['clean', 'part']).toContain(r.grade)
      for (const k of Object.keys(r.flags)) expect(k, id).toMatch(new RegExp(`^act:${id}:`))
      expect(actEffects('m', r).some(e => 'flag' in e && e.flag === 'act:m')).toBe(true)
      const m = actMeter(s); expect(m >= 0 && m <= 1, id).toBe(true)
      const w = actWords(s)
      for (const k of [w.goal, w.hint, ...['title', 'scene', 'meter', 'tap'].map(x => `story.act.${id}.${x}`)]) expect(k in STORY_WORDS, k).toBe(true)
      // left alone, it still ends: no act holds him longer than a minute
      const idle = newAct(id as ActId, {seed: 9}); for (let i = 0; i < 61 * 20 && !actDone(idle); i++) actStep(idle, 0.05)
      expect(actDone(idle), `${id} idle`).toBe(true)
    }
  })

  it('the route: the line must pass every stop in order, from the last one reached', () => {
    const s = act<Route>('four-journeys')
    drag(s, {x: 0.9, y: 0.9}, s.stops[1]!); expect(s.reached).toBe(1) // started away from the line: nothing
    for (let k = 1; k < s.stops.length; k++) drag(s, s.stops[k - 1]!, s.stops[k]!, 400, k * 1000)
    expect(s.done).toBe(true); expect(actResult(s)).toMatchObject({grade: 'clean', flags: {'act:four-journeys:route': 'made'}})
  })

  it('the counter: a slip dropped on the wrong tray bounces; the right tray takes it', () => {
    const s = act<Counter>('late-shift'), want = s.slips[0]!, wrong = (want + 1) % 3, trays = [0.2, 0.5, 0.8]
    expect(drag(s, {x: 0.5, y: 0.22}, {x: trays[wrong]!, y: 0.8})).toContain('bounce'); expect(s.at).toBe(0)
    expect(drag(s, {x: 0.5, y: 0.22}, {x: trays[want]!, y: 0.8})).toContain('coins'); expect(s.at).toBe(1)
  })

  it('one exposure: the quick frame crops the one at the edge; widening it takes everybody', () => {
    const quick = act<Exposure>('one-exposure'); actInput(quick, {k: 'down', p: {x: 0.5, y: 0.95}, t: 0})
    expect(actResult(quick).flags['act:one-exposure:frame']).toBe('cropped')
    const s = act<Exposure>('one-exposure'), lo = Math.min(...s.people), hi = Math.max(...s.people)
    drag(s, {x: s.cx, y: 0.6}, {x: (lo + hi) / 2, y: 0.6 - (hi - lo + 0.08 - s.w)})
    expect(framed(s)).toBe(s.people.length)
    actInput(s, {k: 'down', p: {x: 0.5, y: 0.95}, t: 0}); expect(actResult(s)).toMatchObject({grade: 'clean'})
  })

  it('who was there: a card goes only to the place with its clue', () => {
    const s = act<Witness>('who-was-there'), c = s.cards[0]!, right = s.places.find(p => p.clue === c.clue)!, wrong = s.places.find(p => p.clue !== c.clue)!
    expect(drag(s, {x: 0.14, y: 0.86}, wrong.p)).toContain('bounce'); expect(c.placed).toBe(false)
    expect(drag(s, {x: 0.14, y: 0.86}, right.p)).toContain('reveal'); expect(c.placed).toBe(true)
  })

  it('sort it out: swipe left for written down, right for only said; a short swipe does nothing', () => {
    const s = act<Desk>('ticket-desk'), first = s.cards[0]!
    drag(s, {x: 0.5, y: 0.4}, {x: 0.55, y: 0.4}); expect(s.at).toBe(0)
    drag(s, {x: 0.5, y: 0.4}, {x: first === 'written' ? 0.1 : 0.9, y: 0.4}); expect(s.at).toBe(1); expect(s.wrong).toBe(0)
  })

  it('the mosaic: tapping a wrong card flips it right; it ends when the block matches the plan', () => {
    const s = act<Mosaic>('tifo-mosaic')
    for (let i = 0; i < s.plan.length; i++) if (s.now[i] !== s.plan[i]) { const c = i % 4, r = Math.floor(i / 4); actInput(s, {k: 'down', p: {x: 0.08 + c * 0.13 + 0.06, y: 0.12 + r * 0.169 + 0.08}, t: 0}) }
    expect(s.done).toBe(true); expect(actResult(s).grade).toBe('clean')
  })

  it('make it fit: a sideways swipe cuts a line; cutting the source is remembered', () => {
    const s = act<Column>('fanzine-deadline'), y = (i: number) => 0.1 + i * 0.075 + 0.03
    drag(s, {x: 0.3, y: y(s.source)}, {x: 0.8, y: y(s.source)})
    expect(s.sourceCut).toBe(true)
    for (let i = 0; i < 10 && !s.done; i++) if (i !== s.source) drag(s, {x: 0.3, y: y(i)}, {x: 0.8, y: y(i)})
    expect(actResult(s)).toMatchObject({grade: 'part', flags: {'act:fanzine-deadline:source': 'cut'}})
  })

  it('sightlines: moving the tall one back lets the small one see', () => {
    const s = act<Steps>('four-sightlines'), before = blocked(s.h)
    expect(before).toBeGreaterThan(0)
    actTap(s); expect(blocked(s.h)).toBeLessThanOrEqual(before)
  })

  it('the pull: a steady, level stroke inks the screen; a crooked rushed one smudges', () => {
    const good = act<Pull>('print-room')
    for (let k = 0; k < 3; k++) drag(good, {x: 0.5, y: 0.1}, {x: 0.5, y: 0.86}, 900, k * 2000, 20)
    expect(actResult(good).flags['act:print-room:print']).toBe('clean')
    const bad = act<Pull>('print-room')
    drag(bad, {x: 0.95, y: 0.1}, {x: 0.95, y: 0.86}, 60, 0, 4)
    expect(actMeter(bad)).toBeLessThan(0.5)
  })

  it('draws only with the card\'s ink: no colour literal', () => {
    const src = readFileSync('lib/life/hood/acts/paths.ts', 'utf8')
    expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b/); expect(src).not.toMatch(/rgba?\(|hsla?\(/)
  })
})
