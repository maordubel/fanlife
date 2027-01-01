/**
 * LIFE — the one voice pipeline (workplan 19.12.2026 item 16). Every spoken line in the game goes through here: the
 * film narrator (useVoice), the cinema layer's lines (CinemaLayer) and any bark. One voice speaks at a time, by the rules
 * in `lib/life/hood/soundMix.ts` (a higher voice cuts a lower one, a line may wait a moment, a bark is dropped, a line
 * is never said twice in a row). The sound (`sound.ts`) registers itself as the output: a recorded voice is routed
 * through its voice bus, and while anyone speaks the music and the air duck under the words. Device speech (the
 * fallback when a line was never recorded) cannot be routed, but it still ducks the mix.
 */
import {VOICE_LEVEL, VOICE_IDLE, voiceAsk, voiceDone, type VoiceDecision, type VoiceKind, type VoiceState} from '@/lib/life/hood/soundMix'

export type VoiceOut = {
  /** route a voice element through the voice bus; returns how to unroute it, or null (the element then plays on its own) */
  routeVoice: (el: HTMLAudioElement) => (() => void) | null
  /** someone is speaking (true) or the last voice ended (false): the mix ducks */
  voiceSpeaking: (on: boolean) => void
}
export type VoiceJob = {
  id: string
  kind: VoiceKind
  /** a recorded line; absent, `speech` makes the device say it */
  url?: string | null
  speech?: (() => SpeechSynthesisUtterance | null) | null
  volume?: number
  onStart?: () => void
  onEnd?: () => void
}

let out: VoiceOut | null = null
let state: VoiceState = VOICE_IDLE
let cur: {job: VoiceJob; el: HTMLAudioElement | null; unroute: (() => void) | null; utter: SpeechSynthesisUtterance | null} | null = null
let waiting: VoiceJob | null = null
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now())

/** the sound registers itself (null when it closes) */
export function setVoiceOut(o: VoiceOut | null) { out = o }

function halt() {
  const c = cur
  cur = null
  if (!c) return
  try { c.el?.pause() } catch { /* already stopped */ }
  try { c.unroute?.() } catch { /* already unrouted */ }
  if (c.utter) { try { speechSynthesis.cancel() } catch { /* no speech here */ } }
  c.job.onEnd?.()
}

function start(job: VoiceJob) {
  const finish = () => {
    if (cur?.job !== job) return
    halt()
    const r = voiceDone(state, job.id, now()); state = r.state
    const w = waiting; waiting = null
    if (r.play && w && w.id === r.play.id) start(w)
    else out?.voiceSpeaking(false)
  }
  try {
    if (job.url) {
      const el = new Audio(job.url); el.preload = 'auto'; el.volume = Math.max(0, Math.min(1, job.volume ?? 1))
      const unroute = out?.routeVoice(el) ?? null; if (!unroute) el.volume *= VOICE_LEVEL
      cur = {job, el, unroute, utter: null}
      el.addEventListener('ended', finish, {once: true}); el.addEventListener('error', finish, {once: true})
      out?.voiceSpeaking(true); job.onStart?.()
      void el.play().catch(finish)
      return
    }
    const u = job.speech?.() ?? null
    if (!u || typeof speechSynthesis === 'undefined') { state = voiceDone(state, job.id, now()).state; out?.voiceSpeaking(false); return }
    cur = {job, el: null, unroute: null, utter: u}
    u.onend = finish; u.onerror = finish
    out?.voiceSpeaking(true); job.onStart?.()
    speechSynthesis.speak(u)
  } catch { cur = null; state = voiceDone(state, job.id, now()).state; out?.voiceSpeaking(false) }
}

/** say a line: played now, queued behind a higher voice for a moment, or dropped */
export function voicePlay(job: VoiceJob): VoiceDecision {
  const r = voiceAsk(state, {id: job.id, kind: job.kind}, now())
  state = r.state
  if (r.do === 'play') {
    // the cut voice is stopped without playing what waits (the new voice is what speaks now)
    if (cur) halt()
    if (waiting && state.next?.id !== waiting.id) waiting = null
    start(job)
  } else if (r.do === 'queue') waiting = job
  return r.do
}

/** stop the voice speaking now (only if it is of `kind`, when given), and forget what waits */
export function voiceStop(kind?: VoiceKind) {
  if (cur && kind && cur.job.kind !== kind) { if (waiting?.kind === kind) { waiting = null; state = {...state, next: null} } return }
  const had = !!cur
  halt(); waiting = null
  state = {...state, now: null, next: null}
  if (had) out?.voiceSpeaking(false)
}

/** for tests and a new life: everything forgotten */
export function voiceReset() { halt(); waiting = null; state = VOICE_IDLE; out?.voiceSpeaking(false) }
