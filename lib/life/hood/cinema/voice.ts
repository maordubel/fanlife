/**
 * LIFE · CINEMA — the voices (owner, 15.12.2026: "narration in a real voice, for free"). The lines are spoken by a free,
 * open speech model (Kokoro-82M, Apache-2.0), made once in the cloud from the game's own words and served as static
 * files (public/life/vo). A line is found by the hash of who says it and exactly what he says, so a changed word is a
 * new file and a file nobody made is simply not played: the caption is always there, the voice never waited for.
 */
export type VoiceRole = 'hero' | 'dad' | 'mum' | 'mate' | 'kiosk' | 'neighbour' | 'elder'
export const VOICE_ROLES: readonly VoiceRole[] = ['hero', 'dad', 'mum', 'mate', 'kiosk', 'neighbour', 'elder']

/** the model's voice for each role (the narrator is the man telling his life; the others as he remembers them) */
export const VOICE_OF: Readonly<Record<VoiceRole, string>> = {
  hero: 'bm_george', dad: 'bm_daniel', mum: 'bf_emma', mate: 'bm_fable', kiosk: 'am_onyx', neighbour: 'bf_isabella', elder: 'bm_lewis',
}
/** a little slower than the model's natural pace: a man remembering, not reading */
export const VOICE_SPEED: Readonly<Record<VoiceRole, number>> = {hero: 0.94, dad: 0.9, mum: 0.95, mate: 1.0, kiosk: 0.95, neighbour: 0.96, elder: 0.86}

/** FNV-1a over UTF-16 code units, 32 bits twice (two seeds): the same id in the browser and in the build script */
function fnv(s: string, seed: number): number {
  let h = seed >>> 0
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0 }
  return h >>> 0
}
/** the text as it is spoken: one space, straight apostrophes, no caption brackets */
export const spoken = (text: string): string => text.replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim()
/** the file id of a line */
export const voiceId = (role: VoiceRole, text: string): string => {
  const s = `${role}|${spoken(text)}`
  return fnv(s, 0x811c9dc5).toString(36) + fnv(s, 0x01000193 ^ 0x5bd1e995).toString(36)
}
/** a line with nothing to say aloud (empty, a sound in brackets, or a name the player typed) is never voiced */
export const voiceable = (text: string, typedName?: string | null): boolean => {
  const t = spoken(text)
  if (!t || /^\[.*\]$/.test(t)) return false
  return !(typedName && typedName.length > 1 && t.includes(typedName))
}
/** where the file is (two encodings, like the score: opus in webm where the browser plays it, else AAC) */
export const voiceUrl = (id: string, ext: 'webm' | 'm4a'): string => `/life/vo/${id}.${ext}`
export const VOICE_MANIFEST = '/life/vo/manifest.json'
