/**
 * LIFE · what the first picture is built with, known before it is built (owner's report, Panathinaikos 21.12.2026: "the
 * entry flickers and takes a long time to load"). The host used to start from the defaults (no saved settings, a mouse,
 * motion allowed) and read the real ones in an effect after its first render; by then the street was already being built
 * on 'high', and the real answer (a phone: 'lite'; a saved Reduced) threw it away and built it again on a new canvas.
 * Now the host renders its first frame with the defaults (so the client's first render matches the server's: no hydration
 * mismatch), reads these in its start effect, sets the picture's quality and motion from them in the same batch, and the
 * picture effect waits for that before it builds anything. Pure: the caller hands in the store and the media query.
 */
import {DEFAULT_SETTINGS, readSettings, type HoodSettings, type Store} from './save'

export type BootPrefs = {settings: HoodSettings; coarse: boolean; osReduced: boolean}

/** `env` null on the server (or with no window): the defaults, as before */
export function bootPrefs(env: {store: Store | null; media: (q: string) => boolean} | null): BootPrefs {
  if (!env) return {settings: {...DEFAULT_SETTINGS}, coarse: false, osReduced: false}
  const ask = (q: string) => { try { return env.media(q) } catch { return false } }
  return {settings: readSettings(env.store), coarse: ask('(pointer: coarse)'), osReduced: ask('(prefers-reduced-motion: reduce)')}
}

/** the picture's quality, as the host chooses it (one formula for its start effect and its render) */
export function pickQuality(o: {gpuDown: boolean; saved: 'lite' | 'high' | null | undefined; asked: 'lite' | 'high' | null | undefined; coarse: boolean; district: boolean}): 'lite' | 'high' {
  return o.gpuDown ? 'lite' : o.saved ?? o.asked ?? (o.coarse || o.district ? 'lite' : 'high')
}
