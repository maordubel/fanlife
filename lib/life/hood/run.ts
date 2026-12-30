/**
 * LIFE · the hood — the run: RUSH's simulation, a free-roam state and the jobs people give.
 *
 * `stepHood` is one `stepSim` plus the few rules the open neighbourhood adds:
 *   · there is no clock and no fail state; nothing ends — finishing a job returns to roaming with the job marked done;
 *   · a job starts only when the player presses talk beside the person who gives it AND picks the accept choice (`acceptJob`); nothing is ever done for him
 *     (a step only advances on the player's own walk or talk, exactly as in a mission);
 *   · any other person near him answers a talk with a line that fits the moment; a talk never locks anything.
 */
import {IDLE, startSim, stepSim, steer, STEP, botInput, type Input, type Sim} from '@/lib/life/rush/sim'
import type {Level, PickupKind} from '@/lib/life/rush/level'
import type {HoodJob, HoodPerson, HoodPlace, PersonId} from './types'
import {HOOD} from './level'

export type JobState = 'idle' | 'active' | 'done'
/**
 * `job` is the state of the job IN FOCUS, which is always `level.hood.jobs[0]` (the one the renderer marks and the HUD names);
 * `board` holds every job the run knows: offered (idle), the one being done (active), and those finished (done).
 */
export type HoodRun = {level: Level; sim: Sim; job: JobState; board: Record<string, JobState>; said: Partial<Record<PersonId, number>>; lastPlace: string | null}
export type HoodEvent =
  | {k: 'say'; who: PersonId; key: string}
  | {k: 'job'; state: 'start' | 'done'; id: string}
  | {k: 'step'; next: number}
  | {k: 'pickup'; kind: PickupKind}
  | {k: 'hit'}
  | {k: 'place'; id: string | null}

const COOLDOWN = 1.2

export function startHood(level: Level): HoodRun {
  if (!level.hood) throw new Error('not a hood level')
  const sim = startSim(level)
  // no job is open until somebody gives it: the sim's step points past the last step
  sim.step = level.steps.length
  return {level, sim, job: 'idle', board: Object.fromEntries(level.hood.jobs.map(j => [j.id, 'idle' as JobState])), said: {}, lastPlace: null}
}

const jobOf = (run: HoodRun): HoodJob => run.level.hood!.jobs[0]!

/**
 * What is on offer now (the story director decides it): the list becomes the level's jobs, the first one in focus. The job
 * being done stays in focus while it is open; a job already finished keeps its place on the board.
 */
export function offerJobs(run: HoodRun, jobs: HoodJob[]): void {
  const h = run.level.hood!
  const open = run.job === 'active' ? h.jobs[0]! : null
  const list = open ? [open, ...jobs.filter(j => j.id !== open.id)] : jobs
  h.jobs.splice(0, h.jobs.length, ...list)
  for (const j of jobs) if (run.board[j.id] !== 'active') run.board[j.id] = 'idle'
  if (!open) { run.job = h.jobs.length ? 'idle' : 'done'; run.sim.step = run.level.steps.length }
}
/** the job's step that is open now (-1 when no job is open) */
export const openStep = (run: HoodRun): number => run.job === 'active' ? run.sim.step : -1

/** the person within talking reach, nearest first */
export function personNear(run: HoodRun): HoodPerson | null {
  let best: HoodPerson | null = null, bd = Infinity
  for (const p of run.level.hood!.people) { if (p.gone || p.beside) continue; const d = Math.hypot(p.x - run.sim.x, p.z - run.sim.z); if (d < p.r && d < bd) { bd = d; best = p } }
  return best
}

/** the named place he is in (the nearest whose circle holds him), or null on the street between them */
export function placeAt(level: Level, x: number, z: number): HoodPlace | null {
  let best: HoodPlace | null = null, bd = Infinity
  for (const p of level.hood!.places) { if (level.hood!.shut?.has(p.id)) continue; const d = Math.hypot(p.x - x, p.z - z); if (d < p.r && d < bd) { bd = d; best = p } }
  return best
}

/** what a person says now, given how the job stands */
export function lineFor(run: HoodRun, p: HoodPerson): string {
  const j = jobOf(run), step = openStep(run)
  if (!j) return `hood.say.${p.id}.idle`
  if (p.id === j.giver) return run.job === 'idle' ? j.offerKey : run.job === 'active' ? j.againKey : j.doneKey
  if (p.id === 'kiosk') return run.job === 'active' && step === j.from ? 'hood.say.kiosk.job' : run.job === 'done' ? 'hood.say.kiosk.done' : 'hood.say.kiosk.idle'
  if (p.id === 'mate') return run.job === 'active' && step > j.from + 1 ? 'hood.say.mate.done' : run.job === 'active' ? 'hood.say.mate.wait' : run.job === 'done' ? 'hood.say.mate.done' : 'hood.say.mate.idle'
  return run.job === 'done' ? 'hood.say.neighbour.done' : 'hood.say.neighbour.idle'
}

