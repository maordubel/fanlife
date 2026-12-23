/**
 * LIFE · the hood — U14 THE TERRACE (GOLD 20_SCREENS U14, 23 "Terrace leader mechanics", 07 MD10). Pure.
 *
 * On the walkway at the top of the terrace, with the crowd below, he can take the beat. Three sections (left, middle,
 * right) each have a phase error against the drum, an engagement and a coherence. He chooses the section he faces
 * (Switch section) and taps the beat (Keep beat) against the drum: inside the tolerance (±150 ms, ±250 ms with help) the
 * section comes back toward the drum; outside it drifts further. One section drifts faster than the others ("the right
 * side, they're losing the beat"). Join chant starts the song in the section he faces.
 *
 * Success is every section holding the coherence target for four beats; then he stops leading and the crowd sings on its
 * own for a few beats (the bible's "independent singing"), and that is full. Leaving after joining is a partial; never
 * joining is a decline and records nothing. The match clock is not touched, nor the score: a chant changes no result.
 */
export type SectionId = 0 | 1 | 2
export type Section = {/** seconds off the drum, signed (+ late) */ err: number; /** 0..1 how many are singing */ eng: number; /** 0..1 */ coh: number; /** beats held at the target */ held: number}
export type Terrace = {
  t: number; bpm: number; assist: boolean
  /** he has started the song */ joined: boolean
  /** the section he faces */ target: SectionId
  sections: [Section, Section, Section]
  /** the section that loses the beat first */ drifting: SectionId
  beats: number; hits: number; misses: number
  /** every section held: the crowd sings on without him for `FREE` beats */ free: number
  done: 'full' | 'partial' | 'decline' | null
  /** the last line the scene says (a words key) and when */ say: {key: string; t: number} | null
}
export const TERRACE = {bpm: 120, tol: 0.15, tolAssist: 0.25, target: 0.8, hold: 4, free: 6, drift: [0.018, 0.012, 0.03] as const, pull: 0.45, push: 0.07, errMax: 0.25} as const

const period = (s: Pick<Terrace, 'bpm'>) => 60 / s.bpm
const cohOf = (err: number) => Math.max(0, Math.min(1, 1 - Math.abs(err) / TERRACE.errMax))
export const unity = (s: Pick<Terrace, 'sections'>): number => s.sections.reduce((a, x) => a + x.coh, 0) / 3
/** where in the beat the drum is now: 0 at the hit, rising to 1 just before the next */
export const beatPhase = (s: Pick<Terrace, 't' | 'bpm'>): number => (s.t % period(s)) / period(s)

export function newTerrace(o: {seed?: number; assist?: boolean; bpm?: number} = {}): Terrace {
  const r = ((o.seed ?? 7) * 2654435761) >>> 0, drifting = (r % 3) as SectionId
  const sec = (k: number): Section => { const err = (k === drifting ? 0.12 : 0.05) * (k % 2 ? -1 : 1); return {err, eng: 0.4, coh: cohOf(err), held: 0} }
  return {t: 0, bpm: o.bpm ?? TERRACE.bpm, assist: !!o.assist, joined: false, target: 1, sections: [sec(0), sec(1), sec(2)], drifting, beats: 0, hits: 0, misses: 0, free: 0, done: null, say: null}
}
const say = (s: Terrace, k: string) => { s.say = {key: `hood.terrace.say.${k}`, t: s.t} }

/** time goes on: the sections drift off the drum (one faster), and each beat counts who is holding */
export function stepTerrace(s: Terrace, dt: number): Terrace {
  if (s.done) return s
  const before = Math.floor(s.t / period(s))
  s.t += dt
  s.sections.forEach((x, k) => {
    // a section singing together holds itself (a quarter of the drift); one that has lost the drum slides further
    const d = TERRACE.drift[k === s.drifting ? 2 : k % 2]! * dt * (s.joined ? 1 : 0.4) * (x.coh >= TERRACE.target ? 0.25 : 1)
    x.err = Math.max(-TERRACE.errMax, Math.min(TERRACE.errMax, x.err + (x.err >= 0 ? d : -d)))
    x.coh = cohOf(x.err)
    if (!s.joined) x.eng = Math.max(0.2, x.eng - dt * 0.01)
  })
  const now = Math.floor(s.t / period(s))
  for (let b = before; b < now; b++) {
    s.beats++
    for (const x of s.sections) x.held = x.coh >= TERRACE.target ? x.held + 1 : 0
    if (s.free > 0) { s.free++; if (s.free > TERRACE.free) { s.done = 'full'; say(s, 'full') } }
    else if (s.joined && s.sections.every(x => x.held >= TERRACE.hold)) { s.free = 1; say(s, 'on-their-own') }
    const lost = s.sections[s.drifting]!
    if (s.joined && !s.free && lost.coh < 0.45 && (!s.say || s.t - s.say.t > 4)) say(s, 'losing')
  }
  return s
}

/** Join chant: the song starts in the section he faces */
export function joinChant(s: Terrace): Terrace {
  if (s.done) return s
  if (!s.joined) { s.joined = true; say(s, 'join') }
  const x = s.sections[s.target]; x.eng = Math.min(1, x.eng + 0.3)
  return s
}

/** Keep beat: one tap against the drum, for the section he faces */
export function keepBeat(s: Terrace): 'hit' | 'miss' | null {
  if (s.done || !s.joined || s.free) return null
  const ph = beatPhase(s), off = Math.min(ph, 1 - ph) * period(s), tol = s.assist ? TERRACE.tolAssist : TERRACE.tol
  const x = s.sections[s.target]
  if (off <= tol) { x.err *= TERRACE.pull; x.eng = Math.min(1, x.eng + 0.08); x.coh = cohOf(x.err); s.hits++; return 'hit' }
  x.err = Math.max(-TERRACE.errMax, Math.min(TERRACE.errMax, x.err + (x.err >= 0 ? TERRACE.push : -TERRACE.push))); x.coh = cohOf(x.err); s.misses++
  return 'miss'
}

/** Switch section: face the next one (dir +1 to the right, −1 to the left) */
export function switchSection(s: Terrace, dir: 1 | -1 = 1): Terrace {
  if (!s.done) s.target = ((s.target + dir + 3) % 3) as SectionId
  return s
}

/** he leaves the terrace (or the match ends): full stays full, a song started is a partial, a song never started records nothing */
export function leaveTerrace(s: Terrace): Terrace {
  if (!s.done) s.done = s.joined ? 'partial' : 'decline'
  return s
}

/** what the life keeps: only what he did, and only witnessed participation opens the leader's role */
export function terraceFlags(s: Pick<Terrace, 'done'>, night: string): Record<string, string> {
  if (s.done === 'full') return {[`terrace:${night}`]: 'led', 'terrace:led': 'yes'}
  if (s.done === 'partial') return {[`terrace:${night}`]: 'sang'}
  return {}
}

/** the line of the scene that is up now, if any */
export const terraceSay = (s: Pick<Terrace, 'say' | 't'>): string | null => (s.say && s.t - s.say.t < 2.6 ? s.say.key : null)
