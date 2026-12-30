/**
 * LIFE · the hood — the WHOLE LIFE beyond childhood (teens, on your own, your turn), checked against the director.
 *
 * Holds: every mission is a valid `Mission` by the director's own rules (2–4 approaches, two always open on a main,
 * a complication, a spine of real mains with non-decreasing ages and same-age forks), every match night carries a
 * Fitter template whose ages fit, the ultras route is the only one on ultras templates, the routes are forks that
 * converge, every printed word exists and holds no Hapoel or Israel name, no date and no score, and a seeded life
 * walked from six to forty-eight with the director's semantics never runs out of missions, for every core club.
 */
import {HIS_MATCH} from '@/lib/life/hood/story/his-match'
import {isLead, isMonday, isPrep} from '@/lib/life/hood/story/heist'
import {expired, heldBy, isCore, isLocal, isOfAYear, OF_A_YEAR} from '@/lib/life/hood/story/order'
import {MOVE_OUT, mustMove} from '@/lib/life/hood/story/grownup'
import {byOf, giverHere} from '@/lib/life/hood/story/givers'
import {describe, expect, it} from 'vitest'
import {CORE_CLUB_IDS} from '@/lib/clubs/resolver'
import {rng} from '@/lib/life/rush/level'
import {templateById} from '@/lib/life/rush/templates'
import {
  accept, CHILDHOOD, doneFlag, endDay, holds, rotate, isFinished, MATCHDAY, MISSIONS, newLife, nextMissions, nightFor, objectiveKey, resolve, ROUTES, STANDING, stepsOf, STORY_WORDS,
  type Approach, type Effect, type Mission, type StoryState,
} from '@/lib/life/hood/story'
import {LIFE_MISSIONS, LIFE_SPINE, LIFE_STAGES, lifeStageOf, routeFlag, routeOf, standingFor, stageById} from '@/lib/life/hood/story/stages'
import {ARC_WORDS, arcWord} from '@/lib/life/hood/story/arc-words'

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0 }
const BY_ID = new Map(LIFE_MISSIONS.map(m => [m.id, m]))
const LATER = LIFE_STAGES.filter(s => s.id !== 'child')
const WORDS: Record<string, string> = {...STORY_WORDS, ...ARC_WORDS}
const PEOPLE = ['dad', 'mate', 'kiosk', 'neighbour']
const PLACES = ['home', 'kiosk', 'corner', 'school', 'pitch', 'ground']
const allEffects = (m: Mission): Effect[] => [...m.aftermath, ...m.approaches.flatMap(a => a.effects), ...(m.complication?.choices.flatMap(c => c.effects) ?? [])]
const setsFlag = (m: Mission, f: string) => allEffects(m).some(e => 'flag' in e && e.flag === f)