/** how near the one he was sent to a talk begins by itself */
export const ARRIVED = 2.6
/** how near the giver a yes is said to his face: the first step, a word with him, is then part of the yes */
const NEAR_YES = 12
/** `wait`: he is being asked something, or is about to be (story/play.ts → missionWaits). The street goes on and he walks in it; the mission's next step does not start before he has answered. */
export function stepHood(run: HoodRun, input: Input, dt = STEP, wait = false): HoodEvent[] {
  const {level, sim} = run, open = sim.step
  // (rule life-one-yes) he has come to the one he was sent to: the talk begins, and nobody presses for it
  const at = wait || run.job !== 'active' ? undefined : level.steps[open]
  if (at?.kind === 'talk' && Math.hypot(at.x - sim.x, at.z - sim.z) < Math.min(at.r, ARRIVED) && !input.act) input = {...input, act: true}
  const whose = level.steps[open]?.who as PersonId | undefined
  if (wait) sim.step = level.steps.length
  stepSim(level, sim, input, dt)
  if (wait) sim.step = open
  const out: HoodEvent[] = []
  let spoke = false
  for (const e of sim.events) {
    // a step's line is said by the one it was written for; only a step that names nobody is said by whoever stands at it
    if (e.k === 'talk') { out.push({k: 'say', who: whose ?? personNear(run)?.id ?? (e.key.split('.')[2] ?? 'dad') as PersonId, key: e.key}); spoke = true }
    else if (e.k === 'step') out.push({k: 'step', next: e.next})
    else if (e.k === 'pickup') out.push({k: 'pickup', kind: e.kind})
    else if (e.k === 'hit') out.push({k: 'hit'})
  }
  const j = jobOf(run)
  if (j && run.job === 'active' && sim.step >= j.from + j.steps) {
    run.job = 'done'; run.board[j.id] = 'done'
    // nothing is open until somebody gives the next job (the steps after this one belong to other jobs)
    sim.step = level.steps.length
    out.push({k: 'job', state: 'done', id: j.id})
  }
  // talk: the player pressed it beside somebody who did not already answer through a step
  if (input.act && !spoke) {
    const p = personNear(run)
    if (p && sim.t - (run.said[p.id] ?? -9) > COOLDOWN) {
      run.said[p.id] = sim.t
      const key = lineFor(run, p)
      // the offer is a conversation: the job opens only when the player picks the accept choice (`acceptJob`)
      out.push({k: 'say', who: p.id, key})
    }
  }
  const pl = placeAt(level, sim.x, sim.z)?.id ?? null
  if (pl !== run.lastPlace) { run.lastPlace = pl; out.push({k: 'place', id: pl}) }
  return out
}

/** the accept choice of the giver's offer: the job opens, its first step is the open one. Nothing else opens a job. */
export function acceptJob(run: HoodRun, id?: string, as?: HoodJob): HoodEvent[] {
  const h = run.level.hood!
  if (run.job === 'active') return []
  if (id !== undefined) {
    const i = h.jobs.findIndex(x => x.id === id)
    if (i < 0 && !as) return []
    // the accepted job comes into focus; `as` is the same job with the steps of the way he chose to do it
    const pick = as ?? h.jobs[i]!
    h.jobs.splice(0, h.jobs.length, pick, ...h.jobs.filter(x => x.id !== pick.id))
  } else if (run.job !== 'idle') return []
  const j = jobOf(run)
  run.job = 'active'; run.board[j.id] = 'active'; run.sim.step = j.from
  // (owner, 19.12.2026: "no second approach to the same person to start a mission") a way whose first step is a word with
  // the giver he is standing beside is said now, as part of saying yes: the job opens on its second step
  const s0 = run.level.steps[j.from], g = h.people.find(p => p.id === j.giver && !(s0 && s0.key === 'story.o.talk.cast')) ?? h.cast?.find(c => s0 && Math.hypot(s0.x - (c.from ?? c).x, s0.z - (c.from ?? c).z) < 0.5)
  // (25.12.2026: he may have walked over to him, so his spot is where he set off from; and whoever has just said yes to a man
  // down the street is not sent the last steps to say it again)
  const spot = g ? g.from ?? g : null
  if (s0?.kind === 'talk' && g && spot && j.steps > 1 && Math.hypot(s0.x - spot.x, s0.z - spot.z) < 0.5 && Math.hypot(run.sim.x - g.x, run.sim.z - g.z) < NEAR_YES) {
    run.sim.step = j.from + 1
    return [{k: 'job', state: 'start', id: j.id}, ...(s0.say ? [{k: 'say' as const, who: (s0.who ?? j.giver) as PersonId, key: s0.say}] : []), {k: 'step', next: run.sim.step}]
  }
  return [{k: 'job', state: 'start', id: j.id}, {k: 'step', next: run.sim.step}]
}

/**
 * The test's player: walks to Dad and talks, does the job step by step with RUSH's own bot (it reads the traffic's
 * timetable, nothing else), and when the job is done it stands still — roaming has no end to reach.
 */
export function hoodBot(run: HoodRun): Input {
  const {level, sim} = run
  if (run.job === 'done') return IDLE
  if (run.job === 'idle') {
    const dad = level.hood!.people.find(p => p.id === jobOf(run).giver)!
    const d = Math.hypot(dad.x - sim.x, dad.z - sim.z)
    if (d < HOOD.talk * 0.7) return {...IDLE, act: true}
    // the way is the main street: use RUSH's own routing by pointing the bot at a talk step on the giver
    return steer(sim, dad.x, dad.z, false, level)
  }
  return botInput(level, sim)
}
