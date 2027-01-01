/**
 * LIFE · the hood — the mix (workplan 19.12.2026 item 16: "one voice pipeline, mix buses with ducking").
 *
 * Pure: the four buses under one master, how far each steps back and when, and the rules of the one voice that speaks at
 * a time. `components/clubs/life/sound.ts` builds the graph from these numbers; `components/clubs/life/voicePipe.ts`
 * plays the voices by these rules. Nothing here touches audio.
 *
 *   master ── music   the owner's score (music.ts chooses the track and its own level; the crowd ducks it there)
 *          ── amb     the street, the room tone, the ground's crowd, the city's air, a film's bed
 *          ── sfx     every cue (sfx.ts)
 *          ── voice   the narrator, a character's line, a bark
 *
 * Ducking: a voice pulls the music and the air back so the words are heard; a reel or a cinema cut (its own sound)
 * pulls them further. The match crowd ducks the music in `music.ts → direct` (never louder than the crowd), so it is
 * not applied twice here. Every change is a ramp (a time constant, never a jump), so nothing clicks.
 */

export type Bus = 'music' | 'amb' | 'sfx' | 'voice'
export const BUSES: readonly Bus[] = ['music', 'amb', 'sfx', 'voice']

/** how far each bus steps back (linear gain multipliers) */
export const DUCK = {
  /** under a spoken line: the score about -10 dB, the air about -5 dB */
  voice: {music: 0.32, amb: 0.55},
  /** under a reel or a cinema cut that has its own sound */
  cinema: {music: 0.2, amb: 0.4},
} as const
/** the ramps, as WebAudio time constants (seconds): duck fast, come back slowly, the master quick but never a jump */
export const RAMP = {attack: 0.12, release: 0.6, master: 0.08, off: 0.25} as const
/** the voice bus sits a little over unity against the -20 LUFS score, the cues at unity */
/** the recorded voices are at -16 LUFS: at 1.1 a narrator who began in a quiet street made the player jump (31.12.2026) */
export const VOICE_LEVEL = 0.7
export const BUS_BASE: Readonly<Record<Bus, number>> = {music: 1, amb: 1, sfx: 1, voice: VOICE_LEVEL}

export type MixIn = {
  /** sound on (settings.sound): off fades the master out, then the context sleeps */
  on: boolean
  /** a voice is speaking (the voice pipeline says so) */
  voice: boolean
  /** a reel or a cinema cut with its own sound is on */
  cinema: boolean
  /** reduced motion / quiet: the whole mix a little softer */
  quiet?: boolean
}
export type MixOut = {master: number} & Record<Bus, number>

/** the gains of the master and the four buses, from what is going on */
export function mix(i: MixIn): MixOut {
  const master = i.on ? (i.quiet ? 0.85 : 1) : 0
  let music = BUS_BASE.music, amb = BUS_BASE.amb
  if (i.voice) { music *= DUCK.voice.music; amb *= DUCK.voice.amb }
  if (i.cinema) { music = Math.min(music, BUS_BASE.music * DUCK.cinema.music); amb = Math.min(amb, BUS_BASE.amb * DUCK.cinema.amb) }
  return {master, music, amb, sfx: BUS_BASE.sfx, voice: BUS_BASE.voice}
}
/** the time constant for a move from one gain to the next: down is the attack, up the release */
export const rampFor = (from: number, to: number) => (to < from ? RAMP.attack : RAMP.release)

/* ───────────── nothing startles (owner, 31.12.2026) ───────────── */

/**
 * The files are peak-normalised, so a whistle, a heart or a phone at "half" stood fifteen times over the score. Every
 * recording is measured once when it arrives (its loudest 50 ms) and may not sound over these levels, whatever its cue asks.
 */
