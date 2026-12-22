/**
 * LIFE · the two colours a home crowd wears against him on an away or a neutral night (rule life-three-away-grounds).
 *
 * A club of the portal gives its own two colours from its row and its theme. Any other opponent the nights name has the
 * colours it is known by everywhere in the table below: presentation, never printed or said as a fact, and a club that is
 * not in it (or that the archive does not name) is a crowd in plain clothes, nothing guessed. The colour policy of HIS
 * club has the last word: a colour it bans (yellow at Hapoel, green at Olympiacos) is never drawn, and the crowd keeps
 * its other colour and the plain one.
 */
import {REGISTRY} from '@/lib/master/registry'
import {clubTheme} from '@/lib/clubs/theme'
import {sameClub} from '@/lib/fixtures/names'

export const PLAIN = {p: '#8d8f96', s: '#3a3d46'} as const
const W = '#f1ede4', K = '#1d1d22'
/** by a word of its name that no other opponent of these nights shares; first match wins */
const KNOWN: readonly [RegExp, string, string][] = [
  [/beitar/i, '#e8c51c', K], [/maccabi (tel aviv|petah|ahi)/i, '#e8c51c', '#1f4fa8'], [/maccabi haifa/i, '#1f7a3d', W], [/bnei yehuda/i, '#d9541e', W],
  [/hapoel (haifa|kfar saba|be)/i, '#c4262e', W], [/chelsea/i, '#1f4a9e', W], [/a\.?c\.? ?milan/i, '#b3202a', K], [/^inter\b|internazionale/i, '#1b4fa0', K],
  [/juventus/i, W, K], [/parma/i, '#e8c51c', '#1f4fa8'], [/real madrid/i, W, '#5a4a8a'], [/liverpool/i, '#b8202a', W], [/benfica/i, '#c8202c', W],
  [/porto/i, '#1f4a9e', W], [/lyon/i, W, '#c8202c'], [/bordeaux/i, '#1d2a55', W], [/monaco/i, '#c8202c', W], [/leverkusen/i, '#c8202c', K], [/k[oö]ln/i, W, '#c8202c'],
  [/qpr|queens park/i, '#2a5cb0', W], [/newcastle/i, K, W], [/man(chester)? (utd|united)/i, '#c8202c', W], [/celta/i, '#8ec0e4', W], [/tenerife/i, W, '#2a4f9e'],
  [/hajduk/i, W, '#2a4f9e'], [/crvena zvezda|red star/i, '#c8202c', W], [/wydad/i, '#c8202c', W], [/galatasaray/i, '#a3202c', '#e0922a'], [/be[sş]ikta[sş]/i, K, W],
  [/roma\b/i, '#8e1f2f', '#e0922a'], [/rangers/i, '#1f4a9e', W], [/raith/i, '#1d2a55', W], [/dundee united/i, '#e0762a', K], [/hamburger|hsv/i, '#1f4a9e', W],
  [/braunschweig/i, '#e8c51c', '#1f4a9e'], [/waldhof|mannheim/i, '#1f4a9e', K], [/kaiserslautern/i, '#b3202a', W], [/ulm/i, K, W], [/feyenoord/i, '#c8202c', K],
  [/fiorentina/i, '#5a3a94', W], [/sevilla/i, W, '#c8202c'], [/braga/i, '#c8202c', W], [/slovan/i, '#6fb0dc', W], [/maribor/i, '#5a3a94', W], [/lecce/i, '#e8c51c', '#c8202c'], [/cesena/i, W, K],
  [/bayern/i, '#c8202c', W], [/dortmund/i, '#e8c51c', K], [/bochum/i, '#1f4a9e', W], [/udinese/i, K, W],
]

const lum = (h: string) => { const n = parseInt(h.slice(1), 16); return (n >> 16) * .3 + ((n >> 8) & 255) * .59 + (n & 255) * .11 }
/** two colours a crowd can wear: the opponent's, less whatever his club never shows, and never the same pair as his own end */
export function rivalColours(name: string | null | undefined, banned: (hex: string) => boolean, own?: {p: string; s: string}): {p: string; s: string} {
  const reg = name ? REGISTRY.find(c => sameClub(c.name, name)) : null
  const row = name && !reg ? KNOWN.find(([re]) => re.test(name)) : null
  const th = reg ? clubTheme(reg) : null
  const pair = (th ? [th.primary, th.secondary] : row ? [row[1], row[2]] : [PLAIN.p, PLAIN.s]).filter(h => /^#[\da-f]{6}$/i.test(h) && !banned(h))
  const p = pair[0] ?? PLAIN.s, s = pair[1] && pair[1].toLowerCase() !== p.toLowerCase() ? pair[1] : lum(p) > 120 ? K : W
  // two crowds in one colour are one crowd: the other end shows its second colour first
  return own && near(p, own.p) ? (near(s, own.p) ? {...PLAIN} : {p: s, s: PLAIN.s}) : {p, s}
}
function near(a: string, b: string): boolean {
  const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16)
  return Math.abs((x >> 16) - (y >> 16)) + Math.abs(((x >> 8) & 255) - ((y >> 8) & 255)) + Math.abs((x & 255) - (y & 255)) < 110
}