describe('the whole life: shape', () => {
  it('reuses childhood unchanged and adds three authored stages that tile six to forty-eight', () => {
    expect(LIFE_STAGES.map(s => s.id)).toEqual(['child', 'teen', 'young', 'adult'])
    expect(stageById('child').missions).toBe(CHILDHOOD); expect(stageById('child').standing).toBe(STANDING)
    for (const m of MISSIONS) expect(BY_ID.get(m.id), m.id).toBe(m)
    for (let i = 1; i < LIFE_STAGES.length; i++) expect(LIFE_STAGES[i]!.ages[0]).toBe(LIFE_STAGES[i - 1]!.ages[1] + 1)
    expect(LIFE_STAGES[0]!.ages).toEqual([6, 12]); expect(LIFE_STAGES[3]!.ages).toEqual([31, 60]) // season 5 runs the last stage to the way home
    for (const s of LIFE_STAGES) { expect(s.question in WORDS, s.question).toBe(true); expect(s.theme in WORDS, s.theme).toBe(true) }
    expect(lifeStageOf(15).id).toBe('teen'); expect(lifeStageOf(60).id).toBe('adult')
    expect(new Set(LIFE_MISSIONS.map(m => m.id)).size).toBe(LIFE_MISSIONS.length)
  })

  it.each(LATER.map(s => [s.id, s]))('%s: eight to twelve chapters, each a valid mission by the director\'s rules', (_id, stage) => {
    expect(stage.missions.length).toBeGreaterThanOrEqual(8); expect(stage.missions.length - stage.spine.reduce((n, slot) => n + slot.length - 1, 0), 'chapters a life plays (a fork is one chapter, owner 18.12.2026)').toBeLessThanOrEqual(stage.id === 'adult' ? 14 : 12) // season 5 (owner's screenplay, 1.12.2026) runs the last stage past forty-eight
    expect(stage.spine.flat().sort()).toEqual(stage.missions.map(m => m.id).sort())
    for (const m of stage.missions) {
      expect(m.kind, m.id).toBe('main'); expect(m.stage, m.id).toBe(stage.id)
      expect(m.age, m.id).toBeGreaterThanOrEqual(stage.ages[0]); expect(m.age, m.id).toBeLessThanOrEqual(stage.ages[1])
      expect(m.approaches.length, m.id).toBeGreaterThanOrEqual(2); expect(m.approaches.length, m.id).toBeLessThanOrEqual(4)
      expect(m.approaches.filter(a => !a.needs).length, m.id).toBeGreaterThanOrEqual(2)
      expect(new Set(m.approaches.map(a => a.id)).size, m.id).toBe(m.approaches.length)
      expect(m.complication!.choices.length, m.id).toBeGreaterThanOrEqual(2); expect(m.complication!.choices.length, m.id).toBeLessThanOrEqual(3)
      expect(m.aftermath.length, m.id).toBeGreaterThan(0)
      expect(PEOPLE, m.id).toContain(m.giver); expect(PLACES, m.id).toContain(m.place)
      for (const a of m.approaches) for (const st of stepsOf(m, a.id)) {
        if (st.do === 'talk') expect(PEOPLE).toContain(st.who); else expect(PLACES).toContain(st.at)
      }
    }
    for (const m of [...stage.sides, ...stage.standing]) {
      expect(m.stage, m.id).toBe(stage.id); expect(m.complication, m.id).toBeNull(); expect(m.approaches.length, m.id).toBeGreaterThanOrEqual(1)
    }
    // the standing work is open to anyone at any time: it is what makes "always a mission" true
    expect(stage.standing.length).toBeGreaterThanOrEqual(2)
    for (const m of stage.standing) { expect(m.kind).toBe('standing'); expect(m.needs, m.id).toBeUndefined(); expect(m.approaches.some(a => !a.needs), m.id).toBe(true) }
  })

  it('walks one spine from six to forty-eight: real mains, ages never go back, a fork is one age', () => {
    const ages = LIFE_SPINE.map(slot => { const a = slot.map(id => BY_ID.get(id)!.age); expect(new Set(a).size, slot.join('|')).toBe(1); return a[0]! })
    expect([...ages].sort((x, y) => x - y)).toEqual(ages)
    expect(ages[0]).toBe(6); expect(ages[ages.length - 1]).toBe(BY_ID.get('the-way-home')!.age)
    for (const id of LIFE_SPINE.flat()) expect(BY_ID.get(id)?.kind, id).toBe('main')
  })

  it('carries a Fitter template on every match night, real and fitting the age; ultras templates only on the ultras route', () => {
    for (const s of LATER) for (const m of s.missions) {
      if (m.day === 'matchday') expect(m.template, `${m.id} is a match night without a template`).not.toBeNull()
      if (!m.template) continue
      const t = templateById(m.template)
      expect(t, `${m.id}: unknown template ${m.template}`).not.toBeNull()
      expect(m.age, `${m.id}: ${m.template} is for ages ${t!.ages.join('–')}`).toBeGreaterThanOrEqual(t!.ages[0]); expect(m.age).toBeLessThanOrEqual(t!.ages[1])
      if (t!.route === 'ultras') expect(setsFlag(m, routeFlag('ultras')), `${m.id} plays an ultras template off the ultras route`).toBe(true)
      // with no Fitter row the chapter is personal: never a date
      expect(nightFor(m, []).dated).toBe(false)
    }
  })

  it('offers every route as a fork that converges on the next shared chapter', () => {
    for (const s of LIFE_STAGES.filter(x => x.routeFork)) {
      const at = s.spine.findIndex(slot => slot.length > 1)
      const fork = s.spine[at]!
      expect(fork.every(id => BY_ID.get(id)!.fork === s.routeFork)).toBe(true)
      expect(s.spine[at + 1]!.length, `${s.id}: the fork must converge on one chapter`).toBe(1)
      for (const id of fork) expect(allEffects(BY_ID.get(id)!).filter(e => 'flag' in e && e.flag.startsWith('story:route:')).length, id).toBe(1)
    }
    const routed = new Set(LATER.flatMap(s => s.missions).flatMap(m => ROUTES.filter(r => setsFlag(m, routeFlag(r)))))
    expect([...routed].sort()).toEqual([...ROUTES].sort())
    // later approaches lean on the route; none of them is the only way through
    const leaning = LATER.flatMap(s => s.missions).flatMap(m => m.approaches.filter(a => a.needs?.has?.some(f => f.startsWith('story:route:'))))
    expect(leaning.length).toBeGreaterThanOrEqual(4)
    expect(routeOf({flags: {}})).toBe('family'); expect(routeOf({flags: {'story:lean': 'far'}})).toBe('far')
  })
})

