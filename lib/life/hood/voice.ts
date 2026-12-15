/**
 * LIFE · the hood — VOICES (owner, 15.12.2026: "real narration over the films, a voice of its own for every character").
 * A line is spoken from its recorded file when one exists (`public/life/voice/<who>/<key>.ogg`, rendered for free by
 * `scripts/life/voice/render.py` with Piper and listed in `voice-manifest.json`), else by the device's own speech with
 * the character's profile (pitch, rate, a male or female voice). Never both; one line at a time; the music ducks under it.
 */
export type Who = 'narrator' | 'dad' | 'mum' | 'mate' | 'kiosk' | 'neighbour' | 'man' | 'woman' | 'boy'
/** each character's voice: the recorded voice it is rendered with, and the device-speech fallback's profile */
export const VOICES: Readonly<Record<Who, {piper: string; female: boolean; pitch: number; rate: number}>> = {
  narrator: {piper: 'en_GB-northern_english_male-medium', female: false, pitch: 0.9, rate: 0.92},
  dad: {piper: 'en_GB-alan-medium', female: false, pitch: 0.8, rate: 0.95},
  mum: {piper: 'en_GB-jenny_dioco-medium', female: true, pitch: 1.05, rate: 1.0},
  mate: {piper: 'en_US-ryan-medium', female: false, pitch: 1.2, rate: 1.1},
  kiosk: {piper: 'en_GB-northern_english_male-medium', female: false, pitch: 0.7, rate: 0.9},
  neighbour: {piper: 'en_GB-southern_english_female-low', female: true, pitch: 0.85, rate: 0.92},
  man: {piper: 'en_US-joe-medium', female: false, pitch: 0.95, rate: 1.0},
  woman: {piper: 'en_US-amy-medium', female: true, pitch: 1.0, rate: 1.0},
  boy: {piper: 'en_US-ryan-medium', female: false, pitch: 1.35, rate: 1.1},
}
/** the file a recorded line lives at (keys are dotted words keys; the file name is the key with its dots) */
export const voiceUrl = (who: Who, key: string) => `/life/voice/${who}/${key}.ogg`
/** a speaker for the street's people: who of the cast speaks which voice */
export function whoOf(person: string | null | undefined, female = false, child = false): Who {
  if (person === 'dad' || person === 'mum' || person === 'mate' || person === 'kiosk' || person === 'neighbour') return person
  return child ? 'boy' : female ? 'woman' : 'man'
}
/** the text spoken: the line without its quote marks and the printed speaker */
export const speakable = (text: string) => text.replace(/^[^:“"]{1,24}:\s*/, '').replace(/[“”"]/g, '').replace(/\{[a-z]+\}/g, '').trim()
