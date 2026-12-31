/**
 * LIFE · the hood — VOICES (owner, 15.12.2026: "real narration over the films, a voice of its own for every character").
 * A line is spoken from its recorded file when one exists (`public/life/voice/<who>/<key>.ogg`, rendered for free by
 * `scripts/life/voice/render.py` with Kokoro and listed in `voice-manifest.json`), else by the device's own speech with
 * the character's profile (pitch, rate, a male or female voice). Never both; one line at a time; the music ducks under it.
 */
import {isMother} from './looks'

export type Who = 'narrator' | 'dad' | 'mum' | 'mate' | 'kiosk' | 'neighbour' | 'man' | 'woman' | 'boy'
/** each character's voice: the recorded voice it is rendered with, and the device-speech fallback's profile */
export const VOICES: Readonly<Record<Who, {kokoro: string; female: boolean; pitch: number; rate: number}>> = {
  // the narrator is the grown man telling his own life: George, the studio's narrator (owner, 31.12.2026; rule life-narrator-george)
  narrator: {kokoro: 'bm_george', female: false, pitch: 0.9, rate: 0.92},
  dad: {kokoro: 'bm_daniel', female: false, pitch: 0.8, rate: 0.95},
  mum: {kokoro: 'bf_emma', female: true, pitch: 1.05, rate: 1.0},
  mate: {kokoro: 'am_puck', female: false, pitch: 1.2, rate: 1.1},
  kiosk: {kokoro: 'bm_lewis', female: false, pitch: 0.7, rate: 0.9},
  neighbour: {kokoro: 'bf_isabella', female: true, pitch: 0.85, rate: 0.92},
  man: {kokoro: 'am_michael', female: false, pitch: 0.95, rate: 1.0},
  woman: {kokoro: 'af_bella', female: true, pitch: 1.0, rate: 1.0},
  boy: {kokoro: 'am_echo', female: false, pitch: 1.35, rate: 1.1},
}
/** the file a recorded line lives at (keys are dotted words keys; the file name is the key with its dots) */
export const voiceUrl = (who: Who, key: string) => `/life/voice/${who}/${key}.ogg`
/** a speaker for the street's people: who of the cast speaks which voice */
export function whoOf(person: string | null | undefined, female = false, child = false): Who {
  if (person === 'dad' || person === 'mum' || person === 'mate' || person === 'kiosk' || person === 'neighbour') return person
  if (person && isMother(person)) return 'mum'
  return child ? 'boy' : female ? 'woman' : 'man'
}
/** the text spoken: the line without its quote marks and the printed speaker */
export const speakable = (text: string) => text.replace(/^[^:“"]{1,24}:\s*/, '').replace(/[“”"]/g, '').replace(/\{[a-z]+\}/g, '').trim()