describe('the whole life: words', () => {
  it('prints only words that exist', () => {
    const need = new Set<string>()
    for (const m of LATER.flatMap(s => [...s.missions, ...s.sides, ...s.standing])) {
      const k = `story.m.${m.id}`
      for (const s of ['title', 'offer', 'again', 'done', 'aftermath']) need.add(`${k}.${s}`)
      for (const a of m.approaches) { need.add(`${k}.a.${a.id}`); for (const st of stepsOf(m, a.id)) { need.add(objectiveKey(st)); if (st.do === 'talk') need.add(st.say) } }
      if (m.complication) { need.add(`${k}.c`); for (const c of m.complication.choices) need.add(`${k}.c.${c.id}`) }
      for (const e of allEffects(m)) if ('keep' in e) need.add(`story.keep.${e.keep}`)
    }
    expect([...need].filter(k => !(k in WORDS))).toEqual([])
    // the arc's words are in the one table, and no childhood word stands over an arc word of the same key
    expect(Object.keys(ARC_WORDS).filter(k => STORY_WORDS[k] !== ARC_WORDS[k])).toEqual([])
    expect(arcWord('story.m.the-drift.offer', {mate: 'Sam'})).toContain('Sam')
  })

  it('holds no date, no score, no digit, no club, and nothing Hapoel- or Israel-specific', () => {
    const banned = /hapoel|maccabi|beitar|bnei|ussishkin|bloomfield|tel aviv|jaffa|allenby|israel|jerusalem|egged|toto|shekel|agorot|kibbutz|\barmy\b|\bidf\b|soldier|commander|gate (five|seven|5|7)|pogi|kobi|rachel|ofir|amit|keren|\befi\b|sinai|liron|shachor|limor|celtic|olympiacos|panathinaikos/i
    for (const [k, v] of Object.entries(ARC_WORDS)) {
      expect(v, k).not.toMatch(/\d/)
      expect(v, k).not.toMatch(/[֐-׿Ͱ-Ͽ]/)
      expect(v, k).not.toMatch(banned)
    }
    // ids are text too: nothing Hapoel-only hides in a mission id, a flag or a keepsake
    for (const m of LATER.flatMap(s => [...s.missions, ...s.sides, ...s.standing])) {
      expect(m.id).not.toMatch(banned)
      for (const e of allEffects(m)) expect(JSON.stringify(e), m.id).not.toMatch(banned)
    }
  })
})