export const CEILING = {/** a cue */ cue: 0.055, /** the ground's own great moments */ crowd: 0.09, /** what runs under everything */ bed: 0.045, /** a made tone, a made hiss */ tone: 0.06, hiss: 0.09} as const
/** the loudest 50 ms of a recording, as RMS */
export function loudest(d: ArrayLike<number>, rate: number): number {
  const n = Math.max(1, Math.round(rate * 0.05)); let top = 0
  for (let i = 0; i < d.length; i += n) { let s = 0, k = 0; for (let j = i; j < Math.min(d.length, i + n); j += 3) { s += d[j]! * d[j]!; k++ } if (k * 3 > n / 2 || !i) top = Math.max(top, s / Math.max(1, k)) }
  return Math.sqrt(top)
}
/** the gain a recording may have: what was asked, held under its ceiling */
export const held = (gain: number, loud: number, ceiling: number) => (loud > 0 ? Math.min(gain, ceiling / loud) : gain)
/** the last thing before the speaker: straight up to `KNEE`, then it bends and never passes `TOP`, however much sounds at once */
export const KNEE = 0.5, TOP = 0.75
export const lastStop = (x: number) => { const a = Math.abs(x), r = TOP - KNEE; return a <= KNEE ? x : Math.sign(x) * (KNEE + r * Math.tanh((a - KNEE) / r)) }
export function lastStopCurve(n = 2049) { const c = new Float32Array(n); for (let i = 0; i < n; i++) c[i] = lastStop((i / (n - 1)) * 2 - 1); return c }

/* ───────────── one voice at a time ───────────── */

/**
 * The kinds of voice, by rank: the narrator over a film or the story's moment outranks a character's line in a cinema
 * cut, which outranks a bark in the street (a passer-by, a vendor, a sight's remark).
 */
export type VoiceKind = 'narrator' | 'line' | 'bark'
export const VOICE_RANK: Readonly<Record<VoiceKind, number>> = {narrator: 3, line: 2, bark: 1}
/** a line may wait this long behind a higher voice, then it is dropped (its words are already on the glass) */
export const VOICE_WAIT_MS = 2500
/** the same line asked again this soon is not said twice */
export const VOICE_REPEAT_MS = 8000

export type VoiceReq = {id: string; kind: VoiceKind}
export type VoiceState = {
  now: (VoiceReq & {at: number}) | null
  /** at most one waits, the newest of its rank or higher */
  next: (VoiceReq & {at: number}) | null
  /** when each id was last said */
  said: Readonly<Record<string, number>>
}
export const VOICE_IDLE: VoiceState = {now: null, next: null, said: {}}
export type VoiceDecision = 'play' | 'queue' | 'drop'

/**
 * Asked to say `req` at `t` (ms): play it now (cutting what speaks, if it ranks no higher), queue it behind a higher
 * voice (lines only, never barks), or drop it. A repeat of a line said moments ago is dropped.
 */
export function voiceAsk(s: VoiceState, req: VoiceReq, t: number): {state: VoiceState; do: VoiceDecision; cut: VoiceReq | null} {
  const last = s.said[req.id]
  if (last !== undefined && t - last < VOICE_REPEAT_MS && req.kind !== 'narrator') return {state: s, do: 'drop', cut: null}
  if (s.now && s.now.id === req.id) return {state: s, do: 'drop', cut: null}
  const rank = VOICE_RANK[req.kind]
  if (!s.now || rank >= VOICE_RANK[s.now.kind]) {
    const cut = s.now ? {id: s.now.id, kind: s.now.kind} : null
    // a waiting line that ranks below the new voice is stale now
    const next = s.next && VOICE_RANK[s.next.kind] >= rank ? s.next : null
    return {state: {now: {...req, at: t}, next, said: {...s.said, [req.id]: t}}, do: 'play', cut}
  }
  if (req.kind === 'bark') return {state: s, do: 'drop', cut: null}
  if (s.next && VOICE_RANK[s.next.kind] > rank) return {state: s, do: 'drop', cut: null}
  return {state: {...s, next: {...req, at: t}}, do: 'queue', cut: null}
}
/** the voice ended (or was stopped): the waiting line plays if it has not waited too long */
export function voiceDone(s: VoiceState, id: string | null, t: number): {state: VoiceState; play: VoiceReq | null} {
  if (id !== null && s.now?.id !== id) return {state: s, play: null}
  const n = s.next
  if (n && t - n.at <= VOICE_WAIT_MS) return {state: {now: {...n, at: t}, next: null, said: {...s.said, [n.id]: t}}, play: {id: n.id, kind: n.kind}}
  return {state: {...s, now: null, next: null}, play: null}
}
/** speaking now: the mix ducks under it */
export const voiceSpeaking = (s: VoiceState) => s.now !== null
