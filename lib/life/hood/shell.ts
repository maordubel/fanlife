/**
 * LIFE · the hood — the game shell as a state machine (pure: no DOM, no engine).
 *
 *   boot → title → (new: name → intro → playing) | (continue → playing)
 *   playing ⇄ pause / map / bag / dialogue / cutscene → job done card → playing
 *   settings and help open from the title or the pause menu and go back to where they came from.
 *
 * `reduce` never throws and never leaves the machine: an event that does not fit the screen changes nothing.
 * Also here: the colours the shell may print for a club (accent policy) and the read-only clock.
 */
import {isYellowHex} from '@/lib/isYellow'
import {yellowBanned} from '@/lib/brand/yellowBan'
import {bannedColour} from '@/lib/life/rush-render/colour'
import type {VoxelSkin} from '@/lib/life/universal/skin'

/** `story`: the story's own cards over the street (a chapter's title card, the watch card, the aftermath), one after another */
export type Screen = 'boot' | 'title' | 'name' | 'intro' | 'playing' | 'pause' | 'map' | 'bag' | 'dialogue' | 'cutscene' | 'jobdone' | 'settings' | 'help' | 'story' | /** a film moment in the street (film.ts) */ 'film' | /** what a life kept (cupboard.ts) */ 'cupboard' | /** the kiosk's slip (slip.ts) */ 'slip' | /** the sticker album, a page to a season (album.ts) */ 'album' | /** the notebook: heard about, promised, my places (notebook.ts) */ 'notebook' | /** a mission missed: Try again or Carry on (story/miss.ts) */ 'missed' | /** the wall: a graffiti piece, played (spray.ts) */ 'spray' | /** a shop: the club's or FAN LIFE's (stores.ts) */ 'store'
export type Shell = {screen: Screen; /** where settings / help / map / bag go back to */ back: Screen | null; hasSave: boolean; name: string}
export type ShellEvent =
  | {t: 'booted'; hasSave: boolean; play?: boolean; name?: string}
  | {t: 'new'} | {t: 'name'; name: string} | {t: 'introDone'} | {t: 'continue'; name?: string}
  | {t: 'open'; to: 'pause' | 'map' | 'bag' | 'settings' | 'help' | 'cupboard' | 'slip' | 'album' | 'notebook' | 'store'}
  | {t: 'film'} | {t: 'filmDone'}
  | {t: 'back'} | {t: 'resume'} | {t: 'talk'} | {t: 'talkEnd'} | {t: 'jobDone'} | {t: 'cutDone'} | {t: 'cardDone'} | {t: 'quit'} | {t: 'esc'}
  | {t: 'story'} | {t: 'storyDone'}
  /** the way slipped on a mission that can be missed: the card, until he picks one of its two buttons */
  | {t: 'missed'} | {t: 'missedDone'}
  | {t: 'spray'} | {t: 'sprayDone'}

export const initialShell: Shell = {screen: 'boot', back: null, hasSave: false, name: ''}
/** only here does the street simulate with the player's input */
export const simRuns = (s: Screen): boolean => s === 'playing'
/** screens over the live street where the picture turns slowly by itself (the crane), no player in it */
export const isCrane = (s: Screen): boolean => s === 'title' || s === 'name' || s === 'intro' || s === 'cutscene' || s === 'boot'
/** screens that dim the picture behind a full panel */
export const isFull = (s: Screen): boolean => s === 'pause' || s === 'map' || s === 'bag' || s === 'settings' || s === 'help' || s === 'jobdone' || s === 'story' || s === 'cupboard' || s === 'slip' || s === 'album' || s === 'notebook' || s === 'missed' || s === 'spray' || s === 'store'