/* ---- a seeded life with the director's own semantics (director.ts plays childhood; this walks the rest the same way) ---- */
type Walk = {state: StoryState; path: string[]; stageEnds: string[]}
function applyAll(s: StoryState, effects: readonly Effect[]): StoryState {
  const n = {...s, flags: {...s.flags}, bonds: {...s.bonds}, keeps: [...s.keeps]}
  for (const e of effects) {
    if ('flag' in e) n.flags[e.flag] = e.v ?? true
    else if ('bond' in e) n.bonds[e.bond] = (n.bonds[e.bond] ?? 0) + e.n
    else if ('money' in e) n.money = Math.max(0, n.money + e.money)
    else if ('rep' in e) n.rep += e.rep
    else if ('drop' in e) n.keeps = n.keeps.filter(k => k !== e.drop)
    else if (e.ifFlag && n.flags[e.ifFlag[0]] !== e.ifFlag[1]) continue
    else if (!n.keeps.includes(e.keep)) n.keeps.push(e.keep)
  }
  return n
}
const slotAt = (s: StoryState) => { let i = 0; while (i < LIFE_SPINE.length && LIFE_SPINE[i]!.some(id => s.done.includes(id))) i++; return i }
const openOf = (s: StoryState, m: Mission): Approach[] => m.approaches.filter(a => holds(s, a.needs))
function offersOf(s: StoryState): {m: Mission; ways: Approach[]; why: string}[] {
  // his first day is one story: until its evening is lived nothing else is in front of him (first-day.ts, rule life-the-day-leads-to-the-game)
  if (s.age === 6 && !s.done.includes('open-radio')) { const m = BY_ID.get(['one-ticket', 'first-noise', 'the-street-empties', 'open-radio'].find(id => !s.done.includes(id))!)!; return [{m, ways: openOf(s, m), why: 'side'}] }
  const slot = LIFE_SPINE[slotAt(s)]
  const ahead = slot ? slot.map(id => BY_ID.get(id)!) : []
  const waits = !ahead.length || ahead.some(m => m.day === 'any') ? 0 : (MATCHDAY - s.day + 7) % 7
  // the order of a life (order.ts): a shared chapter of a younger age holds the next main one; a stage's electives close with it; one chapter at a time
  // a big night's prep only in its own week, while its night is ahead (heist.ts)
  const can = (m: Mission) => m.kind === 'side' && !s.done.includes(m.id) && m.age <= s.age && holds(s, m.needs) && !expired(s, m) && (!isPrep(m) || ahead.some(a => a.id === m.prep))
  // (and a small thing of this very year holds the year open, order.ts → OF_A_YEAR)
  const ofYear = OF_A_YEAR.map(id => BY_ID.get(id)!).find(m => m.age === s.age && can(m))
  const held = heldBy(s, ahead[0] ?? null, id => can(BY_ID.get(id)!)) ?? (ofYear && ahead[0] && ahead[0].age > s.age ? ofYear.id : null)
  const yearly = (m: Mission) => isOfAYear(m.id) && m.age === s.age
  // growing up (grownup.ts): at 25 a life still at home moves out before the next chapter; the move is the chapter
  const main = waits === 0 && !held && !mustMove(s) ? ahead.filter(m => holds(s, m.needs)).map(m => ({m, ways: openOf(s, m), why: 'main'})) : []
  if (mustMove(s)) main.push({m: BY_ID.get(MOVE_OUT)!, ways: openOf(s, BY_ID.get(MOVE_OUT)!), why: 'main'})
  // somebody he has never met goes first among jobs of a kind, unless the last thing he did was a first meeting (rule life-they-come-themselves)
  const four = ['dad', 'mate', 'kiosk', 'neighbour'], askers = s.done.map(id => byOf(BY_ID.get(id)!)).filter(Boolean), last = askers[askers.length - 1]
  const justMet = !!last && !four.includes(last) && askers.indexOf(last) === askers.length - 1
  const fresh = (m: Mission) => !justMet && !four.includes(byOf(m)) && !askers.includes(byOf(m)) && giverHere(byOf(m), s.age)
  const open = LIFE_MISSIONS.filter(can), core = open.some(m => isCore(m.id))
  const sides = open.filter(m => !(core && isLocal(m.id))).map(m => ({m, ways: openOf(s, m), why: 'side'}))
    // the screenplay's shared chapters first among the small jobs, then a club's track (director.nextMissions)
    // then what his own choices opened (the road he leaned toward), then every other small job (rule life-they-come-themselves, 5)
    .map((x, i) => ({x, i, n: x.m.shared || yearly(x.m) || fresh(x.m) ? 0 : 1, k: x.m.shared ? 0 : yearly(x.m) ? 0.5 + OF_A_YEAR.indexOf(x.m.id) / 100 : (x.m.needs?.has ?? []).some(f => f.startsWith('track:')) ? 1 : (x.m.needs?.has ?? []).some(f => f.startsWith('bio:lean:')) ? 2 : 3})).sort((p, q) => p.k - q.k || p.n - q.n || p.i - q.i).map(y => y.x)
  // the week's work, the one done least often first (feel pass, 24.11.2026)
  const standing = main.length ? [] : rotate(standingFor(s.age), s).map(m => ({m, ways: openOf(s, m), why: 'standing'}))
  // the one prep a big night waits for stands where the night will stand (heist.ts → LEAD)
  const lead = sides.filter(x => isLead(x.m))
  const all = [...main, ...lead, ...sides.filter(x => !isLead(x.m) && !main.some(y => y.m.id === x.m.id)), ...standing].filter(o => o.ways.length > 0)
  // in the morning he plays himself the next of its five comes before everything (rule life-the-match-goes-on, 9)
  const morn = s.flags['day:his-match'] === s.week * 7 + s.day ? HIS_MATCH[HIS_MATCH.indexOf(s.done.at(-1) ?? '') + 1] : undefined, mi = HIS_MATCH.includes(s.done.at(-1) ?? '') ? all.findIndex(o => o.m.id === morn) : -1
  if (mi >= 0) return [all[mi]!, ...all.slice(0, mi), ...all.slice(mi + 1)]
  // in the middle of a matchday its next small moment, the one that follows from the last, comes before what can wait for tomorrow (rule life-a-day-is-a-day)
  const was = BY_ID.get(s.done.at(-1) ?? ''), hour = (m: Mission) => m.hour ?? 16 * 60 + 50, later = (m: Mission) => m.day === 'matchday' && !isMonday(m) && hour(m) >= hour(was!)
  if (s.day !== MATCHDAY || s.flags['day:matchday'] !== s.week || !was || was.kind === 'main' || was.day !== 'matchday' || !all[0] || later(all[0].m)) return all
  const next = all.findIndex(o => later(o.m) && (o.m.needs?.has ?? []).includes(doneFlag(was.id)))
  return next < 1 ? all : [all[next]!, ...all.slice(0, next), ...all.slice(next + 1)]
}
const STREET_SKILLS = {'home:mum:neighbours': true, 'chant:best': 2, 'display:clean': 1, 'frames:kept': 1}
function liveWhole(seed: number, cap = 4000): Walk {
  const r = rng(seed)
  // the whole life through the director itself (it plays six to forty-eight since 24.11.2026)
  let s = newLife(); const path: string[] = [], stageEnds: string[] = []
  // the street beside the story: about half of all boys make a skill their own (the dial, the song, the card on three, the picture),
  // and a skill opens one more way through a chapter (teen.ts). The story itself never sets these.
  if (r() < 0.5) s = {...s, flags: {...s.flags, ...STREET_SKILLS}}
  let turns = 0
  while (!isFinished(s)) {
    if (++turns > cap) throw new Error(`life ${seed} stuck at slot ${slotAt(s)} (${LIFE_SPINE[slotAt(s)]})`)
    const o = nextMissions(s)
    expect(o.length, `seed ${seed} age ${s.age} day ${s.day}: nothing offered`).toBeGreaterThan(0)
    // the director's offers are exactly this file's reading of the stages
    expect(o.map(x => x.mission.id)).toEqual(offersOf(s).map(x => x.m.id))
    if (r() < 0.06) { s = endDay(s).state; continue }
    const pick = o[Math.floor(r() * o.length)]!, how = pick.approaches[Math.floor(r() * pick.approaches.length)]!
    const cs = pick.mission.complication?.choices ?? []
    const out = resolve(accept(s, pick.mission.id, how.id), cs.length ? cs[Math.floor(r() * cs.length)]!.id : undefined)
    s = out.state; path.push(`${pick.mission.id}/${how.id}`)
    for (const e of out.events) if (e.k === 'stage-end') stageEnds.push(e.stage)
  }
  expect(s.route).toBe(routeOf(s))
  return {state: s, path, stageEnds}
}

