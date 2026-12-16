/** LIFE · story audit: walks random lives for every club through the director and reads every mission statically. */
import {MISSIONS, SPINE, newLife, nextMissions, accept, resolve, endDay, skip, isFinished, missionById, SKIP} from '@/lib/life/hood/story/director'
import {TRACKS, withTrack, trackOfMission} from '@/lib/life/hood/story/tracks'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {HOOD_WORDS} from '@/lib/life/hood/words'
import type {Mission, StoryState, Effect, Cond, StoryStep} from '@/lib/life/hood/story/types'
import {writeFileSync} from 'node:fs'

const out: Record<string, unknown> = {}
// ---------- static: flags ----------
const writes = new Map<string, string[]>(), reads = new Map<string, string[]>()
const add = (m: Map<string, string[]>, k: string, who: string) => { const l = m.get(k) ?? []; if (!l.includes(who)) l.push(who); m.set(k, l) }
const cond = (c: Cond | undefined, who: string) => { for (const f of [...(c?.has ?? []), ...(c?.not ?? []), ...(c?.any ?? [])]) add(reads, f, who) }
const eff = (es: readonly Effect[], who: string) => { for (const e of es) { if ('flag' in e) { add(writes, e.flag, who); if (e.when) add(reads, e.when[0], who) } if ('keep' in e && e.ifFlag) add(reads, e.ifFlag[0], who) } }
const keepsGiven = new Map<string, string[]>(), keepsDropped = new Map<string, string[]>()
for (const m of MISSIONS) {
  cond(m.needs, m.id)
  for (const a of m.approaches) { cond(a.needs, `${m.id}/${a.id}`); eff(a.effects, `${m.id}/${a.id}`) }
  for (const c of m.complication?.choices ?? []) eff(c.effects, `${m.id}!${c.id}`)
  for (const c of m.close?.choices ?? []) eff(c.effects, `${m.id}~${c.id}`)
  eff(m.aftermath, m.id)
  for (const e of [...m.aftermath, ...m.approaches.flatMap(a => a.effects), ...(m.complication?.choices ?? []).flatMap(c => c.effects), ...(m.close?.choices ?? []).flatMap(c => c.effects)]) {
    if ('keep' in e) add(keepsGiven, e.keep, m.id)
    if ('drop' in e) add(keepsDropped, e.drop, m.id)
  }
}
const engineSet = (f: string) => /^(story:(done|how|met|route):|track:)/.test(f)
out.flagsReadNeverWritten = [...reads].filter(([f]) => !writes.has(f) && !engineSet(f)).map(([f, who]) => ({f, who}))
out.flagsWrittenNeverRead = [...writes].filter(([f]) => !reads.has(f)).length
out.keepsDroppedNeverGiven = [...keepsDropped].filter(([k]) => !keepsGiven.has(k)).map(([k, who]) => ({k, who}))
// ---------- static: words ----------
const W = {...STORY_WORDS, ...HOOD_WORDS} as Record<string, string>
const missingWords: string[] = []
const need = (k: string) => { if (!(k in W)) missingWords.push(k) }
for (const m of MISSIONS) {
  need(`story.m.${m.id}.aftermath`)
  for (const k of Object.keys(W)) void k
  for (const s of [...m.approaches.flatMap(a => a.steps), m.converge] as StoryStep[]) if (s.do === 'talk') need(s.say)
}
for (const k of keepsGiven.keys()) need(`story.keep.${k}`)
out.missingWords = [...new Set(missingWords)]
// ---------- static: spine chronology ----------
const spineAges = SPINE.map(slot => slot.map(id => missionById(id)?.age ?? -1))
const backwards: string[] = []
for (let i = 1; i < SPINE.length; i++) if (Math.min(...spineAges[i]!) < Math.max(...spineAges[i - 1]!)) backwards.push(`${SPINE[i - 1]!.join('|')}(${spineAges[i - 1]}) -> ${SPINE[i]!.join('|')}(${spineAges[i]})`)
out.spineLen = SPINE.length
out.spineBackwards = backwards
out.missionCount = MISSIONS.length
// ---------- dynamic: random lives ----------
const rnd = (seed: number) => () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff }
type ClubRes = {finished: number; stuck: string[]; maxAgeBackwards: string[]; reached: Set<string>; endAges: number[]; steps: number[]}
const per: Record<string, unknown> = {}
const everReached = new Set<string>()
for (const t of TRACKS) {
  const r: ClubRes = {finished: 0, stuck: [], maxAgeBackwards: [], reached: new Set(), endAges: [], steps: []}
  for (let seed = 1; seed <= 40; seed++) {
    const R = rnd(seed * 7919 + t.club.length)
    let s: StoryState = withTrack(newLife(), t.club)
    let n = 0, lastAge = s.age, idle = 0
    while (!isFinished(s) && n < 4000) {
      n++
      const offers = nextMissions(s)
      if (!offers.length) { r.stuck.push(`seed${seed}: no offers at age ${s.age} ch`); break }
      // a player: a main chapter half the time when there is one, else a random offer
      const main = offers.filter(o => o.why === 'main')
      const o = main.length && R() < 0.6 ? main[Math.floor(R() * main.length)]! : offers[Math.floor(R() * offers.length)]!
      if (o.why === 'standing') { idle++; if (idle > 400) { r.stuck.push(`seed${seed}: only standing work at ${s.age}, ahead=${nextMissions(s).filter(x => x.why !== 'standing').map(x => x.mission.id).join(',') || '-'}`); break } } else idle = 0
      const m = o.mission
      if (!m.id.startsWith('std') && o.why !== 'standing' && trackOfMission(m.id) && trackOfMission(m.id)!.club !== t.club) r.stuck.push(`seed${seed}: other club's mission ${m.id}`)
      try {
        if (m.quiet && R() < 0.2) s = skip(s, m.id).state
        else {
          const a = o.approaches[Math.floor(R() * o.approaches.length)]!
          s = accept(s, m.id, a.id)
          const ch = m.complication ? m.complication.choices[Math.floor(R() * m.complication.choices.length)]!.id : undefined
          s = resolve(s, ch).state
        }
      } catch (e) { r.stuck.push(`seed${seed}: ${String(e).slice(0, 120)}`); break }
      if (o.why !== 'standing') { r.reached.add(m.id); everReached.add(m.id) }
      if (s.age < lastAge) r.maxAgeBackwards.push(`seed${seed}: ${lastAge}->${s.age} at ${m.id}`)
      lastAge = s.age
    }
    if (isFinished(s)) r.finished++
    r.endAges.push(s.age); r.steps.push(n)
  }
  per[t.club] = {finished: r.finished, stuck: [...new Set(r.stuck)].slice(0, 12), ageBack: r.maxAgeBackwards.slice(0, 6), reached: r.reached.size, endAge: [Math.min(...r.endAges), Math.max(...r.endAges)], steps: [Math.min(...r.steps), Math.max(...r.steps)]}
}
out.clubs = per
// missions never reached by any random life (excluding standing, and other clubs' locals are counted globally)
out.neverReached = MISSIONS.filter(m => m.kind !== 'standing' && !everReached.has(m.id)).map(m => `${m.id} [${m.kind}, age ${m.age}, needs ${JSON.stringify(m.needs ?? {})}]`)
// ---------- tracks: chronology of real nights against the hero's age ----------
const chron: string[] = []
for (const t of TRACKS) for (const m of MISSIONS.filter(x => trackOfMission(x.id)?.club === t.club)) {
  const y = (t as unknown as {born: number}).born + m.age
  ;(m as unknown as {_year: number})._year = y
}
out.tracks = TRACKS.map(t => ({club: t.club, born: (t as unknown as {born: number}).born, missions: MISSIONS.filter(x => trackOfMission(x.id)?.club === t.club).map(m => `${m.id}@${m.age}=${(t as unknown as {born: number}).born + m.age}`)}))
void chron; void SKIP
writeFileSync('/tmp/story-audit.json', JSON.stringify(out, null, 1))
console.log(JSON.stringify({flagsRNW: (out.flagsReadNeverWritten as unknown[]).length, keepsDNG: (out.keepsDroppedNeverGiven as unknown[]).length, missingWords: (out.missingWords as unknown[]).length, spineBackwards: backwards.length, never: (out.neverReached as unknown[]).length, missions: MISSIONS.length, spine: SPINE.length}))