export const NAME_MAX = 14
/** letters, digits, space, apostrophe and hyphen only; collapsed spaces; at most NAME_MAX */
export function cleanName(raw: string): string {
  return raw.replace(/[^\p{L}\p{N} '’-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX)
}

const go = (s: Shell, screen: Screen, back: Screen | null = null, extra: Partial<Shell> = {}): Shell => ({...s, ...extra, screen, back})

export function reduce(s: Shell, e: ShellEvent): Shell {
  const at = s.screen
  switch (e.t) {
    case 'booted': return at === 'boot' ? go(s, e.play ? 'playing' : 'title', null, {hasSave: e.hasSave, name: e.name ?? s.name}) : s
    case 'new': return at === 'title' ? go(s, 'name') : s
    case 'name': { if (at !== 'name') return s; const n = cleanName(e.name); return go(s, 'intro', null, {name: n}) }
    case 'introDone': return at === 'intro' ? go(s, 'playing', null, {hasSave: true}) : s
    case 'continue': return at === 'title' && s.hasSave ? go(s, 'playing', null, {name: e.name ?? s.name}) : s
    case 'open': {
      if (e.to === 'pause') return at === 'playing' ? go(s, 'pause') : s
      if (e.to === 'map' || e.to === 'bag' || e.to === 'cupboard') { const tab = (x: Screen) => x === 'map' || x === 'bag' || x === 'cupboard'; return at === 'playing' || at === 'pause' || tab(at) ? go(s, e.to, tab(at) ? s.back : at) : s }
      // the album opens from the street or from the bag, and closes back to where it was opened
      if (e.to === 'album') return at === 'playing' || at === 'bag' || at === 'pause' ? go(s, 'album', at === 'bag' ? s.back ?? 'playing' : at) : s
      if (e.to === 'notebook') return at === 'playing' || at === 'pause' ? go(s, 'notebook', at) : s
      if (e.to === 'slip') return at === 'playing' || at === 'dialogue' ? go(s, 'slip', 'playing') : s
      // a shop opens from its counter in the street (a talk), and gives the street back
      if (e.to === 'store') return at === 'playing' || at === 'dialogue' ? go(s, 'store', 'playing') : s
      if (e.to === 'settings') return at === 'title' || at === 'pause' ? go(s, 'settings', at) : s
      return at === 'title' || at === 'pause' ? go(s, 'help', at) : s
    }
    case 'back': return (at === 'map' || at === 'bag' || at === 'cupboard' || at === 'store' || at === 'slip' || at === 'album' || at === 'notebook' || at === 'settings' || at === 'help') && s.back ? go(s, s.back) : s
    // a film opens over the street (after a chapter's last step, or from the cupboard) and always gives the street back
    case 'film': return at === 'playing' || at === 'cupboard' || at === 'dialogue' ? go(s, 'film') : s
    case 'filmDone': return at === 'film' ? go(s, 'playing') : s
    case 'resume': return at === 'pause' ? go(s, 'playing') : s
    case 'talk': return at === 'playing' ? go(s, 'dialogue') : s
    case 'talkEnd': return at === 'dialogue' ? go(s, 'playing') : s
    case 'jobDone': return at === 'playing' ? go(s, 'cutscene') : s
    case 'cutDone': return at === 'cutscene' ? go(s, 'jobdone') : s
    case 'cardDone': return at === 'jobdone' ? go(s, 'playing') : s
    case 'quit': return at === 'pause' ? go(s, 'title') : s
    // the story's cards open over the street once a talk has closed, and always give it back
    case 'story': return at === 'playing' || at === 'dialogue' ? go(s, 'story') : s
    case 'storyDone': return at === 'story' ? go(s, 'playing') : s
    case 'missed': return at === 'playing' || at === 'dialogue' ? go(s, 'missed') : s
    case 'missedDone': return at === 'missed' ? go(s, 'playing') : s
    case 'spray': return at === 'playing' ? go(s, 'spray') : s
    case 'sprayDone': return at === 'spray' ? go(s, 'playing') : s
    case 'esc': switch (at) {
      case 'playing': return go(s, 'pause')
      case 'pause': return go(s, 'playing')
      case 'map': case 'bag': case 'cupboard': case 'store': case 'slip': case 'album': case 'notebook': case 'settings': case 'help': return s.back ? go(s, s.back) : go(s, 'playing')
      case 'film': return go(s, 'playing')
      // the card is answered by one of its two buttons, never dismissed
      case 'missed': return s
      case 'spray': return s
      case 'dialogue': return go(s, 'playing')
      case 'intro': return go(s, 'playing', null, {hasSave: true})
      case 'cutscene': return go(s, 'jobdone')
      case 'name': return go(s, 'title')
      case 'jobdone': return go(s, 'playing')
      case 'story': return go(s, 'playing')
      default: return s
    }
  }
}

/* ───────────── the colours the shell prints ───────────── */

export const NAVY = '#0F1A28', CREAM = '#FFF1DC', LIME = '#B9E36A'
const lin = (c: number) => { const x = c / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4 }
const lum = (hex: string) => { const n = parseInt(hex.slice(1), 16); return 0.2126 * lin(n >> 16 & 255) + 0.7152 * lin(n >> 8 & 255) + 0.0722 * lin(n & 255) }
export const contrast = (a: string, b: string): number => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }
const HEX = /^#[0-9a-fA-F]{6}$/
// yellow is refused only for Hapoel Tel Aviv (rule yellow-hapoel-only); every club's own rival policy still applies
const usable = (hex: string | undefined, skin: Pick<VoxelSkin, 'rivals' | 'policy'>, clubId: string | null): hex is string => !!hex && HEX.test(hex) && !(yellowBanned(clubId) && isYellowHex(hex)) && !bannedColour(hex, skin)

/** the brand screens' accent: the green-lime, unless this club's colour policy forbids it (then cream) */
// lime is a green to the eye: a club whose pages may not carry green (a rival's colour) gets the cream, whatever the
// hue test says of this exact tint
const GREEN_PROBE = '#2f8a4c'
export function brandAccent(skin: Pick<VoxelSkin, 'rivals' | 'policy'>, clubId: string | null): string { return usable(LIME, skin, clubId) && !bannedColour(GREEN_PROBE, skin) ? LIME : CREAM }
/** the in-game accent: the club's primary (or secondary) if it is allowed and reads on the navy glass, else the brand accent */
export function accentFor(skin: Pick<VoxelSkin, 'rivals' | 'policy' | 'p' | 's'>, clubId: string | null): {accent: string; on: string} {
  const pick = [skin.p, skin.s].find(h => usable(h, skin, clubId) && contrast(h, NAVY) >= 3.2) ?? brandAccent(skin, clubId)
  return {accent: pick, on: contrast(pick, NAVY) >= contrast(pick, CREAM) ? NAVY : CREAM}
}

/** the "press me" colour of a game button (owner, 18.12.2026: the main answer glows in the club's colour): the club's own
 *  primary (or secondary) when it is allowed for the club, whatever it reads against the navy glass (the button is its own
 *  fill), with the text in cream or navy, whichever reads better on it (a bold label: 3:1, WCAG large text); a near-white is no "hot"; else the in-game accent */
export function hotFor(skin: Pick<VoxelSkin, 'rivals' | 'policy' | 'p' | 's'>, clubId: string | null): {hot: string; on: string} {
  const pick = [skin.p, skin.s].find(h => usable(h, skin, clubId) && Math.max(contrast(h, NAVY), contrast(h, CREAM)) >= 3 && lum(h) < 0.7)
  if (!pick) { const a = accentFor(skin, clubId); return {hot: a.accent, on: a.on} }
  return {hot: pick, on: contrast(pick, CREAM) >= contrast(pick, NAVY) ? CREAM : NAVY}
}

/** the club's colour printed on paper: the first of its own colours that reads 4.5:1 on the cream (a cream or white accent
 *  is invisible there), else the ink */
export function inkFor(skin: Pick<VoxelSkin, 'rivals' | 'policy' | 'p' | 's'>, clubId: string | null): string {
  return [skin.p, skin.s].find(h => usable(h, skin, clubId) && contrast(h, CREAM) >= 4.5) ?? NAVY
}

/** the read-only street clock: 17:40 plus one game minute every 4 seconds, 24-hour */
export function clockText(t: number): string {
  const m = (17 * 60 + 40 + Math.floor(Math.max(0, t) / 4)) % 1440
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}