describe('the whole life: always a mission in front of you', () => {
  it.each(CORE_CLUB_IDS.map(id => [id]))('%s: seeded lives walk from six to forty-eight and never run out', id => {
    for (let n = 0; n < 8; n++) {
      const seed = hash(`${id}#arc#${n}`)
      const a = liveWhole(seed), b = liveWhole(seed)
      expect(b.path, `${id} #${n} is not deterministic`).toEqual(a.path)
      expect(a.state.age).toBe(BY_ID.get('the-way-home')!.age)
      // the way home is the epilogue of the last away day abroad with Dad (owner, 14.12.2026)
      expect(a.state.flags['story:last-away-with-dad']).toBe(true)
      expect(a.stageEnds).toEqual(['child', 'teen', 'young', 'adult'])
      expect(a.state.flags['story:life-written']).toBe(true)
      expect(a.state.keeps).toEqual(expect.arrayContaining(['box', 'away-ticket', 'season-card', 'small-shirt', 'empty-shelf']))
      expect(a.state.money).toBeGreaterThanOrEqual(0)
      // one side of each route fork, never two
      for (const s of LIFE_STAGES.filter(x => x.routeFork)) expect(a.state.done.filter(d => BY_ID.get(d)?.fork === s.routeFork).length).toBe(1)
      // the written life is over; the street is not
      let s = a.state
      for (let i = 0; i < 10; i++) { const o = offersOf(s); expect(o.length).toBeGreaterThan(0); s = applyAll({...s, times: {...s.times}}, o[0]!.ways[0]!.effects) }
    }
  })

  it('reaches every approach and every complication answer of the later stages across seeds', () => {
    const seen = new Set<string>()
    for (let n = 0; n < 500; n++) { const l = liveWhole(hash(`arc-cover#${n}`)); l.path.forEach(p => seen.add(p)); for (const [k, v] of Object.entries(l.state.flags)) if (k.startsWith('story:met:')) seen.add(`${k.slice(10)}?${v}`) }
    const want = LATER.flatMap(s => s.missions).flatMap(m => [...m.approaches.map(a => `${m.id}/${a.id}`), ...m.complication!.choices.map(c => `${m.id}?${c.id}`)])
    expect(want.filter(w => !seen.has(w))).toEqual([])
  })
})
