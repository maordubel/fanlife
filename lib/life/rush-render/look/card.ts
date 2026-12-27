/**
 * LIFE · the computer's own card (owner, 27.12.2026: "on a computer the game is terribly slow, unplayable").
 *
 * His report said why: a Windows laptop drew the desk's whole street (1,137 draws, 1.7 million triangles, its road's mirror)
 * at 4 frames a second, after giving up half its sharpness; the light street is a third of the draws and a fifth of the
 * triangles, and stands at full sharpness. So the desk's street is for a card of its own only. What sits inside the
 * processor, or draws with no card at all, gets the light street with the files' own pictures, on High too.
 *
 *   soft    the browser draws with the processor (hardware acceleration is off, or there is no driver)
 *   small   a card inside the processor, or an old small one
 *   strong  a card of its own, or an Apple chip
 * A name is only a guess: a street that ran slow all the same is written down (`noteSlowCard`), and the next is the light one.
 */
export type CardClass = 'soft' | 'small' | 'strong'
const SOFT = /swiftshader|llvmpipe|softpipe|software|basic render|warp/i
const OWN = /\b(rtx|gtx|quadro|tesla|titan)\b|radeon (rx|pro|vii)|\brx \d{3,4}|arc(\(tm\))? [ab]\d{2,3}|apple (m\d|gpu)|\bm\d (pro|max|ultra)\b/i
const OLD = /\b(gtx? ?[4-8]\d{2}|gtx 9[0-5]\d|gtx 1050|quadro (k|m|nvs)\d*|rtx a?500)\b/i

/** what a card's own name says about it; null when it says nothing */
export function cardOf(name: string | null | undefined): CardClass | null {
  if (!name) return null
  return SOFT.test(name) ? 'soft' : OWN.test(name) && !OLD.test(name) ? 'strong' : /intel|amd|radeon|nvidia|geforce|adreno|mali|qualcomm/i.test(name) ? 'small' : null
}

export const SLOW_KEY = 'fanlife.life.card.slow.v1'
let read: {name: string | null} | null = null
/** the card's name, read once on a canvas of one pixel that is given straight back */
export function cardName(): string | null {
  if (read) return read.name
  if (typeof document === 'undefined') return null
  read = {name: null}
  try {
    const c = document.createElement('canvas'); c.width = c.height = 1
    const gl = (c.getContext('webgl2') ?? c.getContext('webgl')) as WebGLRenderingContext | null
    if (gl) { const x = gl.getExtension('WEBGL_debug_renderer_info'); read.name = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? '') || null; gl.getExtension('WEBGL_lose_context')?.loseContext() }
  } catch { /* the card keeps its name */ }
  return read.name
}
/** the desk's street ran slow on this card: remembered under its name, so a new computer starts afresh */
export function noteSlowCard(): boolean { try { localStorage.setItem(SLOW_KEY, cardName() ?? '?'); return true } catch { return false } }
const ranSlow = (): boolean => { try { return localStorage.getItem(SLOW_KEY) === (cardName() ?? '?') } catch { return false } }

/** this computer's card (a phone is told by its pointer, look/diet.ts, and never asked) */
export function deskCard(): CardClass {
  const c = cardOf(cardName())
  return c === 'soft' ? 'soft' : c === 'small' || ranSlow() ? 'small' : 'strong'
}
